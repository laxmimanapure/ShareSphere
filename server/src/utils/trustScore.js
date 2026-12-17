import mongoose from 'mongoose';
import { Rating } from '../models/Rating.js';
import { BorrowRequest } from '../models/BorrowRequest.js';
import { Resource } from '../models/Resource.js';
import { getTodayLocal } from './dates.js';

export function calculateTrustFromMetrics({ ratingSum, ratingCount, onTimeReturns, returnedBorrows, completedExchanges }) {
  const bayes = (ratingSum + 12) / (ratingCount + 3);
  const onTime = (onTimeReturns + 2) / (returnedBorrows + 2);
  const volume = Math.min(completedExchanges / 5, 1);
  const score = Math.round((40 * bayes) / 5 + 40 * onTime + 20 * volume);

  let badge = 'Building trust';
  if (completedExchanges < 3) {
    badge = 'New member';
  } else if (score >= 90) {
    badge = 'Star';
  } else if (score >= 75) {
    badge = 'Trusted';
  }

  return {
    score,
    badge,
    breakdown: {
      bayes: Number(bayes.toFixed(2)),
      ratingAvg: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : null,
      ratingCount,
      onTimeRate: Math.round(onTime * 100),
      onTimeReturns,
      returnedBorrows,
      completedExchanges,
    },
  };
}

export async function computeTrustScoresForUsers(userIds) {
  const uniqueIds = [...new Set(userIds.map((id) => String(id)))].map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  if (uniqueIds.length === 0) return new Map();

  // 1. Ratings received
  const ratingAgg = await Rating.aggregate([
    { $match: { rateeId: { $in: uniqueIds } } },
    {
      $group: {
        _id: '$rateeId',
        ratingSum: { $sum: '$score' },
        ratingCount: { $sum: 1 },
      },
    },
  ]);

  const ratingMap = new Map(
    ratingAgg.map((r) => [String(r._id), { ratingSum: r.ratingSum, ratingCount: r.ratingCount }])
  );

  // 2. Returned borrows (where user is borrower)
  const returnedAsBorrower = await BorrowRequest.find({
    borrowerId: { $in: uniqueIds },
    status: 'RETURNED',
  })
    .select('borrowerId dueDate returnMarkedAt returnedAt')
    .lean();

  const borrowStatsMap = new Map();
  for (const req of returnedAsBorrower) {
    const uid = String(req.borrowerId);
    const entry = borrowStatsMap.get(uid) || { returnedBorrows: 0, onTimeReturns: 0 };
    entry.returnedBorrows += 1;
    const returnRef = req.returnMarkedAt || req.returnedAt;
    if (returnRef) {
      const returnDateStr = getTodayLocal(new Date(returnRef));
      if (returnDateStr <= req.dueDate) {
        entry.onTimeReturns += 1;
      }
    }
    borrowStatsMap.set(uid, entry);
  }

  // 3. Returned lends (where user owns the resource)
  const ownedResources = await Resource.find({ ownerId: { $in: uniqueIds } })
    .select('_id ownerId')
    .lean();
  const resourceToOwner = new Map(ownedResources.map((r) => [String(r._id), String(r.ownerId)]));
  const ownedResourceIds = ownedResources.map((r) => r._id);

  const returnedAsLender = ownedResourceIds.length
    ? await BorrowRequest.find({
        resourceId: { $in: ownedResourceIds },
        status: 'RETURNED',
      })
        .select('resourceId')
        .lean()
    : [];

  const lendCountMap = new Map();
  for (const req of returnedAsLender) {
    const ownerId = resourceToOwner.get(String(req.resourceId));
    if (ownerId) {
      lendCountMap.set(ownerId, (lendCountMap.get(ownerId) || 0) + 1);
    }
  }

  const result = new Map();
  for (const idObj of uniqueIds) {
    const uid = String(idObj);
    const r = ratingMap.get(uid) || { ratingSum: 0, ratingCount: 0 };
    const b = borrowStatsMap.get(uid) || { returnedBorrows: 0, onTimeReturns: 0 };
    const lends = lendCountMap.get(uid) || 0;
    const completedExchanges = b.returnedBorrows + lends;

    result.set(
      uid,
      calculateTrustFromMetrics({
        ratingSum: r.ratingSum,
        ratingCount: r.ratingCount,
        onTimeReturns: b.onTimeReturns,
        returnedBorrows: b.returnedBorrows,
        completedExchanges,
      })
    );
  }

  return result;
}

export async function computeTrustScoreForUser(userId) {
  const map = await computeTrustScoresForUsers([userId]);
  return map.get(String(userId));
}
