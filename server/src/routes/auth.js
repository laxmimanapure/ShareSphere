import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { computeTrustScoreForUser } from '../utils/trustScore.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  community: z.string().trim().min(2, 'Community is required').max(100),
  location: z.string().trim().min(2, 'Location is required').max(120),
  bio: z.string().trim().max(400).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

function sanitizeSelfUser(user, trust) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    community: user.community,
    location: user.location,
    bio: user.bio || '',
    createdAt: user.createdAt,
    trust,
  };
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    const existing = await User.findOne({ email: data.email }).lean();
    if (existing) {
      throw new AppError(409, 'An account with this email already exists.', {
        email: 'Email is already registered',
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const created = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      community: data.community,
      location: data.location,
      bio: data.bio,
    });

    const user = await User.findById(created._id).lean();
    const trust = await computeTrustScoreForUser(user._id);
    const token = signToken(user._id);

    res.status(201).json({ token, user: sanitizeSelfUser(user, trust) });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const user = await User.findOne({ email: data.email }).select('+passwordHash').lean();
    if (!user) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const match = await bcrypt.compare(data.password, user.passwordHash);
    if (!match) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const trust = await computeTrustScoreForUser(user._id);
    const token = signToken(user._id);

    res.json({ token, user: sanitizeSelfUser(user, trust) });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const trust = await computeTrustScoreForUser(req.user._id);
    res.json({ user: sanitizeSelfUser(req.user, trust) });
  })
);

export default router;
