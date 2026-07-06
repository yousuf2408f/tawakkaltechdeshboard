import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';
import { checkLowStockNotifications } from '../services/helpers.js';
import accountingRoutes from './accounting.js';
import cashBankRoutes from './cashBank.js';

const router = Router();
router.use(authMiddleware);

function startOfDay(d = new Date()) {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date;
}

function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function monthsAgo(n: number) {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return d;
}

router.get('/stats', async (_req, res) => {
  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const monthStart = startOfMonth(now);

    const [
      todaySales,
      monthlySales,
      monthlyPurchases,
      monthlyExpenses,
      sales,
      purchases,
      expenses,
      receivables,
      payables,
      cashAccount,
      bankAccount,
      inventory,
    ] = await Promise.all([
      prisma.sale.aggregate({
        where: { date: { gte: todayStart } },
        _sum: { total: true },
      }),
      prisma.sale.aggregate({
        where: { date: { gte: monthStart } },
        _sum: { total: true },
      }),
      prisma.purchase.aggregate({
        where: { date: { gte: monthStart } },
        _sum: { total: true },
      }),
      prisma.expense.aggregate({
        where: { date: { gte: monthStart } },
        _sum: { amount: true },
      }),
      prisma.sale.findMany({
        where: { date: { gte: monthsAgo(6) } },
        include: { items: { include: { product: true } } },
      }),
      prisma.purchase.findMany({
        where: { date: { gte: monthsAgo(6) } },
      }),
      prisma.expense.findMany({
        where: { date: { gte: monthsAgo(6) } },
      }),
      prisma.sale.aggregate({ _sum: { total: true, paidAmount: true } }),
      prisma.purchase.aggregate({ _sum: { total: true, paidAmount: true } }),
      prisma.account.findFirst({ where: { type: 'cash' } }),
      prisma.account.findFirst({ where: { type: 'bank' } }),
      prisma.product.findMany({ where: { status: 'active' } }),
    ]);

    const totalSalesRevenue = sales.reduce((s, sale) => s + sale.total, 0);
    const totalCost = sales.reduce(
      (s, sale) =>
        s + sale.items.reduce((is, item) => is + item.product.purchasePrice * item.quantity, 0),
      0,
    );
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const profit = totalSalesRevenue - totalCost - totalExpenses;

    const inventoryValue = inventory.reduce(
      (s, p) => s + p.purchasePrice * p.stock,
      0,
    );

    const monthLabels: string[] = [];
    const salesByMonth: number[] = [];
    const purchasesByMonth: number[] = [];
    const expensesByMonth: number[] = [];
    const profitByMonth: number[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = monthsAgo(i);
      const label = d.toLocaleString('default', { month: 'short' });
      monthLabels.push(label);

      const mStart = startOfMonth(d);
      const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);

      const mSales = sales.filter((s) => s.date >= mStart && s.date <= mEnd);
      const mPurchases = purchases.filter((p) => p.date >= mStart && p.date <= mEnd);
      const mExpenses = expenses.filter((e) => e.date >= mStart && e.date <= mEnd);

      const salesTotal = mSales.reduce((sum, s) => sum + s.total, 0);
      const purchaseTotal = mPurchases.reduce((sum, p) => sum + p.total, 0);
      const expenseTotal = mExpenses.reduce((sum, e) => sum + e.amount, 0);
      const cost = mSales.reduce(
        (sum, sale) =>
          sum + sale.items.reduce((is, item) => is + item.product.purchasePrice * item.quantity, 0),
        0,
      );

      salesByMonth.push(salesTotal);
      purchasesByMonth.push(purchaseTotal);
      expensesByMonth.push(expenseTotal);
      profitByMonth.push(salesTotal - cost - expenseTotal);
    }

    await checkLowStockNotifications();

    res.json({
      todaySales: todaySales._sum.total ?? 0,
      monthlySales: monthlySales._sum.total ?? 0,
      monthlyPurchases: monthlyPurchases._sum.total ?? 0,
      totalExpenses: monthlyExpenses._sum.amount ?? 0,
      totalProfit: profit,
      outstandingReceivables:
        (receivables._sum.total ?? 0) - (receivables._sum.paidAmount ?? 0),
      outstandingPayables:
        (payables._sum.total ?? 0) - (payables._sum.paidAmount ?? 0),
      cashBalance: cashAccount?.balance ?? 0,
      bankBalance: bankAccount?.balance ?? 0,
      inventoryValue,
      charts: {
        labels: monthLabels,
        sales: salesByMonth,
        purchases: purchasesByMonth,
        expenses: expensesByMonth,
        profit: profitByMonth,
      },
    });
  } catch (err) {
    handleRouteError(res, err, 'Failed to load dashboard stats', 500);
  }
});

router.use('/accounting', accountingRoutes);
router.use('/cash-bank', cashBankRoutes);

export default router;
