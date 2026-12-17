import { Router } from 'express';
import { User } from '../models/User.js';
import { Resource, CATEGORIES } from '../models/Resource.js';
import { BorrowRequest } from '../models/BorrowRequest.js';
import { RequestEvent } from '../models/RequestEvent.js';
import { Rating } from '../models/Rating.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/errors.js';
import { getTodayLocal } from '../utils/dates.js';
import { computeTrustScoresForUsers } from '../utils/trustScore.js';

const router = Router();

router.get(
  '/public-stats',
  asyncHandler(async (_req, res) => {
    const [itemsCount, membersCount, loanDocs] = await Promise.all([
      Resource.countDocuments({ state: { $ne: 'DELETED' } }),
      User.countDocuments(),
      BorrowRequest.find({ status: { $in: ['RETURNED', 'APPROVED', 'RETURN_PENDING'] } })
        .populate('resourceId', 'estimatedValue')
        .lean(),
    ]);

    const loansCount = loanDocs.length;
    const valueShared = loanDocs.reduce(
      (sum, reqDoc) => sum + (reqDoc.resourceId?.estimatedValue || 0),
      0
    );

    res.json({
      itemsCount,
      loansCount,
      membersCount,
      valueShared,
    });
  })
);

router.get(
  '/dashboard',
  requireAuth,
  asyncHandler(async (req, res) => {
    const today = getTodayLocal();
    const ownedResources = await Resource.find({
      ownerId: req.user._id,
      state: { $ne: 'DELETED' },
    })
      .select('_id')
      .lean();

    const [borrowingRaw, lendingRaw] = await Promise.all([
      BorrowRequest.find({ borrowerId: req.user._id })
        .sort({ updatedAt: -1 })
        .populate({
          path: 'resourceId',
          select: 'title category pickupLocation maxDays ownerId state estimatedValue imageUrl',
          populate: { path: 'ownerId', select: 'name community location email' },
        })
        .populate('ownerId', 'name community location email')
        .lean(),
      BorrowRequest.find({ ownerId: req.user._id })
        .sort({ updatedAt: -1 })
        .populate({
          path: 'resourceId',
          select: 'title category pickupLocation maxDays ownerId state estimatedValue imageUrl',
          populate: { path: 'ownerId', select: 'name community location email' },
        })
        .populate('ownerId', 'name community location email')
        .populate('borrowerId', 'name community location email')
        .lean(),
    ]);

    const allRequestIds = [
      ...borrowingRaw.map((r) => r._id),
      ...lendingRaw.map((r) => r._id),
    ];

    const [events, ratings] = allRequestIds.length
      ? await Promise.all([
          RequestEvent.find({ requestId: { $in: allRequestIds } })
            .sort({ createdAt: 1 })
            .populate('actorId', 'name')
            .lean(),
          Rating.find({ requestId: { $in: allRequestIds } }).lean(),
        ])
      : [[], []];

    const eventsByReq = new Map();
    for (const ev of events) {
      const k = String(ev.requestId);
      const arr = eventsByReq.get(k) || [];
      arr.push(ev);
      eventsByReq.set(k, arr);
    }

    const ratingsByReq = new Map();
    for (const rt of ratings) {
      const k = String(rt.requestId);
      const arr = ratingsByReq.get(k) || [];
      arr.push(rt);
      ratingsByReq.set(k, arr);
    }

    const userIdStr = String(req.user._id);

    const enrichRequest = (r, role) => {
      const k = String(r._id);
      const reqRatings = ratingsByReq.get(k) || [];
      const myRating = reqRatings.find((rt) => String(rt.raterId) === userIdStr) || null;
      const otherRating = reqRatings.find((rt) => String(rt.raterId) !== userIdStr) || null;
      const isApprovedLoan = ['APPROVED', 'RETURN_PENDING'].includes(r.status);
      const isOverdue =
        ['APPROVED', 'RETURN_PENDING'].includes(r.status) && r.dueDate < today;

      const ownerObj = r.ownerId && typeof r.ownerId === 'object' ? r.ownerId : r.resourceId?.ownerId;
      const borrowerObj = r.borrowerId;

      return {
        ...r,
        role,
        isOverdue,
        events: eventsByReq.get(k) || [],
        myRating,
        otherRating,
        owner: ownerObj
          ? {
              _id: ownerObj._id,
              name: ownerObj.name,
              community: ownerObj.community,
              location: ownerObj.location,
              ...(role === 'lending' || isApprovedLoan ? { email: ownerObj.email } : {}),
            }
          : null,
        borrower: borrowerObj
          ? {
              _id: borrowerObj._id,
              name: borrowerObj.name,
              community: borrowerObj.community,
              location: borrowerObj.location,
              ...(role === 'borrowing' || isApprovedLoan ? { email: borrowerObj.email } : {}),
            }
          : null,
      };
    };

    const borrowing = borrowingRaw.map((r) => enrichRequest(r, 'borrowing'));
    const lending = lendingRaw.map((r) => enrichRequest(r, 'lending'));

    const needsAction = [];
    for (const reqItem of lending) {
      if (String(reqItem.owner?._id) !== userIdStr) continue;
      if (reqItem.status === 'PENDING') {
        needsAction.push({
          type: 'APPROVE_REQUEST',
          label: `${reqItem.borrower?.name || 'Someone'} wants to borrow ${reqItem.resourceId?.title}`,
          request: reqItem,
        });
      } else if (reqItem.status === 'RETURN_PENDING') {
        needsAction.push({
          type: 'CONFIRM_RETURN',
          label: `Confirm return of ${reqItem.resourceId?.title} from ${reqItem.borrower?.name || 'borrower'}`,
          request: reqItem,
        });
      } else if (reqItem.status === 'RETURNED' && !reqItem.myRating) {
        needsAction.push({
          type: 'RATE_BORROWER',
          label: `Rate your exchange with ${reqItem.borrower?.name || 'borrower'} for ${reqItem.resourceId?.title}`,
          request: reqItem,
        });
      }
    }

    for (const reqItem of borrowing) {
      if (String(reqItem.borrower?._id) !== userIdStr) continue;
      if (reqItem.isOverdue && reqItem.status === 'APPROVED') {
        needsAction.push({
          type: 'OVERDUE_RETURN',
          label: `Overdue: ${reqItem.resourceId?.title} was due on ${reqItem.dueDate}`,
          request: reqItem,
        });
      } else if (reqItem.status === 'RETURNED' && !reqItem.myRating) {
        needsAction.push({
          type: 'RATE_OWNER',
          label: `Rate ${reqItem.owner?.name || 'owner'} for ${reqItem.resourceId?.title}`,
          request: reqItem,
        });
      }
    }

    const counts = {
      borrowingActive: borrowing.filter((r) => ['APPROVED', 'RETURN_PENDING'].includes(r.status)).length,
      borrowingPending: borrowing.filter((r) => r.status === 'PENDING').length,
      lendingActive: lending.filter((r) => ['APPROVED', 'RETURN_PENDING'].includes(r.status)).length,
      lendingPending: lending.filter((r) => r.status === 'PENDING').length,
      myListings: ownedResources.length,
      needsAction: needsAction.length,
    };

    res.json({
      today,
      counts,
      needsAction,
      borrowing,
      lending,
    });
  })
);

router.get(
  '/impact',
  asyncHandler(async (_req, res) => {
    const [items, membersCount, loans] = await Promise.all([
      Resource.find({ state: { $ne: 'DELETED' } }).lean(),
      User.countDocuments(),
      BorrowRequest.find({ status: { $in: ['RETURNED', 'APPROVED', 'RETURN_PENDING'] } })
        .populate('resourceId', 'category estimatedValue ownerId title')
        .lean(),
    ]);

    const categoryMap = new Map(
      CATEGORIES.map((c) => [c, { category: c, items: 0, loans: 0, valueShared: 0 }])
    );

    for (const item of items) {
      const entry = categoryMap.get(item.category);
      if (entry) entry.items += 1;
    }

    let totalValueShared = 0;
    const lenderStats = new Map();
    const monthMap = new Map();

    // Initialize last 6 months in local time
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      monthMap.set(key, { key, month: label, loans: 0, valueShared: 0 });
    }

    for (const loan of loans) {
      const val = loan.resourceId?.estimatedValue || 0;
      const cat = loan.resourceId?.category;
      totalValueShared += val;

      if (cat && categoryMap.has(cat)) {
        const entry = categoryMap.get(cat);
        entry.loans += 1;
        entry.valueShared += val;
      }

      if (loan.startDate) {
        const monthKey = loan.startDate.slice(0, 7);
        if (monthMap.has(monthKey)) {
          const m = monthMap.get(monthKey);
          m.loans += 1;
          m.valueShared += val;
        }
      }

      if (loan.resourceId?.ownerId) {
        const oid = String(loan.resourceId.ownerId);
        const st = lenderStats.get(oid) || { loans: 0, valueShared: 0 };
        st.loans += 1;
        st.valueShared += val;
        lenderStats.set(oid, st);
      }
    }

    const topLenderIds = [...lenderStats.entries()]
      .sort((a, b) => b[1].loans - a[1].loans || b[1].valueShared - a[1].valueShared)
      .slice(0, 5)
      .map(([id]) => id);

    const [topUsers, trustMap] = topLenderIds.length
      ? await Promise.all([
          User.find({ _id: { $in: topLenderIds } }).select('name community location').lean(),
          computeTrustScoresForUsers(topLenderIds),
        ])
      : [[], new Map()];

    const userById = new Map(topUsers.map((u) => [String(u._id), u]));
    const topLenders = topLenderIds
      .map((id) => {
        const u = userById.get(id);
        if (!u) return null;
        const st = lenderStats.get(id);
        return {
          _id: u._id,
          name: u.name,
          community: u.community,
          location: u.location,
          loansCount: st.loans,
          valueShared: st.valueShared,
          trust: trustMap.get(id),
        };
      })
      .filter(Boolean);

    res.json({
      summary: {
        itemsCount: items.length,
        loansCount: loans.length,
        completedLoansCount: loans.filter((l) => l.status === 'RETURNED').length,
        membersCount,
        valueShared: totalValueShared,
      },
      categoryBreakdown: [...categoryMap.values()],
      monthlyTrend: [...monthMap.values()],
      topLenders,
    });
  })
);

export default router;
