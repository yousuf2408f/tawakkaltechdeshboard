export const ROUTES = {
  LOGIN: '/',
  DASHBOARD: '/dashboard',
  FORGOT_PASSWORD: '/forgot-password',
  CHANGE_PASSWORD: '/change-password',
  SALES: '/dashboard/sales',
  PURCHASES: '/dashboard/purchases',
  INVENTORY: '/dashboard/inventory',
  CUSTOMERS: '/dashboard/customers',
  SUPPLIERS: '/dashboard/suppliers',
  EXPENSES: '/dashboard/expenses',
  ACCOUNTING: '/dashboard/accounting',
  CASH_BANK: '/dashboard/cash-bank',
  REPORTS: '/dashboard/reports',
  SETTINGS: '/dashboard/settings',
  NOTIFICATIONS: '/dashboard/notifications',
} as const;

export const STORAGE_KEYS = {
  SESSION: 'tawakkal_auth_session',
  THEME: 'tawakkal_theme',
  REMEMBER_USERNAME: 'tawakkal_remember_username',
} as const;

export const AUTH_MESSAGES = {
  INVALID_CREDENTIALS: 'Invalid Username or Password',
  LOGIN_SUCCESS: 'Login successful! Redirecting...',
  PASSWORD_RESET_SENT: 'A password reset link has been sent to your email.',
  PASSWORD_CHANGED: 'Your password has been updated successfully.',
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
} as const;
