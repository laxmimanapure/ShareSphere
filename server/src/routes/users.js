import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import { BorrowRequest } from '../models/BorrowRequest.js';
import { Rating } from '../models/Rating.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { computeTrustScoreForUser, computeTrustScoresForUsers } from '../utils/trustScore.js';
import { deriveAvailability } from '../utils/availability.js';
import { getTodayLocal } from '../utils/dates.js';

const router = Router();

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
  community: z.string().trim().min(2, 'Community is required').max(100).optional(),
  location: z.string().trim().min(2, 'Location is required').max(120).optional(),
  bio: z.string().trim().max(400).optional(),
});

async function canSeeEmail(viewerId, targetUserId) {
  if (!viewerId) return false;
  if (String(viewerId) === String(targetUserId)) return true;

  // Check if viewer and target are parties to an APPROVED or RETURN_PENDING loan
  const targetOwnedResources = await Resource.find({ ownerId: targetUserId }).select('_id').lean();
  const targetResourceIds = targetOwnedResources.map((r) => r._id);

  const viewerOwnedResources = await Resource.find({ ownerId: viewerId }).select('_id').lean();
  const viewerResourceIds = viewerOwnedResources.map((r) => r._id);

  const activeLoan = await BorrowRequest.findOne({
    status: { $in: ['APPROVED', 'RETURN_PENDING'] },
    $or: [
      { borrowerId: viewerId, resourceId: { $in: targetResourceIds } },
      { borrowerId: targetUserId, resourceId: { $in: viewerResourceIds } },
    ],
  })
    .select('_id')
    .lean();

  return Boolean(activeLoan);
}

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id).lean();
    if (!user) {
      throw new AppError(404, 'Member not found.');
    }

    const showEmail = await canSeeEmail(req.user?._id, user._id);
    const trust = await computeTrustScoreForUser(user._id);

    const isSelf = req.user && String(req.user._id) === String(user._id);
    const resourceFilter = {
      ownerId: user._id,
      state: isSelf ? { $ne: 'DELETED' } : 'ACTIVE',
    };
    const listings = await Resource.find(resourceFilter).sort({ createdAt: -1 }).lean();
    const listingIds = listings.map((l) => l._id);

    const blocking = listingIds.length
      ? await BorrowRequest.find({
          resourceId: { $in: listingIds },
          status: { $in: ['APPROVED', 'RETURN_PENDING'] },
        }).lean()
      : [];

    const blockingByResource = new Map();
    for (const b of blocking) {
      const key = String(b.resourceId);
      const arr = blockingByResource.get(key) || [];
      arr.push(b);
      blockingByResource.set(key, arr);
    }

    const today = getTodayLocal();
    const enrichedListings = listings.map((item) => ({
      ...item,
      availability: deriveAvailability(item, blockingByResource.get(String(item._id)) || [], today),
    }));

    const ratings = await Rating.find({ rateeId: user._id })
      .sort({ createdAt: -1 })
      .populate('raterId', 'name community')
      .populate({
        path: 'requestId',
        select: 'resourceId startDate dueDate',
        populate: { path: 'resourceId', select: 'title category' },
      })
      .lean();

    const raterIds = ratings.map((r) => r.raterId?._id).filter(Boolean);
    const raterTrustMap = await computeTrustScoresForUsers(raterIds);

    const formattedRatings = ratings.map((r) => ({
      _id: r._id,
      score: r.score,
      comment: r.comment,
      createdAt: r.createdAt,
      rater: r.raterId
        ? {
            _id: r.raterId._id,
            name: r.raterId.name,
            community: r.raterId.community,
            trust: raterTrustMap.get(String(r.raterId._id)),
          }
        : null,
      resourceTitle: r.requestId?.resourceId?.title || null,
    }));

    res.json({
      user: {
        _id: user._id,
        name: user.name,
        ...(showEmail ? { email: user.email } : {}),
        community: user.community,
        location: user.location,
        bio: user.bio || '',
        createdAt: user.createdAt,
        trust,
      },
      listings: enrichedListings,
      ratings: formattedRatings,
    });
  })
);

router.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = updateProfileSchema.parse(req.body);
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: data },
      { new: true, runValidators: true }
    ).lean();

    const trust = await computeTrustScoreForUser(updated._id);

    res.json({
      user: {
        _id: updated._id,
        name: updated.name,
        email: updated.email,
        community: updated.community,
        location: updated.location,
        bio: updated.bio || '',
        createdAt: updated.createdAt,
        trust,
      },
    });
  })
);

export default router;
