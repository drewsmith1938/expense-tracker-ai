'use client';

import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useExpenses } from '@/hooks/useExpenses';
import { formatCurrency } from '@/lib/utils';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '@/lib/constants';
import { Category } from '@/lib/types';

/** Daily spending threshold that counts as "on budget" */
const DAILY_BUDGET_THRESHOLD = 100;

interface CategoryStat {
  name: Category;
  value: number;
}

function getMonthExpenses(
  expenses: { amount: number; category: Category; date: string }[]
) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  return expenses.filter(e => {
    const d = new Date(e.date + 'T00:00:00');
    return d.getFullYear() === year && d.getMonth() === month;
  });
}

function computeCategoryData(
  expenses: { amount: number; category: Category }[]
): CategoryStat[] {
  const map = new Map<Category, number>();
  for (const e of expenses) {
    map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
  }
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

/** Count consecutive days going back from today where daily spend ≤ threshold. */
function computeBudgetStreak(
  expenses: { amount: number; date: string }[]
): number {
  const dailyMap = new Map<string, number>();
  for (const e of expenses) {
    const day = e.date.slice(0, 10);
    dailyMap.set(day, (dailyMap.get(day) ?? 0) + e.amount);
  }

  const today = new Date();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const dayTotal = dailyMap.get(key) ?? 0;
    if (dayTotal <= DAILY_BUDGET_THRESHOLD) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

function Skeleton() {
  return (
    <div className="max-w-md mx-auto px-4 py-10 space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-48 mx-auto" />
      <div className="h-64 bg-slate-200 rounded-2xl" />
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-12 bg-slate-200 rounded-xl" />
        ))}
      </div>
      <div className="h-32 bg-slate-200 rounded-2xl" />
    </div>
  );
}

/** Month name formatted for display */
function currentMonthLabel() {
  return new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
}

export default function MonthlyInsights() {
  const { expenses, isLoaded } = useExpenses();

  const monthExpenses = useMemo(() => getMonthExpenses(expenses), [expenses]);
  const categoryData = useMemo(() => computeCategoryData(monthExpenses), [monthExpenses]);
  const budgetStreak = useMemo(() => computeBudgetStreak(expenses), [expenses]);
  const top3 = categoryData.slice(0, 3);

  if (!isLoaded) return <Skeleton />;

  const hasData = categoryData.length > 0;

  return (
    <div className="max-w-md mx-auto px-4 py-10 space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
          Monthly Insights
        </h1>
        <p className="text-sm text-slate-400 mt-1">{currentMonthLabel()}</p>
        <div className="mt-2 mx-auto w-40 border-b-2 border-dashed border-slate-300" />
      </div>

      {/* Donut chart */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        {hasData ? (
          <div className="relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={3}
                  startAngle={90}
                  endAngle={-270}
                >
                  {categoryData.map(entry => (
                    <Cell
                      key={entry.name}
                      fill={CATEGORY_COLORS[entry.name]}
                      stroke="white"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="absolute flex flex-col items-center pointer-events-none">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Spending
              </span>
              <span className="text-lg font-bold text-slate-900">
                {formatCurrency(monthExpenses.reduce((s, e) => s + e.amount, 0))}
              </span>
            </div>
          </div>
        ) : (
          <div className="h-52 flex flex-col items-center justify-center gap-2 text-slate-400">
            <span className="text-4xl">🍩</span>
            <p className="text-sm">No expenses this month yet</p>
          </div>
        )}
      </div>

      {/* Top 3 categories */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 divide-y divide-slate-100 overflow-hidden">
        <div className="px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">
            Top Categories
          </h2>
        </div>
        {top3.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-400">
            No expenses this month
          </div>
        ) : (
          top3.map(cat => (
            <div
              key={cat.name}
              className="flex items-center gap-4 px-5 py-4"
              style={{ borderLeft: `4px solid ${CATEGORY_COLORS[cat.name]}` }}
            >
              <span className="text-xl">{CATEGORY_ICONS[cat.name]}</span>
              <span className="flex-1 text-base font-medium text-slate-800">
                {cat.name}
              </span>
              <span className="text-base font-bold text-slate-900">
                {formatCurrency(cat.value)}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Budget streak */}
      <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
        <h2 className="text-base font-semibold text-slate-700">Budget Streak</h2>
        <div className="mt-3 flex items-center justify-center gap-4">
          <div>
            <span className="text-5xl font-extrabold text-emerald-500">
              {budgetStreak}
            </span>
            <p className="text-base text-slate-500 mt-1">days!</p>
          </div>
          {/* Decorative streak badge */}
          <div className="w-16 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden">
            <div
              className="w-full h-full opacity-40"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, #94a3b8 0px, #94a3b8 2px, transparent 2px, transparent 8px)',
              }}
            />
          </div>
        </div>
        <p className="text-xs text-slate-400 mt-3">
          Days under ${DAILY_BUDGET_THRESHOLD}/day in a row
        </p>
      </div>
    </div>
  );
}
