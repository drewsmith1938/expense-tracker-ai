'use client';

import { useMemo } from 'react';
import { useExpenses } from '@/hooks/useExpenses';
import { formatCurrency } from '@/lib/utils';
import { Category } from '@/lib/types';

const CATEGORY_COLORS: Record<Category, string> = {
  Food: 'bg-orange-500',
  Transportation: 'bg-blue-500',
  Entertainment: 'bg-purple-500',
  Shopping: 'bg-pink-500',
  Bills: 'bg-red-500',
  Other: 'bg-slate-400',
};

const CATEGORY_BG: Record<Category, string> = {
  Food: 'bg-orange-50 text-orange-700',
  Transportation: 'bg-blue-50 text-blue-700',
  Entertainment: 'bg-purple-50 text-purple-700',
  Shopping: 'bg-pink-50 text-pink-700',
  Bills: 'bg-red-50 text-red-700',
  Other: 'bg-slate-50 text-slate-700',
};

interface CategoryStat {
  category: Category;
  total: number;
  count: number;
  percentage: number;
  avgAmount: number;
}

function computeCategoryStats(expenses: { amount: number; category: Category }[]): CategoryStat[] {
  const totalAll = expenses.reduce((sum, e) => sum + e.amount, 0);

  const map = new Map<Category, { total: number; count: number }>();
  for (const e of expenses) {
    const existing = map.get(e.category) ?? { total: 0, count: 0 };
    map.set(e.category, { total: existing.total + e.amount, count: existing.count + 1 });
  }

  return Array.from(map.entries())
    .map(([category, { total, count }]) => ({
      category,
      total,
      count,
      percentage: totalAll > 0 ? (total / totalAll) * 100 : 0,
      avgAmount: count > 0 ? total / count : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

function Skeleton() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="animate-pulse space-y-6">
        <div className="grid grid-cols-2 gap-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-24 shadow-sm border border-slate-100" />
          ))}
        </div>
        <div className="bg-white rounded-2xl h-96 shadow-sm border border-slate-100" />
      </div>
    </div>
  );
}

export default function TopCategoriesPage() {
  const { expenses, isLoaded } = useExpenses();

  const stats = useMemo(() => computeCategoryStats(expenses), [expenses]);
  const totalSpend = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);

  if (!isLoaded) return <Skeleton />;

  const maxTotal = stats[0]?.total ?? 1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Top Categories</h1>
        <p className="text-slate-500 mt-1">Your spending ranked by category</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <p className="text-sm text-slate-500 font-medium">Total Spend</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatCurrency(totalSpend)}</p>
          <p className="text-xs text-slate-400 mt-1">{expenses.length} transactions</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <p className="text-sm text-slate-500 font-medium">Categories Used</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{stats.length}</p>
          <p className="text-xs text-slate-400 mt-1">of 6 total categories</p>
        </div>
      </div>

      {/* Category list */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 divide-y divide-slate-100">
        {stats.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="text-sm">No expenses yet. Add some to see your top categories.</p>
          </div>
        ) : (
          stats.map((stat, index) => (
            <div key={stat.category} className="p-5">
              <div className="flex items-center gap-4">
                {/* Rank */}
                <span className="w-7 text-center text-sm font-bold text-slate-400 shrink-0">
                  #{index + 1}
                </span>

                {/* Category badge */}
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${CATEGORY_BG[stat.category]}`}>
                  {stat.category}
                </span>

                {/* Bar + stats */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-slate-500">
                      {stat.count} transaction{stat.count !== 1 ? 's' : ''} · avg {formatCurrency(stat.avgAmount)}
                    </span>
                    <span className="text-xs font-medium text-slate-400">{stat.percentage.toFixed(1)}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${CATEGORY_COLORS[stat.category]}`}
                      style={{ width: `${(stat.total / maxTotal) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Amount */}
                <span className="text-base font-bold text-slate-900 shrink-0 w-24 text-right">
                  {formatCurrency(stat.total)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
