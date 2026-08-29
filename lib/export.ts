import type { Dataset, DataRow } from './types';

export function exportCsv(dataset: Dataset): void {
  const { columns, rows } = dataset;
  const header = columns.map((c) => escapeCsv(c.label)).join(',');
  const body = rows
    .map((row) =>
      columns
        .map((c) => {
          const v = row[c.key];
          return v === null || v === undefined ? '' : escapeCsv(String(v));
        })
        .join(',')
    )
    .join('\n');
  const csv = `${header}\n${body}`;
  downloadBlob(csv, csvFilename(dataset.name, 'csv'), 'text/csv;charset=utf-8;');
}

export async function exportXlsx(dataset: Dataset): Promise<void> {
  const XLSX = await import('xlsx');
  const { columns, rows } = dataset;
  const aoa: unknown[][] = [columns.map((c) => c.label)];
  rows.forEach((row) => {
    aoa.push(columns.map((c) => row[c.key] ?? ''));
  });
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Audit Data');
  XLSX.writeFile(wb, xlsxFilename(dataset.name));
}

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function csvFilename(name: string, ext: string): string {
  const base = name.replace(/\.[^.]+$/, '');
  return `${base}-cleaned.${ext}`;
}

function xlsxFilename(name: string): string {
  const base = name.replace(/\.[^.]+$/, '');
  return `${base}-cleaned.xlsx`;
}

function downloadBlob(content: string, filename: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
