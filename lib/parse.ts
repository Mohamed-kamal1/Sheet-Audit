import type { Dataset, DataRow } from './types';
import { inferColumns } from './audit';

export async function parseFile(file: File): Promise<Dataset> {
  const name = file.name;
  const ext = name.split('.').pop()?.toLowerCase();

  if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
    return parseCsv(file);
  }
  if (ext === 'xls' || ext === 'xlsx' || ext === 'xlsm') {
    return parseXlsx(file);
  }
  throw new Error(`Unsupported file type: .${ext}`);
}

async function parseCsv(file: File): Promise<Dataset> {
  const Papa = (await import('papaparse')).default;
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const rows = (result.data as DataRow[]).map((r) =>
          Object.fromEntries(
            Object.entries(r).map(([k, v]) => [
              k,
              v === '' || v === null || v === undefined ? null : v,
            ])
          )
        ) as DataRow[];
        const columns = inferColumns(rows);
        resolve({
          name: file.name,
          source: 'upload',
          columns,
          rows,
          uploadedAt: new Date().toISOString(),
        });
      },
      error: (err: unknown) => reject(err),
    });
  });
}

async function parseXlsx(file: File): Promise<Dataset> {
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: null,
    raw: true,
  });
  const rows: DataRow[] = json.map((r) => {
    const out: DataRow = {};
    Object.entries(r).forEach(([k, v]) => {
      out[k] = (v === null || v === undefined || v === '' ? null : v) as DataRow[string];
    });
    return out;
  });
  const columns = inferColumns(rows);
  return {
    name: file.name,
    source: 'upload',
    columns,
    rows,
    uploadedAt: new Date().toISOString(),
  };
}
