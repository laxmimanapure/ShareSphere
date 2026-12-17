import mongoose from 'mongoose';

const requestEventSchema = new mongoose.Schema(
  {
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'BorrowRequest', required: true, index: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, required: true },
    note: { type: String, default: '', trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

export const RequestEvent = mongoose.model('RequestEvent', requestEventSchema);
