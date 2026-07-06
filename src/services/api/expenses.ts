import { apiRequest, type PaginatedResponse } from './client';

export interface Expense {
  id: string;
  category: string;
  amount: number;
  description?: string | null;
  billNumber?: string | null;
  date: string;
}

export const expensesApi = {
  getCategories: () => apiRequest<string[]>('/expenses/categories'),
  list: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest<PaginatedResponse<Expense>>(`/expenses?${query}`);
  },
  create: (data: Partial<Expense>) =>
    apiRequest<Expense>('/expenses', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Expense>) =>
    apiRequest<Expense>(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    apiRequest<{ success: boolean }>(`/expenses/${id}`, { method: 'DELETE' }),
};
