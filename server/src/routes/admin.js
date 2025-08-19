import express from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { verifyJWT, requireRole } from '../middleware/auth.js';
import { emailSchema, nameSchema, addressSchema, passwordSchema } from '../utils/validators.js';

const prisma = new PrismaClient();
const router = express.Router();

router.use(verifyJWT, requireRole(['ADMIN']));

router.get('/dashboard', async (req, res, next) => {
  try {
    const [users, stores, ratings] = await Promise.all([
      prisma.user.count(),
      prisma.store.count(),
      prisma.rating.count()
    ]);
    res.json({ users, stores, ratings });
  } catch (e) { next(e); }
});

router.post('/users', async (req, res, next) => {
  try {
    const { name, email, address, password, role } = req.body;
    nameSchema.parse(name);
    emailSchema.parse(email);
    addressSchema.parse(address);
    passwordSchema.parse(password);
    if (!['ADMIN','USER','OWNER'].includes(role)) throw new Error('Invalid role');
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(400).json({ error: 'Email already exists' });
    const rounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);
    const passwordHash = bcrypt.hashSync(password, rounds);
    const user = await prisma.user.create({ data: { name, email, address, passwordHash, role } });
    res.status(201).json({ id: user.id, name: user.name, email: user.email, address: user.address, role: user.role });
  } catch (e) { next(e); }
});

router.get('/users', async (req, res, next) => {
  try {
    const { name = '', email = '', address = '', role = '', sort = 'name', order = 'asc', page = '1', pageSize = '10' } = req.query;
    const where = {
      AND: [
        name ? { name: { contains: String(name), mode: 'insensitive' } } : {},
        email ? { email: { contains: String(email), mode: 'insensitive' } } : {},
        address ? { address: { contains: String(address), mode: 'insensitive' } } : {},
        role ? { role: String(role).toUpperCase() } : {}
      ]
    };
    const skip = (parseInt(page, 10) - 1) * parseInt(pageSize, 10);
    const take = parseInt(pageSize, 10);
    const [total, items] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where, skip, take,
        orderBy: { [String(sort)]: String(order).toLowerCase() === 'desc' ? 'desc' : 'asc' },
        select: { id: true, name: true, email: true, address: true, role: true }
      })
    ]);
    res.json({ total, items, page: parseInt(page, 10), pageSize: take });
  } catch (e) { next(e); }
});

router.get('/users/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const user = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, address: true, role: true, store: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    let ownerRating = null;
    if (user.role === 'OWNER' && user.store) {
      const agg = await prisma.rating.aggregate({ where: { storeId: user.store.id }, _avg: { value: true }, _count: { value: true } });
      ownerRating = { storeId: user.store.id, avg: agg._avg.value, count: agg._count.value };
    }
    res.json({ ...user, ownerRating });
  } catch (e) { next(e); }
});

router.get('/stores', async (req, res, next) => {
  try {
    const { name = '', email = '', address = '', sort = 'name', order = 'asc', page = '1', pageSize = '10' } = req.query;
    const where = {
      AND: [
        name ? { name: { contains: String(name), mode: 'insensitive' } } : {},
        email ? { email: { contains: String(email), mode: 'insensitive' } } : {},
        address ? { address: { contains: String(address), mode: 'insensitive' } } : {},
      ]
    };
    const skip = (parseInt(page, 10) - 1) * parseInt(pageSize, 10);
    const take = parseInt(pageSize, 10);
    const [total, stores] = await Promise.all([
      prisma.store.count({ where }),
      prisma.store.findMany({ where, skip, take, orderBy: { [String(sort)]: String(order).toLowerCase() === 'desc' ? 'desc' : 'asc' } })
    ]);
    const ids = stores.map(s => s.id);
    const aggregates = await prisma.rating.groupBy({ by: ['storeId'], where: { storeId: { in: ids } }, _avg: { value: true }, _count: { value: true } });
    const aggMap = new Map(aggregates.map(a => [a.storeId, a]));
    const items = stores.map(s => ({
      id: s.id, name: s.name, email: s.email, address: s.address,
      overallAvg: aggMap.get(s.id)?._avg?.value ?? null,
      overallCount: aggMap.get(s.id)?._count?.value ?? 0
    }));
    res.json({ total, items, page: parseInt(page, 10), pageSize: take });
  } catch (e) { next(e); }
});

router.post('/stores', async (req, res, next) => {
  try {
    const { name, email, address, ownerId } = req.body;
    // Basic validations; name length rule is enforced when creating owner/user not store name, but we can still require non-empty
    if (!name || !email || !address) throw new Error('name, email, address are required');
    const data = { name: String(name), email: String(email), address: String(address) };
    if (ownerId) {
      const owner = await prisma.user.findFirst({ where: { id: Number(ownerId), role: 'OWNER' } });
      if (!owner) return res.status(400).json({ error: 'ownerId must refer to a user with role OWNER' });
      data.ownerId = owner.id;
    }
    const store = await prisma.store.create({ data });
    res.status(201).json(store);
  } catch (e) { next(e); }
});

export default router;
