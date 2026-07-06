import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';
import { updateAccountBalance } from '../services/helpers.js';

const router = Router();
router.use(authMiddleware);

const EXPENSE_CATEGORIES = [
  'Bills',
  'Office Expenses',
  'Salary',
  'Rent',
  'Utilities',
  'Fuel',
  'Miscellaneous',
];

function parsePagination(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const search = String(query.search || '').trim();
  const sortOrder = String(query.sortOrder || 'desc') === 'asc' ? 'asc' : 'desc';
  return { page, limit, search, sortOrder, skip: (page - 1) * limit };
}

router.get('/categories', (_req, res) => {
  res.json(EXPENSE_CATEGORIES);
});

router.get('/', async (req, res) => {
  try {
    const { page, limit, search, sortOrder, skip } = parsePagination(req.query);
    const category = req.query.category ? String(req.query.category) : undefined;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { description: { contains: search } },
        { billNumber: { contains: search } },
        { category: { contains: search } },
      ];
    }
    if (category) where.category = category;

    const [items, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        orderBy: { date: sortOrder },
        skip,
        take: limit,
      }),
      prisma.expense.count({ where }),
    ]);

    res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch expenses', 500);
  }
});

router.post('/', async (req, res) => {
  try {
    const { category, amount, description, billNumber, date } = req.body;
    if (!category || !amount) {
      res.status(400).json({ message: 'Category and amount are required' });
      return;
    }

    const expense = await prisma.expense.create({
      data: {
        category,
        amount: Number(amount),
        description: description || null,
        billNumber: billNumber || null,
        date: date ? new Date(date) : new Date(),
      },
    });

    await updateAccountBalance('cash', Number(amount), 'subtract');
    res.status(201).json(expense);
  } catch (err) {
    handleRouteError(res, err, 'Failed to create expense', 400);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const existing = await prisma.expense.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Expense not found' });
      return;
    }

    const { category, amount, description, billNumber, date } = req.body;
    const newAmount = amount !== undefined ? Number(amount) : existing.amount;

    const expense = await prisma.expense.update({
      where: { id: req.params.id },
      data: {
        ...(category !== undefined && { category }),
        ...(amount !== undefined && { amount: newAmount }),
        ...(description !== undefined && { description }),
        ...(billNumber !== undefined && { billNumber }),
        ...(date !== undefined && { date: new Date(date) }),
      },
    });

    if (amount !== undefined && newAmount !== existing.amount) {
      await updateAccountBalance('cash', existing.amount, 'add');
      await updateAccountBalance('cash', newAmount, 'subtract');
    }

    res.json(expense);
  } catch (err) {
    handleRouteError(res, err, 'Failed to update expense', 400);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const existing = await prisma.expense.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ message: 'Expense not found' });
      return;
    }
    await prisma.expense.delete({ where: { id: req.params.id } });
    await updateAccountBalance('cash', existing.amount, 'add');
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Failed to delete expense', 400);
  }
});

export default router;
