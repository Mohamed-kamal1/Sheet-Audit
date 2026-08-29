'use client';

import { useMemo, useState } from 'react';
import { Search, AlertTriangle, CheckCircle2, Pencil, Save, X, Undo2, Redo2, FilterX, ArrowUpDown, ArrowUp, ArrowDown, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { AuditResult, ColumnMeta, DataRow, GridFilter, IssueSeverity } from '@/lib/types';

type Props = {
  columns: ColumnMeta[];
  rows: DataRow[];
  result: AuditResult;
  onEdit: (rowIndex: number, column: string, value: string) => void;
  onDeleteRows?: (rowIndices: number[]) => void;
  externalFilter?: GridFilter;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onClearFilter?: () => void;
};

type Filter = 'all' | 'critical' | 'warning' | 'clean';
type SortDir = 'asc' | 'desc' | null;

const PAGE_SIZES = [12, 25, 50, 100];

export function DataGrid({ columns, rows, result, onEdit, onDeleteRows, externalFilter, canUndo, canRedo, onUndo, onRedo, onClearFilter }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<{ row: number; col: string } | null>(null);
  const [draft, setDraft] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(12);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());

  const issueMap = useMemo(() => {
    const m = new Map<number, { count: number; severity: IssueSeverity; columns: Set<string> }>();
    result.issues.forEach((i) => {
      const e = m.get(i.row) || { count: 0, severity: 'info' as IssueSeverity, columns: new Set<string>() };
      e.count++;
      e.columns.add(i.column);
      if (i.severity === 'critical') e.severity = 'critical';
      else if (i.severity === 'warning' && e.severity !== 'critical') e.severity = 'warning';
      m.set(i.row, e);
    });
    return m;
  }, [result.issues]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let externalRowSet: Set<number> | null = null;

    if (externalFilter && externalFilter.kind !== 'none') {
      if (externalFilter.kind === 'severity') {
        externalRowSet = new Set(
          result.issues
            .filter((i) => i.severity === externalFilter.severity)
            .map((i) => i.row)
        );
      } else if (externalFilter.kind === 'duplicates') {
        externalRowSet = new Set(
          result.issues
            .filter((i) => i.type === 'duplicate_key')
            .map((i) => i.row)
        );
      } else if (externalFilter.kind === 'column') {
        externalRowSet = new Set(
          result.issues
            .filter((i) => i.column === externalFilter.column)
            .map((i) => i.row)
        );
      } else if (externalFilter.kind === 'category') {
        externalRowSet = new Set(
          result.issues
            .filter((i) => {
              const cat = i.type === 'empty_critical'
                ? 'Empty Critical'
                : i.type === 'duplicate_key'
                ? 'Duplicate Key'
                : i.type === 'date_inconsistent'
                ? 'Date Inconsistent'
                : i.type === 'numeric_outlier'
                ? 'Numeric Outlier'
                : i.type === 'type_mismatch'
                ? 'Type Mismatch'
                : i.type === 'invalid_email'
                ? 'Invalid Email'
                : i.type === 'value_not_allowed'
                ? 'Value Not Allowed'
                : i.type === 'duplicate_value'
                ? 'Duplicate Value'
                : 'Empty Optional';
              return cat === externalFilter.category;
            })
            .map((i) => i.row)
        );
      }
    }

    let result_rows = rows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row, idx }) => {
        if (externalRowSet && !externalRowSet.has(idx)) return false;
        if (q) {
          const hit = Object.values(row).some((v) =>
            v !== null && String(v).toLowerCase().includes(q)
          );
          if (!hit) return false;
        }
        if (filter === 'all') return true;
        const e = issueMap.get(idx);
        if (filter === 'clean') return !e;
        return e && e.severity === filter;
      });

    if (sortCol && sortDir) {
      result_rows.sort((a, b) => {
        const av = a.row[sortCol];
        const bv = b.row[sortCol];
        if (av === null || av === undefined || av === '') return 1;
        if (bv === null || bv === undefined || bv === '') return -1;
        const an = Number(String(av).replace(/[$,€£\s]/g, ''));
        const bn = Number(String(bv).replace(/[$,€£\s]/g, ''));
        if (!isNaN(an) && !isNaN(bn)) {
          return sortDir === 'asc' ? an - bn : bn - an;
        }
        const cmp = String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }

    return result_rows;
  }, [rows, query, filter, issueMap, externalFilter, result.issues, sortCol, sortDir]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(currentPage * pageSize, currentPage * pageSize + pageSize);

  const startEdit = (row: number, col: string, value: unknown) => {
    setEditing({ row, col });
    setDraft(value === null || value === undefined ? '' : String(value));
  };

  const saveEdit = () => {
    if (editing) onEdit(editing.row, editing.col, draft);
    setEditing(null);
  };

  const toggleSort = (col: string) => {
    if (sortCol === col) {
      if (sortDir === 'asc') setSortDir('desc');
      else if (sortDir === 'desc') {
        setSortCol(null);
        setSortDir(null);
      } else setSortDir('asc');
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
    setPage(0);
  };

  const toggleRowSelection = (idx: number) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const allSelected = pageRows.every(({ idx }) => selectedRows.has(idx));
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        pageRows.forEach(({ idx }) => next.delete(idx));
      } else {
        pageRows.forEach(({ idx }) => next.add(idx));
      }
      return next;
    });
  };

  const handleDeleteSelected = () => {
    if (selectedRows.size === 0 || !onDeleteRows) return;
    onDeleteRows(Array.from(selectedRows));
    setSelectedRows(new Set());
  };

  const filterLabel = externalFilter && externalFilter.kind !== 'none'
    ? externalFilter.kind === 'severity'
      ? externalFilter.severity
      : externalFilter.kind === 'duplicates'
      ? 'duplicates'
      : externalFilter.kind === 'column'
      ? externalFilter.column
      : externalFilter.kind === 'category'
      ? externalFilter.category
      : 'none'
    : null;

  return (
    <div className="space-y-4">
      {/* Filter context banner */}
      {filterLabel && (
        <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 px-4 py-2">
          <div className="flex items-center gap-2 text-sm">
            <FilterX className="h-4 w-4 text-primary" />
            <span className="font-medium text-foreground">
              Filtered to: <span className="capitalize text-primary">{filterLabel}</span>
            </span>
            <span className="text-muted-foreground">
              ({filtered.length} {filtered.length === 1 ? 'row' : 'rows'} match)
            </span>
          </div>
          <Button size="sm" variant="ghost" onClick={onClearFilter} className="h-7 text-xs">
            <FilterX className="mr-1 h-3.5 w-3.5" />
            Clear filter
          </Button>
        </div>
      )}

      {/* Bulk action bar */}
      {selectedRows.size > 0 && onDeleteRows && (
        <div className="flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 dark:border-amber-700 dark:bg-amber-950/40">
          <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
            {selectedRows.size} {selectedRows.size === 1 ? 'row' : 'rows'} selected
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => setSelectedRows(new Set())} className="h-7 text-xs">
              Deselect all
            </Button>
            <Button size="sm" variant="destructive" onClick={handleDeleteSelected} className="h-7 text-xs">
              <Trash2 className="mr-1 h-3.5 w-3.5" />
              Delete selected
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search records…"
              className="pl-9"
            />
          </div>
          {(canUndo || canRedo) && (
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="outline"
                disabled={!canUndo}
                onClick={onUndo}
                className="h-8 px-2"
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!canRedo}
                onClick={onRedo}
                className="h-8 px-2"
                title="Redo (Ctrl+Y)"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {externalFilter && externalFilter.kind !== 'none' && (
            <Button
              size="sm"
              variant="secondary"
              onClick={onClearFilter}
              className="h-8"
            >
              <FilterX className="mr-1 h-3.5 w-3.5" />
              Clear filter
            </Button>
          )}
          {(['all', 'critical', 'warning', 'clean'] as Filter[]).map((f) => (
            <Button
              key={f}
              size="sm"
              variant={filter === f ? 'default' : 'outline'}
              onClick={() => {
                setFilter(f);
                setPage(0);
              }}
              className="h-8 capitalize"
            >
              {f}
            </Button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40">
                <th className="sticky left-0 z-10 bg-muted/40 px-3 py-2.5">
                  <Checkbox
                    checked={pageRows.length > 0 && pageRows.every(({ idx }) => selectedRows.has(idx))}
                    onCheckedChange={toggleSelectAll}
                    aria-label="Select all on page"
                  />
                </th>
                <th className="sticky left-8 z-10 bg-muted/40 px-3 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  #
                </th>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground"
                  >
                    <button
                      onClick={() => toggleSort(c.key)}
                      className="flex items-center gap-1.5 hover:text-foreground transition-colors"
                    >
                      <span>{c.label}</span>
                      {c.critical && (
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-500" />
                      )}
                      {sortCol === c.key ? (
                        sortDir === 'asc' ? <ArrowUp className="h-3 w-3 text-primary" /> :
                        sortDir === 'desc' ? <ArrowDown className="h-3 w-3 text-primary" /> :
                        <ArrowUpDown className="h-3 w-3 opacity-30" />
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-30" />
                      )}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.map(({ row, idx }) => {
                const issue = issueMap.get(idx);
                const isSelected = selectedRows.has(idx);
                return (
                  <tr
                    key={idx}
                    className={cn(
                      'border-b transition-colors hover:bg-muted/30',
                      issue?.severity === 'critical' && 'bg-red-50/40 dark:bg-red-950/20',
                      issue?.severity === 'warning' && 'bg-amber-50/40 dark:bg-amber-950/20',
                      isSelected && 'bg-primary/5'
                    )}
                  >
                    <td className="sticky left-0 z-10 bg-inherit px-3 py-2">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleRowSelection(idx)}
                        aria-label={`Select row ${idx + 1}`}
                      />
                    </td>
                    <td className="sticky left-8 z-10 bg-inherit px-3 py-2 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        {issue ? (
                          <AlertTriangle
                            className={cn(
                              'h-3.5 w-3.5',
                              issue.severity === 'critical' ? 'text-red-500' : 'text-amber-500'
                            )}
                          />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                        {idx + 1}
                      </div>
                    </td>
                    {columns.map((col) => {
                      const isEditing = editing?.row === idx && editing?.col === col.key;
                      const hasIssue = issue?.columns.has(col.key);
                      const val = row[col.key];
                      return (
                        <td
                          key={col.key}
                          className={cn(
                            'whitespace-nowrap px-3 py-2',
                            hasIssue && 'bg-red-50/60 dark:bg-red-950/30'
                          )}
                        >
                          {isEditing ? (
                            <div className="flex items-center gap-1">
                              <input
                                autoFocus
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') saveEdit();
                                  if (e.key === 'Escape') setEditing(null);
                                }}
                                className="w-28 rounded border border-primary/50 px-1.5 py-0.5 text-xs outline-none ring-2 ring-primary/20"
                              />
                              <button onClick={saveEdit} className="text-emerald-600">
                                <Save className="h-3.5 w-3.5" />
                              </button>
                              <button onClick={() => setEditing(null)} className="text-muted-foreground">
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => startEdit(idx, col.key, val)}
                              className="group flex items-center gap-1.5 text-left"
                            >
                              <span
                                className={cn(
                                  val === null || val === '' ? 'text-muted-foreground/50 italic' : 'text-foreground'
                                )}
                              >
                                {val === null || val === '' ? 'empty' : String(val)}
                              </span>
                              <Pencil className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-50" />
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 2} className="px-3 py-10 text-center text-sm text-muted-foreground">
                    No records match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span>
            Showing {pageRows.length} of {filtered.length} filtered rows ({rows.length} total)
          </span>
          <div className="flex items-center gap-1.5">
            <span>Rows per page:</span>
            <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setPage(0); }}>
              <SelectTrigger className="h-7 w-[70px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((s) => (
                  <SelectItem key={s} value={String(s)}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage === 0}
            onClick={() => setPage((p) => p - 1)}
            className="h-8"
          >
            Previous
          </Button>
          <Badge variant="secondary" className="font-mono">
            {currentPage + 1} / {pageCount}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage >= pageCount - 1}
            onClick={() => setPage((p) => p + 1)}
            className="h-8"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
