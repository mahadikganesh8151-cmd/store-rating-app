import express from 'express';
import { PrismaClient } from '@prisma/client';
import { verifyJWT, requireRole } from '../middleware/auth.js';

const prisma = new PrismaClient();
const router = express.Router();

router.use(verifyJWT, requireRole(['OWNER']));

router.get('/dashboard', async (req, res, next) => {
  try {
    const store = await prisma.store.findFirst({ where: { ownerId: req.user.id } });
    if (!store) return res.status(404).json({ error: 'No store linked to this owner' });
    const agg = await prisma.rating.aggregate({ where: { storeId: store.id }, _avg: { value: true }, _count: { value: true } });
    const raters = await prisma.rating.findMany({
      where: { storeId: store.id },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { updatedAt: 'desc' }
    });
    res.json({
      store: { id: store.id, name: store.name },
      average: agg._avg.value,
      count: agg._count.value,
      raters: raters.map(r => ({ name: r.user.name, email: r.user.email, value: r.value }))
    });
  } catch (e) { next(e); }
});

export default router;
