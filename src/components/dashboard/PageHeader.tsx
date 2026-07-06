import type { ReactNode } from 'react';
import { Button } from '../ui/Button';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  onAdd?: () => void;
  addLabel?: string;
}

export function PageHeader({ title, description, action, onAdd, addLabel = 'Add New' }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
        )}
      </div>
      <div className="flex gap-2">
        {action}
        {onAdd && <Button onClick={onAdd}>{addLabel}</Button>}
      </div>
    </div>
  );
}
