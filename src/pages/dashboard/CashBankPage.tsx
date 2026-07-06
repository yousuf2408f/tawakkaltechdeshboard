import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Wallet, Landmark, ArrowDownLeft, ArrowLeftRight, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/dashboard/PageHeader';
import { DataTable } from '../../components/dashboard/DataTable';
import { Pagination } from '../../components/dashboard/Pagination';
import { StatCard } from '../../components/dashboard/StatCard';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { cashBankApi, type CashBankSummary, type CashTransaction } from '../../services/api';
import type { Account } from '../../services/api';
import { formatCurrency, formatDate } from '../../utils/format';

const TX_TYPES: Record<string, { label: string; color: string }> = {
  deposit: { label: 'Deposit', color: 'text-emerald-600' },
  withdrawal: { label: 'Withdrawal', color: 'text-red-600' },
  transfer_in: { label: 'Transfer In', color: 'text-blue-600' },
  transfer_out: { label: 'Transfer Out', color: 'text-amber-600' },
  transfer: { label: 'Transfer', color: 'text-purple-600' },
};

export function CashBankPage() {
  const [summary, setSummary] = useState<CashBankSummary | null>(null);
  const [transactions, setTransactions] = useState<CashTransaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [accountFilter, setAccountFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [txModal, setTxModal] = useState(false);
  const [accountModal, setAccountModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [txForm, setTxForm] = useState({
    accountId: '',
    type: 'deposit',
    amount: 0,
    description: '',
    date: new Date().toISOString().split('T')[0],
    relatedAccountId: '',
  });
  const [accountForm, setAccountForm] = useState({ name: '', type: 'cash', balance: 0 });
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null);
  const [deleteAccountId, setDeleteAccountId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = { page: String(page), limit: '10' };
      if (accountFilter) params.accountId = accountFilter;
      const [summaryRes, txRes, accountsRes] = await Promise.all([
        cashBankApi.getSummary(),
        cashBankApi.getTransactions(params),
        cashBankApi.getAccounts(),
      ]);
      setSummary(summaryRes);
      setTransactions(txRes.items);
      setTotalPages(txRes.totalPages);
      setAccounts(accountsRes);
    } catch {
      toast.error('Failed to load cash & bank data');
    } finally {
      setLoading(false);
    }
  }, [page, accountFilter]);

  useEffect(() => { load(); }, [load]);

  const handleTransaction = async () => {
    if (!txForm.accountId || !txForm.amount) {
      toast.error('Account and amount are required');
      return;
    }
    if (txForm.type === 'transfer' && !txForm.relatedAccountId) {
      toast.error('Select destination account for transfer');
      return;
    }
    try {
      setSaving(true);
      await cashBankApi.createTransaction(txForm);
      toast.success('Transaction recorded');
      setTxModal(false);
      setTxForm({
        accountId: '',
        type: 'deposit',
        amount: 0,
        description: '',
        date: new Date().toISOString().split('T')[0],
        relatedAccountId: '',
      });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record transaction');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAccount = async () => {
    if (!accountForm.name) {
      toast.error('Account name is required');
      return;
    }
    try {
      setSaving(true);
      await cashBankApi.createAccount(accountForm);
      toast.success('Account created');
      setAccountModal(false);
      setAccountForm({ name: '', type: 'cash', balance: 0 });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create account');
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
        title="Cash & Bank"
        description="Manage cash and bank accounts, deposits, withdrawals, and transfers"
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setAccountModal(true)}>
              <Plus className="mr-1 h-4 w-4" />Add Account
            </Button>
            <Button onClick={() => setTxModal(true)}>
              <ArrowLeftRight className="mr-1 h-4 w-4" />New Transaction
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Cash Balance" value={formatCurrency(summary?.cashTotal ?? 0)} icon={Wallet} color="green" />
        <StatCard title="Bank Balance" value={formatCurrency(summary?.bankTotal ?? 0)} icon={Landmark} color="brand" />
        <StatCard title="Total Liquidity" value={formatCurrency(summary?.grandTotal ?? 0)} icon={ArrowDownLeft} color="purple" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(summary?.accounts ?? []).map((acc) => (
          <div
            key={acc.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 capitalize">{acc.type} Account</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">{acc.name}</p>
              </div>
              <div className="flex items-center gap-2">
                {acc.type === 'cash' ? (
                  <Wallet className="h-8 w-8 text-emerald-500" />
                ) : (
                  <Landmark className="h-8 w-8 text-brand-500" />
                )}
                <button
                  type="button"
                  onClick={() => setDeleteAccountId(acc.id)}
                  className="rounded-lg p-1.5 text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950"
                  aria-label={`Delete ${acc.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
              {formatCurrency(acc.balance)}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Transaction History</h2>
          <select
            value={accountFilter}
            onChange={(e) => { setAccountFilter(e.target.value); setPage(1); }}
            className="rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">All Accounts</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <DataTable
          isLoading={loading}
          data={transactions as unknown as Record<string, unknown>[]}
          columns={[
            { key: 'date', label: 'Date', render: (t) => formatDate((t as unknown as CashTransaction).date) },
            { key: 'account', label: 'Account', render: (t) => (t as unknown as CashTransaction).account?.name ?? '' },
            {
              key: 'type',
              label: 'Type',
              render: (t) => {
                const type = (t as unknown as CashTransaction).type;
                const info = TX_TYPES[type] ?? { label: type, color: '' };
                return <span className={`font-medium ${info.color}`}>{info.label}</span>;
              },
            },
            {
              key: 'amount',
              label: 'Amount',
              render: (t) => {
                const tx = t as unknown as CashTransaction;
                const isOut = tx.type === 'withdrawal' || tx.type === 'transfer_out';
                return (
                  <span className={isOut ? 'text-red-600' : 'text-emerald-600'}>
                    {isOut ? '-' : '+'}{formatCurrency(tx.amount)}
                  </span>
                );
              },
            },
            { key: 'description', label: 'Description', render: (t) => String((t as unknown as CashTransaction).description ?? '-') },
            {
              key: 'actions',
              label: 'Actions',
              render: (t) => (
                <button
                  type="button"
                  onClick={() => setDeleteTxId((t as unknown as CashTransaction).id)}
                  className="rounded p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                  aria-label="Delete transaction"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ),
            },
          ]}
          emptyMessage="No transactions yet"
        />
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <Modal open={txModal} onClose={() => setTxModal(false)} title="New Transaction" size="md">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Account</label>
            <select value={txForm.accountId} onChange={(e) => setTxForm({ ...txForm, accountId: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select account</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.type})</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Transaction Type</label>
            <select value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="deposit">Deposit</option>
              <option value="withdrawal">Withdrawal</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>
          {txForm.type === 'transfer' && (
            <div>
              <label className="mb-1 block text-sm font-medium">Transfer To</label>
              <select value={txForm.relatedAccountId} onChange={(e) => setTxForm({ ...txForm, relatedAccountId: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select destination</option>
                {accounts.filter((a) => a.id !== txForm.accountId).map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
          )}
          <Input label="Amount" type="number" value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: Number(e.target.value) })} />
          <Input label="Date" type="date" value={txForm.date} onChange={(e) => setTxForm({ ...txForm, date: e.target.value })} />
          <Input label="Description" value={txForm.description} onChange={(e) => setTxForm({ ...txForm, description: e.target.value })} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setTxModal(false)}>Cancel</Button>
            <Button onClick={handleTransaction} isLoading={saving}>Record</Button>
          </div>
        </div>
      </Modal>

      <Modal open={accountModal} onClose={() => setAccountModal(false)} title="Add Cash/Bank Account">
        <div className="space-y-4">
          <Input label="Account Name" value={accountForm.name} onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })} />
          <div>
            <label className="mb-1 block text-sm font-medium">Type</label>
            <select value={accountForm.type} onChange={(e) => setAccountForm({ ...accountForm, type: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="cash">Cash</option>
              <option value="bank">Bank</option>
            </select>
          </div>
          <Input label="Opening Balance" type="number" value={accountForm.balance} onChange={(e) => setAccountForm({ ...accountForm, balance: Number(e.target.value) })} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setAccountModal(false)}>Cancel</Button>
            <Button onClick={handleCreateAccount} isLoading={saving}>Create</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTxId}
        onClose={() => setDeleteTxId(null)}
        onConfirm={async () => {
          if (!deleteTxId) return;
          try {
            await cashBankApi.deleteTransaction(deleteTxId);
            toast.success('Transaction deleted');
            setDeleteTxId(null);
            load();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Failed to delete transaction');
          }
        }}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction? Account balances will be adjusted."
      />

      <ConfirmDialog
        open={!!deleteAccountId}
        onClose={() => setDeleteAccountId(null)}
        onConfirm={async () => {
          if (!deleteAccountId) return;
          try {
            await cashBankApi.deleteAccount(deleteAccountId);
            toast.success('Account deleted');
            setDeleteAccountId(null);
            load();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Failed to delete account');
          }
        }}
        title="Delete Account"
        message="Are you sure you want to delete this account? It must have no transactions."
      />
    </div>
  );
}
