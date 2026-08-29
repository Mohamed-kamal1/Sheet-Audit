'use client';

import { useMemo } from 'react';
import { Sparkles, Scissors, Calendar, Droplet, CopyX, Wand2, Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { AuditResult, Dataset } from '@/lib/types';
import { previewAllFixes, applyFix, type FixType } from '@/lib/cleanup';

type Props = {
  dataset: Dataset;
  result: AuditResult;
  onApplyFix: (type: FixType) => void;
  lastFixLabel: string | null;
};

const ICONS: Record<FixType, typeof Scissors> = {
  trimWhitespace: Scissors,
  standardizeDates: Calendar,
  fillEmptyCritical: Droplet,
  removeDuplicates: CopyX,
};

export function CleanupTools({ dataset, result, onApplyFix, lastFixLabel }: Props) {
  const previews = useMemo(
    () => previewAllFixes(dataset, result),
    [dataset, result]
  );

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold">Auto-Fix Tools</CardTitle>
              <p className="text-xs text-muted-foreground">
                One-click cleanup actions with before/after counts
              </p>
            </div>
          </div>
          {lastFixLabel && (
            <Badge className="border-emerald-200 bg-emerald-50 text-emerald-600">
              <Check className="mr-1 h-3 w-3" />
              {lastFixLabel} applied
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {previews.map((p) => {
            const Icon = ICONS[p.type];
            const disabled = p.affectedCells === 0 && p.affectedRows === 0;
            return (
              <div
                key={p.type}
                className="flex flex-col gap-3 rounded-lg border border-border/50 bg-muted/20 p-4"
              >
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground shadow-sm">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{p.label}</p>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {p.type === 'removeDuplicates' ? (
                    <Badge variant="outline" className="font-mono text-xs">
                      {p.affectedRows} rows to remove
                    </Badge>
                  ) : (
                    <>
                      <Badge variant="outline" className="font-mono text-xs">
                        {p.affectedCells} cells
                      </Badge>
                      <Badge variant="outline" className="font-mono text-xs">
                        {p.affectedRows} rows
                      </Badge>
                    </>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={disabled}
                  onClick={() => onApplyFix(p.type)}
                  className="w-full"
                >
                  <Wand2 className="mr-1.5 h-3.5 w-3.5" />
                  {disabled ? 'Nothing to fix' : 'Apply fix'}
                </Button>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
