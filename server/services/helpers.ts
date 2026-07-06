import { prisma } from '../lib/prisma.js';

export async function checkLowStockNotifications() {
  const products = await prisma.product.findMany({
    where: { status: 'active' },
  });
  const lowStock = products.filter((p) => p.stock <= p.minStock);

  for (const product of lowStock) {
    const existing = await prisma.notification.findFirst({
      where: {
        type: 'low_stock',
        message: { contains: product.sku },
        read: false,
      },
    });
    if (!existing) {
      await prisma.notification.create({
        data: {
          type: 'low_stock',
          title: 'Low Stock Alert',
          message: `${product.name} (${product.sku}) is low on stock: ${product.stock} remaining`,
        },
      });
    }
  }
}

export async function updateAccountBalance(type: string, amount: number, operation: 'add' | 'subtract') {
  const account = await prisma.account.findFirst({ where: { type } });
  if (!account) return;

  const newBalance = operation === 'add' ? account.balance + amount : account.balance - amount;
  await prisma.account.update({
    where: { id: account.id },
    data: { balance: newBalance },
  });
}

export function generateInvoiceNumber(prefix: string): string {
  const date = new Date();
  const y = date.getFullYear().toString().slice(-2);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export async function generateSku(): Promise<string> {
  const count = await prisma.product.count();
  return `SKU-${String(count + 1).padStart(5, '0')}`;
}
