import { useCallback, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Checkbox } from '../components/ui/Checkbox';
import { Input } from '../components/ui/Input';
import { PasswordInput } from '../components/auth/PasswordInput';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../utils/constants';
import { validateLoginForm, validatePassword, validateUsername } from '../utils/validation';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, rememberedUsername } = useAuth();
  const [username, setUsername] = useState(rememberedUsername);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(!!rememberedUsername);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const validateField = useCallback((field: 'username' | 'password', value: string) => {
    const error =
      field === 'username' ? validateUsername(value) : validatePassword(value);
    setErrors((prev) => {
      const next = { ...prev };
      if (error) next[field] = error;
      else delete next[field];
      return next;
    });
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');
    setSuccessMessage('');

    const validation = validateLoginForm({ username, password, rememberMe });
    if (!validation.isValid) {
      setErrors(validation.errors);
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }

    setIsLoading(true);
    const result = await login({ username, password, rememberMe });
    setIsLoading(false);

    if (result.success) {
      setSuccessMessage(result.message ?? 'Login successful!');
      setTimeout(() => navigate(ROUTES.DASHBOARD), 600);
    } else {
      setServerError(result.message ?? 'Invalid Username or Password');
      setShake(true);
      setTimeout(() => setShake(false), 400);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your accounting dashboard"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className={`space-y-5 ${shake ? 'animate-shake' : ''}`}
      >
        {serverError && <Alert variant="error">{serverError}</Alert>}
        {successMessage && <Alert variant="success">{successMessage}</Alert>}

        <Input
          label="Username"
          name="username"
          autoComplete="username"
          autoFocus
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            validateField('username', e.target.value);
          }}
          onBlur={(e) => validateField('username', e.target.value)}
          error={errors.username}
          placeholder="Enter your username"
          disabled={isLoading}
        />

        <PasswordInput
          label="Password"
          name="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            validateField('password', e.target.value);
          }}
          onBlur={(e) => validateField('password', e.target.value)}
          error={errors.password}
          placeholder="Enter your password"
          disabled={isLoading}
        />

        <div className="flex items-center justify-between">
          <Checkbox
            label="Remember Me"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            disabled={isLoading}
          />
          <Link
            to={ROUTES.FORGOT_PASSWORD}
            className="text-sm font-medium text-brand-600 transition-colors hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
          >
            Forgot Password?
          </Link>
        </div>

        <Button type="submit" className="w-full" isLoading={isLoading} disabled={isLoading}>
          Sign In
        </Button>

        <div className="text-center">
          <Link
            to={ROUTES.CHANGE_PASSWORD}
            className="text-sm text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
          >
            Change Password
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
