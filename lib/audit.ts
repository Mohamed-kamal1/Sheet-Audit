import type {
  AuditConfig,
  AuditIssue,
  AuditResult,
  CellValue,
  ColumnMeta,
  ColumnRule,
  DataRow,
  Dataset,
  IssueSeverity,
} from './types';

const DATE_REGEX_LIST = [
  /^\d{4}-\d{2}-\d{2}$/,
  /^\d{1,2}\/\d{1,2}\/\d{2,4}$/,
  /^\d{1,2}-\d{1,2}-\d{2,4}$/,
  /^\d{4}\/\d{1,2}\/\d{1,2}$/,
];

function looksLikeDate(value: string): boolean {
  return DATE_REGEX_LIST.some((re) => re.test(value));
}

export function parseNumber(value: CellValue): number | null {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/[$,€£\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function detectType(key: string, rows: DataRow[]): ColumnMeta['type'] {
  let numeric = 0;
  let date = 0;
  let bool = 0;
  let currency = 0;
  let total = 0;
  for (const row of rows) {
    const v = row[key];
    if (v === null || v === undefined || v === '') continue;
    total++;
    if (typeof v === 'boolean') {
      bool++;
      continue;
    }
    if (typeof v === 'number') {
      numeric++;
      continue;
    }
    const s = String(v);
    if (/[€$£]\s?\d/.test(s)) {
      currency++;
      continue;
    }
    if (looksLikeDate(s)) {
      date++;
      continue;
    }
    const n = parseNumber(s);
    if (n !== null) numeric++;
  }
  if (total === 0) return 'text';
  if (currency / total > 0.4) return 'currency';
  if (numeric / total > 0.6) return 'number';
  if (date / total > 0.6) return 'date';
  if (bool / total > 0.6) return 'boolean';
  return 'text';
}

export function inferColumns(rows: DataRow[]): ColumnMeta[] {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  const criticalKeys = new Set([
    'id',
    'invoice_id',
    'customer_id',
    'order_id',
    'email',
    'date',
    'amount',
    'total',
  ]);
  return keys.map((key) => {
    const type = detectType(key, rows);
    const critical =
      criticalKeys.has(key.toLowerCase()) ||
      key.toLowerCase().includes('id') ||
      key.toLowerCase() === 'amount' ||
      key.toLowerCase() === 'total';
    return { key, label: key, type, critical };
  });
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function mad(values: number[], med: number): number {
  if (values.length === 0) return 0;
  const deviations = values.map((v) => Math.abs(v - med));
  return median(deviations);
}

export function defaultConfig(columns: ColumnMeta[]): AuditConfig {
  const criticalColumns = new Set<string>();
  const columnRules: Record<string, ColumnRule> = {};
  columns.forEach((c) => {
    if (c.critical) criticalColumns.add(c.key);
    if (c.key.toLowerCase().includes('email')) {
      columnRules[c.key] = { emailFormat: true };
    }
  });
  return {
    criticalColumns,
    outlierSensitivity: 6,
    expectedDateFormat: 'auto',
    columnRules,
  };
}

const FORMAT_REGEX: Record<Exclude<AuditConfig['expectedDateFormat'], 'auto'>, RegExp> = {
  'YYYY-MM-DD': /^\d{4}-\d{2}-\d{2}$/,
  'MM/DD/YYYY': /^\d{1,2}\/\d{1,2}\/\d{2,4}$/,
  'DD-MM-YYYY': /^\d{1,2}-\d{1,2}-\d{2,4}$/,
  'YYYY/MM/DD': /^\d{4}\/\d{1,2}\/\d{1,2}$/,
};

function dateMatchesFormat(value: string, format: AuditConfig['expectedDateFormat']): boolean {
  if (format === 'auto') return looksLikeDate(value);
  return FORMAT_REGEX[format].test(value);
}

export function auditDataset(dataset: Dataset, config: AuditConfig): AuditResult {
  const { rows, columns } = dataset;
  const issues: AuditIssue[] = [];
  const perColumnMap = new Map<string, { errors: number; warnings: number }>();
  const perCategoryMap = new Map<string, number>();

  columns.forEach((c) =>
    perColumnMap.set(c.key, { errors: 0, warnings: 0 })
  );

  const isCritical = (key: string) => config.criticalColumns.has(key);

  // Duplicate key detection on critical id-like columns
  const keyColumns = columns.filter(
    (c) =>
      isCritical(c.key) &&
      (c.key.toLowerCase().includes('id') ||
        c.key.toLowerCase() === 'invoice' ||
        c.key.toLowerCase() === 'order')
  );

  const seenKeys = new Map<string, number[]>();
  keyColumns.forEach((col) => {
    rows.forEach((row, idx) => {
      const v = row[col.key];
      const key = v === null || v === '' ? '' : String(v);
      if (!key) return;
      if (!seenKeys.has(key)) seenKeys.set(key, []);
      seenKeys.get(key)!.push(idx);
    });
  });

  let duplicates = 0;
  seenKeys.forEach((indices, key) => {
    if (indices.length > 1) {
      duplicates += indices.length - 1;
      indices.slice(1).forEach((idx) => {
        const col = keyColumns.find((c) => rows[idx][c.key] !== undefined) || keyColumns[0];
        issues.push({
          id: `dup-${idx}-${col?.key}`,
          row: idx,
          column: col?.key || 'id',
          type: 'duplicate_key',
          severity: 'critical',
          message: `Duplicate key "${key}" already appears earlier`,
          value: key,
        });
        const entry = perColumnMap.get(col?.key || 'id');
        if (entry) entry.errors++;
        perCategoryMap.set('Duplicate Key', (perCategoryMap.get('Duplicate Key') || 0) + 1);
      });
    }
  });

  // Per-cell checks
  const numericSeries = new Map<string, number[]>();
  columns.forEach((col) => {
    if (col.type === 'number' || col.type === 'currency') {
      const series: number[] = [];
      rows.forEach((row) => {
        const n = parseNumber(row[col.key]);
        if (n !== null) series.push(n);
      });
      numericSeries.set(col.key, series);
    }
  });

  // Pre-compute uniqueness sets for columns with unique rule
  const uniqueValueMaps = new Map<string, Map<string, number[]>>();
  columns.forEach((col) => {
    const rule: ColumnRule | undefined = config.columnRules[col.key];
    if (rule?.unique) {
      const seen = new Map<string, number[]>();
      rows.forEach((row, idx) => {
        const v = row[col.key];
        const key = v === null || v === '' ? '' : String(v);
        if (!key) return;
        if (!seen.has(key)) seen.set(key, []);
        seen.get(key)!.push(idx);
      });
      uniqueValueMaps.set(col.key, seen);
    }
  });

  rows.forEach((row, idx) => {
    columns.forEach((col) => {
      const v = row[col.key];
      const isEmpty = v === null || v === undefined || v === '';
      const entry = perColumnMap.get(col.key)!;

      if (isEmpty) {
        if (isCritical(col.key)) {
          issues.push({
            id: `empty-${idx}-${col.key}`,
            row: idx,
            column: col.key,
            type: 'empty_critical',
            severity: 'critical',
            message: `Missing value in required column "${col.label}"`,
            value: v,
          });
          entry.errors++;
          perCategoryMap.set('Empty Critical', (perCategoryMap.get('Empty Critical') || 0) + 1);
        } else {
          issues.push({
            id: `emptyo-${idx}-${col.key}`,
            row: idx,
            column: col.key,
            type: 'empty_optional',
            severity: 'info',
            message: `Empty cell in optional column "${col.label}"`,
            value: v,
          });
          perCategoryMap.set('Empty Optional', (perCategoryMap.get('Empty Optional') || 0) + 1);
        }
        return;
      }

      // Date consistency
      if (col.type === 'date' && typeof v === 'string') {
        if (!dateMatchesFormat(v, config.expectedDateFormat)) {
          issues.push({
            id: `date-${idx}-${col.key}`,
            row: idx,
            column: col.key,
            type: 'date_inconsistent',
            severity: 'warning',
            message: `Date "${v}" does not match expected format`,
            value: v,
          });
          entry.warnings++;
          perCategoryMap.set('Date Inconsistent', (perCategoryMap.get('Date Inconsistent') || 0) + 1);
        }
      }

      // Type mismatch
      if (col.type === 'number' || col.type === 'currency') {
        const n = parseNumber(v);
        if (n === null) {
          issues.push({
            id: `type-${idx}-${col.key}`,
            row: idx,
            column: col.key,
            type: 'type_mismatch',
            severity: 'warning',
            message: `Expected number, got "${v}"`,
            value: v,
          });
          entry.warnings++;
          perCategoryMap.set('Type Mismatch', (perCategoryMap.get('Type Mismatch') || 0) + 1);
        } else {
          // Outlier detection via MAD
          const series = numericSeries.get(col.key) || [];
          if (series.length > 8) {
            const med = median(series);
            const m = mad(series, med);
            const threshold = config.outlierSensitivity;
            if (m > 0 && Math.abs(n - med) > threshold * m) {
              issues.push({
                id: `out-${idx}-${col.key}`,
                row: idx,
                column: col.key,
                type: 'numeric_outlier',
                severity: 'warning',
                message: `Value ${n} is a statistical outlier in "${col.label}"`,
                value: v,
              });
              entry.warnings++;
              perCategoryMap.set('Numeric Outlier', (perCategoryMap.get('Numeric Outlier') || 0) + 1);
            }
          }
        }
      }

      // Column-level rules: email format, allowed values, uniqueness
      const rule: ColumnRule | undefined = config.columnRules[col.key];
      if (rule) {
        if (rule.emailFormat && typeof v === 'string') {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
            issues.push({
              id: `email-${idx}-${col.key}`,
              row: idx,
              column: col.key,
              type: 'invalid_email',
              severity: 'warning',
              message: `"${v}" is not a valid email address`,
              value: v,
            });
            entry.warnings++;
            perCategoryMap.set('Invalid Email', (perCategoryMap.get('Invalid Email') || 0) + 1);
          }
        }
        if (rule.allowedValues && rule.allowedValues.length > 0 && typeof v === 'string') {
          if (!rule.allowedValues.includes(v)) {
            issues.push({
              id: `allowed-${idx}-${col.key}`,
              row: idx,
              column: col.key,
              type: 'value_not_allowed',
              severity: 'warning',
              message: `"${v}" is not in the allowed values for "${col.label}"`,
              value: v,
            });
            entry.warnings++;
            perCategoryMap.set('Value Not Allowed', (perCategoryMap.get('Value Not Allowed') || 0) + 1);
          }
        }
        if (rule.unique) {
          const seen = uniqueValueMaps.get(col.key);
          if (seen) {
            const key = String(v);
            const indices = seen.get(key);
            if (indices && indices.length > 1 && indices.indexOf(idx) > 0) {
              issues.push({
                id: `dupval-${idx}-${col.key}`,
                row: idx,
                column: col.key,
                type: 'duplicate_value',
                severity: 'critical',
                message: `Duplicate value "${v}" in unique column "${col.label}"`,
                value: v,
              });
              entry.errors++;
              perCategoryMap.set('Duplicate Value', (perCategoryMap.get('Duplicate Value') || 0) + 1);
            }
          }
        }
      }
    });
  });

  const errorCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const totalChecks = rows.length * columns.length;
  const penalty = (errorCount * 3 + warningCount) / Math.max(totalChecks, 1);
  const healthScore = Math.max(0, Math.min(100, Math.round(100 - penalty * 100)));

  const perColumnErrors = Array.from(perColumnMap.entries())
    .map(([column, v]) => ({ column, errors: v.errors, warnings: v.warnings }))
    .filter((v) => v.errors > 0 || v.warnings > 0)
    .sort((a, b) => b.errors + b.warnings - (a.errors + a.warnings));

  const perCategory = Array.from(perCategoryMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const columnHealth = columns.map((col) => {
    const entry = perColumnMap.get(col.key) || { errors: 0, warnings: 0 };
    let emptyCells = 0;
    rows.forEach((row) => {
      const v = row[col.key];
      if (v === null || v === undefined || v === '') emptyCells++;
    });
    const totalCells = rows.length;
    const penalty = (entry.errors * 3 + entry.warnings + emptyCells * 0.5) / Math.max(totalCells, 1);
    const colHealth = Math.max(0, Math.min(100, Math.round(100 - penalty * 100)));
    return {
      column: col.key,
      label: col.label,
      type: col.type,
      critical: col.critical,
      totalCells,
      emptyCells,
      errors: entry.errors,
      warnings: entry.warnings,
      healthScore: colHealth,
    };
  });

  return {
    totalRows: rows.length,
    totalColumns: columns.length,
    issues,
    duplicates,
    errorCount,
    warningCount,
    healthScore,
    perColumnErrors,
    perCategory,
    columnHealth,
  };
}

export function severityColor(severity: IssueSeverity): string {
  switch (severity) {
    case 'critical':
      return 'text-red-600';
    case 'warning':
      return 'text-amber-600';
    case 'info':
      return 'text-sky-600';
  }
}
