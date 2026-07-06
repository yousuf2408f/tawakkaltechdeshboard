import type {
  AuthResult,
  AuthSession,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginCredentials,
  User,
} from '../../types';
import { getStoredSession } from '../../utils/storage';
import type { AuthConfig, IAuthService } from './types';

export class ApiAuthService implements IAuthService {
  private config: AuthConfig;

  constructor(config: AuthConfig) {
    this.config = config;
  }

  private get baseUrl(): string {
    return this.config.apiBaseUrl ?? '/api';
  }

  private getAuthHeaders(): HeadersInit {
    const session = getStoredSession();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.token) headers.Authorization = `Bearer ${session.token}`;
    return headers;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: { ...this.getAuthHeaders(), ...options.headers },
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Request failed' }));
      throw new Error(error.message ?? 'Request failed');
    }

    return response.json();
  }

  async login(credentials: LoginCredentials): Promise<AuthResult> {
    const response = await fetch(`${this.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(credentials),
    });
    return response.json();
  }

  async logout(): Promise<void> {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } catch {
      // ignore logout errors
    }
  }

  async validateSession(token: string): Promise<AuthSession | null> {
    try {
      return await this.request<AuthSession>('/auth/session', {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      return null;
    }
  }

  async changePassword(payload: ChangePasswordPayload): Promise<AuthResult> {
    return this.request<AuthResult>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async requestPasswordReset(payload: ForgotPasswordPayload): Promise<AuthResult> {
    return this.request<AuthResult>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getCurrentUser(): User | null {
    return getStoredSession()?.user ?? null;
  }
}
