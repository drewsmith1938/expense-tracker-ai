import { KpiData, trendPct } from '@/lib/analyticsUtils';
import { formatCurrency } from '@/lib/utils';
import { CATEGORY_ICONS } from '@/lib/constants';
import { DollarSign, Hash, TrendingUp, Zap, BarChart2 } from 'lucide-react';
import { Category } from '@/lib/types';

interface KpiCardsProps {
  data: KpiData;
}

interface TrendBadgeProps {
  current: number;
  previous: number;
  invertColors?: boolean;
}

function TrendBadge({ current, previous, invertColors = false }: TrendBadgeProps) {
  const pct = trendPct(current, previous);
  if (pct === null) return <span className="text-xs text-slate-400">No prior data</span>;

  const isUp = pct > 0;
  const isPositive = invertColors ? !isUp : isUp;
  const arrow = isUp ? '↑' : '↓';
  const abs = Math.abs(pct);

  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-medium ${
        isPositive
          ? 'text-red-600'
          : 'text-emerald-600'
      }`}
    >
      {arrow} {abs < 1 ? '<1' : abs.toFixed(0)}% vs prior period
    </span>
  );
}

export function KpiCards({ data }: KpiCardsProps) {
  const { totalSpend, count, average, largest, prevTotalSpend, prevCount, prevAverage } = data;

  const topCategory = largest?.category ?? null;

  const cards = [
    {
      label: 'Total Spend',
      value: formatCurrency(totalSpend),
      sub: <TrendBadge current={totalSpend} previous={prevTotalSpend} />,
      icon: DollarSign,
      iconBg: 'bg-indigo-100',
      iconColor: 'text-indigo-600',
    },
    {
      label: 'Expenses',
      value: count.toLocaleString(),
      sub: <TrendBadge current={count} previous={prevCount} />,
      icon: Hash,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
    },
    {
      label: 'Avg. Expense',
      value: formatCurrency(average),
      sub: <TrendBadge current={average} previous={prevAverage} />,
      icon: BarChart2,
      iconBg: 'bg-violet-100',
      iconColor: 'text-violet-600',
    },
    {
      label: 'Largest Expense',
      value: largest ? formatCurrency(largest.amount) : '—',
      sub: topCategory ? (
        <span className="text-xs text-slate-500 truncate">
          {CATEGORY_ICONS[topCategory as Category]} {largest?.description}
        </span>
      ) : (
        <span className="text-xs text-slate-400">No expenses</span>
      ),
      icon: Zap,
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
    },
    {
      label: 'Top Category',
      value: topCategory ? `${CATEGORY_ICONS[topCategory as Category]} ${topCategory}` : '—',
      sub: topCategory ? (
        <span className="text-xs text-slate-500">by spend this period</span>
      ) : (
        <span className="text-xs text-slate-400">No expenses</span>
      ),
      icon: TrendingUp,
      iconBg: 'bg-emerald-100',
      iconColor: 'text-emerald-600',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map(card => (
        <div
          key={card.label}
          className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-shadow"
        >
          <div className="flex items-start justify-between mb-3">
            <div className={`w-10 h-10 ${card.iconBg} rounded-xl flex items-center justify-center`}>
              <card.icon size={20} className={card.iconColor} />
            </div>
          </div>
          <p className="text-sm text-slate-500 font-medium">{card.label}</p>
          <p className="text-xl font-bold text-slate-900 mt-1 truncate">{card.value}</p>
          <div className="mt-1.5">{card.sub}</div>
        </div>
      ))}
    </div>
  );
}
