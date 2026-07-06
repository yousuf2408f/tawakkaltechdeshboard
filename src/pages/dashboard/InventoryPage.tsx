import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Pencil, Trash2, Eye } from 'lucide-react';
import { PageHeader } from '../../components/dashboard/PageHeader';
import { DataTable } from '../../components/dashboard/DataTable';
import { Pagination } from '../../components/dashboard/Pagination';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { productsApi, settingsApi, type Product } from '../../services/api';
import { formatCurrency } from '../../utils/format';

const emptyProduct = {
  name: '', sku: '', categoryId: '', purchasePrice: 0, sellingPrice: 0,
  stock: 0, minStock: 5, supplierId: '', barcode: '', status: 'active',
};

export function InventoryPage() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewProduct, setViewProduct] = useState<Product | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyProduct);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [productsRes, settingsRes] = await Promise.all([
        productsApi.list({ page: String(page), limit: '10', search }),
        settingsApi.get(),
      ]);
      setProducts(productsRes.items);
      setTotalPages(productsRes.totalPages);
      setCategories(settingsRes.categories);
    } catch {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (!form.name) { toast.error('Product name is required'); return; }
    try {
      setSaving(true);
      const data = { ...form, categoryId: form.categoryId || null, supplierId: form.supplierId || null };
      if (editingId) {
        await productsApi.update(editingId, data);
        toast.success('Product updated');
      } else {
        await productsApi.create(data);
        toast.success('Product created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Inventory" description="Manage products and stock levels" onAdd={() => { setEditingId(null); setForm(emptyProduct); setModalOpen(true); }} />

      <div className="mb-4 flex gap-3">
        <input type="search" placeholder="Search by name, SKU, barcode..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="w-full max-w-sm rounded-xl border px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
      </div>

      <DataTable isLoading={loading} data={products as unknown as Record<string, unknown>[]} columns={[
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Product' },
        { key: 'category', label: 'Category', render: (p) => (p as unknown as Product).category?.name ?? '-' },
        { key: 'stock', label: 'Stock', render: (p) => {
          const prod = p as unknown as Product;
          const low = prod.stock <= prod.minStock;
          return <span className={low ? 'font-semibold text-red-500' : ''}>{prod.stock}</span>;
        }},
        { key: 'purchasePrice', label: 'Purchase', render: (p) => formatCurrency((p as unknown as Product).purchasePrice) },
        { key: 'sellingPrice', label: 'Selling', render: (p) => formatCurrency((p as unknown as Product).sellingPrice) },
        { key: 'status', label: 'Status' },
        { key: 'actions', label: 'Actions', render: (p) => {
          const prod = p as unknown as Product;
          return (
            <div className="flex gap-1">
              <button type="button" onClick={() => setViewProduct(prod)} className="rounded p-1 hover:bg-slate-100"><Eye className="h-4 w-4" /></button>
              <button type="button" onClick={() => { setEditingId(prod.id); setForm({ name: prod.name, sku: prod.sku, categoryId: prod.categoryId ?? '', purchasePrice: prod.purchasePrice, sellingPrice: prod.sellingPrice, stock: prod.stock, minStock: prod.minStock, supplierId: prod.supplierId ?? '', barcode: prod.barcode ?? '', status: prod.status }); setModalOpen(true); }} className="rounded p-1 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
              <button type="button" onClick={() => setDeleteId(prod.id)} className="rounded p-1 text-red-500"><Trash2 className="h-4 w-4" /></button>
            </div>
          );
        }},
      ]} />
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Product' : 'Add Product'} size="lg">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Product Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} hint="Leave empty to auto-generate" />
          <div><label className="mb-1 block text-sm font-medium">Category</label>
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">None</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <Input label="Barcode" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
          <Input label="Purchase Price" type="number" value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: Number(e.target.value) })} />
          <Input label="Selling Price" type="number" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })} />
          <Input label="Stock" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
          <Input label="Minimum Stock" type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })} />
          <div><label className="mb-1 block text-sm font-medium">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="active">Active</option><option value="inactive">Inactive</option>
            </select></div>
        </div>
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} isLoading={saving}>Save</Button>
        </div>
      </Modal>

      <Modal open={!!viewProduct} onClose={() => setViewProduct(null)} title={viewProduct?.name ?? ''}>
        {viewProduct && (
          <div className="space-y-2 text-sm">
            <p><strong>SKU:</strong> {viewProduct.sku}</p>
            <p><strong>Category:</strong> {viewProduct.category?.name ?? '-'}</p>
            <p><strong>Stock:</strong> {viewProduct.stock} / Min: {viewProduct.minStock}</p>
            <p><strong>Purchase Price:</strong> {formatCurrency(viewProduct.purchasePrice)}</p>
            <p><strong>Selling Price:</strong> {formatCurrency(viewProduct.sellingPrice)}</p>
            <p><strong>Supplier:</strong> {viewProduct.supplier?.name ?? '-'}</p>
            <p><strong>Barcode:</strong> {viewProduct.barcode ?? '-'}</p>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={async () => {
        if (!deleteId) return;
        try { await productsApi.delete(deleteId); toast.success('Product deleted from database'); setDeleteId(null); load(); }
        catch (err) { toast.error(err instanceof Error ? err.message : 'Failed to delete'); }
      }} title="Delete Product" message="Are you sure you want to permanently delete this product from the database?" />
    </div>
  );
}
