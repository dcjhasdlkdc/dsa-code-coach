import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/errors.js';
import { analyzeSubmission } from '../services/analyzer.js';
import { insertAnalysis } from '../services/store.js';

const router = Router();

const AnalyzeSchema = z.object({
  userId: z.string().trim().max(64).optional(), // CF handle / LC username
  platform: z.enum(['codeforces', 'leetcode', 'other']).default('other'),
  problem: z
    .object({
      title: z.string().max(200).optional(),
      url: z.string().url().optional().or(z.literal('')),
      statement: z.string().max(20_000).optional(),
      constraints: z.string().max(2_000).optional(),
      tags: z.array(z.string()).optional(),
      rating: z.number().int().optional(),
    })
    .default({}),
  code: z.string().min(10, 'Code is too short').max(50_000),
  language: z.string().min(1).max(40),
  verdict: z.string().max(40).optional(), // WRONG_ANSWER, TIME_LIMIT_EXCEEDED, ...
});

/**
 * POST /api/analyze
 * Runs static checks + LLM review on a submission and stores the result.
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = AnalyzeSchema.parse(req.body);
    const started = Date.now();
    const result = await analyzeSubmission(input);

    const record = await insertAnalysis({
      userId: input.userId?.toLowerCase() || 'anonymous',
      platform: input.platform,
      problem: input.problem,
      language: input.language,
      verdict: input.verdict || null,
      code: input.code,
      result,
      latencyMs: Date.now() - started,
    });

    res.status(201).json(record);
  })
);

export default router;
