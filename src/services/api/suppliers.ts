import { apiRequest, type PaginatedResponse } from './client';

export interface Supplier {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  outstandingPayments?: number;
  purchasesCount?: number;
  purchases?: unknown[];
}

export const suppliersApi = {
  list: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest<PaginatedResponse<Supplier>>(`/suppliers?${query}`);
  },
  get: (id: string) => apiRequest<Supplier>(`/suppliers/${id}`),
  create: (data: Partial<Supplier>) =>
    apiRequest<Supplier>('/suppliers', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Supplier>) =>
    apiRequest<Supplier>(`/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    apiRequest<{ success: boolean }>(`/suppliers/${id}`, { method: 'DELETE' }),
};
