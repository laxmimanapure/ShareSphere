import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import resourceRoutes from './routes/resources.js';
import requestRoutes from './routes/requests.js';
import statsRoutes from './routes/stats.js';
import aiRoutes from './routes/ai.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'sharesphere-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/resources', resourceRoutes);
  app.use('/api/requests', requestRoutes);
  app.use('/api', statsRoutes);
  app.use('/api/ai', aiRoutes);

  app.use('/api/{*splat}', (_req, res) => {
    res.status(404).json({ error: { message: 'API endpoint not found.' } });
  });

  app.use(errorHandler);

  return app;
}
