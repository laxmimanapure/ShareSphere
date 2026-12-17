import { Router } from 'express';
import { z } from 'zod';
import { Resource } from '../models/Resource.js';
import { BorrowRequest } from '../models/BorrowRequest.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/errors.js';
import { deriveAvailability } from '../utils/availability.js';
import { getTodayLocal } from '../utils/dates.js';
import { computeTrustScoresForUsers } from '../utils/trustScore.js';
import { assistListingWithAI, matchNeedsWithAI } from '../services/aiService.js';

const router = Router();

const matchSchema = z.object({
  need: z.string().trim().min(3, 'Please describe what you need').max(300),
});

const listingAssistSchema = z.object({
  title: z.string().trim().min(2, 'Please enter an item title first').max(120),
  notes: z.string().trim().max(400).optional().default(''),
});

router.post(
  '/match',
  asyncHandler(async (req, res) => {
    const { need } = matchSchema.parse(req.body);

    const activeResources = await Resource.find({ state: 'ACTIVE' })
      .populate('ownerId', 'name community location')
      .lean();

    const resourceIds = activeResources.map((r) => r._id);
    const blocking = resourceIds.length
      ? await BorrowRequest.find({
          resourceId: { $in: resourceIds },
          status: { $in: ['APPROVED', 'RETURN_PENDING'] },
        }).lean()
      : [];

    const blockingMap = new Map();
    for (const b of blocking) {
      const k = String(b.resourceId);
      const list = blockingMap.get(k) || [];
      list.push(b);
      blockingMap.set(k, list);
    }

    const today = getTodayLocal();
    const availableItems = activeResources.filter((r) => {
      const avail = deriveAvailability(r, blockingMap.get(String(r._id)) || [], today);
      return avail.status === 'AVAILABLE';
    });

    const aiResult = await matchNeedsWithAI(need, availableItems);
    const itemById = new Map(availableItems.map((item) => [String(item._id), item]));

    const ownerIds = aiResult.matches
      .map((m) => itemById.get(m.resourceId)?.ownerId?._id)
      .filter(Boolean);
    const trustMap = await computeTrustScoresForUsers(ownerIds);

    const matches = aiResult.matches
      .map((m) => {
        const item = itemById.get(m.resourceId);
        if (!item) return null;
        return {
          resource: {
            ...item,
            ownerId: item.ownerId?._id,
            owner: item.ownerId
              ? {
                  _id: item.ownerId._id,
                  name: item.ownerId.name,
                  community: item.ownerId.community,
                  location: item.ownerId.location,
                  trust: trustMap.get(String(item.ownerId._id)),
                }
              : null,
            availability: { status: 'AVAILABLE', label: 'Available', until: null, from: null, isOverdue: false },
          },
          reason: m.reason,
        };
      })
      .filter(Boolean);

    res.json({
      mode: aiResult.mode,
      modeLabel: aiResult.modeLabel,
      matches,
    });
  })
);

router.post(
  '/listing-assist',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { title, notes } = listingAssistSchema.parse(req.body);
    const result = await assistListingWithAI(title, notes);
    res.json(result);
  })
);

export default router;
