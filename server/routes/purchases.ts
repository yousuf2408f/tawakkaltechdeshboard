import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';
import {
  checkLowStockNotifications,
  generateInvoiceNumber,
  generateSku,
  updateAccountBalance,
} from '../services/helpers.js';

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
            { invoiceNumber: { contains: search } },
            { supplier: { name: { contains: search } } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      prisma.purchase.findMany({
        where,
        include: { supplier: true, items: { include: { product: true } } },
        orderBy: { date: sortOrder },
        skip,
        take: limit,
      }),
      prisma.purchase.count({ where }),
    ]);

    res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch purchases', 500);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const purchase = await prisma.purchase.findUnique({
      where: { id: req.params.id },
      include: { supplier: true, items: { include: { product: true } } },
    });
    if (!purchase) {
      res.status(404).json({ message: 'Purchase not found' });
      return;
    }
    res.json(purchase);
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch purchase', 500);
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      supplierId,
      date,
      items,
      paidAmount,
      notes,
      invoiceNumber,
    } = req.body;

    if (!items?.length) {
      res.status(400).json({ message: 'At least one product is required' });
      return;
    }

    const invNumber = invoiceNumber || generateInvoiceNumber('PO');

    const purchase = await prisma.$transaction(async (tx) => {
      let total = 0;

      for (const item of items) {
        const lineTotal = Number(item.quantity) * Number(item.purchasePrice);
        total += lineTotal;
      }

      const paid = paidAmount !== undefined ? Number(paidAmount) : total;

      const created = await tx.purchase.create({
        data: {
          invoiceNumber: invNumber,
          supplierId: supplierId || null,
          date: date ? new Date(date) : new Date(),
          total,
          paidAmount: paid,
          notes: notes || null,
          items: {
            create: items.map((item: {
              productId?: string;
              productName: string;
              quantity: number;
              purchasePrice: number;
              sellingPrice: number;
            }) => ({
              productId: item.productId || null,
              productName: item.productName,
              quantity: Number(item.quantity),
              purchasePrice: Number(item.purchasePrice),
              sellingPrice: Number(item.sellingPrice),
              total: Number(item.quantity) * Number(item.purchasePrice),
            })),
          },
        },
        include: { supplier: true, items: { include: { product: true } } },
      });

      for (const item of items) {
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { increment: Number(item.quantity) },
              purchasePrice: Number(item.purchasePrice),
              sellingPrice: Number(item.sellingPrice),
              ...(supplierId ? { supplierId } : {}),
            },
          });
        } else {
          const sku = await generateSku();
          const product = await tx.product.create({
            data: {
              name: item.productName,
              sku,
              purchasePrice: Number(item.purchasePrice),
              sellingPrice: Number(item.sellingPrice),
              stock: Number(item.quantity),
              supplierId: supplierId || null,
              status: 'active',
            },
          });
          await tx.purchaseItem.updateMany({
            where: {
              purchaseId: created.id,
              productName: item.productName,
            },
            data: { productId: product.id },
          });
        }
      }

      return created;
    });

    await updateAccountBalance('cash', purchase.paidAmount, 'subtract');

    if (purchase.paidAmount < purchase.total) {
      await prisma.notification.create({
        data: {
          type: 'payable',
          title: 'Pending Payable',
          message: `Purchase ${purchase.invoiceNumber} has outstanding payment of ${purchase.total - purchase.paidAmount}`,
        },
      });
    }

    await checkLowStockNotifications();
    res.status(201).json(purchase);
  } catch (err) {
    handleRouteError(res, err, 'Something went wrong', 400);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const existing = await prisma.purchase.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });
    if (!existing) {
      res.status(404).json({ message: 'Purchase not found' });
      return;
    }

    const { supplierId, date, items, paidAmount, notes } = req.body;

    const purchase = await prisma.$transaction(async (tx) => {
      for (const item of existing.items) {
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }

      await tx.purchaseItem.deleteMany({ where: { purchaseId: existing.id } });

      let total = 0;
      if (items?.length) {
        for (const item of items) {
          total += Number(item.quantity) * Number(item.purchasePrice);
        }
      }

      const paid = paidAmount !== undefined ? Number(paidAmount) : existing.paidAmount;

      const updated = await tx.purchase.update({
        where: { id: existing.id },
        data: {
          supplierId: supplierId !== undefined ? supplierId || null : existing.supplierId,
          date: date ? new Date(date) : existing.date,
          total,
          paidAmount: paid,
          notes: notes !== undefined ? notes : existing.notes,
          items: {
            create: (items || []).map((item: {
              productId?: string;
              productName: string;
              quantity: number;
              purchasePrice: number;
              sellingPrice: number;
            }) => ({
              productId: item.productId || null,
              productName: item.productName,
              quantity: Number(item.quantity),
              purchasePrice: Number(item.purchasePrice),
              sellingPrice: Number(item.sellingPrice),
              total: Number(item.quantity) * Number(item.purchasePrice),
            })),
          },
        },
        include: { supplier: true, items: { include: { product: true } } },
      });

      for (const item of items || []) {
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { increment: Number(item.quantity) },
              purchasePrice: Number(item.purchasePrice),
              sellingPrice: Number(item.sellingPrice),
            },
          });
        }
      }

      return updated;
    });

    await checkLowStockNotifications();
    res.json(purchase);
  } catch (err) {
    handleRouteError(res, err, 'Something went wrong', 400);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const existing = await prisma.purchase.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });
    if (!existing) {
      res.status(404).json({ message: 'Purchase not found' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      for (const item of existing.items) {
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }
      await tx.purchase.delete({ where: { id: existing.id } });
    });

    await updateAccountBalance('cash', existing.paidAmount, 'add');
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Failed to delete purchase', 400);
  }
});

export default router;
