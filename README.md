# SheetAudit

Open-source, 100% client-side spreadsheet auditor. Upload a CSV or XLSX file and get an instant data-quality audit with a health score, issue breakdowns, one-click cleanup tools, inline editing, and a print-ready PDF compliance report — all running entirely in your browser with no server or data upload.

## Features

### Data Quality Audit
- **Health Score** (0–100) computed from error and warning density across all cells
- **Issue Detection** for:
  - Missing values in required (critical) columns
  - Duplicate keys
  - Date format inconsistencies (configurable expected format)
  - Numeric outliers via Median Absolute Deviation (MAD) with adjustable sensitivity
  - Type mismatches (non-numeric values in number/currency columns)
  - Empty optional columns
  - Invalid email format (auto-detected for columns named "email")
  - Values outside an allowed-values whitelist
  - Duplicate values in columns marked as unique
- **Per-column health heatmap** showing errors, warnings, and empty-cell counts
- **Interactive charts** — errors by column (bar chart) and issue categories (pie chart), both clickable to filter the data grid

### Custom Audit Rules
- Mark any column as **required** (critical)
- Adjust **outlier sensitivity** from strict to lenient
- Set the **expected date format** or auto-detect
- Per-column validation rules:
  - **Email format** validation
  - **Unique value** enforcement
  - **Allowed values** whitelist

### Data Grid
- Inline cell editing — click any cell to edit, press Enter to save or Escape to cancel
- Column sorting — click any header to sort ascending/descending
- Row count selector — 12, 25, 50, or 100 rows per page
- Filter by severity (all / critical / warning / clean)
- Full-text search across all cells
- Bulk row selection with checkboxes and multi-row delete
- Filter context banner showing the active filter and matching row count
- Visual indicators for rows and cells with issues

### Auto-Fix Tools
- **Trim whitespace** — removes leading/trailing spaces from all text cells
- **Standardize dates** — normalizes dates to the expected format
- **Fill empty critical** — fills missing required cells with a placeholder
- **Remove duplicates** — deletes rows with duplicate keys
- Each fix shows a before/after preview of affected cells and rows

### Export
- **PDF Report** — executive compliance report with health score, issue categories, column diagnostics, issue log, and edit history
- **CSV export** — download the cleaned dataset with all edits applied
- **XLSX export** — download as an Excel spreadsheet

### Workflow
- **Undo/Redo** with 50-step history (Ctrl+Z / Ctrl+Y)
- **Edit Log** tracking every manual and auto-fix change with timestamps
- **Session persistence** — your dataset, config, and edit history are saved to localStorage
- **Dark mode** toggle with system preference detection
- **Keyboard shortcuts** — Ctrl+Z (undo), Ctrl+Y or Ctrl+Shift+Z (redo), Escape (clear filter)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 13 (App Router) |
| UI | React 18, Tailwind CSS, shadcn/ui, Radix UI |
| Icons | lucide-react |
| Charts | Recharts |
| File Parsing | PapaParse (CSV), SheetJS/xlsx (XLSX) |
| PDF Generation | html2canvas + jsPDF |
| Theming | next-themes |
| Language | TypeScript |

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to start auditing. A sample dataset is pre-loaded so you can explore the features immediately.

### Upload Your Own Data

Click the upload area in the top-right of the page and select a `.csv` or `.xlsx` file. The file is parsed entirely in your browser — no data is sent to any server.

## Project Structure

```
app/
  layout.tsx          Root layout with ThemeProvider
  page.tsx             Main app — state management, tabs, orchestration
  globals.css         Tailwind + CSS variable theme tokens

components/
  file-upload.tsx       CSV/XLSX upload and parsing
  summary-cards.tsx      Health score, error/warning/duplicate counts with trend indicators
  charts.tsx             Errors-by-column bar chart + issue-category pie chart
  distribution-chart.tsx  Numeric column distribution histograms
  column-health-heatmap.tsx  Per-column health heatmap
  column-rules.tsx        Custom audit rule configuration
  cleanup-tools.tsx       One-click auto-fix tools with previews
  data-grid.tsx           Sortable, filterable, editable data table
  edit-log.tsx            Change history log
  export-tools.tsx        CSV/XLSX export (Data Grid tab)
  report-document.tsx     PDF report layout
  report-exporter.tsx     PDF generation + CSV/XLSX export (Report tab)
  ui/                     shadcn/ui component library

lib/
  audit.ts          Audit engine — issue detection, health scoring
  cleanup.ts        Auto-fix logic — trim, standardize, fill, deduplicate
  export.ts         CSV/XLSX export utilities
  parse.ts          File parsing and column type inference
  sample-data.ts    Pre-loaded sample dataset
  types.ts          Shared TypeScript types
  utils.ts          Utility functions (cn, etc.)
```

## Privacy

SheetAudit runs 100% in your browser. No data is uploaded to any server. Your session (dataset, config, edit history) is saved locally via localStorage and never leaves your device.

## License

This is an open-source project. Feel free to use, modify, and distribute.
