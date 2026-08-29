'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Dataset } from '@/lib/types';
import { exportCsv, exportXlsx } from '@/lib/export';

type Props = {
  dataset: Dataset;
};

export function ExportTools({ dataset }: Props) {
  const [loading, setLoading] = useState<'csv' | 'xlsx' | null>(null);

  const handleCsv = () => {
    setLoading('csv');
    try {
      exportCsv(dataset);
    } finally {
      setLoading(null);
    }
  };

  const handleXlsx = async () => {
    setLoading('xlsx');
    try {
      await exportXlsx(dataset);
    } finally {
      setLoading(null);
    }
  };

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Download className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-sm font-semibold">Export Cleaned Data</CardTitle>
            <p className="text-xs text-muted-foreground">
              Download the current dataset with your edits applied
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            onClick={handleCsv}
            disabled={loading !== null}
            variant="secondary"
            className="flex-1"
          >
            {loading === 'csv' ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileText className="mr-2 h-4 w-4" />
            )}
            Download CSV
          </Button>
          <Button
            onClick={handleXlsx}
            disabled={loading !== null}
            variant="secondary"
            className="flex-1"
          >
            {loading === 'xlsx' ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="mr-2 h-4 w-4" />
            )}
            Download XLSX
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
