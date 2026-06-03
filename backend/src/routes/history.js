import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// GET /api/history — past standups, newest first.
router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(Number.parseInt(req.query.limit, 10) || 50, 100);
    const standups = await prisma.standup.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        yesterday: true,
        today: true,
        blockers: true,
        tone: true,
        createdAt: true,
      },
    });
    res.json({ standups });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/history/:id — remove a single standup from history.
router.delete('/:id', async (req, res, next) => {
  try {
    await prisma.standup.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Standup not found.' });
    }
    next(err);
  }
});

// DELETE /api/history — clear all history.
router.delete('/', async (req, res, next) => {
  try {
    const { count } = await prisma.standup.deleteMany({});
    res.json({ deleted: count });
  } catch (err) {
    next(err);
  }
});

export default router;
