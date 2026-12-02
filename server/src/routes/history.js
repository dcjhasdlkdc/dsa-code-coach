import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, HttpError } from '../middleware/errors.js';
import { listAnalyses, getAnalysis, removeAnalysis } from '../services/store.js';

const router = Router();

/** GET /api/history?userId=handle&limit=20 -> list (code omitted for size) */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { userId, limit } = z
      .object({ userId: z.string().max(64).optional(), limit: z.coerce.number().int().min(1).max(200).default(50) })
      .parse(req.query);
    const items = await listAnalyses({ userId: userId?.toLowerCase(), limit });
    res.json(
      items.map(({ code, result, ...rest }) => ({
        ...rest,
        summary: result.summary,
        issueCount: result.issues.length,
        highSeverity: result.issues.filter((i) => i.severity === 'high').length,
        tags: result.tags,
      }))
    );
  })
);

/** GET /api/history/stats?userId=handle -> mistake breakdown for the dashboard */
router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const userId = z.string().max(64).optional().parse(req.query.userId)?.toLowerCase();
    const items = await listAnalyses({ userId, limit: 1000 });
    const byType = {};
    const byTag = {};
    for (const a of items) {
      for (const i of a.result.issues) byType[i.type] = (byType[i.type] || 0) + 1;
      for (const t of a.result.tags) byTag[t] = (byTag[t] || 0) + 1;
    }
    res.json({ total: items.length, byType, byTag });
  })
);

/** GET /api/history/:id -> full analysis including code */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const item = await getAnalysis(req.params.id);
    if (!item) throw new HttpError(404, 'Analysis not found');
    res.json(item);
  })
);

/** DELETE /api/history/:id */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!(await removeAnalysis(req.params.id))) throw new HttpError(404, 'Analysis not found');
    res.status(204).end();
  })
);

export default router;
