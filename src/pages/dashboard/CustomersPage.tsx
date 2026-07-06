import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Trash2, Eye } from 'lucide-react';
import { PageHeader } from '../../components/dashboard/PageHeader';
import { DataTable } from '../../components/dashboard/DataTable';
import { Pagination } from '../../components/dashboard/Pagination';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { customersApi, type Customer } from '../../services/api';
import { formatCurrency } from '../../utils/format';

export function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewCustomer, setViewCustomer] = useState<Customer | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await customersApi.list({ page: String(page), limit: '10', search });
      setCustomers(res.items);
      setTotalPages(res.totalPages);
    } catch { toast.error('Failed to load customers'); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (!form.name) { toast.error('Name is required'); return; }
    try {
      setSaving(true);
      if (editingId) { await customersApi.update(editingId, form); toast.success('Customer updated'); }
      else { await customersApi.create(form); toast.success('Customer created'); }
      setModalOpen(false); load();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed'); }
    finally { setSaving(false); }
  };

  const viewDetails = async (id: string) => {
    try {
      const customer = await customersApi.get(id);
      setViewCustomer(customer);
    } catch { toast.error('Failed to load customer'); }
  };

  return (
    <div>
      <PageHeader title="Customers" description="Manage customers and outstanding balances" onAdd={() => { setEditingId(null); setForm({ name: '', email: '', phone: '', address: '' }); setModalOpen(true); }} />
      <div className="mb-4"><input type="search" placeholder="Search customers..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="w-full max-w-sm rounded-xl border px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
      <DataTable isLoading={loading} data={customers as unknown as Record<string, unknown>[]} columns={[
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email', render: (c) => String((c as unknown as Customer).email ?? '-') },
        { key: 'phone', label: 'Phone', render: (c) => String((c as unknown as Customer).phone ?? '-') },
        { key: 'outstandingBalance', label: 'Outstanding', render: (c) => formatCurrency((c as unknown as Customer).outstandingBalance ?? 0) },
        { key: 'actions', label: 'Actions', render: (c) => {
          const cust = c as unknown as Customer;
          return (<div className="flex gap-1">
            <button type="button" onClick={() => viewDetails(cust.id)} className="rounded p-1 hover:bg-slate-100"><Eye className="h-4 w-4" /></button>
            <button type="button" onClick={() => { setEditingId(cust.id); setForm({ name: cust.name, email: cust.email ?? '', phone: cust.phone ?? '', address: cust.address ?? '' }); setModalOpen(true); }} className="rounded p-1 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
            <button type="button" onClick={() => setDeleteId(cust.id)} className="rounded p-1 text-red-500"><Trash2 className="h-4 w-4" /></button>
          </div>);
        }},
      ]} />
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Customer' : 'Add Customer'}>
        <div className="space-y-4">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleSave} isLoading={saving}>Save</Button></div>
        </div>
      </Modal>
      <Modal open={!!viewCustomer} onClose={() => setViewCustomer(null)} title={viewCustomer?.name ?? ''} size="lg">
        {viewCustomer && (
          <div>
            <p className="mb-2 text-sm"><strong>Outstanding Balance:</strong> {formatCurrency(viewCustomer.outstandingBalance ?? 0)}</p>
            <h3 className="mb-2 font-medium">Purchase History</h3>
            <DataTable data={(viewCustomer.sales as Record<string, unknown>[]) ?? []} columns={[
              { key: 'invoiceNumber', label: 'Invoice' },
              { key: 'total', label: 'Total', render: (s) => formatCurrency(Number((s as Record<string, unknown>).total)) },
            ]} emptyMessage="No sales yet" />
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={async () => { if (deleteId) { try { await customersApi.delete(deleteId); toast.success('Deleted'); setDeleteId(null); load(); } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed'); } } }} title="Delete Customer" message="Permanently delete this customer?" />
    </div>
  );
}
