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
import { suppliersApi, type Supplier } from '../../services/api';
import { formatCurrency } from '../../utils/format';

export function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewSupplier, setViewSupplier] = useState<Supplier | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await suppliersApi.list({ page: String(page), limit: '10', search });
      setSuppliers(res.items);
      setTotalPages(res.totalPages);
    } catch { toast.error('Failed to load suppliers'); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (!form.name) { toast.error('Name is required'); return; }
    try {
      setSaving(true);
      if (editingId) { await suppliersApi.update(editingId, form); toast.success('Supplier updated'); }
      else { await suppliersApi.create(form); toast.success('Supplier created'); }
      setModalOpen(false); load();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title="Suppliers" description="Manage suppliers and outstanding payments" onAdd={() => { setEditingId(null); setForm({ name: '', email: '', phone: '', address: '' }); setModalOpen(true); }} />
      <div className="mb-4"><input type="search" placeholder="Search suppliers..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="w-full max-w-sm rounded-xl border px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
      <DataTable isLoading={loading} data={suppliers as unknown as Record<string, unknown>[]} columns={[
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email', render: (s) => String((s as unknown as Supplier).email ?? '-') },
        { key: 'phone', label: 'Phone', render: (s) => String((s as unknown as Supplier).phone ?? '-') },
        { key: 'outstandingPayments', label: 'Outstanding', render: (s) => formatCurrency((s as unknown as Supplier).outstandingPayments ?? 0) },
        { key: 'actions', label: 'Actions', render: (s) => {
          const sup = s as unknown as Supplier;
          return (<div className="flex gap-1">
            <button type="button" onClick={async () => { try { setViewSupplier(await suppliersApi.get(sup.id)); } catch { toast.error('Failed'); } }} className="rounded p-1 hover:bg-slate-100"><Eye className="h-4 w-4" /></button>
            <button type="button" onClick={() => { setEditingId(sup.id); setForm({ name: sup.name, email: sup.email ?? '', phone: sup.phone ?? '', address: sup.address ?? '' }); setModalOpen(true); }} className="rounded p-1 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
            <button type="button" onClick={() => setDeleteId(sup.id)} className="rounded p-1 text-red-500"><Trash2 className="h-4 w-4" /></button>
          </div>);
        }},
      ]} />
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Supplier' : 'Add Supplier'}>
        <div className="space-y-4">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleSave} isLoading={saving}>Save</Button></div>
        </div>
      </Modal>
      <Modal open={!!viewSupplier} onClose={() => setViewSupplier(null)} title={viewSupplier?.name ?? ''} size="lg">
        {viewSupplier && (
          <div>
            <p className="mb-2 text-sm"><strong>Outstanding Payments:</strong> {formatCurrency(viewSupplier.outstandingPayments ?? 0)}</p>
            <h3 className="mb-2 font-medium">Purchase History</h3>
            <DataTable data={(viewSupplier.purchases as Record<string, unknown>[]) ?? []} columns={[
              { key: 'invoiceNumber', label: 'Invoice' },
              { key: 'total', label: 'Total', render: (p) => formatCurrency(Number((p as Record<string, unknown>).total)) },
            ]} emptyMessage="No purchases yet" />
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={async () => { if (deleteId) { try { await suppliersApi.delete(deleteId); toast.success('Deleted'); setDeleteId(null); load(); } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed'); } } }} title="Delete Supplier" message="Permanently delete this supplier?" />
    </div>
  );
}
