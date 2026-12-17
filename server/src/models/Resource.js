import mongoose from 'mongoose';

export const CATEGORIES = [
  'Electronics',
  'Books & Study',
  'Tools',
  'Sports',
  'Kitchen',
  'Event & Party',
  'Clothing',
  'Other',
];

export const CONDITIONS = ['Like New', 'Good', 'Fair'];
export const RESOURCE_STATES = ['ACTIVE', 'PAUSED', 'DELETED'];

const resourceSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    condition: { type: String, enum: CONDITIONS, default: 'Good' },
    tags: { type: [String], default: [] },
    imageUrl: { type: String, default: '', trim: true },
    estimatedValue: { type: Number, required: true, min: 0 },
    maxDays: { type: Number, required: true, min: 1, max: 60 },
    pickupLocation: { type: String, required: true, trim: true, maxlength: 120 },
    state: { type: String, enum: RESOURCE_STATES, default: 'ACTIVE', index: true },
    bookingVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

resourceSchema.index({ state: 1, category: 1, createdAt: -1 });

export const Resource = mongoose.model('Resource', resourceSchema);
