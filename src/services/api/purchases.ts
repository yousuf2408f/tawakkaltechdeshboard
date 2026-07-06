import { apiRequest, type PaginatedResponse } from './client';

export interface PurchaseItem {
  id?: string;
  productId?: string | null;
  product?: { id: string; name: string; sku: string } | null;
  productName: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  total: number;
}

export interface Purchase {
  id: string;
  invoiceNumber: string;
  supplierId?: string | null;
  supplier?: { id: string; name: string } | null;
  date: string;
  total: number;
  paidAmount: number;
  notes?: string | null;
  items: PurchaseItem[];
}

export const purchasesApi = {
  list: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest<PaginatedResponse<Purchase>>(`/purchases?${query}`);
  },
  get: (id: string) => apiRequest<Purchase>(`/purchases/${id}`),
  create: (data: Record<string, unknown>) =>
    apiRequest<Purchase>('/purchases', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    apiRequest<Purchase>(`/purchases/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    apiRequest<{ success: boolean }>(`/purchases/${id}`, { method: 'DELETE' }),
};
