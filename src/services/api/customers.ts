import { apiRequest, type PaginatedResponse } from './client';

export interface Customer {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  outstandingBalance?: number;
  salesCount?: number;
  sales?: unknown[];
}

export const customersApi = {
  list: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest<PaginatedResponse<Customer>>(`/customers?${query}`);
  },
  get: (id: string) => apiRequest<Customer>(`/customers/${id}`),
  create: (data: Partial<Customer>) =>
    apiRequest<Customer>('/customers', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Customer>) =>
    apiRequest<Customer>(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    apiRequest<{ success: boolean }>(`/customers/${id}`, { method: 'DELETE' }),
};
