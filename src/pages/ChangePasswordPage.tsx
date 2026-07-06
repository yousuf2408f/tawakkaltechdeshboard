import { useCallback, useState, type FormEvent } from 'react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Alert } from '../components/ui/Alert';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { PasswordInput } from '../components/auth/PasswordInput';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../utils/constants';
import { validateChangePasswordForm, validatePassword } from '../utils/validation';

export function ChangePasswordPage() {
  const { changePassword, isAuthenticated, rememberedUsername } = useAuth();
  const [username, setUsername] = useState(rememberedUsername);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validateField = useCallback(
    (field: 'currentPassword' | 'newPassword' | 'confirmPassword', value: string) => {
      setErrors((prev) => {
        const next = { ...prev };
        if (field === 'currentPassword' && !value) {
          next.currentPassword = 'Current password is required';
        } else if (field === 'currentPassword') {
          delete next.currentPassword;
        }

        if (field === 'newPassword') {
          const err = validatePassword(value);
          if (err) next.newPassword = err;
          else delete next.newPassword;
        }

        if (field === 'confirmPassword') {
          if (!value) next.confirmPassword = 'Please confirm your new password';
          else if (value !== newPassword) next.confirmPassword = 'Passwords do not match';
          else delete next.confirmPassword;
        }

        return next;
      });
    },
    [newPassword],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');
    setSuccessMessage('');

    const payload = {
      currentPassword,
      newPassword,
      confirmPassword,
      ...(!isAuthenticated && username ? { username } : {}),
    };
    const validation = validateChangePasswordForm(payload);

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setIsLoading(true);
    const result = await changePassword(payload);
    setIsLoading(false);

    if (result.success) {
      setSuccessMessage(result.message ?? 'Your password has been updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setServerError(result.message ?? 'Failed to update password');
    }
  };

  return (
    <AuthLayout
      title="Change Password"
      subtitle="Update your account password securely"
      backLink={{
        to: isAuthenticated ? ROUTES.DASHBOARD : ROUTES.LOGIN,
        label: isAuthenticated ? 'Back to Dashboard' : 'Back to Login',
      }}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {serverError && <Alert variant="error">{serverError}</Alert>}
        {successMessage && <Alert variant="success">{successMessage}</Alert>}

        {!isAuthenticated && (
          <Input
            label="Username"
            name="username"
            autoComplete="username"
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your username"
            disabled={isLoading}
          />
        )}

        <PasswordInput
          label="Current Password"
          name="currentPassword"
          autoComplete="current-password"
          autoFocus={isAuthenticated}
          value={currentPassword}
          onChange={(e) => {
            setCurrentPassword(e.target.value);
            validateField('currentPassword', e.target.value);
          }}
          onBlur={(e) => validateField('currentPassword', e.target.value)}
          error={errors.currentPassword}
          placeholder="Enter current password"
          disabled={isLoading}
        />

        <PasswordInput
          label="New Password"
          name="newPassword"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            validateField('newPassword', e.target.value);
          }}
          onBlur={(e) => validateField('newPassword', e.target.value)}
          error={errors.newPassword}
          placeholder="Minimum 8 characters"
          disabled={isLoading}
        />

        <PasswordInput
          label="Confirm New Password"
          name="confirmPassword"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            validateField('confirmPassword', e.target.value);
          }}
          onBlur={(e) => validateField('confirmPassword', e.target.value)}
          error={errors.confirmPassword}
          placeholder="Re-enter new password"
          disabled={isLoading}
        />

        <Button type="submit" className="w-full" isLoading={isLoading} disabled={isLoading}>
          Update Password
        </Button>
      </form>
    </AuthLayout>
  );
}
