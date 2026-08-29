'use client';

import { useCallback, useRef, useState } from 'react';
import { FileSpreadsheet, UploadCloud, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { parseFile } from '@/lib/parse';
import type { Dataset } from '@/lib/types';

type Props = {
  onDataset: (dataset: Dataset) => void;
  compact?: boolean;
};

export function FileUpload({ onDataset, compact }: Props) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      setLoading(true);
      setError(null);
      try {
        const dataset = await parseFile(files[0]);
        onDataset(dataset);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to parse file');
      } finally {
        setLoading(false);
      }
    },
    [onDataset]
  );

  return (
    <div className="w-full">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed bg-muted/30 transition-all',
          compact ? 'px-4 py-6' : 'px-6 py-12',
          dragging
            ? 'border-primary bg-primary/5'
            : 'border-border hover:border-primary/50 hover:bg-muted/50'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv,.tsv"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {loading ? (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="text-sm">Parsing spreadsheet…</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UploadCloud className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                Drop a spreadsheet here or click to browse
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Supports .xlsx, .xls, and .csv — processed entirely in your browser
              </p>
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              No data leaves your device
            </div>
          </div>
        )}
      </div>
      {error && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          <X className="h-4 w-4" />
          {error}
        </div>
      )}
    </div>
  );
}
