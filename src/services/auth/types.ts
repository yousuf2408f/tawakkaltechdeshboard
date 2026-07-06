import type {
  AuthResult,
  AuthSession,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginCredentials,
  User,
} from '../../types';

export interface IAuthService {
  login(credentials: LoginCredentials): Promise<AuthResult>;
  logout(): Promise<void>;
  validateSession(token: string): Promise<AuthSession | null>;
  changePassword(payload: ChangePasswordPayload): Promise<AuthResult>;
  requestPasswordReset(payload: ForgotPasswordPayload): Promise<AuthResult>;
  getCurrentUser(): User | null;
}

export interface AuthConfig {
  username: string;
  password: string;
  apiBaseUrl?: string;
}
