import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';
import { checkLowStockNotifications, generateSku } from '../services/helpers.js';

const router = Router();
router.use(authMiddleware);

function parsePagination(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const search = String(query.search || '').trim();
  const sortBy = String(query.sortBy || 'createdAt');
  const sortOrder = String(query.sortOrder || 'desc') === 'asc' ? 'asc' : 'desc';
  return { page, limit, search, sortBy, sortOrder, skip: (page - 1) * limit };
}

router.get('/', async (req, res) => {
  try {
    const { page, limit, search, sortBy, sortOrder, skip } = parsePagination(req.query);
    const where = search
      ? {
          OR: [
            { name: { contains: search } },
            { sku: { contains: search } },
            { barcode: { contains: search } },
          ],
        }
      : {};

    const category = req.query.category ? String(req.query.category) : undefined;
    const status = req.query.status ? String(req.query.status) : undefined;

    const fullWhere = {
      ...where,
      ...(category ? { categoryId: category } : {}),
      ...(status ? { status } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where: fullWhere,
        include: { category: true, supplier: true },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
      }),
      prisma.product.count({ where: fullWhere }),
    ]);

    res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch products', 500);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { category: true, supplier: true },
    });
    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }
    res.json(product);
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch product', 500);
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, sku, categoryId, purchasePrice, sellingPrice, stock, minStock, supplierId, barcode, status } = req.body;

    if (!name) {
      res.status(400).json({ message: 'Product name is required' });
      return;
    }

    const productSku = sku || (await generateSku());

    const product = await prisma.product.create({
      data: {
        name,
        sku: productSku,
        categoryId: categoryId || null,
        purchasePrice: Number(purchasePrice) || 0,
        sellingPrice: Number(sellingPrice) || 0,
        stock: Number(stock) || 0,
        minStock: Number(minStock) || 5,
        supplierId: supplierId || null,
        barcode: barcode || null,
        status: status || 'active',
      },
      include: { category: true, supplier: true },
    });

    await checkLowStockNotifications();
    res.status(201).json(product);
  } catch (err) {
    handleRouteError(res, err, 'Failed to create product', 400);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, sku, categoryId, purchasePrice, sellingPrice, stock, minStock, supplierId, barcode, status } = req.body;

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(sku !== undefined && { sku }),
        ...(categoryId !== undefined && { categoryId: categoryId || null }),
        ...(purchasePrice !== undefined && { purchasePrice: Number(purchasePrice) }),
        ...(sellingPrice !== undefined && { sellingPrice: Number(sellingPrice) }),
        ...(stock !== undefined && { stock: Number(stock) }),
        ...(minStock !== undefined && { minStock: Number(minStock) }),
        ...(supplierId !== undefined && { supplierId: supplierId || null }),
        ...(barcode !== undefined && { barcode: barcode || null }),
        ...(status !== undefined && { status }),
      },
      include: { category: true, supplier: true },
    });

    await checkLowStockNotifications();
    res.json(product);
  } catch (err) {
    handleRouteError(res, err, 'Failed to update product', 400);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const saleItems = await prisma.saleItem.count({ where: { productId: req.params.id } });
    if (saleItems > 0) {
      res.status(400).json({ message: 'Cannot delete product with existing sales records' });
      return;
    }

    await prisma.purchaseItem.updateMany({
      where: { productId: req.params.id },
      data: { productId: null },
    });

    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Failed to delete product', 400);
  }
});

export default router;
