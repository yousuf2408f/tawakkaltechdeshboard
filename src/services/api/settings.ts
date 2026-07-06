import { apiRequest } from './client';

export interface CompanySettings {
  id: string;
  companyName: string;
  logo?: string | null;
  currency: string;
  taxRate: number;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
}

export interface Account {
  id: string;
  name: string;
  type: string;
  balance: number;
}

export const settingsApi = {
  get: () =>
    apiRequest<{
      settings: CompanySettings;
      accounts: Account[];
      categories: { id: string; name: string }[];
    }>('/settings'),
  updateCompany: (data: Partial<CompanySettings>) =>
    apiRequest<CompanySettings>('/settings/company', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  updateAccount: (id: string, data: Partial<Account>) =>
    apiRequest<Account>(`/settings/accounts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  backup: () => apiRequest<unknown>('/settings/backup'),
};
