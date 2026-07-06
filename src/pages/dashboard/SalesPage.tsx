import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Pencil, Trash2, Printer, Eye } from 'lucide-react';
import { PageHeader } from '../../components/dashboard/PageHeader';
import { DataTable } from '../../components/dashboard/DataTable';
import { Pagination } from '../../components/dashboard/Pagination';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { salesApi, customersApi, productsApi, type Sale } from '../../services/api';
import { formatCurrency, formatDate, printInvoice } from '../../utils/format';

interface SaleItemForm {
  productId: string;
  quantity: number;
  sellingPrice: number;
  discount: number;
  tax: number;
}

const emptyForm = {
  customerId: '',
  date: new Date().toISOString().split('T')[0],
  paymentMethod: 'cash',
  discount: 0,
  tax: 0,
  paidAmount: 0,
  notes: '',
  items: [{ productId: '', quantity: 1, sellingPrice: 0, discount: 0, tax: 0 }] as SaleItemForm[],
};

export function SalesPage() {
  const [searchParams] = useSearchParams();
  const [sales, setSales] = useState<Sale[]>([]);
  const [customers, setCustomers] = useState<{ id: string; name: string }[]>([]);
  const [products, setProducts] = useState<{ id: string; name: string; sellingPrice: number; stock: number }[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewSale, setViewSale] = useState<Sale | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [salesRes, customersRes, productsRes] = await Promise.all([
        salesApi.list({ page: String(page), limit: '10', search }),
        customersApi.list({ limit: '100' }),
        productsApi.list({ limit: '100', status: 'active' }),
      ]);
      setSales(salesRes.items);
      setTotalPages(salesRes.totalPages);
      setCustomers(customersRes.items);
      setProducts(productsRes.items);
    } catch {
      toast.error('Failed to load sales');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (sale: Sale) => {
    setEditingId(sale.id);
    setForm({
      customerId: sale.customerId ?? '',
      date: sale.date.split('T')[0],
      paymentMethod: sale.paymentMethod,
      discount: sale.discount,
      tax: sale.tax,
      paidAmount: sale.paidAmount,
      notes: sale.notes ?? '',
      items: sale.items.map((i: Sale['items'][number]) => ({
        productId: i.productId,
        quantity: i.quantity,
        sellingPrice: i.sellingPrice,
        discount: i.discount,
        tax: i.tax,
      })),
    });
    setModalOpen(true);
  };

  const handleProductChange = (index: number, productId: string) => {
    const product = products.find((p) => p.id === productId);
    const items = [...form.items];
    items[index] = {
      ...items[index],
      productId,
      sellingPrice: product?.sellingPrice ?? 0,
    };
    setForm({ ...form, items });
  };

  const calcTotal = () => {
    const subtotal = form.items.reduce(
      (s, i) => s + i.quantity * i.sellingPrice - i.discount + i.tax,
      0,
    );
    return subtotal - form.discount + form.tax;
  };

  const handleSave = async () => {
    if (!form.items.length || form.items.some((i) => !i.productId)) {
      toast.error('Please add at least one product');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        ...form,
        customerId: form.customerId || null,
        paidAmount: form.paidAmount || calcTotal(),
        items: form.items,
      };
      if (editingId) {
        await salesApi.update(editingId, payload);
        toast.success('Sale updated successfully');
      } else {
        await salesApi.create(payload);
        toast.success('Sale created successfully');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save sale');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await salesApi.delete(deleteId);
      toast.success('Sale deleted');
      setDeleteId(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  const handlePrint = (sale: Sale) => {
    const rows = sale.items
      .map(
        (i: Sale['items'][number]) =>
          `<tr><td>${i.product?.name ?? ''}</td><td>${i.quantity}</td><td>${formatCurrency(i.sellingPrice)}</td><td>${formatCurrency(i.total)}</td></tr>`,
      )
      .join('');
    printInvoice(
      `<div class="header"><h1>Tawakkal Tech</h1><h2>Invoice ${sale.invoiceNumber}</h2><p>Date: ${formatDate(sale.date)}</p><p>Customer: ${sale.customer?.name ?? 'Walk-in'}</p></div>
      <table><thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="total"><p>Subtotal: ${formatCurrency(sale.subtotal)}</p><p>Discount: ${formatCurrency(sale.discount)}</p><p>Tax: ${formatCurrency(sale.tax)}</p><p>Total: ${formatCurrency(sale.total)}</p></div>`,
      `Invoice ${sale.invoiceNumber}`,
    );
  };

  return (
    <div>
      <PageHeader title="Sales" description="Manage sales and invoices" onAdd={openCreate} addLabel="Create Sale" />

      <div className="mb-4">
        <input
          type="search"
          placeholder="Search invoices..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full max-w-sm rounded-xl border border-slate-200 px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      <DataTable
        isLoading={loading}
        data={sales as unknown as Record<string, unknown>[]}
        columns={[
          { key: 'invoiceNumber', label: 'Invoice' },
          { key: 'date', label: 'Date', render: (s) => formatDate((s as unknown as Sale).date) },
          { key: 'customer', label: 'Customer', render: (s) => (s as unknown as Sale).customer?.name ?? 'Walk-in' },
          { key: 'total', label: 'Total', render: (s) => formatCurrency((s as unknown as Sale).total) },
          { key: 'paymentMethod', label: 'Payment' },
          {
            key: 'actions',
            label: 'Actions',
            render: (s) => {
              const sale = s as unknown as Sale;
              return (
                <div className="flex gap-1">
                  <button type="button" onClick={() => setViewSale(sale)} className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"><Eye className="h-4 w-4" /></button>
                  <button type="button" onClick={() => openEdit(sale)} className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"><Pencil className="h-4 w-4" /></button>
                  <button type="button" onClick={() => handlePrint(sale)} className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"><Printer className="h-4 w-4" /></button>
                  <button type="button" onClick={() => setDeleteId(sale.id)} className="rounded p-1 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                </div>
              );
            },
          },
        ]}
      />
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Sale' : 'Create Sale'} size="xl">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Customer</label>
              <select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Walk-in Customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <Input label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <div>
              <label className="mb-1 block text-sm font-medium">Payment Method</label>
              <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="cash">Cash</option>
                <option value="bank">Bank</option>
                <option value="credit">Credit</option>
              </select>
            </div>
            <Input label="Paid Amount" type="number" value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: Number(e.target.value) })} />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Products</h3>
              <Button variant="secondary" onClick={() => setForm({ ...form, items: [...form.items, { productId: '', quantity: 1, sellingPrice: 0, discount: 0, tax: 0 }] })}>Add Item</Button>
            </div>
            {form.items.map((item, idx) => (
              <div key={idx} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-6 dark:border-slate-700">
                <select value={item.productId} onChange={(e) => handleProductChange(idx, e.target.value)} className="rounded-lg border px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 sm:col-span-2">
                  <option value="">Select Product</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Stock: {p.stock})</option>)}
                </select>
                <input type="number" placeholder="Qty" value={item.quantity} onChange={(e) => { const items = [...form.items]; items[idx].quantity = Number(e.target.value); setForm({ ...form, items }); }} className="rounded-lg border px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                <input type="number" placeholder="Price" value={item.sellingPrice} onChange={(e) => { const items = [...form.items]; items[idx].sellingPrice = Number(e.target.value); setForm({ ...form, items }); }} className="rounded-lg border px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                <input type="number" placeholder="Discount" value={item.discount} onChange={(e) => { const items = [...form.items]; items[idx].discount = Number(e.target.value); setForm({ ...form, items }); }} className="rounded-lg border px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                <input type="number" placeholder="Tax" value={item.tax} onChange={(e) => { const items = [...form.items]; items[idx].tax = Number(e.target.value); setForm({ ...form, items }); }} className="rounded-lg border px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Discount" type="number" value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} />
            <Input label="Tax" type="number" value={form.tax} onChange={(e) => setForm({ ...form, tax: Number(e.target.value) })} />
            <div className="flex items-end"><p className="text-lg font-bold">Total: {formatCurrency(calcTotal())}</p></div>
          </div>
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} isLoading={saving}>{editingId ? 'Update' : 'Create'} Sale</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!viewSale} onClose={() => setViewSale(null)} title={`Invoice ${viewSale?.invoiceNumber}`} size="lg">
        {viewSale && (
          <div className="space-y-3 text-sm">
            <p><strong>Customer:</strong> {viewSale.customer?.name ?? 'Walk-in'}</p>
            <p><strong>Date:</strong> {formatDate(viewSale.date)}</p>
            <p><strong>Payment:</strong> {viewSale.paymentMethod}</p>
            <DataTable
              data={viewSale.items as unknown as Record<string, unknown>[]}
              columns={[
                { key: 'product', label: 'Product', render: (i) => (i as { product?: { name: string } }).product?.name },
                { key: 'quantity', label: 'Qty' },
                { key: 'sellingPrice', label: 'Price', render: (i) => formatCurrency(Number((i as Record<string, unknown>).sellingPrice)) },
                { key: 'total', label: 'Total', render: (i) => formatCurrency(Number((i as Record<string, unknown>).total)) },
              ]}
            />
            <p className="text-right text-lg font-bold">Total: {formatCurrency(viewSale.total)}</p>
            <Button onClick={() => handlePrint(viewSale)}><Printer className="mr-2 h-4 w-4" />Print Invoice</Button>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Sale" message="Are you sure you want to delete this sale? Stock will be restored." />
    </div>
  );
}
