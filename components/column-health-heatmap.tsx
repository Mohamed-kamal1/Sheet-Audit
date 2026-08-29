'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { ColumnHealth } from '@/lib/types';

type Props = {
  columnHealth: ColumnHealth[];
  onColumnClick?: (column: string) => void;
};

function healthColor(score: number): string {
  if (score >= 80) return 'bg-emerald-500';
  if (score >= 60) return 'bg-amber-400';
  if (score >= 40) return 'bg-orange-400';
  return 'bg-red-500';
}

function healthTextColor(score: number): string {
  if (score >= 80) return 'text-emerald-600';
  if (score >= 60) return 'text-amber-600';
  if (score >= 40) return 'text-orange-600';
  return 'text-red-600';
}

export function ColumnHealthHeatmap({ columnHealth, onColumnClick }: Props) {
  return (
    <Card className="border-border/60">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Column Health Heatmap
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {columnHealth.map((col) => (
            <TooltipProvider key={col.column}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => onColumnClick?.(col.column)}
                    className={cn(
                      'group flex flex-col gap-1.5 rounded-lg border p-3 text-left transition-all hover:shadow-md',
                      'border-border/50 bg-card hover:border-primary/40',
                      onColumnClick && 'cursor-pointer'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="truncate text-xs font-medium text-foreground">
                        {col.label}
                      </span>
                      {col.critical && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={cn('h-2 flex-1 rounded-full', healthColor(col.healthScore))} />
                      <span className={cn('text-sm font-bold tabular-nums', healthTextColor(col.healthScore))}>
                        {col.healthScore}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span>{col.errors} err</span>
                      <span>{col.warnings} warn</span>
                      <span>{col.emptyCells} empty</span>
                    </div>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  <div className="space-y-0.5">
                    <p className="font-semibold">{col.label}</p>
                    <p>Type: {col.type}</p>
                    <p>Health: {col.healthScore}/100</p>
                    <p>Errors: {col.errors} · Warnings: {col.warnings}</p>
                    <p>Empty: {col.emptyCells}/{col.totalCells}</p>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-center gap-4 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-full bg-emerald-500" /> 80+</span>
          <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-full bg-amber-400" /> 60+</span>
          <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-full bg-orange-400" /> 40+</span>
          <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-full bg-red-500" /> &lt;40</span>
        </div>
      </CardContent>
    </Card>
  );
}
