import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/', async (_req, res) => {
  try {
    let settings = await prisma.companySettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await prisma.companySettings.create({
        data: { id: 'default', companyName: 'Tawakkal Tech', currency: 'PKR' },
      });
    }
    const accounts = await prisma.account.findMany();
    const categories = await prisma.category.findMany();
    res.json({ settings, accounts, categories });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch settings', 500);
  }
});

router.put('/company', async (req, res) => {
  try {
    const { companyName, logo, currency, taxRate, address, phone, email } = req.body;
    const settings = await prisma.companySettings.upsert({
      where: { id: 'default' },
      update: {
        ...(companyName !== undefined && { companyName }),
        ...(logo !== undefined && { logo }),
        ...(currency !== undefined && { currency }),
        ...(taxRate !== undefined && { taxRate: Number(taxRate) }),
        ...(address !== undefined && { address }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
      },
      create: {
        id: 'default',
        companyName: companyName || 'Tawakkal Tech',
        currency: currency || 'PKR',
        taxRate: Number(taxRate) || 0,
      },
    });
    res.json(settings);
  } catch (err) {
    handleRouteError(res, err, 'Failed to update settings', 400);
  }
});

router.put('/accounts/:id', async (req, res) => {
  try {
    const { balance, name } = req.body;
    const account = await prisma.account.update({
      where: { id: req.params.id },
      data: {
        ...(balance !== undefined && { balance: Number(balance) }),
        ...(name !== undefined && { name }),
      },
    });
    res.json(account);
  } catch (err) {
    handleRouteError(res, err, 'Failed to update account', 400);
  }
});

router.get('/backup', async (_req, res) => {
  try {
    const [users, settings, products, customers, suppliers, sales, purchases, expenses, accounts, notifications, categories] =
      await Promise.all([
        prisma.user.findMany({ select: { id: true, username: true, email: true, role: true, displayName: true } }),
        prisma.companySettings.findMany(),
        prisma.product.findMany(),
        prisma.customer.findMany(),
        prisma.supplier.findMany(),
        prisma.sale.findMany({ include: { items: true } }),
        prisma.purchase.findMany({ include: { items: true } }),
        prisma.expense.findMany(),
        prisma.account.findMany(),
        prisma.notification.findMany(),
        prisma.category.findMany(),
      ]);

    res.json({
      exportedAt: new Date().toISOString(),
      data: { users, settings, products, customers, suppliers, sales, purchases, expenses, accounts, notifications, categories },
    });
  } catch (err) {
    handleRouteError(res, err, 'Failed to create backup', 500);
  }
});

export default router;
