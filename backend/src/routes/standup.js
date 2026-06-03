import { Router } from 'express';
import { getUnifiedActivity } from '../lib/activity.js';
import { generateStandup } from '../services/aiService.js';
import { prisma } from '../lib/prisma.js';
import { requireIntegration, requireOpenAI } from '../middleware/validateTokens.js';

const router = Router();

const VALID_TONES = new Set(['professional', 'casual', 'bullet']);

// POST /api/standup/generate
router.post('/generate', requireOpenAI, requireIntegration, async (req, res, next) => {
  try {
    const {
      tone = 'professional',
      includeToday = true,
      todayPlan = '',
    } = req.body ?? {};

    if (!VALID_TONES.has(tone)) {
      return res.status(400).json({
        error: `Invalid tone "${tone}". Use one of: ${[...VALID_TONES].join(', ')}.`,
      });
    }

    const { activity, activityCount } = await getUnifiedActivity();

    if (activityCount === 0) {
      return res.status(422).json({
        error: 'No activity found in the last 24 hours.',
        detail:
          'Nothing was committed, no PRs moved, and no tickets changed. There is nothing to write a standup from.',
      });
    }

    // Pull the last few standups so the model can match the user's voice.
    const previousStandups = await prisma.standup.findMany({
      orderBy: { createdAt: 'desc' },
      take: 3,
      select: { yesterday: true, today: true, blockers: true },
    });

    const standup = await generateStandup({
      activity,
      tone,
      includeToday,
      todayPlan: typeof todayPlan === 'string' ? todayPlan.trim() : '',
      previousStandups,
    });

    const saved = await prisma.standup.create({
      data: {
        yesterday: standup.yesterday,
        today: standup.today,
        blockers: standup.blockers,
        rawActivity: activity,
        tone,
      },
    });

    res.json({
      id: saved.id,
      standup: {
        yesterday: standup.yesterday,
        today: standup.today,
        blockers: standup.blockers,
      },
      raw: standup.raw,
      activityCount,
      generatedAt: saved.createdAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
