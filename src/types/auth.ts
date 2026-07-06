export type UserRole = 'admin' | 'accountant' | 'manager';

export interface User {
  id: string;
  username: string;
  email?: string;
  role: UserRole;
  displayName: string;
}

export interface AuthSession {
  user: User;
  token: string;
  expiresAt: number;
  rememberMe: boolean;
}

export interface LoginCredentials {
  username: string;
  password: string;
  rememberMe?: boolean;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  username?: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface AuthResult {
  success: boolean;
  message?: string;
  session?: AuthSession;
}

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}
