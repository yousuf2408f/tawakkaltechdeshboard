import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';
import {
  checkLowStockNotifications,
  generateInvoiceNumber,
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
            { customer: { name: { contains: search } } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: { customer: true, items: { include: { product: true } } },
        orderBy: { date: sortOrder },
        skip,
        take: limit,
      }),
      prisma.sale.count({ where }),
    ]);

    res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch sales', 500);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const sale = await prisma.sale.findUnique({
      where: { id: req.params.id },
      include: { customer: true, items: { include: { product: true } } },
    });
    if (!sale) {
      res.status(404).json({ message: 'Sale not found' });
      return;
    }
    res.json(sale);
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch sale', 500);
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      customerId,
      date,
      items,
      discount = 0,
      tax = 0,
      paymentMethod,
      paidAmount,
      notes,
      invoiceNumber,
    } = req.body;

    if (!items?.length) {
      res.status(400).json({ message: 'At least one product is required' });
      return;
    }

    const invNumber = invoiceNumber || generateInvoiceNumber('INV');

    const sale = await prisma.$transaction(async (tx) => {
      let subtotal = 0;

      for (const item of items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) throw new Error(`Product not found: ${item.productId}`);
        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for ${product.name}`);
        }
        const lineTotal =
          item.quantity * item.sellingPrice - (item.discount || 0) + (item.tax || 0);
        subtotal += lineTotal;
      }

      const total = subtotal - Number(discount) + Number(tax);
      const paid = paidAmount !== undefined ? Number(paidAmount) : total;

      const created = await tx.sale.create({
        data: {
          invoiceNumber: invNumber,
          customerId: customerId || null,
          date: date ? new Date(date) : new Date(),
          subtotal,
          discount: Number(discount),
          tax: Number(tax),
          total,
          paymentMethod: paymentMethod || 'cash',
          paidAmount: paid,
          notes: notes || null,
          items: {
            create: items.map((item: {
              productId: string;
              quantity: number;
              sellingPrice: number;
              discount?: number;
              tax?: number;
            }) => ({
              productId: item.productId,
              quantity: Number(item.quantity),
              sellingPrice: Number(item.sellingPrice),
              discount: Number(item.discount || 0),
              tax: Number(item.tax || 0),
              total:
                Number(item.quantity) * Number(item.sellingPrice) -
                Number(item.discount || 0) +
                Number(item.tax || 0),
            })),
          },
        },
        include: { customer: true, items: { include: { product: true } } },
      });

      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: Number(item.quantity) } },
        });
      }

      return created;
    });

    const accountType = paymentMethod === 'bank' ? 'bank' : 'cash';
    await updateAccountBalance(accountType, sale.paidAmount, 'add');

    if (sale.paidAmount < sale.total) {
      await prisma.notification.create({
        data: {
          type: 'receivable',
          title: 'Pending Receivable',
          message: `Invoice ${sale.invoiceNumber} has outstanding balance of ${sale.total - sale.paidAmount}`,
        },
      });
    }

    await checkLowStockNotifications();
    res.status(201).json(sale);
  } catch (err) {
    handleRouteError(res, err, 'Something went wrong', 400);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const existing = await prisma.sale.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });
    if (!existing) {
      res.status(404).json({ message: 'Sale not found' });
      return;
    }

    const {
      customerId,
      date,
      items,
      discount,
      tax,
      paymentMethod,
      paidAmount,
      notes,
    } = req.body;

    const sale = await prisma.$transaction(async (tx) => {
      for (const item of existing.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      await tx.saleItem.deleteMany({ where: { saleId: existing.id } });

      let subtotal = 0;
      if (items?.length) {
        for (const item of items) {
          const product = await tx.product.findUnique({ where: { id: item.productId } });
          if (!product) throw new Error(`Product not found`);
          if (product.stock < item.quantity) {
            throw new Error(`Insufficient stock for ${product.name}`);
          }
          subtotal +=
            item.quantity * item.sellingPrice - (item.discount || 0) + (item.tax || 0);
        }
      }

      const disc = discount !== undefined ? Number(discount) : existing.discount;
      const taxAmt = tax !== undefined ? Number(tax) : existing.tax;
      const total = subtotal - disc + taxAmt;
      const paid = paidAmount !== undefined ? Number(paidAmount) : existing.paidAmount;

      const updated = await tx.sale.update({
        where: { id: existing.id },
        data: {
          customerId: customerId !== undefined ? customerId || null : existing.customerId,
          date: date ? new Date(date) : existing.date,
          subtotal,
          discount: disc,
          tax: taxAmt,
          total,
          paymentMethod: paymentMethod || existing.paymentMethod,
          paidAmount: paid,
          notes: notes !== undefined ? notes : existing.notes,
          items: {
            create: (items || []).map((item: {
              productId: string;
              quantity: number;
              sellingPrice: number;
              discount?: number;
              tax?: number;
            }) => ({
              productId: item.productId,
              quantity: Number(item.quantity),
              sellingPrice: Number(item.sellingPrice),
              discount: Number(item.discount || 0),
              tax: Number(item.tax || 0),
              total:
                Number(item.quantity) * Number(item.sellingPrice) -
                Number(item.discount || 0) +
                Number(item.tax || 0),
            })),
          },
        },
        include: { customer: true, items: { include: { product: true } } },
      });

      for (const item of items || []) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: Number(item.quantity) } },
        });
      }

      return updated;
    });

    await checkLowStockNotifications();
    res.json(sale);
  } catch (err) {
    handleRouteError(res, err, 'Something went wrong', 400);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const existing = await prisma.sale.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });
    if (!existing) {
      res.status(404).json({ message: 'Sale not found' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      for (const item of existing.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
      await tx.sale.delete({ where: { id: existing.id } });
    });

    const accountType = existing.paymentMethod === 'bank' ? 'bank' : 'cash';
    await updateAccountBalance(accountType, existing.paidAmount, 'subtract');

    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Failed to delete sale', 400);
  }
});

export default router;
