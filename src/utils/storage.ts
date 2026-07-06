import { STORAGE_KEYS } from './constants';
import type { AuthSession } from '../types';

export function getStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!raw) return null;

    const session: AuthSession = JSON.parse(raw);
    if (session.expiresAt < Date.now()) {
      clearSession();
      return null;
    }

    return session;
  } catch {
    clearSession();
    return null;
  }
}

export function setStoredSession(session: AuthSession): void {
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}

export function getRememberedUsername(): string {
  return localStorage.getItem(STORAGE_KEYS.REMEMBER_USERNAME) ?? '';
}

export function setRememberedUsername(username: string): void {
  if (username) {
    localStorage.setItem(STORAGE_KEYS.REMEMBER_USERNAME, username);
  } else {
    localStorage.removeItem(STORAGE_KEYS.REMEMBER_USERNAME);
  }
}

export function getStoredTheme(): 'light' | 'dark' {
  const stored = localStorage.getItem(STORAGE_KEYS.THEME);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function setStoredTheme(theme: 'light' | 'dark'): void {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
}
