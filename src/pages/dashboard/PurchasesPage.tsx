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
import { purchasesApi, suppliersApi, productsApi, type Purchase } from '../../services/api';
import { formatCurrency, formatDate } from '../../utils/format';

interface PurchaseItemForm {
  productId: string;
  productName: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
}

const emptyForm = {
  supplierId: '',
  date: new Date().toISOString().split('T')[0],
  paidAmount: 0,
  notes: '',
  items: [{ productId: '', productName: '', quantity: 1, purchasePrice: 0, sellingPrice: 0 }] as PurchaseItemForm[],
};

export function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [suppliers, setSuppliers] = useState<{ id: string; name: string }[]>([]);
  const [products, setProducts] = useState<{ id: string; name: string }[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [purchasesRes, suppliersRes, productsRes] = await Promise.all([
        purchasesApi.list({ page: String(page), limit: '10', search }),
        suppliersApi.list({ limit: '100' }),
        productsApi.list({ limit: '100' }),
      ]);
      setPurchases(purchasesRes.items);
      setTotalPages(purchasesRes.totalPages);
      setSuppliers(suppliersRes.items);
      setProducts(productsRes.items);
    } catch {
      toast.error('Failed to load purchases');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const calcTotal = () => form.items.reduce((s, i) => s + i.quantity * i.purchasePrice, 0);

  const handleProductSelect = (index: number, productId: string) => {
    const product = products.find((p) => p.id === productId);
    const items = [...form.items];
    items[index] = { ...items[index], productId, productName: product?.name ?? '' };
    setForm({ ...form, items });
  };

  const handleSave = async () => {
    if (!form.items.length || form.items.some((i) => !i.productName)) {
      toast.error('Please add at least one product with a name');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        ...form,
        supplierId: form.supplierId || null,
        paidAmount: form.paidAmount || calcTotal(),
        items: form.items.map((i) => ({
          productId: i.productId || undefined,
          productName: i.productName,
          quantity: i.quantity,
          purchasePrice: i.purchasePrice,
          sellingPrice: i.sellingPrice,
        })),
      };
      if (editingId) {
        await purchasesApi.update(editingId, payload);
        toast.success('Purchase updated');
      } else {
        await purchasesApi.create(payload);
        toast.success('Purchase created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (purchase: Purchase) => {
    setEditingId(purchase.id);
    setForm({
      supplierId: purchase.supplierId ?? '',
      date: purchase.date.split('T')[0],
      paidAmount: purchase.paidAmount,
      notes: purchase.notes ?? '',
      items: purchase.items.map((i: Purchase['items'][number]) => ({
        productId: i.productId ?? '',
        productName: i.productName,
        quantity: i.quantity,
        purchasePrice: i.purchasePrice,
        sellingPrice: i.sellingPrice,
      })),
    });
    setModalOpen(true);
  };

  return (
    <div>
      <PageHeader title="Purchases" description="Manage purchase orders — selling price is entered manually" onAdd={() => { setEditingId(null); setForm(emptyForm); setModalOpen(true); }} addLabel="Create Purchase" />

      <div className="mb-4">
        <input type="search" placeholder="Search purchases..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="w-full max-w-sm rounded-xl border px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
      </div>

      <DataTable isLoading={loading} data={purchases as unknown as Record<string, unknown>[]} columns={[
        { key: 'invoiceNumber', label: 'Invoice' },
        { key: 'date', label: 'Date', render: (p) => formatDate((p as unknown as Purchase).date) },
        { key: 'supplier', label: 'Supplier', render: (p) => (p as unknown as Purchase).supplier?.name ?? 'N/A' },
        { key: 'total', label: 'Total', render: (p) => formatCurrency((p as unknown as Purchase).total) },
        { key: 'actions', label: 'Actions', render: (p) => {
          const purchase = p as unknown as Purchase;
          return (
            <div className="flex gap-1">
              <button type="button" onClick={() => openEdit(purchase)} className="rounded p-1 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
              <button type="button" onClick={() => setDeleteId(purchase.id)} className="rounded p-1 text-red-500"><Trash2 className="h-4 w-4" /></button>
            </div>
          );
        }},
      ]} />
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Purchase' : 'Create Purchase'} size="xl">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Supplier</label>
              <select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Supplier</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <Input label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <Input label="Paid Amount" type="number" value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: Number(e.target.value) })} />
          </div>

          <div className="space-y-3">
            <div className="flex justify-between"><h3 className="font-medium">Products</h3>
              <Button variant="secondary" onClick={() => setForm({ ...form, items: [...form.items, { productId: '', productName: '', quantity: 1, purchasePrice: 0, sellingPrice: 0 }] })}>Add Item</Button>
            </div>
            {form.items.map((item, idx) => (
              <div key={idx} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-6 dark:border-slate-700">
                <select value={item.productId} onChange={(e) => handleProductSelect(idx, e.target.value)} className="rounded-lg border px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800">
                  <option value="">New Product</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input placeholder="Product Name" value={item.productName} onChange={(e) => { const items = [...form.items]; items[idx].productName = e.target.value; setForm({ ...form, items }); }} className="rounded-lg border px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                <input type="number" placeholder="Qty" value={item.quantity} onChange={(e) => { const items = [...form.items]; items[idx].quantity = Number(e.target.value); setForm({ ...form, items }); }} className="rounded-lg border px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                <input type="number" placeholder="Purchase Price" value={item.purchasePrice} onChange={(e) => { const items = [...form.items]; items[idx].purchasePrice = Number(e.target.value); setForm({ ...form, items }); }} className="rounded-lg border px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                <input type="number" placeholder="Selling Price (manual)" value={item.sellingPrice} onChange={(e) => { const items = [...form.items]; items[idx].sellingPrice = Number(e.target.value); setForm({ ...form, items }); }} className="rounded-lg border px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800" title="Enter selling price manually" />
              </div>
            ))}
          </div>
          <p className="text-right font-bold">Total: {formatCurrency(calcTotal())}</p>
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} isLoading={saving}>Save Purchase</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={async () => { if (deleteId) { await purchasesApi.delete(deleteId); toast.success('Deleted'); setDeleteId(null); load(); } }} title="Delete Purchase" message="Delete this purchase? Inventory will be adjusted." />
    </div>
  );
}
