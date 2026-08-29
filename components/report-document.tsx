'use client';

import { forwardRef } from 'react';
import { ShieldCheck, AlertTriangle, Copy, FileText, History } from 'lucide-react';
import type { AuditResult, Dataset, EditEntry } from '@/lib/types';

type Props = {
  dataset: Dataset;
  result: AuditResult;
  generatedAt: string;
  editLog?: EditEntry[];
};

export const ReportDocument = forwardRef<HTMLDivElement, Props>(
  ({ dataset, result, generatedAt, editLog }, ref) => {
    const status =
      result.healthScore >= 80
        ? 'Compliant'
        : result.healthScore >= 60
        ? 'Conditional'
        : 'Non-Compliant';

    const statusColor =
      result.healthScore >= 80
        ? '#059669'
        : result.healthScore >= 60
        ? '#d97706'
        : '#dc2626';

    return (
      <div
        ref={ref}
        style={{
          width: '794px',
          minHeight: '1123px',
          background: '#ffffff',
          padding: '48px',
          color: '#18181b',
          fontFamily: 'Inter, Arial, sans-serif',
          boxSizing: 'border-box',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #18181b', paddingBottom: '20px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '40px', height: '40px', background: '#18181b', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldCheck color="#ffffff" size={22} />
              </div>
              <div>
                <h1 style={{ fontSize: '22px', fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>
                  Data Compliance Report
                </h1>
                <p style={{ fontSize: '12px', color: '#71717a', margin: '2px 0 0 0' }}>
                  Spreadsheet Audit &amp; Diagnostic Summary
                </p>
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '11px', color: '#71717a', margin: 0 }}>Generated</p>
            <p style={{ fontSize: '13px', fontWeight: 600, margin: '2px 0 0 0' }}>
              {new Date(generatedAt).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Source */}
        <div style={{ marginTop: '24px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <InfoChip icon={<FileText size={12} />} label="Source" value={dataset.name} />
          <InfoChip label="Rows" value={String(result.totalRows)} />
          <InfoChip label="Columns" value={String(result.totalColumns)} />
          <InfoChip label="Status" value={status} color={statusColor} />
        </div>

        {/* Score banner */}
        <div
          style={{
            marginTop: '24px',
            background: '#f4f4f5',
            borderRadius: '12px',
            padding: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <p style={{ fontSize: '12px', color: '#71717a', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Data Health Score
            </p>
            <p style={{ fontSize: '44px', fontWeight: 700, margin: '4px 0 0 0', color: statusColor }}>
              {result.healthScore}
              <span style={{ fontSize: '20px', color: '#a1a1aa' }}>/100</span>
            </p>
          </div>
          <div style={{ display: 'flex', gap: '20px' }}>
            <Metric icon={<AlertTriangle size={14} color="#dc2626" />} label="Errors" value={result.errorCount} />
            <Metric icon={<AlertTriangle size={14} color="#f59e0b" />} label="Warnings" value={result.warningCount} />
            <Metric icon={<Copy size={14} color="#f59e0b" />} label="Duplicates" value={result.duplicates} />
          </div>
        </div>

        {/* Category breakdown */}
        <Section title="Issue Categories">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e4e4e7' }}>
                <th style={thStyle}>Category</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Count</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Share</th>
              </tr>
            </thead>
            <tbody>
              {result.perCategory.map((c) => (
                <tr key={c.category} style={{ borderBottom: '1px solid #f4f4f5' }}>
                  <td style={tdStyle}>{c.category}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 600 }}>{c.count}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', color: '#71717a' }}>
                    {((c.count / Math.max(result.issues.length, 1)) * 100).toFixed(1)}%
                  </td>
                </tr>
              ))}
              {result.perCategory.length === 0 && (
                <tr>
                  <td style={tdStyle} colSpan={3}>No issues detected.</td>
                </tr>
              )}
            </tbody>
          </table>
        </Section>

        {/* Column breakdown */}
        <Section title="Column Diagnostics">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e4e4e7' }}>
                <th style={thStyle}>Column</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Errors</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Warnings</th>
              </tr>
            </thead>
            <tbody>
              {result.perColumnErrors.map((c) => (
                <tr key={c.column} style={{ borderBottom: '1px solid #f4f4f5' }}>
                  <td style={tdStyle}>{c.column}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', color: c.errors > 0 ? '#dc2626' : '#a1a1aa' }}>{c.errors}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', color: c.warnings > 0 ? '#d97706' : '#a1a1aa' }}>{c.warnings}</td>
                </tr>
              ))}
              {result.perColumnErrors.length === 0 && (
                <tr>
                  <td style={tdStyle} colSpan={3}>No column-level issues.</td>
                </tr>
              )}
            </tbody>
          </table>
        </Section>

        {/* Issue log */}
        <Section title="Issue Log (first 25)">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e4e4e7' }}>
                <th style={thStyle}>Row</th>
                <th style={thStyle}>Column</th>
                <th style={thStyle}>Severity</th>
                <th style={thStyle}>Message</th>
              </tr>
            </thead>
            <tbody>
              {result.issues.slice(0, 25).map((i) => (
                <tr key={i.id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                  <td style={tdStyle}>{i.row + 1}</td>
                  <td style={tdStyle}>{i.column}</td>
                  <td style={{ ...tdStyle, color: i.severity === 'critical' ? '#dc2626' : i.severity === 'warning' ? '#d97706' : '#0284c7', textTransform: 'capitalize' }}>
                    {i.severity}
                  </td>
                  <td style={{ ...tdStyle, maxWidth: '320px' }}>{i.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        {/* Edit log */}
        {editLog && editLog.length > 0 && (
          <Section title="Edit History">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e4e4e7' }}>
                  <th style={thStyle}>Time</th>
                  <th style={thStyle}>Row</th>
                  <th style={thStyle}>Column</th>
                  <th style={thStyle}>Old Value</th>
                  <th style={thStyle}>New Value</th>
                  <th style={thStyle}>Source</th>
                </tr>
              </thead>
              <tbody>
                {editLog.slice(0, 50).map((e) => (
                  <tr key={e.id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                    <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{new Date(e.timestamp).toLocaleString()}</td>
                    <td style={tdStyle}>{e.rowIndex + 1}</td>
                    <td style={tdStyle}>{e.column}</td>
                    <td style={{ ...tdStyle, color: '#dc2626' }}>{e.oldValue === null ? 'empty' : String(e.oldValue)}</td>
                    <td style={{ ...tdStyle, color: '#059669' }}>{e.newValue === null ? 'empty' : String(e.newValue)}</td>
                    <td style={{ ...tdStyle, textTransform: 'capitalize' }}>{e.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
        )}

        {/* Footer */}
        <div style={{ marginTop: '32px', paddingTop: '16px', borderTop: '1px solid #e4e4e7', fontSize: '10px', color: '#a1a1aa', display: 'flex', justifyContent: 'space-between' }}>
          <span>Generated locally — no data transmitted. 100% client-side.</span>
          <span>Page 1 of 1</span>
        </div>
      </div>
    );
  }
);
ReportDocument.displayName = 'ReportDocument';

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '8px 6px',
  fontSize: '10px',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  color: '#71717a',
};

const tdStyle: React.CSSProperties = {
  padding: '8px 6px',
  color: '#27272a',
};

function InfoChip({
  icon,
  label,
  value,
  color,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f4f4f5', borderRadius: '6px', padding: '6px 10px' }}>
      {icon}
      <span style={{ fontSize: '11px', color: '#71717a' }}>{label}</span>
      <span style={{ fontSize: '12px', fontWeight: 600, color: color || '#18181b' }}>{value}</span>
    </div>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
        {icon}
        <span style={{ fontSize: '22px', fontWeight: 700 }}>{value}</span>
      </div>
      <p style={{ fontSize: '11px', color: '#71717a', margin: '2px 0 0 0' }}>{label}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginTop: '28px' }}>
      <h2 style={{ fontSize: '14px', fontWeight: 700, margin: '0 0 12px 0', paddingBottom: '8px', borderBottom: '1px solid #e4e4e7' }}>
        {title}
      </h2>
      {children}
    </div>
  );
}
