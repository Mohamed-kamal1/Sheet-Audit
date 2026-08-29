'use client';

import { FileSpreadsheet, AlertTriangle, Copy, Gauge, Activity, FilterX, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { AuditResult, GridFilter } from '@/lib/types';
import { cn } from '@/lib/utils';

type Props = {
  result: AuditResult;
  filter: GridFilter;
  onFilterChange: (filter: GridFilter) => void;
  prevResult?: AuditResult | null;
};

function scoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-600';
  if (score >= 60) return 'text-amber-600';
  return 'text-red-600';
}

function scoreBar(score: number): string {
  if (score >= 80) return 'bg-emerald-500';
  if (score >= 60) return 'bg-amber-500';
  return 'bg-red-500';
}

function TrendIcon({ current, prev }: { current: number; prev?: number }) {
  if (prev === undefined || prev === null) return null;
  const diff = current - prev;
  if (diff === 0) return <Minus className="h-3.5 w-3.5 text-muted-foreground" />;
  if (diff > 0) return <TrendingUp className="h-3.5 w-3.5 text-red-500" />;
  return <TrendingDown className="h-3.5 w-3.5 text-emerald-500" />;
}

function HealthTrendIcon({ current, prev }: { current: number; prev?: number }) {
  if (prev === undefined || prev === null) return null;
  const diff = current - prev;
  if (diff === 0) return <Minus className="h-3.5 w-3.5 text-muted-foreground" />;
  if (diff > 0) return <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />;
  return <TrendingDown className="h-3.5 w-3.5 text-red-500" />;
}

export function SummaryCards({ result, filter, onFilterChange, prevResult }: Props) {
  const isFilterActive = filter.kind !== 'none';

  const cards = [
    {
      label: 'Total Rows',
      value: result.totalRows.toLocaleString(),
      icon: FileSpreadsheet,
      tone: 'text-sky-600 bg-sky-50',
      filterTarget: { kind: 'none' } as GridFilter,
      clickable: false,
      trend: prevResult ? prevResult.totalRows : undefined,
      current: result.totalRows,
      invertTrend: false,
    },
    {
      label: 'Errors',
      value: result.errorCount.toLocaleString(),
      icon: AlertTriangle,
      tone: 'text-red-600 bg-red-50',
      filterTarget: { kind: 'severity', severity: 'critical' } as GridFilter,
      clickable: result.errorCount > 0,
      trend: prevResult ? prevResult.errorCount : undefined,
      current: result.errorCount,
      invertTrend: true,
    },
    {
      label: 'Duplicates',
      value: result.duplicates.toLocaleString(),
      icon: Copy,
      tone: 'text-amber-600 bg-amber-50',
      filterTarget: { kind: 'duplicates' } as GridFilter,
      clickable: result.duplicates > 0,
      trend: prevResult ? prevResult.duplicates : undefined,
      current: result.duplicates,
      invertTrend: true,
    },
    {
      label: 'Warnings',
      value: result.warningCount.toLocaleString(),
      icon: Activity,
      tone: 'text-orange-600 bg-orange-50',
      filterTarget: { kind: 'severity', severity: 'warning' } as GridFilter,
      clickable: result.warningCount > 0,
      trend: prevResult ? prevResult.warningCount : undefined,
      current: result.warningCount,
      invertTrend: true,
    },
  ];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map((c) => {
          const isActive =
            isFilterActive &&
            filter.kind === c.filterTarget.kind &&
            (filter.kind !== 'severity' ||
              (c.filterTarget.kind === 'severity' && filter.severity === c.filterTarget.severity));
          return (
            <Card
              key={c.label}
              className={cn(
                'overflow-hidden border-border/60 transition-all',
                c.clickable && 'cursor-pointer hover:border-primary/40 hover:shadow-md',
                isActive && 'border-primary ring-2 ring-primary/20'
              )}
              onClick={() => {
                if (c.clickable) {
                  onFilterChange(isActive ? { kind: 'none' } : c.filterTarget);
                }
              }}
            >
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {c.label}
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <p className="text-2xl font-semibold tracking-tight text-foreground">
                        {c.value}
                      </p>
                      <TrendIcon current={c.current} prev={c.trend} />
                    </div>
                  </div>
                  <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', c.tone)}>
                    <c.icon className="h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        <Card className="overflow-hidden border-border/60">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Health Score
                </p>
                <div className="mt-2 flex items-center gap-1.5">
                  <p className={cn('text-2xl font-semibold tracking-tight', scoreColor(result.healthScore))}>
                    {result.healthScore}
                    <span className="text-base text-muted-foreground">/100</span>
                  </p>
                  <HealthTrendIcon current={result.healthScore} prev={prevResult?.healthScore} />
                </div>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Gauge className="h-5 w-5" />
              </div>
            </div>
            <Progress
              value={result.healthScore}
              className={cn('mt-3 h-1.5', scoreBar(result.healthScore))}
            />
          </CardContent>
        </Card>
      </div>
      {isFilterActive && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1">
            <FilterX className="h-3 w-3" />
            Filter: {filter.kind === 'severity' ? filter.severity : filter.kind === 'duplicates' ? 'duplicates' : filter.kind === 'column' ? filter.column : filter.kind === 'category' ? filter.category : 'none'}
          </Badge>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onFilterChange({ kind: 'none' })}
            className="h-7 text-xs"
          >
            Clear filter
          </Button>
        </div>
      )}
    </div>
  );
}
