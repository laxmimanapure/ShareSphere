import mongoose from 'mongoose';

const ratingSchema = new mongoose.Schema(
  {
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'BorrowRequest', required: true },
    raterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rateeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    score: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

ratingSchema.index({ requestId: 1, raterId: 1 }, { unique: true });

export const Rating = mongoose.model('Rating', ratingSchema);
