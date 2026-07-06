import { apiRequest } from './client';

export interface DashboardStats {
  todaySales: number;
  monthlySales: number;
  monthlyPurchases: number;
  totalExpenses: number;
  totalProfit: number;
  outstandingReceivables: number;
  outstandingPayables: number;
  cashBalance: number;
  bankBalance: number;
  inventoryValue: number;
  charts: {
    labels: string[];
    sales: number[];
    purchases: number[];
    expenses: number[];
    profit: number[];
  };
}

export const dashboardApi = {
  getStats: () => apiRequest<DashboardStats>('/dashboard/stats'),
};
