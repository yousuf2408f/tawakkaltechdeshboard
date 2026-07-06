import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CompanyLogo } from './CompanyLogo';
import { ThemeToggle } from '../layout/ThemeToggle';

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  backLink?: { to: string; label: string };
}

export function AuthLayout({ children, title, subtitle, backLink }: AuthLayoutProps) {
  return (
    <div className="auth-gradient relative flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md animate-fade-in">
        <div className="glass-card rounded-2xl p-8 sm:p-10">
          <div className="mb-8">
            <CompanyLogo />
          </div>

          <div className="mb-6 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>

          {children}

          {backLink && (
            <div className="mt-6 text-center">
              <Link
                to={backLink.to}
                className="text-sm font-medium text-brand-600 transition-colors hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
              >
                ← {backLink.label}
              </Link>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-slate-400 dark:text-slate-500">
          © {new Date().getFullYear()} Tawakkal Tech. All rights reserved.
        </p>
      </div>
    </div>
  );
}
