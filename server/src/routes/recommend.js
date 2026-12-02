import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/errors.js';
import { loadProfile } from './shared.js';
import { getCodeforcesProblemset } from '../services/codeforces.js';
import { recommend } from '../services/recommender.js';
import { listAnalyses } from '../services/store.js';

const router = Router();

const Query = z.object({
  platform: z.enum(['codeforces', 'leetcode']),
  handle: z.string().trim().min(1).max(64).regex(/^[\w.-]+$/, 'Invalid handle'),
  count: z.coerce.number().int().min(1).max(30).default(10),
  tag: z.string().max(40).optional(),
});

/**
 * GET /api/recommendations?platform=codeforces&handle=tourist&count=10&tag=dp
 * Targeted problem suggestions based on weak tags + AI-detected mistakes.
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { platform, handle, count, tag } = Query.parse(req.query);
    const [profile, problemset, analyses] = await Promise.all([
      loadProfile(platform, handle),
      platform === 'codeforces' ? getCodeforcesProblemset() : Promise.resolve(null),
      listAnalyses({ userId: handle.toLowerCase() }),
    ]);
    res.json(recommend({ profile, problemset, analyses, count, focusTag: tag }));
  })
);

export default router;
