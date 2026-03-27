import { Expense, Category } from './types';
import {
  parseISO,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subMonths,
  differenceInDays,
  format,
} from 'date-fns';
import { CATEGORIES } from './constants';

export type TimeframeKey =
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'this_year'
  | 'custom';

export const TIMEFRAME_LABELS: Record<TimeframeKey, string> = {
  this_week: 'This Week',
  this_month: 'This Month',
  last_month: 'Last Month',
  last_3_months: 'Last 3 Months',
  this_year: 'This Year',
  custom: 'Custom Range',
};

export interface DateRange {
  from: Date;
  to: Date;
}

export function getDateRangeForTimeframe(
  key: TimeframeKey,
  customFrom?: string,
  customTo?: string
): DateRange {
  const now = new Date();
  switch (key) {
    case 'this_week':
      return { from: startOfWeek(now), to: endOfWeek(now) };
    case 'this_month':
      return { from: startOfMonth(now), to: endOfMonth(now) };
    case 'last_month': {
      const prev = subMonths(now, 1);
      return { from: startOfMonth(prev), to: endOfMonth(prev) };
    }
    case 'last_3_months':
      return { from: startOfMonth(subMonths(now, 2)), to: endOfMonth(now) };
    case 'this_year':
      return { from: startOfYear(now), to: endOfYear(now) };
    case 'custom':
      return {
        from: customFrom ? parseISO(customFrom) : startOfMonth(now),
        to: customTo ? parseISO(customTo) : endOfMonth(now),
      };
  }
}

export function getPreviousPeriod(range: DateRange): DateRange {
  const durationMs = range.to.getTime() - range.from.getTime();
  return {
    from: new Date(range.from.getTime() - durationMs - 1),
    to: new Date(range.from.getTime() - 1),
  };
}

export function filterByDateRange(expenses: Expense[], range: DateRange): Expense[] {
  return expenses.filter(e => {
    const d = parseISO(e.date);
    return d >= range.from && d <= range.to;
  });
}

export function filterByCategories(expenses: Expense[], categories: Category[]): Expense[] {
  if (categories.length === 0) return expenses;
  return expenses.filter(e => categories.includes(e.category));
}

export interface KpiData {
  totalSpend: number;
  count: number;
  average: number;
  largest: Expense | null;
  prevTotalSpend: number;
  prevCount: number;
  prevAverage: number;
}

export function computeKpis(
  expenses: Expense[],
  range: DateRange,
  categories: Category[]
): KpiData {
  const rangeExpenses = filterByDateRange(expenses, range);
  const current = filterByCategories(rangeExpenses, categories);

  const prevRange = getPreviousPeriod(range);
  const prevRangeExpenses = filterByDateRange(expenses, prevRange);
  const prev = filterByCategories(prevRangeExpenses, categories);

  const totalSpend = current.reduce((s, e) => s + e.amount, 0);
  const count = current.length;
  const average = count > 0 ? totalSpend / count : 0;
  const largest =
    current.length > 0
      ? current.reduce((max, e) => (e.amount > max.amount ? e : max))
      : null;

  const prevTotalSpend = prev.reduce((s, e) => s + e.amount, 0);
  const prevCount = prev.length;
  const prevAverage = prevCount > 0 ? prevTotalSpend / prevCount : 0;

  return { totalSpend, count, average, largest, prevTotalSpend, prevCount, prevAverage };
}

export function trendPct(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export type GroupBy = 'day' | 'week' | 'month';

export function getGroupBy(range: DateRange): GroupBy {
  const days = differenceInDays(range.to, range.from);
  if (days <= 14) return 'day';
  if (days <= 90) return 'week';
  return 'month';
}

export interface TimeSeriesPoint {
  label: string;
  total: number;
  [category: string]: number | string;
}

export function getSpendOverTime(
  expenses: Expense[],
  range: DateRange,
  categories: Category[]
): TimeSeriesPoint[] {
  const groupBy = getGroupBy(range);
  const rangeExpenses = filterByDateRange(expenses, range);
  const filtered = filterByCategories(rangeExpenses, categories);

  const buckets: Record<string, Record<string, number>> = {};

  filtered.forEach(e => {
    const d = parseISO(e.date);
    let key: string;
    if (groupBy === 'day') key = format(d, 'yyyy-MM-dd');
    else if (groupBy === 'week') key = format(startOfWeek(d), 'yyyy-MM-dd');
    else key = format(d, 'yyyy-MM');

    if (!buckets[key]) buckets[key] = {};
    buckets[key][e.category] = (buckets[key][e.category] || 0) + e.amount;
  });

  return Object.keys(buckets)
    .sort()
    .map(key => {
      const cats = buckets[key];
      const total = Object.values(cats).reduce((s, v) => s + v, 0);
      let label: string;
      if (groupBy === 'day') label = format(parseISO(key), 'MMM d');
      else if (groupBy === 'week') label = `Wk of ${format(parseISO(key), 'MMM d')}`;
      else label = format(parseISO(`${key}-01`), 'MMM yy');
      return { label, total, ...cats };
    });
}

export interface CategoryPoint {
  name: Category;
  value: number;
  count: number;
}

export function getCategoryBreakdown(
  expenses: Expense[],
  range: DateRange,
  categories: Category[]
): CategoryPoint[] {
  const rangeExpenses = filterByDateRange(expenses, range);
  const filtered = filterByCategories(rangeExpenses, categories);

  return CATEGORIES.map(cat => ({
    name: cat,
    value: filtered
      .filter(e => e.category === cat)
      .reduce((s, e) => s + e.amount, 0),
    count: filtered.filter(e => e.category === cat).length,
  })).filter(d => d.value > 0);
}

export type SortKey = 'date' | 'description' | 'category' | 'amount';
export type SortDir = 'asc' | 'desc';

export function sortExpenses(
  expenses: Expense[],
  key: SortKey,
  dir: SortDir
): Expense[] {
  return [...expenses].sort((a, b) => {
    let cmp = 0;
    if (key === 'date') cmp = a.date.localeCompare(b.date);
    else if (key === 'description') cmp = a.description.localeCompare(b.description);
    else if (key === 'category') cmp = a.category.localeCompare(b.category);
    else if (key === 'amount') cmp = a.amount - b.amount;
    return dir === 'asc' ? cmp : -cmp;
  });
}
