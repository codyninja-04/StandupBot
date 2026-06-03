import { Router } from 'express';
import { getUnifiedActivity } from '../lib/activity.js';
import { requireIntegration } from '../middleware/validateTokens.js';

const router = Router();

// GET /api/activity — raw, unified activity from all connected sources.
router.get('/', requireIntegration, async (req, res, next) => {
  try {
    const { activity, activityCount, errors } = await getUnifiedActivity();
    res.json({ ...activity, activityCount, errors });
  } catch (err) {
    next(err);
  }
});

export default router;
