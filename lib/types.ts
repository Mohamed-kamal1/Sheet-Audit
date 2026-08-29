export type CellValue = string | number | boolean | null;

export type DataRow = {
  [key: string]: CellValue;
};

export type ColumnMeta = {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'currency';
  critical: boolean;
};

export type IssueSeverity = 'critical' | 'warning' | 'info';

export type AuditIssue = {
  id: string;
  row: number;
  column: string;
  type:
    | 'empty_critical'
    | 'duplicate_key'
    | 'date_inconsistent'
    | 'numeric_outlier'
    | 'type_mismatch'
    | 'empty_optional'
    | 'invalid_email'
    | 'value_not_allowed'
    | 'duplicate_value';
  severity: IssueSeverity;
  message: string;
  value: CellValue;
};

export type ColumnHealth = {
  column: string;
  label: string;
  type: ColumnMeta['type'];
  critical: boolean;
  totalCells: number;
  emptyCells: number;
  errors: number;
  warnings: number;
  healthScore: number;
};

export type AuditResult = {
  totalRows: number;
  totalColumns: number;
  issues: AuditIssue[];
  duplicates: number;
  errorCount: number;
  warningCount: number;
  healthScore: number;
  perColumnErrors: { column: string; errors: number; warnings: number }[];
  perCategory: { category: string; count: number }[];
  columnHealth: ColumnHealth[];
};

export type EditEntry = {
  id: string;
  timestamp: string;
  rowIndex: number;
  column: string;
  oldValue: CellValue;
  newValue: CellValue;
  action: 'cell-edit' | 'auto-fix' | 'manual';
  source: string;
};

export type GridFilter =
  | { kind: 'none' }
  | { kind: 'severity'; severity: IssueSeverity }
  | { kind: 'category'; category: string }
  | { kind: 'column'; column: string }
  | { kind: 'duplicates' };

export type ColumnRule = {
  unique?: boolean;
  emailFormat?: boolean;
  allowedValues?: string[];
};

export type AuditConfig = {
  criticalColumns: Set<string>;
  outlierSensitivity: number;
  expectedDateFormat: 'auto' | 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD-MM-YYYY' | 'YYYY/MM/DD';
  columnRules: Record<string, ColumnRule>;
};

export type Dataset = {
  name: string;
  columns: ColumnMeta[];
  rows: DataRow[];
  source: 'sample' | 'upload';
  uploadedAt?: string;
};
