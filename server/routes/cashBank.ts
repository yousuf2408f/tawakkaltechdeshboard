import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/summary', async (_req, res) => {
  try {
    const accounts = await prisma.account.findMany({
      include: {
        transactions: { orderBy: { date: 'desc' }, take: 5 },
      },
      orderBy: { type: 'asc' },
    });

    const cashTotal = accounts.filter((a) => a.type === 'cash').reduce((s, a) => s + a.balance, 0);
    const bankTotal = accounts.filter((a) => a.type === 'bank').reduce((s, a) => s + a.balance, 0);

    res.json({
      accounts,
      cashTotal,
      bankTotal,
      grandTotal: cashTotal + bankTotal,
    });
  } catch (err) {
    handleRouteError(res, err, 'Failed to load cash & bank summary', 500);
  }
});

router.get('/accounts', async (_req, res) => {
  try {
    const accounts = await prisma.account.findMany({ orderBy: { name: 'asc' } });
    res.json(accounts);
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch accounts', 500);
  }
});

router.post('/accounts', async (req, res) => {
  try {
    const { name, type, balance } = req.body;
    if (!name || !type) {
      res.status(400).json({ message: 'Name and type are required' });
      return;
    }
    const account = await prisma.account.create({
      data: { name, type, balance: Number(balance) || 0 },
    });
    res.status(201).json(account);
  } catch (err) {
    handleRouteError(res, err, 'Failed to create account', 400);
  }
});

router.put('/accounts/:id', async (req, res) => {
  try {
    const { name } = req.body;
    const account = await prisma.account.update({
      where: { id: req.params.id },
      data: { ...(name !== undefined && { name }) },
    });
    res.json(account);
  } catch (err) {
    handleRouteError(res, err, 'Failed to update account', 400);
  }
});

router.get('/transactions', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;
    const accountId = req.query.accountId ? String(req.query.accountId) : undefined;

    const where = accountId ? { accountId } : {};

    const [items, total] = await Promise.all([
      prisma.cashTransaction.findMany({
        where,
        include: { account: true },
        orderBy: { date: 'desc' },
        skip,
        take: limit,
      }),
      prisma.cashTransaction.count({ where }),
    ]);

    res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch transactions', 500);
  }
});

router.post('/transactions', async (req, res) => {
  try {
    const { accountId, type, amount, description, date, relatedAccountId } = req.body;
    if (!accountId || !type || !amount) {
      res.status(400).json({ message: 'Account, type, and amount are required' });
      return;
    }

    const numAmount = Number(amount);
    if (numAmount <= 0) {
      res.status(400).json({ message: 'Amount must be greater than zero' });
      return;
    }

    const transaction = await prisma.$transaction(async (tx) => {
      if (type === 'transfer' && relatedAccountId) {
        const fromAccount = await tx.account.findUnique({ where: { id: accountId } });
        const toAccount = await tx.account.findUnique({ where: { id: relatedAccountId } });
        if (!fromAccount || !toAccount) throw new Error('Account not found');
        if (fromAccount.balance < numAmount) throw new Error('Insufficient balance');

        await tx.account.update({
          where: { id: accountId },
          data: { balance: { decrement: numAmount } },
        });
        await tx.account.update({
          where: { id: relatedAccountId },
          data: { balance: { increment: numAmount } },
        });

        const outTx = await tx.cashTransaction.create({
          data: {
            accountId,
            type: 'transfer_out',
            amount: numAmount,
            description: description || `Transfer to ${toAccount.name}`,
            relatedAccountId,
            date: date ? new Date(date) : new Date(),
          },
          include: { account: true },
        });

        await tx.cashTransaction.create({
          data: {
            accountId: relatedAccountId,
            type: 'transfer_in',
            amount: numAmount,
            description: description || `Transfer from ${fromAccount.name}`,
            relatedAccountId: accountId,
            date: date ? new Date(date) : new Date(),
          },
        });

        return outTx;
      }

      const isInflow = type === 'deposit';
      const account = await tx.account.findUnique({ where: { id: accountId } });
      if (!account) throw new Error('Account not found');
      if (!isInflow && account.balance < numAmount) throw new Error('Insufficient balance');

      await tx.account.update({
        where: { id: accountId },
        data: { balance: isInflow ? { increment: numAmount } : { decrement: numAmount } },
      });

      return tx.cashTransaction.create({
        data: {
          accountId,
          type,
          amount: numAmount,
          description: description || null,
          date: date ? new Date(date) : new Date(),
        },
        include: { account: true },
      });
    });

    res.status(201).json(transaction);
  } catch (err) {
    handleRouteError(res, err, 'Something went wrong', 400);
  }
});

router.delete('/transactions/:id', async (req, res) => {
  try {
    const tx = await prisma.cashTransaction.findUnique({ where: { id: req.params.id } });
    if (!tx) {
      res.status(404).json({ message: 'Transaction not found' });
      return;
    }

    await prisma.$transaction(async (db) => {
      if (tx.type === 'deposit' || tx.type === 'transfer_in') {
        await db.account.update({
          where: { id: tx.accountId },
          data: { balance: { decrement: tx.amount } },
        });
      } else if (tx.type === 'withdrawal' || tx.type === 'transfer_out') {
        await db.account.update({
          where: { id: tx.accountId },
          data: { balance: { increment: tx.amount } },
        });
      }

      if ((tx.type === 'transfer_out' || tx.type === 'transfer_in') && tx.relatedAccountId) {
        const pairedType = tx.type === 'transfer_out' ? 'transfer_in' : 'transfer_out';
        const paired = await db.cashTransaction.findFirst({
          where: {
            accountId: tx.relatedAccountId,
            type: pairedType,
            relatedAccountId: tx.accountId,
            amount: tx.amount,
          },
        });
        if (paired) {
          if (paired.type === 'transfer_in') {
            await db.account.update({
              where: { id: paired.accountId },
              data: { balance: { decrement: paired.amount } },
            });
          } else {
            await db.account.update({
              where: { id: paired.accountId },
              data: { balance: { increment: paired.amount } },
            });
          }
          await db.cashTransaction.delete({ where: { id: paired.id } });
        }
      }

      await db.cashTransaction.delete({ where: { id: tx.id } });
    });

    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Something went wrong', 400);
  }
});

router.delete('/accounts/:id', async (req, res) => {
  try {
    const txCount = await prisma.cashTransaction.count({ where: { accountId: req.params.id } });
    if (txCount > 0) {
      res.status(400).json({ message: 'Cannot delete account with transactions. Delete transactions first.' });
      return;
    }
    await prisma.account.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Failed to delete account', 400);
  }
});

export default router;
