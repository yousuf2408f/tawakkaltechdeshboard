import { apiRequest } from './client';

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export const notificationsApi = {
  list: (unreadOnly = false) =>
    apiRequest<{ items: Notification[]; unreadCount: number }>(
      `/notifications${unreadOnly ? '?unread=true' : ''}`,
    ),
  markRead: (id: string) =>
    apiRequest<Notification>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () =>
    apiRequest<{ success: boolean }>('/notifications/read-all', { method: 'PATCH' }),
};
