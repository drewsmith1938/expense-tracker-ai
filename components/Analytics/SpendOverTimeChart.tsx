'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { TimeSeriesPoint, getGroupBy, DateRange } from '@/lib/analyticsUtils';
import { formatCurrency } from '@/lib/utils';
import { CATEGORY_COLORS, CATEGORIES } from '@/lib/constants';
import { Category } from '@/lib/types';

interface SpendOverTimeChartProps {
  data: TimeSeriesPoint[];
  range: DateRange;
  selectedCategories: Category[];
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; fill: string }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const total = payload.reduce((s, p) => s + (p.value || 0), 0);
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-sm min-w-[160px]">
      <p className="font-semibold text-slate-800 mb-2">{label}</p>
      {payload
        .filter(p => p.value > 0)
        .map(entry => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: entry.fill }}
              />
              <span className="text-slate-600">{entry.name}</span>
            </div>
            <span className="font-medium text-slate-900">{formatCurrency(entry.value)}</span>
          </div>
        ))}
      {payload.length > 1 && (
        <div className="flex items-center justify-between gap-4 mt-2 pt-2 border-t border-slate-100">
          <span className="text-slate-500 font-medium">Total</span>
          <span className="font-semibold text-slate-900">{formatCurrency(total)}</span>
        </div>
      )}
    </div>
  );
}

export function SpendOverTimeChart({
  data,
  range,
  selectedCategories,
}: SpendOverTimeChartProps) {
  const groupBy = getGroupBy(range);
  const groupLabel =
    groupBy === 'day' ? 'Daily' : groupBy === 'week' ? 'Weekly' : 'Monthly';

  const visibleCategories =
    selectedCategories.length > 0 ? selectedCategories : CATEGORIES;

  // Only render bars for categories that appear in the data
  const activeCategories = visibleCategories.filter(cat =>
    data.some(d => (d[cat] as number | undefined) ?? 0 > 0)
  );

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
      <h2 className="text-base font-semibold text-slate-900 mb-1">Spend Over Time</h2>
      <p className="text-sm text-slate-500 mb-5">
        {groupLabel} totals by category
      </p>
      {data.length === 0 ? (
        <div className="h-52 flex flex-col items-center justify-center gap-2 text-slate-400">
          <span className="text-3xl">📊</span>
          <p className="text-sm">No expenses for this period</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div style={{ minWidth: Math.max(data.length * 60, 300) }}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={v => `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                {activeCategories.length > 1 && (
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    formatter={value => (
                      <span style={{ color: '#64748b', fontSize: '12px' }}>{value}</span>
                    )}
                  />
                )}
                {activeCategories.map((cat, i) => (
                  <Bar
                    key={cat}
                    dataKey={cat}
                    stackId="a"
                    fill={CATEGORY_COLORS[cat as Category]}
                    radius={
                      i === activeCategories.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]
                    }
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
