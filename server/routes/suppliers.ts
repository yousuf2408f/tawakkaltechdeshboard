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
      prisma.supplier.findMany({
        where,
        orderBy: { createdAt: sortOrder },
        skip,
        take: limit,
      }),
      prisma.supplier.count({ where }),
    ]);

    const enriched = await Promise.all(
      items.map(async (supplier) => {
        const purchases = await prisma.purchase.findMany({
          where: { supplierId: supplier.id },
          orderBy: { date: 'desc' },
        });
        const outstanding = purchases.reduce((s, p) => s + (p.total - p.paidAmount), 0);
        return { ...supplier, purchasesCount: purchases.length, outstandingPayments: outstanding, purchases };
      }),
    );

    res.json({ items: enriched, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch suppliers', 500);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { id: req.params.id },
      include: { purchases: { include: { items: { include: { product: true } } } } },
    });
    if (!supplier) {
      res.status(404).json({ message: 'Supplier not found' });
      return;
    }
    const outstandingPayments = supplier.purchases.reduce(
      (s, p) => s + (p.total - p.paidAmount),
      0,
    );
    res.json({ ...supplier, outstandingPayments });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch supplier', 500);
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    if (!name) {
      res.status(400).json({ message: 'Supplier name is required' });
      return;
    }
    const supplier = await prisma.supplier.create({
      data: { name, email: email || null, phone: phone || null, address: address || null },
    });
    res.status(201).json(supplier);
  } catch (err) {
    handleRouteError(res, err, 'Failed to create supplier', 400);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    const supplier = await prisma.supplier.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email: email || null }),
        ...(phone !== undefined && { phone: phone || null }),
        ...(address !== undefined && { address: address || null }),
      },
    });
    res.json(supplier);
  } catch (err) {
    handleRouteError(res, err, 'Failed to update supplier', 400);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const purchaseCount = await prisma.purchase.count({ where: { supplierId: req.params.id } });
    if (purchaseCount > 0) {
      res.status(400).json({ message: 'Cannot delete supplier with existing purchases' });
      return;
    }
    await prisma.supplier.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Failed to delete supplier', 400);
  }
});

export default router;
