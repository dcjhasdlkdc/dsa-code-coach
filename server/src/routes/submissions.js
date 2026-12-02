import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/errors.js';
import { getCodeforcesSource, getLeetCodeSource } from '../services/submissionSource.js';

const router = Router();
const id = z.string().regex(/^\d{1,12}$/, 'Must be numeric');

/** GET /api/submissions/codeforces/:contestId/:submissionId -> { code, url } */
router.get(
  '/codeforces/:contestId/:submissionId',
  asyncHandler(async (req, res) => {
    const contestId = id.parse(req.params.contestId);
    const submissionId = id.parse(req.params.submissionId);
    res.json(await getCodeforcesSource(contestId, submissionId));
  })
);

/** GET /api/submissions/leetcode/:submissionId -> { code, language, verdict, failingTest, ... } */
router.get(
  '/leetcode/:submissionId',
  asyncHandler(async (req, res) => {
    res.json(await getLeetCodeSource(id.parse(req.params.submissionId)));
  })
);

export default router;
