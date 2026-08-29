'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck, Database, LayoutDashboard, Table2, FileText, RefreshCw, Trash2, Undo2, Redo2, Moon, Sun } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileUpload } from '@/components/file-upload';
import { SummaryCards } from '@/components/summary-cards';
import { ColumnRules } from '@/components/column-rules';
import { CleanupTools } from '@/components/cleanup-tools';
import { ExportTools } from '@/components/export-tools';
import { ColumnHealthHeatmap } from '@/components/column-health-heatmap';
import { DistributionChart } from '@/components/distribution-chart';
import { EditLog } from '@/components/edit-log';
import dynamic from 'next/dynamic';

const Charts = dynamic(() => import('@/components/charts').then(m => m.Charts), { ssr: false });
const DataGrid = dynamic(() => import('@/components/data-grid').then(m => m.DataGrid), { ssr: false });
const ReportExporter = dynamic(() => import('@/components/report-exporter').then(m => m.ReportExporter), { ssr: false });

import { sampleDataset } from '@/lib/sample-data';
import { auditDataset, defaultConfig } from '@/lib/audit';
import { applyFix, type FixType } from '@/lib/cleanup';
import type { AuditConfig, AuditResult, Dataset, EditEntry, GridFilter } from '@/lib/types';
import { useTheme } from 'next-themes';

const STORAGE_KEY = 'sheetaudit-session-v1';

type SessionState = {
  dataset: Dataset;
  config: AuditConfig;
  editLog: EditEntry[];
};

type HistoryEntry = {
  rows: Dataset['rows'];
  log: EditEntry[];
};

function loadSession(): SessionState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionState;
    if (!parsed.dataset || !parsed.dataset.rows) return null;
    parsed.config.criticalColumns = new Set(parsed.config.criticalColumns as unknown as string[]);
    if (!parsed.config.columnRules) parsed.config.columnRules = {};
    return parsed;
  } catch {
    return null;
  }
}

function saveSession(state: SessionState) {
  if (typeof window === 'undefined') return;
  try {
    const serializable = {
      ...state,
      config: {
        ...state.config,
        criticalColumns: Array.from(state.config.criticalColumns),
        columnRules: state.config.columnRules || {},
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // storage full or unavailable — silently skip
  }
}

function makeEditId() {
  return `edit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function Home() {
  const [dataset, setDataset] = useState<Dataset>(sampleDataset);
  const [config, setConfig] = useState<AuditConfig>(() => defaultConfig(sampleDataset.columns));
  const [editLog, setEditLog] = useState<EditEntry[]>([]);
  const [gridFilter, setGridFilter] = useState<GridFilter>({ kind: 'none' });
  const [lastFixLabel, setLastFixLabel] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [hasSession, setHasSession] = useState(false);
  const [prevResult, setPrevResult] = useState<AuditResult | null>(null);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Undo/redo stacks
  const undoStack = useRef<HistoryEntry[]>([]);
  const redoStack = useRef<HistoryEntry[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);

  // Load from localStorage on mount
  useEffect(() => {
    const session = loadSession();
    if (session) {
      setDataset(session.dataset);
      setConfig(session.config);
      setEditLog(session.editLog || []);
      setHasSession(true);
    }
  }, []);

  // Persist to localStorage on changes
  useEffect(() => {
    if (dataset.rows.length === 0) return;
    saveSession({ dataset, config, editLog });
    setHasSession(true);
  }, [dataset, config, editLog]);

  const result = useMemo(() => auditDataset(dataset, config), [dataset, config]);

  // Track previous result for trend indicators
  useEffect(() => {
    setPrevResult((prev) => {
      if (prev === null) return result;
      return prev;
    });
  }, [result.errorCount, result.warningCount, result.healthScore]); // eslint-disable-line react-hooks/exhaustive-deps

  const pushHistory = useCallback((prevRows: Dataset['rows'], prevLog: EditEntry[]) => {
    undoStack.current.push({ rows: prevRows, log: prevLog });
    if (undoStack.current.length > 50) undoStack.current.shift();
    redoStack.current = [];
    setUndoCount(undoStack.current.length);
    setRedoCount(0);
  }, []);

  const handleEdit = useCallback((rowIndex: number, column: string, value: string) => {
    setDataset((prev) => {
      const oldVal = prev.rows[rowIndex]?.[column] ?? null;
      const newVal = value === '' ? null : value;
      if (oldVal === newVal) return prev;

      pushHistory(prev.rows, editLog);

      const rows = [...prev.rows];
      rows[rowIndex] = { ...rows[rowIndex], [column]: newVal };

      const entry: EditEntry = {
        id: makeEditId(),
        timestamp: new Date().toISOString(),
        rowIndex,
        column,
        oldValue: oldVal,
        newValue: newVal,
        action: 'cell-edit',
        source: 'You',
      };
      setEditLog((log) => [...log, entry]);

      return { ...prev, rows };
    });
  }, [editLog, pushHistory]);

  const handleNewDataset = useCallback((ds: Dataset) => {
    pushHistory(dataset.rows, editLog);
    setDataset(ds);
    setConfig(defaultConfig(ds.columns));
    setEditLog([]);
    setGridFilter({ kind: 'none' });
    setLastFixLabel(null);
  }, [dataset.rows, editLog, pushHistory]);

  const resetSample = useCallback(() => {
    pushHistory(dataset.rows, editLog);
    setDataset(sampleDataset);
    setConfig(defaultConfig(sampleDataset.columns));
    setEditLog([]);
    setGridFilter({ kind: 'none' });
    setLastFixLabel(null);
  }, [dataset.rows, editLog, pushHistory]);

  const clearSession = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
    undoStack.current = [];
    redoStack.current = [];
    setUndoCount(0);
    setRedoCount(0);
    setDataset(sampleDataset);
    setConfig(defaultConfig(sampleDataset.columns));
    setEditLog([]);
    setGridFilter({ kind: 'none' });
    setLastFixLabel(null);
    setHasSession(false);
  }, []);

  const handleUndo = useCallback(() => {
    const entry = undoStack.current.pop();
    if (!entry) return;
    setDataset((prev) => {
      redoStack.current.push({ rows: prev.rows, log: editLog });
      return { ...prev, rows: entry.rows };
    });
    setEditLog(entry.log);
    setUndoCount(undoStack.current.length);
    setRedoCount(redoStack.current.length);
  }, [editLog]);

  const handleRedo = useCallback(() => {
    const entry = redoStack.current.pop();
    if (!entry) return;
    setDataset((prev) => {
      undoStack.current.push({ rows: prev.rows, log: editLog });
      return { ...prev, rows: entry.rows };
    });
    setEditLog(entry.log);
    setUndoCount(undoStack.current.length);
    setRedoCount(redoStack.current.length);
  }, [editLog]);

  const handleApplyFix = useCallback((type: FixType) => {
    const fixResult = applyFix(dataset, result, type);
    pushHistory(dataset.rows, editLog);

    const labels: Record<FixType, string> = {
      trimWhitespace: 'Trim whitespace',
      standardizeDates: 'Standardize dates',
      fillEmptyCritical: 'Fill empty critical',
      removeDuplicates: 'Remove duplicates',
    };

    const fixEntries: EditEntry[] = [];
    if (type === 'removeDuplicates') {
      const dupRows = new Set(result.issues.filter(i => i.type === 'duplicate_key').map(i => i.row));
      dupRows.forEach((rowIdx) => {
        fixEntries.push({
          id: makeEditId(),
          timestamp: new Date().toISOString(),
          rowIndex: rowIdx,
          column: '(row removed)',
          oldValue: dataset.rows[rowIdx] as Record<string, unknown> as unknown as EditEntry['oldValue'],
          newValue: null,
          action: 'auto-fix',
          source: labels[type],
        });
      });
    } else {
      dataset.rows.forEach((row, idx) => {
        dataset.columns.forEach((col) => {
          const oldVal = row[col.key];
          const newVal = fixResult.rows[idx]?.[col.key];
          if (oldVal !== newVal) {
            fixEntries.push({
              id: makeEditId(),
              timestamp: new Date().toISOString(),
              rowIndex: idx,
              column: col.key,
              oldValue: oldVal ?? null,
              newValue: newVal ?? null,
              action: 'auto-fix',
              source: labels[type],
            });
          }
        });
      });
    }

    setDataset((prev) => ({ ...prev, rows: fixResult.rows }));
    setEditLog((log) => [...log, ...fixEntries]);
    setLastFixLabel(labels[type]);
  }, [dataset, result, editLog, pushHistory]);

  const handleFilterChange = useCallback((f: GridFilter) => {
    setGridFilter(f);
    if (f.kind !== 'none') {
      setActiveTab('data');
    }
  }, []);

  const handleDeleteRows = useCallback((rowIndices: number[]) => {
    pushHistory(dataset.rows, editLog);
    const toRemove = new Set(rowIndices);
    const rows = dataset.rows.filter((_, idx) => !toRemove.has(idx));
    const entries: EditEntry[] = rowIndices.map((rowIdx) => ({
      id: makeEditId(),
      timestamp: new Date().toISOString(),
      rowIndex: rowIdx,
      column: '(row deleted)',
      oldValue: dataset.rows[rowIdx] as Record<string, unknown> as unknown as EditEntry['oldValue'],
      newValue: null,
      action: 'manual',
      source: 'You',
    }));
    setDataset((prev) => ({ ...prev, rows }));
    setEditLog((log) => [...log, ...entries]);
  }, [dataset.rows, editLog, pushHistory]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (undoCount > 0) handleUndo();
      } else if (((e.ctrlKey || e.metaKey) && e.key === 'y') || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Z')) {
        e.preventDefault();
        if (redoCount > 0) handleRedo();
      } else if (e.key === 'Escape') {
        if (gridFilter.kind !== 'none') setGridFilter({ kind: 'none' });
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undoCount, redoCount, handleUndo, handleRedo, gridFilter.kind]);

  return (
    <div className="min-h-screen bg-muted/20">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-sm font-semibold tracking-tight">SheetAudit</span>
              <span className="text-[10px] text-muted-foreground">Open-Source Spreadsheet Auditor</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasSession && (
              <Badge variant="outline" className="hidden border-emerald-200 text-emerald-600 sm:inline-flex">
                Session saved
              </Badge>
            )}
            <Badge variant="outline" className="hidden sm:inline-flex">
              <Database className="mr-1 h-3 w-3" />
              {dataset.rows.length} rows
            </Badge>
            <div className="flex items-center gap-1">
              {mounted && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="h-8 px-2"
                  title="Toggle theme"
                >
                  {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                disabled={undoCount === 0}
                onClick={handleUndo}
                className="h-8 px-2"
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={redoCount === 0}
                onClick={handleRedo}
                className="h-8 px-2"
                title="Redo (Ctrl+Y)"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </Button>
            </div>
            <Button variant="outline" size="sm" onClick={resetSample}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Reset
            </Button>
            {hasSession && (
              <Button variant="ghost" size="sm" onClick={clearSession} className="text-destructive hover:text-destructive">
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Dataset banner */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
              {dataset.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {dataset.source === 'sample'
                ? 'Pre-loaded sample dataset — explore the audit, then upload your own file.'
                : `Uploaded ${new Date(dataset.uploadedAt || '').toLocaleString()}`}
            </p>
          </div>
          <div className="w-full sm:max-w-md">
            <FileUpload onDataset={handleNewDataset} compact />
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 sm:inline-flex">
            <TabsTrigger value="dashboard" className="gap-1.5">
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="data" className="gap-1.5">
              <Table2 className="h-4 w-4" />
              <span className="hidden sm:inline">Data Grid</span>
            </TabsTrigger>
            <TabsTrigger value="report" className="gap-1.5">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Report</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            <SummaryCards result={result} filter={gridFilter} onFilterChange={handleFilterChange} prevResult={prevResult} />
            <Charts result={result} filter={gridFilter} onFilterChange={handleFilterChange} />
            <DistributionChart columns={dataset.columns} rows={dataset.rows} />
            <ColumnHealthHeatmap
              columnHealth={result.columnHealth}
              onColumnClick={(col) => handleFilterChange({ kind: 'column', column: col })}
            />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ColumnRules
                columns={dataset.columns}
                config={config}
                onConfigChange={setConfig}
              />
              <CleanupTools
                dataset={dataset}
                result={result}
                onApplyFix={handleApplyFix}
                lastFixLabel={lastFixLabel}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-border/60 bg-card p-5">
                <h3 className="mb-3 text-sm font-semibold">Recent Issues</h3>
                <div className="space-y-2">
                  {result.issues.slice(0, 6).map((i) => (
                    <div
                      key={i.id}
                      className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            i.severity === 'critical'
                              ? 'h-2 w-2 rounded-full bg-red-500'
                              : i.severity === 'warning'
                              ? 'h-2 w-2 rounded-full bg-amber-500'
                              : 'h-2 w-2 rounded-full bg-sky-500'
                          }
                        />
                        <span className="text-muted-foreground">Row {i.row + 1}</span>
                        <span className="font-medium">{i.column}</span>
                        <span className="text-muted-foreground">— {i.message}</span>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          i.severity === 'critical'
                            ? 'border-red-200 text-red-600'
                            : i.severity === 'warning'
                            ? 'border-amber-200 text-amber-600'
                            : 'border-sky-200 text-sky-600'
                        }
                      >
                        {i.severity}
                      </Badge>
                    </div>
                  ))}
                  {result.issues.length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      No issues detected. Your data looks clean.
                    </p>
                  )}
                </div>
              </div>
              <EditLog entries={editLog} />
            </div>
          </TabsContent>

          <TabsContent value="data" className="space-y-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ColumnRules
                columns={dataset.columns}
                config={config}
                onConfigChange={setConfig}
              />
              <ExportTools dataset={dataset} />
            </div>
            <div className="rounded-xl border border-border/60 bg-card p-5">
              <DataGrid
                columns={dataset.columns}
                rows={dataset.rows}
                result={result}
                onEdit={handleEdit}
                onDeleteRows={handleDeleteRows}
                externalFilter={gridFilter}
                canUndo={undoCount > 0}
                canRedo={redoCount > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onClearFilter={() => setGridFilter({ kind: 'none' })}
              />
            </div>
          </TabsContent>

          <TabsContent value="report">
            <ReportExporter dataset={dataset} result={result} editLog={editLog} />
          </TabsContent>
        </Tabs>

        <footer className="mt-12 border-t border-border/60 pt-6 text-center text-xs text-muted-foreground">
          SheetAudit runs 100% in your browser. No data is uploaded to any server. Your session is saved locally.
        </footer>
      </main>
    </div>
  );
}
