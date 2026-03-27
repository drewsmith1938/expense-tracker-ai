'use client';

import { useState, useMemo } from 'react';
import { FileText, FileJson, Table2, Loader2, AlertCircle, Download } from 'lucide-react';
import { clsx } from 'clsx';
import { Expense, Category } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import {
  ExportFormat,
  ExportFilters,
  TimeframePreset,
  DEFAULT_EXPORT_FILTERS,
  TIMEFRAME_LABELS,
  applyExportFilters,
  exportCSV,
  exportJSON,
  exportPDF,
} from '@/lib/exportUtils';
import { formatCurrency } from '@/lib/utils';

const LARGE_EXPORT_THRESHOLD = 1000;

const TIMEFRAME_PRESETS: TimeframePreset[] = [
  'thisMonth',
  'lastMonth',
  'last3Months',
  'last6Months',
  'thisYear',
  'lastYear',
  'custom',
];

interface FormatOption {
  id: ExportFormat;
  label: string;
  description: string;
  icon: React.ReactNode;
}

const FORMAT_OPTIONS: FormatOption[] = [
  {
    id: 'csv',
    label: 'CSV',
    description: 'Spreadsheet-compatible',
    icon: <Table2 size={16} />,
  },
  {
    id: 'pdf',
    label: 'PDF',
    description: 'Formatted report',
    icon: <FileText size={16} />,
  },
  {
    id: 'json',
    label: 'JSON',
    description: 'Structured data',
    icon: <FileJson size={16} />,
  },
];

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: Expense[];
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function ExportModal({
  isOpen,
  onClose,
  expenses,
  onSuccess,
  onError,
}: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [filters, setFilters] = useState<ExportFilters>(DEFAULT_EXPORT_FILTERS);
  const [isExporting, setIsExporting] = useState(false);
  const [dateError, setDateError] = useState('');

  const preview = useMemo(
    () => applyExportFilters(expenses, filters),
    [expenses, filters]
  );

  const previewTotal = useMemo(
    () => preview.reduce((s, e) => s + e.amount, 0),
    [preview]
  );

  function updateFilters(patch: Partial<ExportFilters>) {
    setFilters(prev => ({ ...prev, ...patch }));
    setDateError('');
  }

  function toggleCategory(cat: Category) {
    const next = filters.categories.includes(cat)
      ? filters.categories.filter(c => c !== cat)
      : [...filters.categories, cat];
    updateFilters({ categories: next });
  }

  function validate(): boolean {
    if (filters.timeframe === 'custom') {
      if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
        setDateError('Start date must be before end date.');
        return false;
      }
    }
    return true;
  }

  async function handleExport() {
    if (!validate()) return;
    if (preview.length === 0) {
      onError('No expenses match the selected filters.');
      return;
    }

    setIsExporting(true);
    try {
      if (format === 'csv') exportCSV(expenses, filters);
      else if (format === 'json') exportJSON(expenses, filters);
      else exportPDF(expenses, filters);

      onSuccess(
        format === 'pdf'
          ? `PDF report opened for printing (${preview.length} expenses)`
          : `Exported ${preview.length} expenses to ${format.toUpperCase()}`
      );
      onClose();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Export failed. Please try again.');
    } finally {
      setIsExporting(false);
    }
  }

  function handleClose() {
    if (isExporting) return;
    setFilters(DEFAULT_EXPORT_FILTERS);
    setFormat('csv');
    setDateError('');
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Export Report" size="lg">
      <div className="space-y-5">

        {/* Format */}
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Format</p>
          <div className="grid grid-cols-3 gap-2">
            {FORMAT_OPTIONS.map(opt => (
              <button
                key={opt.id}
                onClick={() => setFormat(opt.id)}
                className={clsx(
                  'flex flex-col items-center gap-1 py-3 px-2 rounded-xl border-2 text-center transition-all',
                  format === opt.id
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                )}
              >
                {opt.icon}
                <span className="text-sm font-semibold">{opt.label}</span>
                <span className="text-[10px] text-slate-400 leading-tight">{opt.description}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Time Period */}
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Time Period</p>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {TIMEFRAME_PRESETS.map(preset => (
              <button
                key={preset}
                onClick={() => updateFilters({ timeframe: preset })}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                  filters.timeframe === preset
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {TIMEFRAME_LABELS[preset]}
              </button>
            ))}
          </div>
          {filters.timeframe === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={filters.dateFrom}
                onChange={e => updateFilters({ dateFrom: e.target.value })}
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
              />
              <span className="text-slate-400 text-sm shrink-0">to</span>
              <input
                type="date"
                value={filters.dateTo}
                onChange={e => updateFilters({ dateTo: e.target.value })}
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
              />
            </div>
          )}
          {dateError && (
            <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
              <AlertCircle size={11} /> {dateError}
            </p>
          )}
        </div>

        {/* Categories */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Categories</p>
            {filters.categories.length > 0 && (
              <button
                onClick={() => updateFilters({ categories: [] })}
                className="text-xs text-indigo-600 hover:underline"
              >
                Select all
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map(cat => {
              const explicit = filters.categories.includes(cat);
              return (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={clsx(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                    filters.categories.length === 0
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : explicit
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          {filters.categories.length === 0 && (
            <p className="mt-1.5 text-xs text-slate-400">All categories included</p>
          )}
        </div>

        {/* Amount Range */}
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Amount Range</p>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Min"
                value={filters.amountMin}
                onChange={e => updateFilters({ amountMin: e.target.value })}
                className="w-full pl-6 pr-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder-slate-400 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
              />
            </div>
            <span className="text-slate-400 text-sm shrink-0">to</span>
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Max"
                value={filters.amountMax}
                onChange={e => updateFilters({ amountMax: e.target.value })}
                className="w-full pl-6 pr-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder-slate-400 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className={clsx(
          'rounded-xl p-3 border',
          preview.length === 0
            ? 'bg-amber-50 border-amber-200'
            : preview.length > LARGE_EXPORT_THRESHOLD
              ? 'bg-amber-50 border-amber-200'
              : 'bg-slate-50 border-slate-200'
        )}>
          {preview.length === 0 ? (
            <div className="flex items-center gap-2 text-amber-700">
              <AlertCircle size={14} className="shrink-0" />
              <p className="text-sm font-medium">No expenses match these filters.</p>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {preview.length.toLocaleString()} expense{preview.length !== 1 ? 's' : ''}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Total: {formatCurrency(previewTotal)}
                </p>
              </div>
              {preview.length > LARGE_EXPORT_THRESHOLD && (
                <div className="flex items-center gap-1.5 text-amber-600 text-xs font-medium bg-amber-100 px-2.5 py-1.5 rounded-lg">
                  <AlertCircle size={12} />
                  Large export ({preview.length.toLocaleString()} rows)
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={handleClose} disabled={isExporting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleExport}
            disabled={isExporting || preview.length === 0}
          >
            {isExporting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Exporting…
              </>
            ) : (
              <>
                <Download size={15} />
                Export {format.toUpperCase()}
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
