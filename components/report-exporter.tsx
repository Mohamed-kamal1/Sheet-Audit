'use client';

import { useState, useRef } from 'react';
import { FileDown, Loader2, FileText, FileSpreadsheet, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ReportDocument } from '@/components/report-document';
import type { AuditResult, Dataset, EditEntry } from '@/lib/types';
import { exportCsv, exportXlsx } from '@/lib/export';

type Props = {
  dataset: Dataset;
  result: AuditResult;
  editLog?: EditEntry[];
};

export function ReportExporter({ dataset, result, editLog }: Props) {
  const [loading, setLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState<'csv' | 'xlsx' | null>(null);
  const [generatedAt, setGeneratedAt] = useState(new Date().toISOString());
  const reportRef = useRef<HTMLDivElement>(null);

  const generatePdf = async () => {
    if (!reportRef.current) return;
    setLoading(true);
    setGeneratedAt(new Date().toISOString());
    try {
      const [{ default: html2canvas }, jspdfMod] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);
      const jsPDF = jspdfMod.jsPDF;
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const safeName = dataset.name.replace(/\.[^.]+$/, '');
      pdf.save(`${safeName}-audit-report.pdf`);
    } catch (e) {
      console.error('PDF generation failed', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCsv = () => {
    setExportLoading('csv');
    try {
      exportCsv(dataset);
    } finally {
      setExportLoading(null);
    }
  };

  const handleXlsx = async () => {
    setExportLoading('xlsx');
    try {
      await exportXlsx(dataset);
    } finally {
      setExportLoading(null);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="border-border/60">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Executive Compliance Report</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Compile the full audit — health score, issue categories, column diagnostics, issue log, and edit history — into a print-ready PDF. Generated entirely in your browser.
              </p>
            </div>
          </div>
          <Button onClick={generatePdf} disabled={loading} className="shrink-0">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <FileDown className="mr-2 h-4 w-4" />
                Download PDF
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Export cleaned data */}
      <Card className="border-border/60">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Download className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-foreground">Export Cleaned Dataset</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Download the current dataset with all your edits and auto-fixes applied.
              </p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <Button
                  onClick={handleCsv}
                  disabled={exportLoading !== null}
                  variant="secondary"
                  className="flex-1"
                >
                  {exportLoading === 'csv' ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="mr-2 h-4 w-4" />
                  )}
                  Download CSV
                </Button>
                <Button
                  onClick={handleXlsx}
                  disabled={exportLoading !== null}
                  variant="secondary"
                  className="flex-1"
                >
                  {exportLoading === 'xlsx' ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                  )}
                  Download XLSX
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Hidden render surface for html2canvas */}
      <div className="pointer-events-none fixed left-[-9999px] top-0 opacity-0">
        <ReportDocument
          ref={reportRef}
          dataset={dataset}
          result={result}
          generatedAt={generatedAt}
          editLog={editLog}
        />
      </div>

      {/* Visible preview */}
      <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Report Preview
        </p>
        <div className="mx-auto overflow-auto rounded-lg bg-white shadow-sm" style={{ maxWidth: '100%' }}>
          <div style={{ transformOrigin: 'top left' }}>
            <ReportDocument
              dataset={dataset}
              result={result}
              generatedAt={generatedAt}
              editLog={editLog}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
