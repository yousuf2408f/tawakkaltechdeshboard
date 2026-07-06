import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/dashboard/PageHeader';
import { DataTable } from '../../components/dashboard/DataTable';
import { Pagination } from '../../components/dashboard/Pagination';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { expensesApi, type Expense } from '../../services/api';
import { formatCurrency, formatDate } from '../../utils/format';

export function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ category: 'Office Expenses', amount: 0, description: '', billNumber: '', date: new Date().toISOString().split('T')[0] });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = { page: String(page), limit: '10' };
      if (categoryFilter) params.category = categoryFilter;
      const [expensesRes, cats] = await Promise.all([expensesApi.list(params), expensesApi.getCategories()]);
      setExpenses(expensesRes.items);
      setTotalPages(expensesRes.totalPages);
      setCategories(cats);
    } catch { toast.error('Failed to load expenses'); }
    finally { setLoading(false); }
  }, [page, categoryFilter]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (!form.amount) { toast.error('Amount is required'); return; }
    try {
      setSaving(true);
      if (editingId) { await expensesApi.update(editingId, form); toast.success('Expense updated'); }
      else { await expensesApi.create(form); toast.success('Expense added'); }
      setModalOpen(false); load();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title="Expenses" description="Track business expenses by category" onAdd={() => { setEditingId(null); setForm({ category: 'Office Expenses', amount: 0, description: '', billNumber: '', date: new Date().toISOString().split('T')[0] }); setModalOpen(true); }} />
      <div className="mb-4">
        <select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }} className="rounded-xl border px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <DataTable isLoading={loading} data={expenses as unknown as Record<string, unknown>[]} columns={[
        { key: 'date', label: 'Date', render: (e) => formatDate((e as unknown as Expense).date) },
        { key: 'category', label: 'Category' },
        { key: 'amount', label: 'Amount', render: (e) => formatCurrency((e as unknown as Expense).amount) },
        { key: 'description', label: 'Description', render: (e) => String((e as unknown as Expense).description ?? '-') },
        { key: 'billNumber', label: 'Bill #', render: (e) => String((e as unknown as Expense).billNumber ?? '-') },
        { key: 'actions', label: 'Actions', render: (e) => {
          const exp = e as unknown as Expense;
          return (<div className="flex gap-1">
            <button type="button" onClick={() => { setEditingId(exp.id); setForm({ category: exp.category, amount: exp.amount, description: exp.description ?? '', billNumber: exp.billNumber ?? '', date: exp.date.split('T')[0] }); setModalOpen(true); }} className="rounded p-1 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
            <button type="button" onClick={() => setDeleteId(exp.id)} className="rounded p-1 text-red-500"><Trash2 className="h-4 w-4" /></button>
          </div>);
        }},
      ]} />
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Expense' : 'Add Expense'}>
        <div className="space-y-4">
          <div><label className="mb-1 block text-sm font-medium">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></div>
          <Input label="Amount" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
          <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Input label="Bill Number" value={form.billNumber} onChange={(e) => setForm({ ...form, billNumber: e.target.value })} />
          <Input label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleSave} isLoading={saving}>Save</Button></div>
        </div>
      </Modal>
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={async () => { if (deleteId) { await expensesApi.delete(deleteId); toast.success('Deleted'); setDeleteId(null); load(); } }} title="Delete Expense" message="Delete this expense record?" />
    </div>
  );
}
