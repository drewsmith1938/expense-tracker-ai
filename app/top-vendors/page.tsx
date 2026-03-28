'use client';

import { useMemo, useState } from 'react';
import { useExpenses } from '@/hooks/useExpenses';
import { formatCurrency } from '@/lib/utils';
import { Category, Expense } from '@/lib/types';

const CATEGORY_BG: Record<Category, string> = {
  Food: 'bg-orange-50 text-orange-700',
  Transportation: 'bg-blue-50 text-blue-700',
  Entertainment: 'bg-purple-50 text-purple-700',
  Shopping: 'bg-pink-50 text-pink-700',
  Bills: 'bg-red-50 text-red-700',
  Other: 'bg-slate-50 text-slate-700',
};

interface VendorStat {
  name: string;
  total: number;
  count: number;
  avgAmount: number;
  topCategory: Category;
}

function computeVendorStats(expenses: Expense[]): VendorStat[] {
  const map = new Map<string, { total: number; count: number; categories: Map<Category, number> }>();

  for (const e of expenses) {
    const name = e.description.trim();
    if (!name) continue;
    const existing = map.get(name) ?? { total: 0, count: 0, categories: new Map<Category, number>() };
    existing.total += e.amount;
    existing.count += 1;
    existing.categories.set(e.category, (existing.categories.get(e.category) ?? 0) + 1);
    map.set(name, existing);
  }

  return Array.from(map.entries())
    .map(([name, { total, count, categories }]) => {
      const topCategory = Array.from(categories.entries()).sort((a, b) => b[1] - a[1])[0][0];
      return { name, total, count, avgAmount: total / count, topCategory };
    })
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

export default function TopVendorsPage() {
  const { expenses, isLoaded } = useExpenses();
  const [search, setSearch] = useState('');

  const allStats = useMemo(() => computeVendorStats(expenses), [expenses]);
  const totalSpend = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);

  const filtered = useMemo(() => {
    if (!search.trim()) return allStats;
    const q = search.toLowerCase();
    return allStats.filter(v => v.name.toLowerCase().includes(q));
  }, [allStats, search]);

  if (!isLoaded) return <Skeleton />;

  const maxTotal = allStats[0]?.total ?? 1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Top Vendors</h1>
        <p className="text-slate-500 mt-1">Your spending ranked by merchant</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <p className="text-sm text-slate-500 font-medium">Total Spend</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatCurrency(totalSpend)}</p>
          <p className="text-xs text-slate-400 mt-1">{expenses.length} transactions</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <p className="text-sm text-slate-500 font-medium">Unique Vendors</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{allStats.length}</p>
          <p className="text-xs text-slate-400 mt-1">distinct merchants</p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search vendors..."
          className="w-full text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
      </div>

      {/* Vendor list */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="text-sm">
              {allStats.length === 0
                ? 'No expenses yet. Add some to see your top vendors.'
                : 'No vendors match your search.'}
            </p>
          </div>
        ) : (
          filtered.map((vendor, index) => (
            <div key={vendor.name} className="p-5">
              <div className="flex items-start gap-4">
                {/* Rank */}
                <span className="w-7 text-center text-sm font-bold text-slate-400 shrink-0 pt-0.5">
                  #{index + 1}
                </span>

                {/* Main content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{vendor.name}</p>
                    <span className="text-base font-bold text-slate-900 shrink-0">
                      {formatCurrency(vendor.total)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-xs text-slate-500">
                      {vendor.count} transaction{vendor.count !== 1 ? 's' : ''} · avg {formatCurrency(vendor.avgAmount)}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CATEGORY_BG[vendor.topCategory]}`}>
                      {vendor.topCategory}
                    </span>
                  </div>

                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                      style={{ width: `${(vendor.total / maxTotal) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
