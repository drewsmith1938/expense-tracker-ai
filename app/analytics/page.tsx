'use client';

import { useState, useEffect, useMemo } from 'react';
import { useExpenses } from '@/hooks/useExpenses';
import { Category } from '@/lib/types';
import {
  TimeframeKey,
  getDateRangeForTimeframe,
  computeKpis,
  getSpendOverTime,
  getCategoryBreakdown,
  filterByDateRange,
  filterByCategories,
} from '@/lib/analyticsUtils';
import { AnalyticsFilterBar } from '@/components/Analytics/AnalyticsFilterBar';
import { KpiCards } from '@/components/Analytics/KpiCards';
import { SpendOverTimeChart } from '@/components/Analytics/SpendOverTimeChart';
import { CategoryBreakdownChart } from '@/components/Analytics/CategoryBreakdownChart';
import { ExpenseTable } from '@/components/Analytics/ExpenseTable';

// Read initial filter state from URL search params
function readUrlParams(): {
  timeframe: TimeframeKey;
  categories: Category[];
  customFrom: string;
  customTo: string;
} {
  if (typeof window === 'undefined') {
    return { timeframe: 'this_month', categories: [], customFrom: '', customTo: '' };
  }
  const params = new URLSearchParams(window.location.search);
  const timeframe = (params.get('timeframe') as TimeframeKey) || 'this_month';
  const cats = params.get('categories');
  const categories = cats ? (cats.split(',').filter(Boolean) as Category[]) : [];
  const customFrom = params.get('from') || '';
  const customTo = params.get('to') || '';
  return { timeframe, categories, customFrom, customTo };
}

function AnalyticsSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="animate-pulse space-y-6">
        {/* Filter bar skeleton */}
        <div className="bg-white rounded-2xl h-24 shadow-sm border border-slate-100" />
        {/* KPI cards skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-28 shadow-sm border border-slate-100" />
          ))}
        </div>
        {/* Charts skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl h-80 shadow-sm border border-slate-100" />
          <div className="bg-white rounded-2xl h-80 shadow-sm border border-slate-100" />
        </div>
        {/* Table skeleton */}
        <div className="bg-white rounded-2xl h-64 shadow-sm border border-slate-100" />
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { expenses, isLoaded } = useExpenses();

  const initial = readUrlParams();
  const [timeframe, setTimeframe] = useState<TimeframeKey>(initial.timeframe);
  const [selectedCategories, setSelectedCategories] = useState<Category[]>(initial.categories);
  const [customFrom, setCustomFrom] = useState(initial.customFrom);
  const [customTo, setCustomTo] = useState(initial.customTo);

  // Sync filter state to URL without causing a navigation
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('timeframe', timeframe);
    if (selectedCategories.length > 0) params.set('categories', selectedCategories.join(','));
    if (timeframe === 'custom') {
      if (customFrom) params.set('from', customFrom);
      if (customTo) params.set('to', customTo);
    }
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, [timeframe, selectedCategories, customFrom, customTo]);

  const dateRange = useMemo(
    () => getDateRangeForTimeframe(timeframe, customFrom, customTo),
    [timeframe, customFrom, customTo]
  );

  const kpiData = useMemo(
    () => computeKpis(expenses, dateRange, selectedCategories),
    [expenses, dateRange, selectedCategories]
  );

  const timeSeriesData = useMemo(
    () => getSpendOverTime(expenses, dateRange, selectedCategories),
    [expenses, dateRange, selectedCategories]
  );

  const categoryData = useMemo(
    () => getCategoryBreakdown(expenses, dateRange, selectedCategories),
    [expenses, dateRange, selectedCategories]
  );

  const filteredExpenses = useMemo(() => {
    const byDate = filterByDateRange(expenses, dateRange);
    return filterByCategories(byDate, selectedCategories);
  }, [expenses, dateRange, selectedCategories]);

  if (!isLoaded) return <AnalyticsSkeleton />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
        <p className="text-slate-500 mt-1">
          Deep-dive into your spending patterns and trends
        </p>
      </div>

      {/* Filter bar */}
      <AnalyticsFilterBar
        timeframe={timeframe}
        customFrom={customFrom}
        customTo={customTo}
        selectedCategories={selectedCategories}
        onTimeframeChange={setTimeframe}
        onCustomFromChange={setCustomFrom}
        onCustomToChange={setCustomTo}
        onCategoriesChange={setSelectedCategories}
      />

      {/* KPI cards */}
      <KpiCards data={kpiData} />

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <SpendOverTimeChart
            data={timeSeriesData}
            range={dateRange}
            selectedCategories={selectedCategories}
          />
        </div>
        <CategoryBreakdownChart data={categoryData} />
      </div>

      {/* Recent expenses table */}
      <ExpenseTable expenses={filteredExpenses} />
    </div>
  );
}
