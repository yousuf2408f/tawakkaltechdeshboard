import { useCallback, useState, type FormEvent } from 'react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../utils/constants';
import { validateEmail, validateForgotPasswordForm } from '../utils/validation';

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validateField = useCallback((value: string) => {
    const fieldError = validateEmail(value);
    setError(fieldError ?? '');
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSuccessMessage('');

    const validation = validateForgotPasswordForm(email);
    if (!validation.isValid) {
      setError(validation.errors.email ?? '');
      return;
    }

    setIsLoading(true);
    const result = await requestPasswordReset(email.trim());
    setIsLoading(false);
    setSuccessMessage(result.message ?? 'A password reset link has been sent to your email.');
    setEmail('');
  };

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your registered Gmail address to receive a reset link"
      backLink={{ to: ROUTES.LOGIN, label: 'Back to Login' }}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {successMessage && <Alert variant="success">{successMessage}</Alert>}

        <Input
          label="Email Address"
          type="email"
          name="email"
          autoComplete="email"
          autoFocus
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) validateField(e.target.value);
          }}
          onBlur={(e) => validateField(e.target.value)}
          error={error}
          placeholder="you@example.com"
          disabled={isLoading || !!successMessage}
          hint="We'll send a password reset link to this email"
        />

        <Button
          type="submit"
          className="w-full"
          isLoading={isLoading}
          disabled={isLoading || !!successMessage}
        >
          Send Reset Link
        </Button>
      </form>
    </AuthLayout>
  );
}
