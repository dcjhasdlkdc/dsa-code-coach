import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import analyzeRouter from './routes/analyze.js';
import profileRouter from './routes/profile.js';
import recommendRouter from './routes/recommend.js';
import historyRouter from './routes/history.js';
import submissionsRouter from './routes/submissions.js';
import { errorHandler, notFound } from './middleware/errors.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
  app.use(express.json({ limit: '200kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', provider: process.env.LLM_PROVIDER || 'mock' });
  });

  // LLM calls cost money -> rate limit the analysis endpoint per IP
  const analyzeLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: Number(process.env.ANALYZE_RATE_LIMIT) || 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many analysis requests, please wait a minute.' },
  });

  app.use('/api/analyze', analyzeLimiter, analyzeRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/recommendations', recommendRouter);
  app.use('/api/history', historyRouter);
  app.use('/api/submissions', submissionsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
