import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);
  const hash = (pwd) => bcrypt.hashSync(pwd, saltRounds);

  // Create users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Administrator Default User',
      email: 'admin@example.com',
      passwordHash: hash('Admin@1234'),
      address: 'Admin Address, Pune, MH, India',
      role: 'ADMIN'
    }
  });

  const owner = await prisma.user.upsert({
    where: { email: 'owner@example.com' },
    update: {},
    create: {
      name: 'Default Store Owner Account',
      email: 'owner@example.com',
      passwordHash: hash('Owner@1234'),
      address: 'Owner Address, Pune, MH, India',
      role: 'OWNER'
    }
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      name: 'Sample Normal User Account',
      email: 'user@example.com',
      passwordHash: hash('User@1234'),
      address: 'User Address, Pune, MH, India',
      role: 'USER'
    }
  });

  // Create stores
  const store1 = await prisma.store.upsert({
    where: { email: 'mart1@shops.com' },
    update: {},
    create: {
      name: 'City SuperMart Pune',
      email: 'mart1@shops.com',
      address: 'MG Road, Pune, MH',
      owner: { connect: { id: owner.id } },
    }
  });

  const store2 = await prisma.store.upsert({
    where: { email: 'mart2@shops.com' },
    update: {},
    create: {
      name: 'Green Grocers',
      email: 'mart2@shops.com',
      address: 'Shivajinagar, Pune, MH',
    }
  });

  // Seed some ratings
  await prisma.rating.upsert({
    where: { userId_storeId: { userId: user.id, storeId: store1.id } },
    update: { value: 4 },
    create: { userId: user.id, storeId: store1.id, value: 4 }
  });

  await prisma.rating.upsert({
    where: { userId_storeId: { userId: user.id, storeId: store2.id } },
    update: { value: 5 },
    create: { userId: user.id, storeId: store2.id, value: 5 }
  });

  console.log('Seeded: admin, owner, user, stores, ratings');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
