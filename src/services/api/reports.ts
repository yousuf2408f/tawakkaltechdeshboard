import { apiRequest } from './client';

export interface ReportData {
  type: string;
  columns: string[];
  data: Record<string, unknown>[];
  from: string;
  to: string;
}

export const reportsApi = {
  get: (type: string, params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest<ReportData>(`/reports/${type}?${query}`);
  },
};
