import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BookOpen, Trash2, Plus } from 'lucide-react';
import { PageHeader } from '../../components/dashboard/PageHeader';
import { DataTable } from '../../components/dashboard/DataTable';
import { Pagination } from '../../components/dashboard/Pagination';
import { StatCard } from '../../components/dashboard/StatCard';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import {
  accountingApi,
  type AccountingSummary,
  type LedgerAccount,
  type JournalEntry,
} from '../../services/api';
import { formatCurrency, formatDate } from '../../utils/format';
import { DollarSign, TrendingUp, TrendingDown, Scale } from 'lucide-react';

const ACCOUNT_TYPES = ['asset', 'liability', 'equity', 'revenue', 'expense'];

const typeColors: Record<string, string> = {
  asset: 'text-emerald-600',
  liability: 'text-red-600',
  equity: 'text-blue-600',
  revenue: 'text-brand-600',
  expense: 'text-amber-600',
};

export function AccountingPage() {
  const [summary, setSummary] = useState<AccountingSummary | null>(null);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [accountModal, setAccountModal] = useState(false);
  const [entryModal, setEntryModal] = useState(false);
  const [deleteEntryId, setDeleteEntryId] = useState<string | null>(null);
  const [deleteAccountId, setDeleteAccountId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [accountForm, setAccountForm] = useState({ code: '', name: '', type: 'asset', balance: 0 });
  const [entryForm, setEntryForm] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    reference: '',
    debitAccountId: '',
    creditAccountId: '',
    amount: 0,
  });

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [summaryRes, entriesRes] = await Promise.all([
        accountingApi.getSummary(),
        accountingApi.getEntries({ page: String(page), limit: '10' }),
      ]);
      setSummary(summaryRes);
      setEntries(entriesRes.items);
      setTotalPages(entriesRes.totalPages);
    } catch {
      toast.error('Failed to load accounting data');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const handleCreateAccount = async () => {
    if (!accountForm.code || !accountForm.name) {
      toast.error('Code and name are required');
      return;
    }
    try {
      setSaving(true);
      await accountingApi.createAccount(accountForm);
      toast.success('Account created');
      setAccountModal(false);
      setAccountForm({ code: '', name: '', type: 'asset', balance: 0 });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create account');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateEntry = async () => {
    if (!entryForm.description || !entryForm.debitAccountId || !entryForm.creditAccountId || !entryForm.amount) {
      toast.error('Please fill all required fields');
      return;
    }
    try {
      setSaving(true);
      await accountingApi.createEntry(entryForm);
      toast.success('Journal entry recorded');
      setEntryModal(false);
      setEntryForm({
        date: new Date().toISOString().split('T')[0],
        description: '',
        reference: '',
        debitAccountId: '',
        creditAccountId: '',
        amount: 0,
      });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create entry');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !summary) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounting"
        description="Chart of accounts, journal entries, and financial overview"
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setAccountModal(true)}>
              <Plus className="mr-1 h-4 w-4" />Add Account
            </Button>
            <Button onClick={() => setEntryModal(true)}>
              <BookOpen className="mr-1 h-4 w-4" />Journal Entry
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Revenue" value={formatCurrency(summary?.totalRevenue ?? 0)} icon={TrendingUp} color="green" />
        <StatCard title="Total Purchases" value={formatCurrency(summary?.totalPurchases ?? 0)} icon={TrendingDown} color="red" />
        <StatCard title="Total Expenses" value={formatCurrency(summary?.totalExpenses ?? 0)} icon={DollarSign} color="amber" />
        <StatCard title="Net Income" value={formatCurrency(summary?.netIncome ?? 0)} icon={Scale} color="brand" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-semibold">Chart of Accounts</h2>
        <DataTable
          data={(summary?.accounts ?? []) as unknown as Record<string, unknown>[]}
          columns={[
            { key: 'code', label: 'Code' },
            { key: 'name', label: 'Account Name' },
            {
              key: 'type',
              label: 'Type',
              render: (a) => (
                <span className={`capitalize font-medium ${typeColors[(a as unknown as LedgerAccount).type] ?? ''}`}>
                  {(a as unknown as LedgerAccount).type}
                </span>
              ),
            },
            {
              key: 'balance',
              label: 'Balance',
              render: (a) => formatCurrency((a as unknown as LedgerAccount).balance),
            },
            {
              key: 'actions',
              label: 'Actions',
              render: (a) => {
                const acc = a as unknown as LedgerAccount;
                return (
                  <button
                    type="button"
                    onClick={() => setDeleteAccountId(acc.id)}
                    className="rounded p-1 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                );
              },
            },
          ]}
          emptyMessage="No ledger accounts"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-semibold">Journal Entries</h2>
        <DataTable
          isLoading={loading}
          data={entries as unknown as Record<string, unknown>[]}
          columns={[
            { key: 'date', label: 'Date', render: (e) => formatDate((e as unknown as JournalEntry).date) },
            { key: 'description', label: 'Description' },
            { key: 'reference', label: 'Reference', render: (e) => String((e as unknown as JournalEntry).reference ?? '-') },
            {
              key: 'debit',
              label: 'Debit Account',
              render: (e) => (e as unknown as JournalEntry).debitAccount?.name ?? '',
            },
            {
              key: 'credit',
              label: 'Credit Account',
              render: (e) => (e as unknown as JournalEntry).creditAccount?.name ?? '',
            },
            {
              key: 'amount',
              label: 'Amount',
              render: (e) => formatCurrency((e as unknown as JournalEntry).amount),
            },
            {
              key: 'actions',
              label: 'Actions',
              render: (e) => (
                <button
                  type="button"
                  onClick={() => setDeleteEntryId((e as unknown as JournalEntry).id)}
                  className="rounded p-1 text-red-500 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ),
            },
          ]}
        />
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <Modal open={accountModal} onClose={() => setAccountModal(false)} title="Add Ledger Account">
        <div className="space-y-4">
          <Input label="Account Code" value={accountForm.code} onChange={(e) => setAccountForm({ ...accountForm, code: e.target.value })} placeholder="e.g. 1400" />
          <Input label="Account Name" value={accountForm.name} onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })} />
          <div>
            <label className="mb-1 block text-sm font-medium">Type</label>
            <select value={accountForm.type} onChange={(e) => setAccountForm({ ...accountForm, type: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              {ACCOUNT_TYPES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
            </select>
          </div>
          <Input label="Opening Balance" type="number" value={accountForm.balance} onChange={(e) => setAccountForm({ ...accountForm, balance: Number(e.target.value) })} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setAccountModal(false)}>Cancel</Button>
            <Button onClick={handleCreateAccount} isLoading={saving}>Create</Button>
          </div>
        </div>
      </Modal>

      <Modal open={entryModal} onClose={() => setEntryModal(false)} title="New Journal Entry" size="lg">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Date" type="date" value={entryForm.date} onChange={(e) => setEntryForm({ ...entryForm, date: e.target.value })} />
            <Input label="Reference" value={entryForm.reference} onChange={(e) => setEntryForm({ ...entryForm, reference: e.target.value })} placeholder="Optional" />
          </div>
          <Input label="Description" value={entryForm.description} onChange={(e) => setEntryForm({ ...entryForm, description: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Debit Account</label>
              <select value={entryForm.debitAccountId} onChange={(e) => setEntryForm({ ...entryForm, debitAccountId: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select account</option>
                {(summary?.accounts ?? []).map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Credit Account</label>
              <select value={entryForm.creditAccountId} onChange={(e) => setEntryForm({ ...entryForm, creditAccountId: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select account</option>
                {(summary?.accounts ?? []).map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
              </select>
            </div>
          </div>
          <Input label="Amount" type="number" value={entryForm.amount} onChange={(e) => setEntryForm({ ...entryForm, amount: Number(e.target.value) })} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setEntryModal(false)}>Cancel</Button>
            <Button onClick={handleCreateEntry} isLoading={saving}>Record Entry</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteEntryId}
        onClose={() => setDeleteEntryId(null)}
        onConfirm={async () => {
          if (!deleteEntryId) return;
          try {
            await accountingApi.deleteEntry(deleteEntryId);
            toast.success('Entry deleted');
            setDeleteEntryId(null);
            load();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Failed to delete');
          }
        }}
        title="Delete Journal Entry"
        message="This will reverse the account balances. Continue?"
      />

      <ConfirmDialog
        open={!!deleteAccountId}
        onClose={() => setDeleteAccountId(null)}
        onConfirm={async () => {
          if (!deleteAccountId) return;
          try {
            await accountingApi.deleteAccount(deleteAccountId);
            toast.success('Account deleted');
            setDeleteAccountId(null);
            load();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Failed to delete');
          }
        }}
        title="Delete Account"
        message="Permanently delete this ledger account?"
      />
    </div>
  );
}
