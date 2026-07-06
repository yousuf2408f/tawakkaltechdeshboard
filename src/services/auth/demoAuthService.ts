import type {
  AuthResult,
  AuthSession,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginCredentials,
  User,
} from '../../types';
import { AUTH_MESSAGES } from '../../utils/constants';
import type { AuthConfig, IAuthService } from './types';

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;
const REMEMBER_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

function createDemoUser(username: string): User {
  return {
    id: 'demo-admin-001',
    username,
    email: 'admin@tawakkaltech.com',
    role: 'admin',
    displayName: 'Admin',
  };
}

function createSession(user: User, rememberMe: boolean): AuthSession {
  const duration = rememberMe ? REMEMBER_DURATION_MS : SESSION_DURATION_MS;
  return {
    user,
    token: `demo-jwt-${crypto.randomUUID()}`,
    expiresAt: Date.now() + duration,
    rememberMe,
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class DemoAuthService implements IAuthService {
  private session: AuthSession | null = null;
  private storedPassword: string;
  private config: AuthConfig;

  constructor(config: AuthConfig) {
    this.config = config;
    this.storedPassword = config.password;
  }

  async login(credentials: LoginCredentials): Promise<AuthResult> {
    await delay(800);

    const usernameMatch =
      credentials.username.trim() === this.config.username;
    const passwordMatch = credentials.password === this.storedPassword;

    if (!usernameMatch || !passwordMatch) {
      return { success: false, message: AUTH_MESSAGES.INVALID_CREDENTIALS };
    }

    const user = createDemoUser(this.config.username);
    const session = createSession(user, credentials.rememberMe ?? false);
    this.session = session;

    return {
      success: true,
      message: AUTH_MESSAGES.LOGIN_SUCCESS,
      session,
    };
  }

  async logout(): Promise<void> {
    await delay(200);
    this.session = null;
  }

  async validateSession(token: string): Promise<AuthSession | null> {
    if (!this.session || this.session.token !== token) return null;
    if (this.session.expiresAt < Date.now()) {
      this.session = null;
      return null;
    }
    return this.session;
  }

  async changePassword(payload: ChangePasswordPayload): Promise<AuthResult> {
    await delay(600);

    if (payload.currentPassword !== this.storedPassword) {
      return { success: false, message: 'Current password is incorrect' };
    }

    if (payload.newPassword.length < 8) {
      return { success: false, message: 'New password must be at least 8 characters' };
    }

    if (payload.newPassword !== payload.confirmPassword) {
      return { success: false, message: 'Passwords do not match' };
    }

    this.storedPassword = payload.newPassword;
    return { success: true, message: AUTH_MESSAGES.PASSWORD_CHANGED };
  }

  async requestPasswordReset(_payload: ForgotPasswordPayload): Promise<AuthResult> {
    await delay(1000);
    return { success: true, message: AUTH_MESSAGES.PASSWORD_RESET_SENT };
  }

  getCurrentUser(): User | null {
    return this.session?.user ?? null;
  }

  restoreSession(session: AuthSession): void {
    this.session = session;
  }
}
