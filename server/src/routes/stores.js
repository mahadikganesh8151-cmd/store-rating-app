import express from 'express';
import { PrismaClient } from '@prisma/client';
import { verifyJWT } from '../middleware/auth.js';
import { ratingSchema } from '../utils/validators.js';

const prisma = new PrismaClient();
const router = express.Router();

// List stores with search/sort/pagination + aggregates + myRating
router.get('/', verifyJWT, async (req, res, next) => {
  try {
    const { name = '', address = '', sort = 'name', order = 'asc', page = '1', pageSize = '10' } = req.query;
    const skip = (parseInt(page, 10) - 1) * parseInt(pageSize, 10);
    const take = parseInt(pageSize, 10);

    const where = {
      AND: [
        name ? { name: { contains: String(name), mode: 'insensitive' } } : {},
        address ? { address: { contains: String(address), mode: 'insensitive' } } : {},
      ]
    };

    const [total, stores] = await Promise.all([
      prisma.store.count({ where }),
      prisma.store.findMany({ where, skip, take, orderBy: { [String(sort)]: String(order).toLowerCase() === 'desc' ? 'desc' : 'asc' } })
    ]);

    const storeIds = stores.map(s => s.id);
    const aggregates = await prisma.rating.groupBy({
      by: ['storeId'],
      where: { storeId: { in: storeIds } },
      _avg: { value: true },
      _count: { value: true }
    });

    const myRatings = await prisma.rating.findMany({
      where: { userId: req.user.id, storeId: { in: storeIds } }
    });

    const aggMap = new Map(aggregates.map(a => [a.storeId, a]));
    const myMap = new Map(myRatings.map(r => [r.storeId, r.value]));

    const items = stores.map(s => ({
      id: s.id,
      name: s.name,
      email: s.email,
      address: s.address,
      overallAvg: aggMap.get(s.id)?._avg?.value ?? null,
      overallCount: aggMap.get(s.id)?._count?.value ?? 0,
      myRating: myMap.get(s.id) ?? null
    }));

    res.json({ total, items, page: parseInt(page, 10), pageSize: take });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', verifyJWT, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const store = await prisma.store.findUnique({ where: { id } });
    if (!store) return res.status(404).json({ error: 'Store not found' });
    const agg = await prisma.rating.aggregate({ where: { storeId: id }, _avg: { value: true }, _count: { value: true } });
    const my = await prisma.rating.findUnique({ where: { userId_storeId: { userId: req.user.id, storeId: id } } });
    res.json({
      id: store.id,
      name: store.name,
      email: store.email,
      address: store.address,
      overallAvg: agg._avg.value,
      overallCount: agg._count.value,
      myRating: my?.value ?? null
    });
  } catch (e) {
    next(e);
  }
});

router.post('/:id/ratings', verifyJWT, async (req, res, next) => {
  try {
    const storeId = parseInt(req.params.id, 10);
    const { value } = req.body;
    ratingSchema.parse(Number(value));
    const store = await prisma.store.findUnique({ where: { id: storeId } });
    if (!store) return res.status(404).json({ error: 'Store not found' });

    const r = await prisma.rating.upsert({
      where: { userId_storeId: { userId: req.user.id, storeId } },
      update: { value: Number(value) },
      create: { userId: req.user.id, storeId, value: Number(value) }
    });
    res.status(201).json({ ok: true, rating: r.value });
  } catch (e) {
    next(e);
  }
});

export default router;
