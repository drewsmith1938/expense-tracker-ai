'use client';

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { CategoryPoint } from '@/lib/analyticsUtils';
import { formatCurrency } from '@/lib/utils';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '@/lib/constants';
import { Category } from '@/lib/types';

interface CategoryBreakdownChartProps {
  data: CategoryPoint[];
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { name: string; value: number; payload: CategoryPoint }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0];
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-sm">
      <p className="font-semibold text-slate-800">
        {CATEGORY_ICONS[d.name as Category]} {d.name}
      </p>
      <p className="text-slate-900 font-medium mt-0.5">{formatCurrency(d.value)}</p>
      <p className="text-slate-500 text-xs">{d.payload.count} expense{d.payload.count !== 1 ? 's' : ''}</p>
    </div>
  );
}

export function CategoryBreakdownChart({ data }: CategoryBreakdownChartProps) {
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
      <h2 className="text-base font-semibold text-slate-900 mb-1">By Category</h2>
      <p className="text-sm text-slate-500 mb-4">Spend breakdown for period</p>

      {data.length === 0 ? (
        <div className="h-52 flex flex-col items-center justify-center gap-2 text-slate-400">
          <span className="text-3xl">🍩</span>
          <p className="text-sm">No expenses for this period</p>
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                paddingAngle={3}
              >
                {data.map(entry => (
                  <Cell
                    key={entry.name}
                    fill={CATEGORY_COLORS[entry.name as Category]}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>

          {/* Legend with values */}
          <div className="mt-3 space-y-2">
            {data
              .sort((a, b) => b.value - a.value)
              .map(d => {
                const pct = total > 0 ? (d.value / total) * 100 : 0;
                return (
                  <div key={d.name} className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[d.name as Category] }}
                    />
                    <span className="text-xs text-slate-600 flex-1 truncate">
                      {CATEGORY_ICONS[d.name as Category]} {d.name}
                    </span>
                    <span className="text-xs font-medium text-slate-900">
                      {formatCurrency(d.value)}
                    </span>
                    <span className="text-xs text-slate-400 w-10 text-right">
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                );
              })}
          </div>
        </>
      )}
    </div>
  );
}
