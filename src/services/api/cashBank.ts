import { apiRequest } from './client';
import type { Account } from './settings';

export interface CashTransaction {
  id: string;
  accountId: string;
  account?: Account;
  type: string;
  amount: number;
  description?: string | null;
  relatedAccountId?: string | null;
  date: string;
}

export interface CashBankSummary {
  accounts: (Account & { transactions?: CashTransaction[] })[];
  cashTotal: number;
  bankTotal: number;
  grandTotal: number;
}

export const cashBankApi = {
  getSummary: () => apiRequest<CashBankSummary>('/dashboard/cash-bank/summary'),
  getAccounts: () => apiRequest<Account[]>('/dashboard/cash-bank/accounts'),
  createAccount: (data: Partial<Account>) =>
    apiRequest<Account>('/dashboard/cash-bank/accounts', { method: 'POST', body: JSON.stringify(data) }),
  updateAccount: (id: string, data: Partial<Account>) =>
    apiRequest<Account>(`/dashboard/cash-bank/accounts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getTransactions: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest<{ items: CashTransaction[]; total: number; page: number; totalPages: number }>(
      `/dashboard/cash-bank/transactions?${query}`,
    );
  },
  createTransaction: (data: Record<string, unknown>) =>
    apiRequest<CashTransaction>('/dashboard/cash-bank/transactions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteTransaction: (id: string) =>
    apiRequest<{ success: boolean }>(`/dashboard/cash-bank/transactions/${id}`, { method: 'DELETE' }),
  deleteAccount: (id: string) =>
    apiRequest<{ success: boolean }>(`/dashboard/cash-bank/accounts/${id}`, { method: 'DELETE' }),
};
