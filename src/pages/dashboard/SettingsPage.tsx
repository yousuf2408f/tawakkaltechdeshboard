import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Download, Save } from 'lucide-react';
import { PageHeader } from '../../components/dashboard/PageHeader';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { settingsApi, type CompanySettings, type Account } from '../../services/api';
import { ROUTES } from '../../utils/constants';
import { formatCurrency } from '../../utils/format';

export function SettingsPage() {
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    settingsApi.get().then((res) => {
      setSettings(res.settings);
      setAccounts(res.accounts);
    }).catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    try {
      setSaving(true);
      await settingsApi.updateCompany(settings);
      toast.success('Settings saved to database');
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleBackup = async () => {
    try {
      const backup = await settingsApi.backup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tawakkal-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Backup downloaded');
    } catch {
      toast.error('Backup failed');
    }
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    toast.info('Restore requires server-side implementation. Backup file downloaded for safekeeping.');
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" /></div>;

  return (
    <div className="max-w-3xl space-y-8">
      <PageHeader title="Settings" description="Company information and system preferences" />

      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-semibold">Company Information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Company Name" value={settings?.companyName ?? ''} onChange={(e) => setSettings({ ...settings!, companyName: e.target.value })} />
          <Input label="Currency" value={settings?.currency ?? 'PKR'} onChange={(e) => setSettings({ ...settings!, currency: e.target.value })} />
          <Input label="Tax Rate (%)" type="number" value={settings?.taxRate ?? 0} onChange={(e) => setSettings({ ...settings!, taxRate: Number(e.target.value) })} />
          <Input label="Email" value={settings?.email ?? ''} onChange={(e) => setSettings({ ...settings!, email: e.target.value })} />
          <Input label="Phone" value={settings?.phone ?? ''} onChange={(e) => setSettings({ ...settings!, phone: e.target.value })} />
          <Input label="Address" value={settings?.address ?? ''} onChange={(e) => setSettings({ ...settings!, address: e.target.value })} />
          <Input label="Logo URL" value={settings?.logo ?? ''} onChange={(e) => setSettings({ ...settings!, logo: e.target.value })} hint="URL to company logo image" />
        </div>
        <div className="mt-4"><Button onClick={handleSave} isLoading={saving}><Save className="mr-2 h-4 w-4" />Save Settings</Button></div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-semibold">Accounts</h2>
        <div className="space-y-3">
          {accounts.map((acc) => (
            <div key={acc.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800">
              <div><p className="font-medium">{acc.name}</p><p className="text-sm text-slate-500 capitalize">{acc.type}</p></div>
              <p className="text-lg font-bold">{formatCurrency(acc.balance)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-semibold">Backup & Restore</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={handleBackup}><Download className="mr-2 h-4 w-4" />Download Backup</Button>
          <label className="cursor-pointer"><input type="file" accept=".json" className="hidden" onChange={handleRestore} /><span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold dark:border-slate-700">Restore Backup</span></label>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-semibold">Security</h2>
        <Link to={ROUTES.CHANGE_PASSWORD} className="text-brand-600 hover:underline dark:text-brand-400">Change Password →</Link>
      </section>
    </div>
  );
}
