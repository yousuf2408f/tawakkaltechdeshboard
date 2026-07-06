import { apiRequest, type PaginatedResponse } from './client';

export interface SaleItem {
  id?: string;
  productId: string;
  product?: { id: string; name: string; sku: string; purchasePrice: number };
  quantity: number;
  sellingPrice: number;
  discount: number;
  tax: number;
  total: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  customerId?: string | null;
  customer?: { id: string; name: string } | null;
  date: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: string;
  paidAmount: number;
  notes?: string | null;
  items: SaleItem[];
}

export const salesApi = {
  list: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest<PaginatedResponse<Sale>>(`/sales?${query}`);
  },
  get: (id: string) => apiRequest<Sale>(`/sales/${id}`),
  create: (data: Record<string, unknown>) =>
    apiRequest<Sale>('/sales', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    apiRequest<Sale>(`/sales/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    apiRequest<{ success: boolean }>(`/sales/${id}`, { method: 'DELETE' }),
};
