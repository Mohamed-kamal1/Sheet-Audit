'use client';

import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { History, Pencil, Wand2, User } from 'lucide-react';
import type { EditEntry } from '@/lib/types';

type Props = {
  entries: EditEntry[];
};

const ACTION_ICONS = {
  'cell-edit': Pencil,
  'auto-fix': Wand2,
  manual: User,
} as const;

export function EditLog({ entries }: Props) {
  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <History className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-sm font-semibold">Edit Log</CardTitle>
            <p className="text-xs text-muted-foreground">
              {entries.length} {entries.length === 1 ? 'change' : 'changes'} recorded
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No edits yet. Changes you make will appear here.
          </p>
        ) : (
          <ScrollArea className="h-[280px] pr-3">
            <div className="space-y-1.5">
              {entries.map((e) => {
                const Icon = ACTION_ICONS[e.action];
                return (
                  <div
                    key={e.id}
                    className="flex items-start gap-2.5 rounded-lg border border-border/40 bg-muted/20 px-3 py-2"
                  >
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded bg-background text-muted-foreground shadow-sm">
                      <Icon className="h-3 w-3" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-foreground">
                          Row {e.rowIndex + 1} · {e.column}
                        </span>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {new Date(e.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="truncate">
                          <span className="text-red-500 line-through">
                            {e.oldValue === null ? 'empty' : String(e.oldValue)}
                          </span>
                          {' → '}
                          <span className="text-emerald-600">
                            {e.newValue === null ? 'empty' : String(e.newValue)}
                          </span>
                        </span>
                      </div>
                      <Badge variant="outline" className="mt-1 h-4 text-[9px]">
                        {e.source}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
