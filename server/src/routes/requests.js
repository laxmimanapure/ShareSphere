import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { BorrowRequest } from '../models/BorrowRequest.js';
import { Resource } from '../models/Resource.js';
import { RequestEvent } from '../models/RequestEvent.js';
import { Rating } from '../models/Rating.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  datesOverlap,
  getTodayLocal,
  inclusiveDays,
  isValidDateStr,
  maxDateStr,
} from '../utils/dates.js';

const router = Router();

const createRequestSchema = z.object({
  resourceId: z.string().min(1, 'Resource is required'),
  startDate: z.string().refine(isValidDateStr, 'Invalid start date (YYYY-MM-DD)'),
  dueDate: z.string().refine(isValidDateStr, 'Invalid due date (YYYY-MM-DD)'),
  message: z.string().trim().max(500).optional().default(''),
});

const noteSchema = z.object({
  note: z.string().trim().max(500).optional().default(''),
});

const ratingSchema = z.object({
  score: z.coerce.number().int().min(1, 'Rating must be 1-5').max(5, 'Rating must be 1-5'),
  comment: z.string().trim().max(500).optional().default(''),
});

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = createRequestSchema.parse(req.body);
    const today = getTodayLocal();

    if (data.startDate < today) {
      throw new AppError(400, 'Start date cannot be in the past.', {
        startDate: 'Must be today or later',
      });
    }
    if (data.dueDate < data.startDate) {
      throw new AppError(400, 'Due date must be on or after start date.', {
        dueDate: 'Must be on or after start date',
      });
    }

    const session = await mongoose.startSession();
    let createdRequest;

    try {
      await session.withTransaction(async () => {
        const resource = await Resource.findOneAndUpdate(
          { _id: data.resourceId, state: { $ne: 'DELETED' } },
          { $inc: { bookingVersion: 1 } },
          { new: true, session }
        );

        if (!resource) {
          throw new AppError(404, 'Resource not found.');
        }
        if (resource.state !== 'ACTIVE') {
          throw new AppError(400, 'This listing is currently paused and cannot be requested.');
        }
        if (String(resource.ownerId) === String(req.user._id)) {
          throw new AppError(400, 'You cannot request to borrow your own item.');
        }

        const days = inclusiveDays(data.startDate, data.dueDate);
        if (days > resource.maxDays) {
          throw new AppError(
            400,
            `Borrow duration (${days} days) exceeds the maximum allowed (${resource.maxDays} days).`,
            { dueDate: `Max ${resource.maxDays} days allowed` }
          );
        }

        const blockingRequests = await BorrowRequest.find({
          resourceId: resource._id,
          status: { $in: ['APPROVED', 'RETURN_PENDING'] },
        }).session(session);

        for (const existing of blockingRequests) {
          const existingEnd = maxDateStr(existing.dueDate, today);
          if (datesOverlap(existing.startDate, existingEnd, data.startDate, data.dueDate)) {
            throw new AppError(
              409,
              `Dates overlap with an existing booking (${existing.startDate} to ${existingEnd}).`
            );
          }
        }

        const ownPending = await BorrowRequest.find({
          resourceId: resource._id,
          borrowerId: req.user._id,
          status: 'PENDING',
        }).session(session);

        for (const pending of ownPending) {
          if (datesOverlap(pending.startDate, pending.dueDate, data.startDate, data.dueDate)) {
            throw new AppError(
              409,
              `You already have a pending request for overlapping dates (${pending.startDate} to ${pending.dueDate}).`
            );
          }
        }

        const [doc] = await BorrowRequest.create(
          [
            {
              resourceId: resource._id,
              ownerId: resource.ownerId,
              borrowerId: req.user._id,
              startDate: data.startDate,
              dueDate: data.dueDate,
              message: data.message,
              status: 'PENDING',
            },
          ],
          { session }
        );

        await RequestEvent.create(
          [
            {
              requestId: doc._id,
              actorId: req.user._id,
              status: 'PENDING',
              note: data.message || 'Borrow request submitted',
            },
          ],
          { session }
        );

        createdRequest = doc;
      });
    } finally {
      await session.endSession();
    }

    res.status(201).json({ request: createdRequest });
  })
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const requests = await BorrowRequest.find({
      $or: [{ borrowerId: req.user._id }, { ownerId: req.user._id }],
    })
      .sort({ createdAt: -1 })
      .populate({
        path: 'resourceId',
        select: 'title category pickupLocation maxDays ownerId state estimatedValue',
        populate: { path: 'ownerId', select: 'name community location email' },
      })
      .populate('ownerId', 'name community location email')
      .populate('borrowerId', 'name community location email')
      .lean();

    const formatted = requests.map((r) => {
      const isApprovedLoan = ['APPROVED', 'RETURN_PENDING'].includes(r.status);
      const isSelfBorrower = String(r.borrowerId?._id) === String(req.user._id);
      const owner = r.ownerId || r.resourceId?.ownerId;

      return {
        ...r,
        borrower: r.borrowerId
          ? {
              _id: r.borrowerId._id,
              name: r.borrowerId.name,
              community: r.borrowerId.community,
              location: r.borrowerId.location,
              ...(isSelfBorrower || isApprovedLoan ? { email: r.borrowerId.email } : {}),
            }
          : null,
        owner: owner
          ? {
              _id: owner._id,
              name: owner.name,
              community: owner.community,
              location: owner.location,
              ...(String(owner._id) === String(req.user._id) || isApprovedLoan
                ? { email: owner.email }
                : {}),
            }
          : null,
      };
    });

    res.json({ requests: formatted });
  })
);

router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const request = await BorrowRequest.findById(req.params.id)
      .populate({
        path: 'resourceId',
        select: 'title category pickupLocation maxDays ownerId state',
        populate: { path: 'ownerId', select: 'name community location email' },
      })
      .populate('ownerId', 'name community location email')
      .populate('borrowerId', 'name community location email')
      .lean();

    if (!request) {
      throw new AppError(404, 'Borrow request not found.');
    }

    const ownerId = request.ownerId?._id || request.resourceId?.ownerId?._id;
    const isOwner = ownerId && String(ownerId) === String(req.user._id);
    const isBorrower = String(request.borrowerId?._id) === String(req.user._id);

    if (!isOwner && !isBorrower) {
      throw new AppError(403, 'You do not have access to this request.');
    }

    const [events, ratings] = await Promise.all([
      RequestEvent.find({ requestId: request._id })
        .sort({ createdAt: 1 })
        .populate('actorId', 'name')
        .lean(),
      Rating.find({ requestId: request._id }).lean(),
    ]);

    res.json({ request, events, ratings });
  })
);

router.patch(
  '/:id/approve',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { note } = noteSchema.parse(req.body || {});
    const today = getTodayLocal();
    const session = await mongoose.startSession();
    let updatedRequest;

    try {
      await session.withTransaction(async () => {
        const request = await BorrowRequest.findById(req.params.id).session(session);
        if (!request) {
          throw new AppError(404, 'Borrow request not found.');
        }

        const resource = await Resource.findOneAndUpdate(
          { _id: request.resourceId, state: { $ne: 'DELETED' } },
          { $inc: { bookingVersion: 1 } },
          { new: true, session }
        );

        if (!resource) {
          throw new AppError(404, 'Resource not found.');
        }
        if (String(resource.ownerId) !== String(req.user._id)) {
          throw new AppError(403, 'Only the item owner can approve this request.');
        }
        if (request.status !== 'PENDING') {
          throw new AppError(409, `Cannot approve a request with status ${request.status}.`);
        }
        if (resource.state !== 'ACTIVE') {
          throw new AppError(400, 'Cannot approve requests while the listing is paused.');
        }

        const blockingRequests = await BorrowRequest.find({
          _id: { $ne: request._id },
          resourceId: resource._id,
          status: { $in: ['APPROVED', 'RETURN_PENDING'] },
        }).session(session);

        for (const existing of blockingRequests) {
          const existingEnd = maxDateStr(existing.dueDate, today);
          if (datesOverlap(existing.startDate, existingEnd, request.startDate, request.dueDate)) {
            throw new AppError(
              409,
              `Cannot approve: overlaps with an existing approved booking (${existing.startDate} to ${existingEnd}).`
            );
          }
        }

        const now = new Date();
        const approvedDoc = await BorrowRequest.findOneAndUpdate(
          { _id: request._id, status: 'PENDING' },
          { $set: { status: 'APPROVED', decisionNote: note, decidedAt: now } },
          { new: true, session }
        );
        if (!approvedDoc) {
          throw new AppError(409, 'This request has already been decided.');
        }

        await RequestEvent.create(
          [
            {
              requestId: approvedDoc._id,
              actorId: req.user._id,
              status: 'APPROVED',
              note: note || 'Request approved by owner',
            },
          ],
          { session }
        );

        // Auto-reject overlapping pending requests
        const otherPending = await BorrowRequest.find({
          _id: { $ne: approvedDoc._id },
          resourceId: resource._id,
          status: 'PENDING',
        }).session(session);

        for (const other of otherPending) {
          if (datesOverlap(other.startDate, other.dueDate, approvedDoc.startDate, approvedDoc.dueDate)) {
            other.status = 'REJECTED';
            other.decisionNote = 'Automatically declined because overlapping dates were approved for another borrower.';
            other.decidedAt = now;
            await other.save({ session });

            await RequestEvent.create(
              [
                {
                  requestId: other._id,
                  actorId: req.user._id,
                  status: 'REJECTED',
                  note: other.decisionNote,
                },
              ],
              { session }
            );
          }
        }

        updatedRequest = approvedDoc;
      });
    } finally {
      await session.endSession();
    }

    res.json({ request: updatedRequest });
  })
);

router.patch(
  '/:id/reject',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { note } = noteSchema.parse(req.body || {});
    const session = await mongoose.startSession();
    let updatedRequest;

    try {
      await session.withTransaction(async () => {
        const request = await BorrowRequest.findById(req.params.id).session(session);
        if (!request) {
          throw new AppError(404, 'Borrow request not found.');
        }

        const resource = await Resource.findById(request.resourceId).session(session);
        if (!resource || String(resource.ownerId) !== String(req.user._id)) {
          throw new AppError(403, 'Only the item owner can reject this request.');
        }

        if (request.status !== 'PENDING') {
          throw new AppError(409, `Cannot reject a request with status ${request.status}.`);
        }

        const now = new Date();
        const rejectedDoc = await BorrowRequest.findOneAndUpdate(
          { _id: request._id, status: 'PENDING' },
          { $set: { status: 'REJECTED', decisionNote: note, decidedAt: now } },
          { new: true, session }
        );
        if (!rejectedDoc) {
          throw new AppError(409, 'This request has already been decided.');
        }

        await RequestEvent.create(
          [
            {
              requestId: rejectedDoc._id,
              actorId: req.user._id,
              status: 'REJECTED',
              note: note || 'Request declined by owner',
            },
          ],
          { session }
        );

        updatedRequest = rejectedDoc;
      });
    } finally {
      await session.endSession();
    }

    res.json({ request: updatedRequest });
  })
);

router.patch(
  '/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { note } = noteSchema.parse(req.body || {});
    const today = getTodayLocal();
    const request = await BorrowRequest.findById(req.params.id);
    if (!request) {
      throw new AppError(404, 'Borrow request not found.');
    }

    if (String(request.borrowerId) !== String(req.user._id)) {
      throw new AppError(403, 'Only the borrower can cancel this request.');
    }

    if (request.status === 'PENDING') {
      // Allowed anytime while pending
    } else if (request.status === 'APPROVED') {
      if (today >= request.startDate) {
        throw new AppError(400, 'Approved loans cannot be cancelled on or after the start date.');
      }
    } else {
      throw new AppError(400, `Cannot cancel a request with status ${request.status}.`);
    }

    request.status = 'CANCELLED';
    await request.save();

    await RequestEvent.create({
      requestId: request._id,
      actorId: req.user._id,
      status: 'CANCELLED',
      note: note || 'Cancelled by borrower',
    });

    res.json({ request });
  })
);

router.patch(
  '/:id/mark-returned',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { note } = noteSchema.parse(req.body || {});
    const today = getTodayLocal();
    const request = await BorrowRequest.findById(req.params.id);
    if (!request) {
      throw new AppError(404, 'Borrow request not found.');
    }

    if (String(request.borrowerId) !== String(req.user._id)) {
      throw new AppError(403, 'Only the borrower can mark this item as returned.');
    }

    if (request.status !== 'APPROVED') {
      throw new AppError(400, `Cannot mark returned from status ${request.status}.`);
    }

    if (today < request.startDate) {
      throw new AppError(400, 'Cannot mark an item returned before the loan start date.');
    }

    request.status = 'RETURN_PENDING';
    request.returnMarkedAt = new Date();
    await request.save();

    await RequestEvent.create({
      requestId: request._id,
      actorId: req.user._id,
      status: 'RETURN_PENDING',
      note: note || 'Borrower marked item as returned',
    });

    res.json({ request });
  })
);

router.patch(
  '/:id/confirm-return',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { note } = noteSchema.parse(req.body || {});
    const today = getTodayLocal();
    const request = await BorrowRequest.findById(req.params.id);
    if (!request) {
      throw new AppError(404, 'Borrow request not found.');
    }

    const resource = await Resource.findById(request.resourceId);
    if (!resource || String(resource.ownerId) !== String(req.user._id)) {
      throw new AppError(403, 'Only the item owner can confirm the return.');
    }

    if (request.status === 'RETURN_PENDING') {
      // Allowed
    } else if (request.status === 'APPROVED') {
      if (today < request.startDate) {
        throw new AppError(400, 'Cannot confirm return before the loan start date.');
      }
    } else {
      throw new AppError(400, `Cannot confirm return from status ${request.status}.`);
    }

    request.status = 'RETURNED';
    request.returnedAt = new Date();
    await request.save();

    await RequestEvent.create({
      requestId: request._id,
      actorId: req.user._id,
      status: 'RETURNED',
      note: note || 'Return confirmed by owner',
    });

    res.json({ request });
  })
);

router.post(
  '/:id/rating',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = ratingSchema.parse(req.body);
    const request = await BorrowRequest.findById(req.params.id);
    if (!request) {
      throw new AppError(404, 'Borrow request not found.');
    }

    if (request.status !== 'RETURNED') {
      throw new AppError(400, 'You can only rate after the item has been returned.');
    }

    const resource = await Resource.findById(request.resourceId).lean();
    if (!resource) {
      throw new AppError(404, 'Resource not found.');
    }

    const isBorrower = String(request.borrowerId) === String(req.user._id);
    const isOwner = String(resource.ownerId) === String(req.user._id);

    if (!isBorrower && !isOwner) {
      throw new AppError(403, 'Only the borrower or owner can rate this exchange.');
    }

    const rateeId = isBorrower ? resource.ownerId : request.borrowerId;

    const existing = await Rating.findOne({
      requestId: request._id,
      raterId: req.user._id,
    }).lean();

    if (existing) {
      throw new AppError(409, 'You have already rated this exchange.');
    }

    const rating = await Rating.create({
      requestId: request._id,
      raterId: req.user._id,
      rateeId,
      score: data.score,
      comment: data.comment,
    });

    res.status(201).json({ rating });
  })
);

export default router;
