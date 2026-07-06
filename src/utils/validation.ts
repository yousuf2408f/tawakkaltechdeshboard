import type { ChangePasswordPayload, LoginCredentials, ValidationResult } from '../types';

export function validateUsername(username: string): string | null {
  const trimmed = username.trim();
  if (!trimmed) return 'Username is required';
  if (/\s/.test(username)) return 'Username cannot contain spaces';
  return null;
}

export function validatePassword(password: string, minLength = 8): string | null {
  if (!password) return 'Password is required';
  if (password.length < minLength) return `Password must be at least ${minLength} characters`;
  return null;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) return 'Please enter a valid email address';
  return null;
}

export function validateLoginForm(credentials: LoginCredentials): ValidationResult {
  const errors: Record<string, string> = {};

  const usernameError = validateUsername(credentials.username);
  if (usernameError) errors.username = usernameError;

  const passwordError = validatePassword(credentials.password);
  if (passwordError) errors.password = passwordError;

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateChangePasswordForm(payload: ChangePasswordPayload): ValidationResult {
  const errors: Record<string, string> = {};

  if (!payload.currentPassword) {
    errors.currentPassword = 'Current password is required';
  }

  const newPasswordError = validatePassword(payload.newPassword);
  if (newPasswordError) errors.newPassword = newPasswordError;

  if (!payload.confirmPassword) {
    errors.confirmPassword = 'Please confirm your new password';
  } else if (payload.newPassword !== payload.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateForgotPasswordForm(email: string): ValidationResult {
  const errors: Record<string, string> = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  return { isValid: Object.keys(errors).length === 0, errors };
}
