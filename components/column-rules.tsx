'use client';

import { useState } from 'react';
import { SlidersHorizontal, Star, Calendar, Mail, ListChecks, Hash, X, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { AuditConfig, ColumnMeta, ColumnRule } from '@/lib/types';

type Props = {
  columns: ColumnMeta[];
  config: AuditConfig;
  onConfigChange: (config: AuditConfig) => void;
};

const DATE_FORMATS: AuditConfig['expectedDateFormat'][] = [
  'auto',
  'YYYY-MM-DD',
  'MM/DD/YYYY',
  'DD-MM-YYYY',
  'YYYY/MM/DD',
];

export function ColumnRules({ columns, config, onConfigChange }: Props) {
  const [expandedCol, setExpandedCol] = useState<string | null>(null);
  const [allowedValueInput, setAllowedValueInput] = useState('');

  const toggleCritical = (key: string) => {
    const next = new Set(config.criticalColumns);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onConfigChange({ ...config, criticalColumns: next });
  };

  const setSensitivity = (val: number) => {
    onConfigChange({ ...config, outlierSensitivity: val });
  };

  const setDateFormat = (format: AuditConfig['expectedDateFormat']) => {
    onConfigChange({ ...config, expectedDateFormat: format });
  };

  const getColumnRule = (key: string): ColumnRule => config.columnRules[key] || {};

  const updateColumnRule = (key: string, patch: Partial<ColumnRule>) => {
    const current = config.columnRules[key] || {};
    const updated = { ...current, ...patch };
    const nextRules = { ...config.columnRules, [key]: updated };
    onConfigChange({ ...config, columnRules: nextRules });
  };

  const removeColumnRule = (key: string) => {
    const nextRules = { ...config.columnRules };
    delete nextRules[key];
    onConfigChange({ ...config, columnRules: nextRules });
  };

  const addAllowedValue = (key: string) => {
    const val = allowedValueInput.trim();
    if (!val) return;
    const rule = getColumnRule(key);
    const current = rule.allowedValues || [];
    if (!current.includes(val)) {
      updateColumnRule(key, { allowedValues: [...current, val] });
    }
    setAllowedValueInput('');
  };

  const removeAllowedValue = (key: string, value: string) => {
    const rule = getColumnRule(key);
    const current = rule.allowedValues || [];
    updateColumnRule(key, { allowedValues: current.filter((v) => v !== value) });
  };

  const activeRuleCount = (key: string) => {
    const rule = getColumnRule(key);
    let count = 0;
    if (rule.emailFormat) count++;
    if (rule.unique) count++;
    if (rule.allowedValues && rule.allowedValues.length > 0) count++;
    return count;
  };

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-sm font-semibold">Custom Audit Rules</CardTitle>
            <p className="text-xs text-muted-foreground">
              Adjust what gets flagged — audit re-runs instantly
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Critical columns */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <Star className="h-3.5 w-3.5" />
            Required Columns
          </div>
          <div className="flex flex-wrap gap-2">
            {columns.map((col) => {
              const active = config.criticalColumns.has(col.key);
              return (
                <button
                  key={col.key}
                  onClick={() => toggleCritical(col.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted/50'
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      active ? 'bg-primary-foreground' : 'bg-muted-foreground/40'
                    )}
                  />
                  {col.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Outlier sensitivity */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Outlier Sensitivity
            </div>
            <Badge variant="secondary" className="font-mono text-xs">
              {config.outlierSensitivity}× MAD
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">Strict</span>
            <Slider
              value={[config.outlierSensitivity]}
              onValueChange={(v) => setSensitivity(v[0])}
              min={2}
              max={12}
              step={1}
              className="flex-1"
            />
            <span className="text-xs text-muted-foreground">Lenient</span>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Lower values flag more values as outliers; higher values are more tolerant.
          </p>
        </div>

        {/* Date format */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            Expected Date Format
          </div>
          <div className="flex flex-wrap gap-2">
            {DATE_FORMATS.map((f) => (
              <Button
                key={f}
                size="sm"
                variant={config.expectedDateFormat === f ? 'default' : 'outline'}
                onClick={() => setDateFormat(f)}
                className="h-7 text-xs"
              >
                {f === 'auto' ? 'Auto-detect' : f}
              </Button>
            ))}
          </div>
        </div>

        {/* Per-column validation rules */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <ListChecks className="h-3.5 w-3.5" />
            Column Validation Rules
          </div>
          <div className="space-y-1.5">
            {columns.map((col) => {
              const ruleCount = activeRuleCount(col.key);
              const isExpanded = expandedCol === col.key;
              const rule = getColumnRule(col.key);
              return (
                <div key={col.key} className="rounded-lg border border-border/50 overflow-hidden">
                  <button
                    onClick={() => setExpandedCol(isExpanded ? null : col.key)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-foreground">{col.label}</span>
                      {ruleCount > 0 && (
                        <Badge variant="secondary" className="h-4 text-[9px]">
                          {ruleCount} {ruleCount === 1 ? 'rule' : 'rules'}
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {isExpanded ? '−' : '+'}
                    </span>
                  </button>
                  {isExpanded && (
                    <div className="space-y-3 border-t border-border/40 bg-muted/10 px-3 py-3">
                      {/* Email format */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs">
                          <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Validate email format</span>
                        </div>
                        <Switch
                          checked={!!rule.emailFormat}
                          onCheckedChange={(checked) => updateColumnRule(col.key, { emailFormat: checked || undefined })}
                        />
                      </div>

                      {/* Unique values */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs">
                          <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Require unique values</span>
                        </div>
                        <Switch
                          checked={!!rule.unique}
                          onCheckedChange={(checked) => updateColumnRule(col.key, { unique: checked || undefined })}
                        />
                      </div>

                      {/* Allowed values */}
                      <div>
                        <div className="mb-1.5 flex items-center gap-2 text-xs">
                          <ListChecks className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Allowed values (whitelist)</span>
                        </div>
                        {rule.allowedValues && rule.allowedValues.length > 0 && (
                          <div className="mb-2 flex flex-wrap gap-1.5">
                            {rule.allowedValues.map((v) => (
                              <span
                                key={v}
                                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-xs"
                              >
                                {v}
                                <button
                                  onClick={() => removeAllowedValue(col.key, v)}
                                  className="text-muted-foreground hover:text-destructive"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center gap-1.5">
                          <Input
                            value={allowedValueInput}
                            onChange={(e) => setAllowedValueInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addAllowedValue(col.key);
                              }
                            }}
                            placeholder="Add a value…"
                            className="h-7 text-xs"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => addAllowedValue(col.key)}
                            className="h-7 px-2"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {ruleCount > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeColumnRule(col.key)}
                          className="h-7 text-xs text-destructive hover:text-destructive"
                        >
                          Clear all rules for this column
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
