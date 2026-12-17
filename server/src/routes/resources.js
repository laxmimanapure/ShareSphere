import { Router } from 'express';
import { z } from 'zod';
import { Resource, CATEGORIES, CONDITIONS } from '../models/Resource.js';
import { BorrowRequest } from '../models/BorrowRequest.js';
import { RequestEvent } from '../models/RequestEvent.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { computeTrustScoresForUsers, computeTrustScoreForUser } from '../utils/trustScore.js';
import { deriveAvailability } from '../utils/availability.js';
import { getTodayLocal } from '../utils/dates.js';

const router = Router();

const createResourceSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1500),
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Please select a valid category' }) }),
  condition: z.enum(CONDITIONS).optional().default('Good'),
  tags: z
    .union([
      z.array(z.string().trim().min(1).max(30)),
      z.string().transform((s) =>
        s
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      ),
    ])
    .optional()
    .default([]),
  imageUrl: z
    .string()
    .trim()
    .refine((val) => !val || /^https?:\/\/.+/.test(val), 'Image URL must start with http:// or https://')
    .optional()
    .default(''),
  estimatedValue: z.coerce.number().min(0, 'Estimated value must be 0 or more').max(1000000),
  maxDays: z.coerce.number().int().min(1, 'Max days must be at least 1').max(60, 'Max days cannot exceed 60'),
  pickupLocation: z.string().trim().min(2, 'Pickup location is required').max(120),
});

const updateResourceSchema = createResourceSchema.partial().extend({
  state: z.enum(['ACTIVE', 'PAUSED']).optional(),
});

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', category = '', availability = 'all', sort = 'newest', limit } = req.query;

    const filter = { state: 'ACTIVE' };
    if (category && category !== 'All' && CATEGORIES.includes(category)) {
      filter.category = category;
    }

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { title: rx },
        { description: rx },
        { tags: rx },
        { pickupLocation: rx },
      ];
    }

    const resources = await Resource.find(filter)
      .populate('ownerId', 'name community location')
      .sort({ createdAt: -1 })
      .lean();

    const resourceIds = resources.map((r) => r._id);
    const ownerIds = resources.map((r) => r.ownerId?._id).filter(Boolean);

    const [blockingRequests, trustMap] = await Promise.all([
      resourceIds.length
        ? BorrowRequest.find({
            resourceId: { $in: resourceIds },
            status: { $in: ['APPROVED', 'RETURN_PENDING'] },
          }).lean()
        : [],
      computeTrustScoresForUsers(ownerIds),
    ]);

    const blockingByResource = new Map();
    for (const b of blockingRequests) {
      const key = String(b.resourceId);
      const list = blockingByResource.get(key) || [];
      list.push(b);
      blockingByResource.set(key, list);
    }

    const today = getTodayLocal();
    let enriched = resources.map((r) => {
      const ownerTrust = r.ownerId ? trustMap.get(String(r.ownerId._id)) : null;
      return {
        ...r,
        owner: r.ownerId
          ? {
              _id: r.ownerId._id,
              name: r.ownerId.name,
              community: r.ownerId.community,
              location: r.ownerId.location,
              trust: ownerTrust,
            }
          : null,
        ownerId: r.ownerId?._id || r.ownerId,
        availability: deriveAvailability(r, blockingByResource.get(String(r._id)) || [], today),
      };
    });

    if (availability && availability !== 'all') {
      const mapStatus = {
        available: 'AVAILABLE',
        on_loan: 'ON_LOAN',
        booked: 'BOOKED',
      };
      const targetStatus = mapStatus[String(availability).toLowerCase()];
      if (targetStatus) {
        enriched = enriched.filter((r) => r.availability.status === targetStatus);
      }
    }

    if (sort === 'value_desc') {
      enriched.sort((a, b) => b.estimatedValue - a.estimatedValue);
    } else if (sort === 'value_asc') {
      enriched.sort((a, b) => a.estimatedValue - b.estimatedValue);
    } else if (sort === 'trust_desc') {
      enriched.sort((a, b) => (b.owner?.trust?.score || 0) - (a.owner?.trust?.score || 0));
    }

    if (limit && Number(limit) > 0) {
      enriched = enriched.slice(0, Number(limit));
    }

    res.json({ resources: enriched });
  })
);

router.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const resources = await Resource.find({
      ownerId: req.user._id,
      state: { $ne: 'DELETED' },
    })
      .sort({ createdAt: -1 })
      .lean();

    const resourceIds = resources.map((r) => r._id);
    const [blockingRequests, pendingRequests] = await Promise.all([
      resourceIds.length
        ? BorrowRequest.find({
            resourceId: { $in: resourceIds },
            status: { $in: ['APPROVED', 'RETURN_PENDING'] },
          }).lean()
        : [],
      resourceIds.length
        ? BorrowRequest.find({
            resourceId: { $in: resourceIds },
            status: 'PENDING',
          })
            .select('resourceId')
            .lean()
        : [],
    ]);

    const blockingByResource = new Map();
    for (const b of blockingRequests) {
      const key = String(b.resourceId);
      const list = blockingByResource.get(key) || [];
      list.push(b);
      blockingByResource.set(key, list);
    }

    const pendingCounts = new Map();
    for (const p of pendingRequests) {
      const key = String(p.resourceId);
      pendingCounts.set(key, (pendingCounts.get(key) || 0) + 1);
    }

    const today = getTodayLocal();
    const enriched = resources.map((r) => ({
      ...r,
      availability: deriveAvailability(r, blockingByResource.get(String(r._id)) || [], today),
      pendingCount: pendingCounts.get(String(r._id)) || 0,
    }));

    res.json({ resources: enriched });
  })
);

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const resource = await Resource.findOne({
      _id: req.params.id,
      state: { $ne: 'DELETED' },
    })
      .populate('ownerId', 'name email community location bio')
      .lean();

    if (!resource) {
      throw new AppError(404, 'Resource not found.');
    }

    const owner = resource.ownerId;
    const ownerTrust = await computeTrustScoreForUser(owner._id);

    const blockingRequests = await BorrowRequest.find({
      resourceId: resource._id,
      status: { $in: ['APPROVED', 'RETURN_PENDING'] },
    })
      .sort({ startDate: 1 })
      .lean();

    const today = getTodayLocal();
    const availability = deriveAvailability(resource, blockingRequests, today);

    const isOwner = req.user && String(req.user._id) === String(owner._id);
    const isApprovedCounterparty =
      req.user &&
      blockingRequests.some((b) => String(b.borrowerId) === String(req.user._id));

    let myActiveRequest = null;
    if (req.user && !isOwner) {
      myActiveRequest = await BorrowRequest.findOne({
        resourceId: resource._id,
        borrowerId: req.user._id,
        status: { $in: ['PENDING', 'APPROVED', 'RETURN_PENDING'] },
      })
        .sort({ createdAt: -1 })
        .lean();
    }

    res.json({
      resource: {
        ...resource,
        ownerId: owner._id,
        owner: {
          _id: owner._id,
          name: owner.name,
          ...(isOwner || isApprovedCounterparty ? { email: owner.email } : {}),
          community: owner.community,
          location: owner.location,
          bio: owner.bio || '',
          trust: ownerTrust,
        },
        availability,
        bookedRanges: blockingRequests.map((b) => ({
          _id: b._id,
          startDate: b.startDate,
          dueDate: b.dueDate,
          status: b.status,
        })),
        myActiveRequest,
      },
    });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = createResourceSchema.parse(req.body);
    const created = await Resource.create({
      ...data,
      ownerId: req.user._id,
      state: 'ACTIVE',
      bookingVersion: 0,
    });

    res.status(201).json({ resource: created });
  })
);

router.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const resource = await Resource.findOne({
      _id: req.params.id,
      state: { $ne: 'DELETED' },
    });

    if (!resource) {
      throw new AppError(404, 'Resource not found.');
    }

    if (String(resource.ownerId) !== String(req.user._id)) {
      throw new AppError(403, 'Only the owner can edit this listing.');
    }

    const data = updateResourceSchema.parse(req.body);
    Object.assign(resource, data);
    await resource.save();

    res.json({ resource });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const resource = await Resource.findOne({
      _id: req.params.id,
      state: { $ne: 'DELETED' },
    });

    if (!resource) {
      throw new AppError(404, 'Resource not found.');
    }

    if (String(resource.ownerId) !== String(req.user._id)) {
      throw new AppError(403, 'Only the owner can delete this listing.');
    }

    const activeLoan = await BorrowRequest.findOne({
      resourceId: resource._id,
      status: { $in: ['APPROVED', 'RETURN_PENDING'] },
    }).lean();

    if (activeLoan) {
      throw new AppError(
        409,
        'Cannot delete this listing while it has an active or upcoming approved loan.'
      );
    }

    resource.state = 'DELETED';
    await resource.save();

    const pendingRequests = await BorrowRequest.find({
      resourceId: resource._id,
      status: 'PENDING',
    });

    const now = new Date();
    for (const pending of pendingRequests) {
      pending.status = 'REJECTED';
      pending.decisionNote = 'Listing was removed by the owner.';
      pending.decidedAt = now;
      await pending.save();
      await RequestEvent.create({
        requestId: pending._id,
        actorId: req.user._id,
        status: 'REJECTED',
        note: 'Listing was removed by the owner.',
      });
    }

    res.json({ message: 'Listing deleted successfully.' });
  })
);

export default router;
