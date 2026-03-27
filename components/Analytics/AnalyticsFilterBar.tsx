'use client';

import { Category } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { TimeframeKey, TIMEFRAME_LABELS } from '@/lib/analyticsUtils';
import { ChevronDown, X } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

const TIMEFRAME_OPTIONS: TimeframeKey[] = [
  'this_week',
  'this_month',
  'last_month',
  'last_3_months',
  'this_year',
  'custom',
];

interface AnalyticsFilterBarProps {
  timeframe: TimeframeKey;
  customFrom: string;
  customTo: string;
  selectedCategories: Category[];
  onTimeframeChange: (t: TimeframeKey) => void;
  onCustomFromChange: (v: string) => void;
  onCustomToChange: (v: string) => void;
  onCategoriesChange: (cats: Category[]) => void;
}

export function AnalyticsFilterBar({
  timeframe,
  customFrom,
  customTo,
  selectedCategories,
  onTimeframeChange,
  onCustomFromChange,
  onCustomToChange,
  onCategoriesChange,
}: AnalyticsFilterBarProps) {
  const [timeframeOpen, setTimeframeOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setTimeframeOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function toggleCategory(cat: Category) {
    if (selectedCategories.includes(cat)) {
      onCategoriesChange(selectedCategories.filter(c => c !== cat));
    } else {
      onCategoriesChange([...selectedCategories, cat]);
    }
  }

  const hasFilters = timeframe !== 'this_month' || selectedCategories.length > 0;

  function reset() {
    onTimeframeChange('this_month');
    onCategoriesChange([]);
    onCustomFromChange('');
    onCustomToChange('');
  }

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center flex-wrap">
        {/* Timeframe dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setTimeframeOpen(o => !o)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
          >
            {TIMEFRAME_LABELS[timeframe]}
            <ChevronDown size={14} className="text-slate-400" />
          </button>
          {timeframeOpen && (
            <div className="absolute top-full left-0 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-lg z-10 py-1">
              {TIMEFRAME_OPTIONS.map(opt => (
                <button
                  key={opt}
                  onClick={() => {
                    onTimeframeChange(opt);
                    setTimeframeOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                    timeframe === opt
                      ? 'bg-indigo-50 text-indigo-700 font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {TIMEFRAME_LABELS[opt]}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Custom date range */}
        {timeframe === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customFrom}
              onChange={e => onCustomFromChange(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
            />
            <span className="text-slate-400 text-sm">to</span>
            <input
              type="date"
              value={customTo}
              onChange={e => onCustomToChange(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
            />
          </div>
        )}

        {hasFilters && (
          <button
            onClick={reset}
            className="ml-auto flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
          >
            <X size={12} />
            Reset filters
          </button>
        )}
      </div>

      {/* Category pills */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-slate-500 font-medium">Category:</span>
        <button
          onClick={() => onCategoriesChange([])}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
            selectedCategories.length === 0
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          All
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => toggleCategory(cat)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              selectedCategories.includes(cat)
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  );
}
