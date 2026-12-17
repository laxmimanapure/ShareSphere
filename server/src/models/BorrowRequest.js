import mongoose from 'mongoose';

export const REQUEST_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
  'RETURN_PENDING',
  'RETURNED',
];

const borrowRequestSchema = new mongoose.Schema(
  {
    resourceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    borrowerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    dueDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    message: { type: String, default: '', trim: true, maxlength: 500 },
    status: { type: String, enum: REQUEST_STATUSES, default: 'PENDING', index: true },
    decisionNote: { type: String, default: '', trim: true, maxlength: 500 },
    decidedAt: { type: Date },
    returnMarkedAt: { type: Date },
    returnedAt: { type: Date },
  },
  { timestamps: true }
);

borrowRequestSchema.index({ resourceId: 1, status: 1 });
borrowRequestSchema.index({ ownerId: 1, status: 1 });
borrowRequestSchema.index({ borrowerId: 1, status: 1 });

export const BorrowRequest = mongoose.model('BorrowRequest', borrowRequestSchema);
