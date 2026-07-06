import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getAuthService, getDemoAuthService } from '../services/auth';
import { MockEmailProvider, sendPasswordResetEmail } from '../services/email/emailService';
import type {
  AuthSession,
  ChangePasswordPayload,
  LoginCredentials,
  User,
} from '../types';
import { AUTH_MESSAGES } from '../utils/constants';
import {
  clearSession,
  getRememberedUsername,
  getStoredSession,
  setRememberedUsername,
  setStoredSession,
} from '../utils/storage';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  changePassword: (payload: ChangePasswordPayload) => Promise<{ success: boolean; message?: string }>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; message?: string }>;
  rememberedUsername: string;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const emailProvider = new MockEmailProvider();

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [rememberedUsername] = useState(getRememberedUsername);
  const authService = useMemo(() => getAuthService(), []);

  useEffect(() => {
    async function restoreSession() {
      const session = getStoredSession();
      if (!session) {
        setIsLoading(false);
        return;
      }

      const provider = import.meta.env.VITE_AUTH_PROVIDER ?? 'demo';
      if (provider === 'api') {
        const validated = await authService.validateSession(session.token);
        if (validated) {
          setStoredSession({ ...validated, rememberMe: session.rememberMe });
          setUser(validated.user);
        } else {
          clearSession();
        }
      } else {
        const demoService = getDemoAuthService();
        demoService?.restoreSession(session);
        setUser(session.user);
      }
      setIsLoading(false);
    }

    restoreSession();
  }, [authService]);

  const persistSession = useCallback((session: AuthSession) => {
    setStoredSession(session);
    setUser(session.user);
  }, []);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const result = await authService.login(credentials);

      if (result.success && result.session) {
        persistSession(result.session);
        if (credentials.rememberMe) {
          setRememberedUsername(credentials.username.trim());
        } else {
          setRememberedUsername('');
        }
      }

      return { success: result.success, message: result.message };
    },
    [authService, persistSession],
  );

  const logout = useCallback(async () => {
    await authService.logout();
    clearSession();
    setUser(null);
  }, [authService]);

  const changePassword = useCallback(
    async (payload: ChangePasswordPayload) => {
      return authService.changePassword(payload);
    },
    [authService],
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    const resetLink = `${window.location.origin}/reset-password?token=demo-token`;
    await sendPasswordResetEmail(emailProvider, { email, resetLink });
    await authService.requestPasswordReset({ email });
    return { success: true, message: AUTH_MESSAGES.PASSWORD_RESET_SENT };
  }, [authService]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      logout,
      changePassword,
      requestPasswordReset,
      rememberedUsername,
    }),
    [user, isLoading, login, logout, changePassword, requestPasswordReset, rememberedUsername],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
