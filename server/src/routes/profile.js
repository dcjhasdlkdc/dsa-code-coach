import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/errors.js';
import { loadProfile } from './shared.js';
import { computeWeakness, mistakeTagCounts } from '../services/recommender.js';
import { listAnalyses } from '../services/store.js';

const router = Router();

const Params = z.object({
  platform: z.enum(['codeforces', 'leetcode']),
  handle: z.string().trim().min(1).max(64).regex(/^[\w.-]+$/, 'Invalid handle'),
});

/**
 * GET /api/profile/:platform/:handle
 * Platform stats + per-tag weakness + recent submissions to analyse.
 */
router.get(
  '/:platform/:handle',
  asyncHandler(async (req, res) => {
    const { platform, handle } = Params.parse(req.params);
    const profile = await loadProfile(platform, handle);
    const analyses = await listAnalyses({ userId: handle.toLowerCase() });
    const weakness = computeWeakness(profile, mistakeTagCounts(analyses));

    const { solvedKeys, ...publicProfile } = profile; // don't ship the big array
    res.json({ ...publicProfile, weakness, analysesCount: analyses.length });
  })
);

export default router;
