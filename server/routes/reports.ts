import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const from = req.query.from ? new Date(String(req.query.from)) : new Date(new Date().getFullYear(), 0, 1);
    const to = req.query.to ? new Date(String(req.query.to)) : new Date();

    let data: unknown[] = [];
    let columns: string[] = [];

    switch (type) {
      case 'sales': {
        const sales = await prisma.sale.findMany({
          where: { date: { gte: from, lte: to } },
          include: { customer: true, items: { include: { product: true } } },
          orderBy: { date: 'desc' },
        });
        columns = ['Invoice', 'Date', 'Customer', 'Total', 'Paid', 'Outstanding', 'Payment Method'];
        data = sales.map((s) => ({
          Invoice: s.invoiceNumber,
          Date: s.date.toISOString().split('T')[0],
          Customer: s.customer?.name ?? 'Walk-in',
          Total: s.total,
          Paid: s.paidAmount,
          Outstanding: s.total - s.paidAmount,
          'Payment Method': s.paymentMethod,
        }));
        break;
      }
      case 'purchases': {
        const purchases = await prisma.purchase.findMany({
          where: { date: { gte: from, lte: to } },
          include: { supplier: true },
          orderBy: { date: 'desc' },
        });
        columns = ['Invoice', 'Date', 'Supplier', 'Total', 'Paid', 'Outstanding'];
        data = purchases.map((p) => ({
          Invoice: p.invoiceNumber,
          Date: p.date.toISOString().split('T')[0],
          Supplier: p.supplier?.name ?? 'N/A',
          Total: p.total,
          Paid: p.paidAmount,
          Outstanding: p.total - p.paidAmount,
        }));
        break;
      }
      case 'profit': {
        const sales = await prisma.sale.findMany({
          where: { date: { gte: from, lte: to } },
          include: { items: { include: { product: true } } },
        });
        const expenses = await prisma.expense.findMany({
          where: { date: { gte: from, lte: to } },
        });
        const revenue = sales.reduce((s, sale) => s + sale.total, 0);
        const cost = sales.reduce(
          (s, sale) =>
            s + sale.items.reduce((is, item) => is + item.product.purchasePrice * item.quantity, 0),
          0,
        );
        const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0);
        columns = ['Metric', 'Amount'];
        data = [
          { Metric: 'Revenue', Amount: revenue },
          { Metric: 'Cost of Goods', Amount: cost },
          { Metric: 'Expenses', Amount: expenseTotal },
          { Metric: 'Net Profit', Amount: revenue - cost - expenseTotal },
        ];
        break;
      }
      case 'expenses': {
        const expenses = await prisma.expense.findMany({
          where: { date: { gte: from, lte: to } },
          orderBy: { date: 'desc' },
        });
        columns = ['Date', 'Category', 'Amount', 'Description', 'Bill Number'];
        data = expenses.map((e) => ({
          Date: e.date.toISOString().split('T')[0],
          Category: e.category,
          Amount: e.amount,
          Description: e.description ?? '',
          'Bill Number': e.billNumber ?? '',
        }));
        break;
      }
      case 'inventory': {
        const products = await prisma.product.findMany({
          include: { category: true, supplier: true },
        });
        columns = ['SKU', 'Name', 'Category', 'Stock', 'Purchase Price', 'Selling Price', 'Value', 'Status'];
        data = products.map((p) => ({
          SKU: p.sku,
          Name: p.name,
          Category: p.category?.name ?? '',
          Stock: p.stock,
          'Purchase Price': p.purchasePrice,
          'Selling Price': p.sellingPrice,
          Value: p.purchasePrice * p.stock,
          Status: p.status,
        }));
        break;
      }
      case 'customers': {
        const customers = await prisma.customer.findMany({
          include: { sales: true },
        });
        columns = ['Name', 'Email', 'Phone', 'Total Sales', 'Outstanding'];
        data = customers.map((c) => ({
          Name: c.name,
          Email: c.email ?? '',
          Phone: c.phone ?? '',
          'Total Sales': c.sales.reduce((s, sale) => s + sale.total, 0),
          Outstanding: c.sales.reduce((s, sale) => s + (sale.total - sale.paidAmount), 0),
        }));
        break;
      }
      case 'suppliers': {
        const suppliers = await prisma.supplier.findMany({
          include: { purchases: true },
        });
        columns = ['Name', 'Email', 'Phone', 'Total Purchases', 'Outstanding'];
        data = suppliers.map((s) => ({
          Name: s.name,
          Email: s.email ?? '',
          Phone: s.phone ?? '',
          'Total Purchases': s.purchases.reduce((sum, p) => sum + p.total, 0),
          Outstanding: s.purchases.reduce((sum, p) => sum + (p.total - p.paidAmount), 0),
        }));
        break;
      }
      default:
        res.status(400).json({ message: 'Invalid report type' });
        return;
    }

    res.json({ type, columns, data, from, to });
  } catch (err) {
    handleRouteError(res, err, 'Failed to generate report', 500);
  }
});

export default router;
