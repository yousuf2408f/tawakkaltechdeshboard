import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/summary', async (_req, res) => {
  try {
    const [accounts, entries, sales, purchases, expenses] = await Promise.all([
      prisma.ledgerAccount.findMany({ orderBy: { code: 'asc' } }),
      prisma.journalEntry.findMany({
        include: { debitAccount: true, creditAccount: true },
        orderBy: { date: 'desc' },
        take: 10,
      }),
      prisma.sale.aggregate({ _sum: { total: true } }),
      prisma.purchase.aggregate({ _sum: { total: true } }),
      prisma.expense.aggregate({ _sum: { amount: true } }),
    ]);

    const totalRevenue = sales._sum.total ?? 0;
    const totalPurchases = purchases._sum.total ?? 0;
    const totalExpenses = expenses._sum.amount ?? 0;
    const netIncome = totalRevenue - totalPurchases - totalExpenses;

    const byType = accounts.reduce<Record<string, { count: number; balance: number }>>((acc, a) => {
      if (!acc[a.type]) acc[a.type] = { count: 0, balance: 0 };
      acc[a.type].count += 1;
      acc[a.type].balance += a.balance;
      return acc;
    }, {});

    res.json({
      totalRevenue,
      totalPurchases,
      totalExpenses,
      netIncome,
      accountsCount: accounts.length,
      entriesCount: await prisma.journalEntry.count(),
      byType,
      recentEntries: entries,
      accounts,
    });
  } catch (err) {
    handleRouteError(res, err, 'Failed to load accounting summary', 500);
  }
});

router.get('/accounts', async (req, res) => {
  try {
    const type = req.query.type ? String(req.query.type) : undefined;
    const accounts = await prisma.ledgerAccount.findMany({
      where: type ? { type } : undefined,
      orderBy: { code: 'asc' },
    });
    res.json(accounts);
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch ledger accounts', 500);
  }
});

router.post('/accounts', async (req, res) => {
  try {
    const { code, name, type, balance } = req.body;
    if (!code || !name || !type) {
      res.status(400).json({ message: 'Code, name, and type are required' });
      return;
    }
    const account = await prisma.ledgerAccount.create({
      data: { code, name, type, balance: Number(balance) || 0 },
    });
    res.status(201).json(account);
  } catch (err) {
    handleRouteError(res, err, 'Failed to create account. Code may already exist.', 400);
  }
});

router.put('/accounts/:id', async (req, res) => {
  try {
    const { code, name, type, balance } = req.body;
    const account = await prisma.ledgerAccount.update({
      where: { id: req.params.id },
      data: {
        ...(code !== undefined && { code }),
        ...(name !== undefined && { name }),
        ...(type !== undefined && { type }),
        ...(balance !== undefined && { balance: Number(balance) }),
      },
    });
    res.json(account);
  } catch (err) {
    handleRouteError(res, err, 'Failed to update account', 400);
  }
});

router.delete('/accounts/:id', async (req, res) => {
  try {
    const entryCount = await prisma.journalEntry.count({
      where: {
        OR: [{ debitAccountId: req.params.id }, { creditAccountId: req.params.id }],
      },
    });
    if (entryCount > 0) {
      res.status(400).json({ message: 'Cannot delete account with journal entries' });
      return;
    }
    await prisma.ledgerAccount.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Failed to delete account', 400);
  }
});

router.get('/entries', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.journalEntry.findMany({
        include: { debitAccount: true, creditAccount: true },
        orderBy: { date: 'desc' },
        skip,
        take: limit,
      }),
      prisma.journalEntry.count(),
    ]);

    res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch journal entries', 500);
  }
});

router.post('/entries', async (req, res) => {
  try {
    const { date, description, reference, debitAccountId, creditAccountId, amount } = req.body;
    if (!debitAccountId || !creditAccountId || !amount || !description) {
      res.status(400).json({ message: 'All fields are required' });
      return;
    }
    if (debitAccountId === creditAccountId) {
      res.status(400).json({ message: 'Debit and credit accounts must be different' });
      return;
    }

    const entry = await prisma.$transaction(async (tx) => {
      const created = await tx.journalEntry.create({
        data: {
          date: date ? new Date(date) : new Date(),
          description,
          reference: reference || null,
          debitAccountId,
          creditAccountId,
          amount: Number(amount),
        },
        include: { debitAccount: true, creditAccount: true },
      });

      await tx.ledgerAccount.update({
        where: { id: debitAccountId },
        data: { balance: { increment: Number(amount) } },
      });
      await tx.ledgerAccount.update({
        where: { id: creditAccountId },
        data: { balance: { decrement: Number(amount) } },
      });

      return created;
    });

    res.status(201).json(entry);
  } catch (err) {
    handleRouteError(res, err, 'Failed to create journal entry', 400);
  }
});

router.delete('/entries/:id', async (req, res) => {
  try {
    const entry = await prisma.journalEntry.findUnique({ where: { id: req.params.id } });
    if (!entry) {
      res.status(404).json({ message: 'Entry not found' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.ledgerAccount.update({
        where: { id: entry.debitAccountId },
        data: { balance: { decrement: entry.amount } },
      });
      await tx.ledgerAccount.update({
        where: { id: entry.creditAccountId },
        data: { balance: { increment: entry.amount } },
      });
      await tx.journalEntry.delete({ where: { id: entry.id } });
    });

    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Failed to delete entry', 400);
  }
});

export default router;
