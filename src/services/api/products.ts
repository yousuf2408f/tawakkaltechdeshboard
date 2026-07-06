import { apiRequest, type PaginatedResponse } from './client';

export interface Product {
  id: string;
  name: string;
  sku: string;
  categoryId?: string | null;
  category?: { id: string; name: string } | null;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  supplierId?: string | null;
  supplier?: { id: string; name: string } | null;
  barcode?: string | null;
  status: string;
}

export const productsApi = {
  list: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest<PaginatedResponse<Product>>(`/products?${query}`);
  },
  get: (id: string) => apiRequest<Product>(`/products/${id}`),
  create: (data: Partial<Product>) =>
    apiRequest<Product>('/products', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Product>) =>
    apiRequest<Product>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    apiRequest<{ success: boolean }>(`/products/${id}`, { method: 'DELETE' }),
};
