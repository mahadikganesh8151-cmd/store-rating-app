import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

import authRouter from './routes/auth.js';
import storesRouter from './routes/stores.js';
import adminRouter from './routes/admin.js';
import ownerRouter from './routes/owner.js';

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

app.get('/health', async (req, res) => {
  try {
    const users = await prisma.user.count();
    res.json({ ok: true, users });
  } catch (e) {
    res.status(500).json({ ok: false });
  }
});

app.use('/auth', authRouter);
app.use('/stores', storesRouter);
app.use('/admin', adminRouter);
app.use('/owner', ownerRouter);

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
