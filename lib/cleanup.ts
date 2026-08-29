import type { AuditConfig, AuditResult, ColumnMeta, DataRow, Dataset } from './types';
import { parseNumber } from './audit';

export type FixType =
  | 'trimWhitespace'
  | 'standardizeDates'
  | 'fillEmptyCritical'
  | 'removeDuplicates';

export type FixPreview = {
  type: FixType;
  label: string;
  description: string;
  affectedCells: number;
  affectedRows: number;
};

export type FixResult = {
  rows: DataRow[];
  changedCells: number;
  changedRows: number;
};

export function previewFix(
  dataset: Dataset,
  result: AuditResult,
  type: FixType
): FixPreview {
  const labels: Record<FixType, string> = {
    trimWhitespace: 'Trim whitespace',
    standardizeDates: 'Standardize dates to ISO',
    fillEmptyCritical: 'Fill empty critical cells',
    removeDuplicates: 'Remove duplicate rows',
  };
  const descriptions: Record<FixType, string> = {
    trimWhitespace: 'Removes leading/trailing spaces from all text cells',
    standardizeDates: 'Converts all date columns to YYYY-MM-DD format',
    fillEmptyCritical: 'Fills missing values in required columns with a placeholder',
    removeDuplicates: 'Removes rows with duplicate keys, keeping the first occurrence',
  };

  let affectedCells = 0;
  let affectedRows = 0;

  if (type === 'trimWhitespace') {
    dataset.rows.forEach((row) => {
      let rowChanged = false;
      dataset.columns.forEach((col) => {
        const v = row[col.key];
        if (typeof v === 'string' && v !== v.trim()) {
          affectedCells++;
          rowChanged = true;
        }
      });
      if (rowChanged) affectedRows++;
    });
  } else if (type === 'standardizeDates') {
    const dateCols = dataset.columns.filter((c) => c.type === 'date');
    dataset.rows.forEach((row) => {
      let rowChanged = false;
      dateCols.forEach((col) => {
        const v = row[col.key];
        if (typeof v === 'string' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
          const parsed = parseDate(v);
          if (parsed) {
            affectedCells++;
            rowChanged = true;
          }
        }
      });
      if (rowChanged) affectedRows++;
    });
  } else if (type === 'fillEmptyCritical') {
    const criticalCols = dataset.columns.filter((c) => c.critical);
    dataset.rows.forEach((row) => {
      let rowChanged = false;
      criticalCols.forEach((col) => {
        const v = row[col.key];
        if (v === null || v === undefined || v === '') {
          affectedCells++;
          rowChanged = true;
        }
      });
      if (rowChanged) affectedRows++;
    });
  } else if (type === 'removeDuplicates') {
    const dupIssues = result.issues.filter((i) => i.type === 'duplicate_key');
    const dupRows = new Set(dupIssues.map((i) => i.row));
    affectedCells = dupRows.size * dataset.columns.length;
    affectedRows = dupRows.size;
  }

  return {
    type,
    label: labels[type],
    description: descriptions[type],
    affectedCells,
    affectedRows,
  };
}

export function applyFix(
  dataset: Dataset,
  result: AuditResult,
  type: FixType
): FixResult {
  if (type === 'removeDuplicates') {
    const dupIssues = result.issues.filter((i) => i.type === 'duplicate_key');
    const dupRows = new Set(dupIssues.map((i) => i.row));
    const rows = dataset.rows.filter((_, idx) => !dupRows.has(idx));
    return {
      rows,
      changedCells: dupRows.size * dataset.columns.length,
      changedRows: dupRows.size,
    };
  }

  const rows = dataset.rows.map((row) => ({ ...row }));
  let changedCells = 0;
  let changedRows = 0;

  if (type === 'trimWhitespace') {
    rows.forEach((row) => {
      let rowChanged = false;
      dataset.columns.forEach((col) => {
        const v = row[col.key];
        if (typeof v === 'string' && v !== v.trim()) {
          row[col.key] = v.trim();
          changedCells++;
          rowChanged = true;
        }
      });
      if (rowChanged) changedRows++;
    });
  } else if (type === 'standardizeDates') {
    const dateCols = dataset.columns.filter((c) => c.type === 'date');
    rows.forEach((row) => {
      let rowChanged = false;
      dateCols.forEach((col) => {
        const v = row[col.key];
        if (typeof v === 'string' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
          const parsed = parseDate(v);
          if (parsed) {
            row[col.key] = parsed;
            changedCells++;
            rowChanged = true;
          }
        }
      });
      if (rowChanged) changedRows++;
    });
  } else if (type === 'fillEmptyCritical') {
    const criticalCols = dataset.columns.filter((c) => c.critical);
    rows.forEach((row) => {
      let rowChanged = false;
      criticalCols.forEach((col) => {
        const v = row[col.key];
        if (v === null || v === undefined || v === '') {
          row[col.key] = 'N/A';
          changedCells++;
          rowChanged = true;
        }
      });
      if (rowChanged) changedRows++;
    });
  }

  return { rows, changedCells, changedRows };
}

function parseDate(value: string): string | null {
  // Already ISO
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  // YYYY/MM/DD
  let m = value.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  // MM/DD/YYYY or M/D/YY
  m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (m) {
    const year = normalizeYear(m[3]);
    return `${year}-${pad(m[1])}-${pad(m[2])}`;
  }
  // DD-MM-YYYY
  m = value.match(/^(\d{1,2})-(\d{1,2})-(\d{2,4})$/);
  if (m) {
    const year = normalizeYear(m[3]);
    return `${year}-${pad(m[2])}-${pad(m[1])}`;
  }
  return null;
}

function pad(n: string): string {
  return n.padStart(2, '0');
}

function normalizeYear(y: string): string {
  if (y.length === 2) {
    const n = Number(y);
    return n >= 50 ? `19${y}` : `20${y}`;
  }
  return y;
}

export function previewAllFixes(
  dataset: Dataset,
  result: AuditResult
): FixPreview[] {
  return (['trimWhitespace', 'standardizeDates', 'fillEmptyCritical', 'removeDuplicates'] as FixType[]).map(
    (t) => previewFix(dataset, result, t)
  );
}
