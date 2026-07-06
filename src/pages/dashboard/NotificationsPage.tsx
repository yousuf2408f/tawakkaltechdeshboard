import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Bell, CheckCheck } from 'lucide-react';
import { PageHeader } from '../../components/dashboard/PageHeader';
import { Button } from '../../components/ui/Button';
import { notificationsApi, type Notification } from '../../services/api';
import { formatDate } from '../../utils/format';

const typeColors: Record<string, string> = {
  low_stock: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  receivable: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  payable: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
};

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const res = await notificationsApi.list();
      setNotifications(res.items);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id: string) => {
    await notificationsApi.markRead(id);
    load();
  };

  const markAllRead = async () => {
    await notificationsApi.markAllRead();
    toast.success('All notifications marked as read');
    load();
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" /></div>;

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Low stock, payment due, and pending balances"
        action={<Button variant="secondary" onClick={markAllRead}><CheckCheck className="mr-2 h-4 w-4" />Mark All Read</Button>}
      />

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-16 text-slate-500">
            <Bell className="mb-3 h-10 w-10" />
            <p>No notifications</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div key={n.id} className={`flex items-start justify-between rounded-xl border p-4 ${n.read ? 'opacity-60' : ''} dark:border-slate-800`}>
              <div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${typeColors[n.type] ?? 'bg-slate-100'}`}>{n.type.replace('_', ' ')}</span>
                  {!n.read && <span className="h-2 w-2 rounded-full bg-brand-500" />}
                </div>
                <h3 className="mt-1 font-medium">{n.title}</h3>
                <p className="text-sm text-slate-500">{n.message}</p>
                <p className="mt-1 text-xs text-slate-400">{formatDate(n.createdAt)}</p>
              </div>
              {!n.read && <Button variant="ghost" onClick={() => markRead(n.id)}>Mark Read</Button>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
