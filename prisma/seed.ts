import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME ?? 'admintawakkaltech';
  const password = process.env.ADMIN_PASSWORD ?? 'tawakkaltech1';

  const existingUser = await prisma.user.findUnique({ where: { username } });
  if (!existingUser) {
    const hashed = await bcrypt.hash(password, 12);
    await prisma.user.create({
      data: {
        username,
        password: hashed,
        email: 'admin@tawakkaltech.com',
        role: 'admin',
        displayName: 'Admin',
      },
    });
    console.log(`Admin user "${username}" created`);
  } else {
    console.log(`Admin user "${username}" already exists — skipped`);
  }

  const settings = await prisma.companySettings.findUnique({ where: { id: 'default' } });
  if (!settings) {
    await prisma.companySettings.create({
      data: {
        id: 'default',
        companyName: 'Tawakkal Tech',
        currency: 'PKR',
        taxRate: 0,
      },
    });
  }

  const cashExists = await prisma.account.findFirst({ where: { type: 'cash' } });
  if (!cashExists) {
    await prisma.account.createMany({
      data: [
        { name: 'Cash Account', type: 'cash', balance: 0 },
        { name: 'Bank Account', type: 'bank', balance: 0 },
      ],
    });
  }

  const categories = ['Electronics', 'Office Supplies', 'Furniture', 'General'];
  for (const name of categories) {
    const exists = await prisma.category.findUnique({ where: { name } });
    if (!exists) {
      await prisma.category.create({ data: { name } });
    }
  }

  const defaultLedgerAccounts = [
    { code: '1000', name: 'Cash', type: 'asset', balance: 0 },
    { code: '1010', name: 'Bank', type: 'asset', balance: 0 },
    { code: '1200', name: 'Accounts Receivable', type: 'asset', balance: 0 },
    { code: '1300', name: 'Inventory', type: 'asset', balance: 0 },
    { code: '2000', name: 'Accounts Payable', type: 'liability', balance: 0 },
    { code: '3000', name: 'Owner Equity', type: 'equity', balance: 0 },
    { code: '4000', name: 'Sales Revenue', type: 'revenue', balance: 0 },
    { code: '5000', name: 'Cost of Goods Sold', type: 'expense', balance: 0 },
    { code: '5100', name: 'Operating Expenses', type: 'expense', balance: 0 },
  ];

  for (const account of defaultLedgerAccounts) {
    const exists = await prisma.ledgerAccount.findUnique({ where: { code: account.code } });
    if (!exists) {
      await prisma.ledgerAccount.create({ data: account });
    }
  }

  console.log('Database seeded successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
