import {
  parseISO,
  startOfMonth,
  endOfMonth,
  subMonths,
  startOfYear,
  endOfYear,
  subYears,
} from 'date-fns';
import { Expense, Category } from './types';
import { CATEGORIES } from './constants';
import { formatCurrency } from './utils';

export type ExportFormat = 'csv' | 'pdf' | 'json';

export type TimeframePreset =
  | 'thisMonth'
  | 'lastMonth'
  | 'last3Months'
  | 'last6Months'
  | 'thisYear'
  | 'lastYear'
  | 'custom';

export interface ExportFilters {
  timeframe: TimeframePreset;
  dateFrom: string;      // YYYY-MM-DD, only used when timeframe === 'custom'
  dateTo: string;        // YYYY-MM-DD, only used when timeframe === 'custom'
  categories: Category[]; // empty array means all categories
  amountMin: string;
  amountMax: string;
}

export const TIMEFRAME_LABELS: Record<TimeframePreset, string> = {
  thisMonth: 'This Month',
  lastMonth: 'Last Month',
  last3Months: 'Last 3 Months',
  last6Months: 'Last 6 Months',
  thisYear: 'This Year',
  lastYear: 'Last Year',
  custom: 'Custom Range',
};

export const DEFAULT_EXPORT_FILTERS: ExportFilters = {
  timeframe: 'thisMonth',
  dateFrom: '',
  dateTo: '',
  categories: [],
  amountMin: '',
  amountMax: '',
};

function getDateRange(filters: ExportFilters): { from: Date | null; to: Date | null } {
  const now = new Date();
  switch (filters.timeframe) {
    case 'thisMonth':
      return { from: startOfMonth(now), to: endOfMonth(now) };
    case 'lastMonth': {
      const last = subMonths(now, 1);
      return { from: startOfMonth(last), to: endOfMonth(last) };
    }
    case 'last3Months':
      return { from: startOfMonth(subMonths(now, 3)), to: now };
    case 'last6Months':
      return { from: startOfMonth(subMonths(now, 6)), to: now };
    case 'thisYear':
      return { from: startOfYear(now), to: now };
    case 'lastYear': {
      const lastY = subYears(now, 1);
      return { from: startOfYear(lastY), to: endOfYear(lastY) };
    }
    case 'custom':
      return {
        from: filters.dateFrom ? parseISO(filters.dateFrom) : null,
        to: filters.dateTo ? parseISO(filters.dateTo) : null,
      };
  }
}

export function applyExportFilters(expenses: Expense[], filters: ExportFilters): Expense[] {
  const { from, to } = getDateRange(filters);
  const amountMin = filters.amountMin !== '' ? parseFloat(filters.amountMin) : null;
  const amountMax = filters.amountMax !== '' ? parseFloat(filters.amountMax) : null;

  return expenses.filter(e => {
    const date = parseISO(e.date);
    if (from && date < from) return false;
    if (to && date > to) return false;
    if (filters.categories.length > 0 && !filters.categories.includes(e.category)) return false;
    if (amountMin !== null && e.amount < amountMin) return false;
    if (amountMax !== null && e.amount > amountMax) return false;
    return true;
  });
}

/** Returns the actual date range covered by the filtered expenses (not the filter bounds). */
function actualDateRange(expenses: Expense[]): string {
  if (expenses.length === 0) return 'No data';
  const sorted = [...expenses].sort((a, b) => a.date.localeCompare(b.date));
  const from = sorted[0].date;
  const to = sorted[sorted.length - 1].date;
  return from === to ? from : `${from} to ${to}`;
}

function describeFilters(filters: ExportFilters): string {
  const parts: string[] = [];

  if (filters.timeframe === 'custom') {
    const from = filters.dateFrom || '—';
    const to = filters.dateTo || '—';
    parts.push(`Date: ${from} to ${to}`);
  } else {
    parts.push(`Period: ${TIMEFRAME_LABELS[filters.timeframe]}`);
  }

  parts.push(
    filters.categories.length > 0
      ? `Categories: ${filters.categories.join(', ')}`
      : 'Categories: All'
  );

  if (filters.amountMin || filters.amountMax) {
    const min = filters.amountMin ? formatCurrency(parseFloat(filters.amountMin)) : '$0';
    const max = filters.amountMax ? formatCurrency(parseFloat(filters.amountMax)) : 'unlimited';
    parts.push(`Amount: ${min} – ${max}`);
  }

  return parts.join(' · ');
}

type CategorySubtotals = Partial<Record<Category, { count: number; total: number }>>;

function buildSubtotals(expenses: Expense[]): CategorySubtotals {
  const result: CategorySubtotals = {};
  for (const e of expenses) {
    if (!result[e.category]) result[e.category] = { count: 0, total: 0 };
    result[e.category]!.count++;
    result[e.category]!.total += e.amount;
  }
  return result;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function buildFilename(expenses: Expense[], ext: string): string {
  if (expenses.length === 0) return `expense-report.${ext}`;
  const sorted = [...expenses].sort((a, b) => a.date.localeCompare(b.date));
  const from = sorted[0].date;
  const to = sorted[sorted.length - 1].date;
  return `expense-report-${from}-to-${to}.${ext}`;
}

// ── CSV ────────────────────────────────────────────────────────────────────────

export function exportCSV(expenses: Expense[], filters: ExportFilters): void {
  const filtered = applyExportFilters(expenses, filters);
  if (filtered.length === 0) throw new Error('No expenses match the selected filters.');

  const total = filtered.reduce((s, e) => s + e.amount, 0);
  const subtotals = buildSubtotals(filtered);
  const generated = new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  const lines: string[] = [
    '# Expense Report',
    `# Generated: ${generated}`,
    `# Date Range: ${actualDateRange(filtered)}`,
    `# Filters: ${describeFilters(filters)}`,
    `# Total: ${formatCurrency(total)} across ${filtered.length} expense${filtered.length !== 1 ? 's' : ''}`,
    '',
    '# Summary by Category',
    'Category,Count,Subtotal',
    ...CATEGORIES
      .filter(c => subtotals[c])
      .map(c => `${c},${subtotals[c]!.count},${subtotals[c]!.total.toFixed(2)}`),
    '',
    '# Transactions',
    'Date,Category,Description,Amount',
    ...filtered.map(e =>
      `${e.date},${e.category},"${e.description.replace(/"/g, '""')}",${e.amount.toFixed(2)}`
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, buildFilename(filtered, 'csv'));
}

// ── JSON ───────────────────────────────────────────────────────────────────────

export function exportJSON(expenses: Expense[], filters: ExportFilters): void {
  const filtered = applyExportFilters(expenses, filters);
  if (filtered.length === 0) throw new Error('No expenses match the selected filters.');

  const total = filtered.reduce((s, e) => s + e.amount, 0);
  const subtotals = buildSubtotals(filtered);

  const output = {
    meta: {
      generated: new Date().toISOString(),
      dateRange: actualDateRange(filtered),
      filters: describeFilters(filters),
      totalExpenses: filtered.length,
      totalAmount: total,
      totalAmountFormatted: formatCurrency(total),
    },
    summary: {
      byCategory: Object.fromEntries(
        CATEGORIES
          .filter(c => subtotals[c])
          .map(c => [c, {
            count: subtotals[c]!.count,
            total: subtotals[c]!.total,
            totalFormatted: formatCurrency(subtotals[c]!.total),
          }])
      ),
    },
    expenses: filtered,
  };

  const blob = new Blob([JSON.stringify(output, null, 2)], { type: 'application/json' });
  triggerDownload(blob, buildFilename(filtered, 'json'));
}

// ── PDF ────────────────────────────────────────────────────────────────────────

export function exportPDF(expenses: Expense[], filters: ExportFilters): void {
  const filtered = applyExportFilters(expenses, filters);
  if (filtered.length === 0) throw new Error('No expenses match the selected filters.');

  const total = filtered.reduce((s, e) => s + e.amount, 0);
  const subtotals = buildSubtotals(filtered);
  const generated = new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
  const filterDesc = describeFilters(filters)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const categoryRows = CATEGORIES
    .filter(c => subtotals[c])
    .map(c =>
      `<tr>
        <td>${c}</td>
        <td class="r">${subtotals[c]!.count}</td>
        <td class="r">${formatCurrency(subtotals[c]!.total)}</td>
      </tr>`
    )
    .join('');

  const expenseRows = filtered
    .map(e =>
      `<tr>
        <td>${e.date}</td>
        <td>${e.category}</td>
        <td>${e.description.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</td>
        <td class="r">${formatCurrency(e.amount)}</td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Expense Report</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 40px; color: #0f172a; font-size: 13px; max-width: 900px; margin: 0 auto; }
    h1 { font-size: 22px; margin: 0 0 4px; font-weight: 700; }
    .meta { color: #64748b; font-size: 12px; margin: 0 0 8px; }
    .filters { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; font-size: 12px; color: #475569; margin-bottom: 28px; }
    .filters strong { color: #334155; }
    h2 { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .07em; color: #64748b; margin: 24px 0 10px; padding-bottom: 6px; border-bottom: 2px solid #e2e8f0; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 4px; }
    th { background: #f8fafc; text-align: left; padding: 8px 10px; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: .05em; border-bottom: 2px solid #e2e8f0; color: #475569; }
    td { padding: 7px 10px; border-bottom: 1px solid #f1f5f9; }
    td.r, th.r { text-align: right; font-variant-numeric: tabular-nums; }
    .total-row td { font-weight: 700; background: #f8fafc; border-top: 2px solid #e2e8f0; border-bottom: 2px solid #e2e8f0; }
    .grand-total { display: flex; justify-content: flex-end; margin-top: 20px; font-size: 15px; font-weight: 700; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <h1>Expense Report</h1>
  <p class="meta">
    Generated ${generated} &middot;
    ${filtered.length} record${filtered.length !== 1 ? 's' : ''} &middot;
    Date range: ${actualDateRange(filtered)}
  </p>
  <div class="filters"><strong>Filters applied:</strong> ${filterDesc}</div>

  <h2>Summary by Category</h2>
  <table>
    <thead>
      <tr><th>Category</th><th class="r">Count</th><th class="r">Subtotal</th></tr>
    </thead>
    <tbody>
      ${categoryRows}
      <tr class="total-row">
        <td>Total</td>
        <td class="r">${filtered.length}</td>
        <td class="r">${formatCurrency(total)}</td>
      </tr>
    </tbody>
  </table>

  <h2>Transactions</h2>
  <table>
    <thead>
      <tr><th>Date</th><th>Category</th><th>Description</th><th class="r">Amount</th></tr>
    </thead>
    <tbody>${expenseRows}</tbody>
  </table>
  <div class="grand-total">Grand Total: ${formatCurrency(total)}</div>

  <script>window.onload = () => window.print()<\/script>
</body>
</html>`;

  const w = window.open('', '_blank');
  if (!w) throw new Error('Could not open print window. Please allow pop-ups for this site.');
  w.document.write(html);
  w.document.close();
}
