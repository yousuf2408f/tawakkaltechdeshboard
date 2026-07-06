import { apiRequest } from './client';

export interface LedgerAccount {
  id: string;
  code: string;
  name: string;
  type: string;
  balance: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  description: string;
  reference?: string | null;
  debitAccountId: string;
  creditAccountId: string;
  amount: number;
  debitAccount?: LedgerAccount;
  creditAccount?: LedgerAccount;
}

export interface AccountingSummary {
  totalRevenue: number;
  totalPurchases: number;
  totalExpenses: number;
  netIncome: number;
  accountsCount: number;
  entriesCount: number;
  byType: Record<string, { count: number; balance: number }>;
  recentEntries: JournalEntry[];
  accounts: LedgerAccount[];
}

export const accountingApi = {
  getSummary: () => apiRequest<AccountingSummary>('/dashboard/accounting/summary'),
  getAccounts: (type?: string) =>
    apiRequest<LedgerAccount[]>(`/dashboard/accounting/accounts${type ? `?type=${type}` : ''}`),
  createAccount: (data: Partial<LedgerAccount>) =>
    apiRequest<LedgerAccount>('/dashboard/accounting/accounts', { method: 'POST', body: JSON.stringify(data) }),
  updateAccount: (id: string, data: Partial<LedgerAccount>) =>
    apiRequest<LedgerAccount>(`/dashboard/accounting/accounts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAccount: (id: string) =>
    apiRequest<{ success: boolean }>(`/dashboard/accounting/accounts/${id}`, { method: 'DELETE' }),
  getEntries: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest<{ items: JournalEntry[]; total: number; page: number; totalPages: number }>(
      `/dashboard/accounting/entries?${query}`,
    );
  },
  createEntry: (data: Record<string, unknown>) =>
    apiRequest<JournalEntry>('/dashboard/accounting/entries', { method: 'POST', body: JSON.stringify(data) }),
  deleteEntry: (id: string) =>
    apiRequest<{ success: boolean }>(`/dashboard/accounting/entries/${id}`, { method: 'DELETE' }),
};
