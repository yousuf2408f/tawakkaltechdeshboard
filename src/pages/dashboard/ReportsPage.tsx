import { useState } from 'react';
import { toast } from 'sonner';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { PageHeader } from '../../components/dashboard/PageHeader';
import { DataTable } from '../../components/dashboard/DataTable';
import { Button } from '../../components/ui/Button';
import { reportsApi } from '../../services/api';
import { exportToCsv, exportToExcel, printInvoice } from '../../utils/format';

const reportTypes = [
  { id: 'sales', label: 'Sales Report' },
  { id: 'purchases', label: 'Purchase Report' },
  { id: 'profit', label: 'Profit Report' },
  { id: 'expenses', label: 'Expense Report' },
  { id: 'inventory', label: 'Inventory Report' },
  { id: 'customers', label: 'Customer Report' },
  { id: 'suppliers', label: 'Supplier Report' },
];

export function ReportsPage() {
  const [activeType, setActiveType] = useState('sales');
  const [columns, setColumns] = useState<string[]>([]);
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [from, setFrom] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]);
  const [to, setTo] = useState(new Date().toISOString().split('T')[0]);

  const loadReport = async (type: string) => {
    try {
      setLoading(true);
      setActiveType(type);
      const report = await reportsApi.get(type, { from, to });
      setColumns(report.columns);
      setData(report.data);
    } catch {
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    exportToCsv(`${activeType}-report`, columns, data);
    toast.success('CSV exported');
  };

  const handleExportExcel = () => {
    exportToExcel(`${activeType}-report`, columns, data);
    toast.success('Excel exported');
  };

  const handleExportPdf = () => {
    const rows = data.map((row) => `<tr>${columns.map((c) => `<td>${row[c]}</td>`).join('')}</tr>`).join('');
    printInvoice(
      `<h1>${reportTypes.find((r) => r.id === activeType)?.label}</h1><p>${from} to ${to}</p>
      <table><thead><tr>${columns.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`,
      'Report',
    );
  };

  return (
    <div>
      <PageHeader title="Reports" description="Generate and export business reports" />

      <div className="mb-6 flex flex-wrap gap-2">
        {reportTypes.map((r) => (
          <Button key={r.id} variant={activeType === r.id ? 'primary' : 'secondary'} onClick={() => loadReport(r.id)}>
            {r.label}
          </Button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-4">
        <div>
          <label className="mb-1 block text-sm font-medium">From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
        </div>
        <Button onClick={() => loadReport(activeType)} isLoading={loading}>Generate</Button>
        {data.length > 0 && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={handleExportCsv}><Download className="mr-1 h-4 w-4" />CSV</Button>
            <Button variant="secondary" onClick={handleExportExcel}><FileSpreadsheet className="mr-1 h-4 w-4" />Excel</Button>
            <Button variant="secondary" onClick={handleExportPdf}><FileText className="mr-1 h-4 w-4" />PDF</Button>
          </div>
        )}
      </div>

      <DataTable
        isLoading={loading}
        data={data}
        columns={columns.map((col) => ({ key: col, label: col }))}
        emptyMessage="Select a report type and click Generate"
      />
    </div>
  );
}
