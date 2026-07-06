import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

function parsePagination(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const search = String(query.search || '').trim();
  const sortOrder = String(query.sortOrder || 'desc') === 'asc' ? 'asc' : 'desc';
  return { page, limit, search, sortOrder, skip: (page - 1) * limit };
}

router.get('/', async (req, res) => {
  try {
    const { page, limit, search, sortOrder, skip } = parsePagination(req.query);
    const where = search
      ? {
          OR: [
            { name: { contains: search } },
            { email: { contains: search } },
            { phone: { contains: search } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        orderBy: { createdAt: sortOrder },
        skip,
        take: limit,
      }),
      prisma.customer.count({ where }),
    ]);

    const enriched = await Promise.all(
      items.map(async (customer) => {
        const sales = await prisma.sale.findMany({
          where: { customerId: customer.id },
          orderBy: { date: 'desc' },
        });
        const outstanding = sales.reduce((s, sale) => s + (sale.total - sale.paidAmount), 0);
        return { ...customer, salesCount: sales.length, outstandingBalance: outstanding, sales };
      }),
    );

    res.json({ items: enriched, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch customers', 500);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: { sales: { include: { items: { include: { product: true } } } } },
    });
    if (!customer) {
      res.status(404).json({ message: 'Customer not found' });
      return;
    }
    const outstandingBalance = customer.sales.reduce(
      (s, sale) => s + (sale.total - sale.paidAmount),
      0,
    );
    res.json({ ...customer, outstandingBalance });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch customer', 500);
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    if (!name) {
      res.status(400).json({ message: 'Customer name is required' });
      return;
    }
    const customer = await prisma.customer.create({
      data: { name, email: email || null, phone: phone || null, address: address || null },
    });
    res.status(201).json(customer);
  } catch (err) {
    handleRouteError(res, err, 'Failed to create customer', 400);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email: email || null }),
        ...(phone !== undefined && { phone: phone || null }),
        ...(address !== undefined && { address: address || null }),
      },
    });
    res.json(customer);
  } catch (err) {
    handleRouteError(res, err, 'Failed to update customer', 400);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const salesCount = await prisma.sale.count({ where: { customerId: req.params.id } });
    if (salesCount > 0) {
      res.status(400).json({ message: 'Cannot delete customer with existing sales' });
      return;
    }
    await prisma.customer.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Failed to delete customer', 400);
  }
});

export default router;
