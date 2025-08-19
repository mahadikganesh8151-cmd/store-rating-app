import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { emailSchema, nameSchema, addressSchema, passwordSchema } from '../utils/validators.js';
import { verifyJWT } from '../middleware/auth.js';

const prisma = new PrismaClient();
const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, address, password } = req.body;
    nameSchema.parse(name);
    emailSchema.parse(email);
    addressSchema.parse(address);
    passwordSchema.parse(password);

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(400).json({ error: 'Email already registered' });

    const rounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);
    const passwordHash = bcrypt.hashSync(password, rounds);
    const user = await prisma.user.create({
      data: { name, email, address, passwordHash, role: 'USER' },
      select: { id: true, name: true, email: true, address: true, role: true }
    });
    res.status(201).json({ user });
  } catch (e) {
    next(e);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = bcrypt.compareSync(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, role: user.role, email: user.email, name: user.name }, process.env.JWT_SECRET, { expiresIn: '2h' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, address: user.address, role: user.role } });
  } catch (e) {
    next(e);
  }
});

router.post('/change-password', verifyJWT, async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;
    passwordSchema.parse(newPassword);
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const ok = bcrypt.compareSync(oldPassword, user.passwordHash);
    if (!ok) return res.status(400).json({ error: 'Old password incorrect' });

    const rounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);
    const passwordHash = bcrypt.hashSync(newPassword, rounds);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
