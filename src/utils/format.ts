export function formatCurrency(amount: number, currency = 'PKR'): string {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function exportToCsv(filename: string, columns: string[], data: Record<string, unknown>[]) {
  const header = columns.join(',');
  const rows = data.map((row) =>
    columns.map((col) => `"${String(row[col] ?? '').replace(/"/g, '""')}"`).join(','),
  );
  const csv = [header, ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToExcel(filename: string, columns: string[], data: Record<string, unknown>[]) {
  const header = columns.join('\t');
  const rows = data.map((row) => columns.map((col) => String(row[col] ?? '')).join('\t'));
  const tsv = [header, ...rows].join('\n');
  const blob = new Blob([tsv], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.xls`;
  a.click();
  URL.revokeObjectURL(url);
}

export function printInvoice(content: string, title: string) {
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`
    <html><head><title>${title}</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 40px; }
      table { width: 100%; border-collapse: collapse; margin-top: 20px; }
      th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
      th { background: #f5f5f5; }
      .header { text-align: center; margin-bottom: 30px; }
      .total { text-align: right; font-weight: bold; margin-top: 20px; }
    </style></head><body>${content}</body></html>
  `);
  win.document.close();
  win.print();
}
