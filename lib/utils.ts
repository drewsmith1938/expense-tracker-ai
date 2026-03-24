import { Expense, Category, SpendingSummary, FilterState } from './types';
import { startOfMonth, startOfWeek, parseISO } from 'date-fns';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function generateId(): string {
  return `exp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function calculateSummary(expenses: Expense[]): SpendingSummary {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const weekStart = startOfWeek(now);

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);

  const thisMonth = expenses
    .filter(e => parseISO(e.date) >= monthStart)
    .reduce((sum, e) => sum + e.amount, 0);

  const thisWeek = expenses
    .filter(e => parseISO(e.date) >= weekStart)
    .reduce((sum, e) => sum + e.amount, 0);

  const byCategory = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {} as Record<Category, number>);

  const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0]?.[0] as Category | null;

  return { total, thisMonth, thisWeek, topCategory, byCategory };
}

export function filterExpenses(expenses: Expense[], filters: FilterState): Expense[] {
  return expenses.filter(expense => {
    const matchesSearch =
      !filters.search ||
      expense.description.toLowerCase().includes(filters.search.toLowerCase()) ||
      expense.category.toLowerCase().includes(filters.search.toLowerCase());

    const matchesCategory = filters.category === 'All' || expense.category === filters.category;

    const expenseDate = parseISO(expense.date);
    const matchesDateFrom = !filters.dateFrom || expenseDate >= parseISO(filters.dateFrom);
    const matchesDateTo = !filters.dateTo || expenseDate <= parseISO(filters.dateTo);

    return matchesSearch && matchesCategory && matchesDateFrom && matchesDateTo;
  });
}

export function exportToCSV(expenses: Expense[]): void {
  const headers = ['Date', 'Category', 'Description', 'Amount'];
  const rows = expenses.map(e => [
    e.date,
    e.category,
    `"${e.description.replace(/"/g, '""')}"`,
    e.amount.toFixed(2),
  ]);

  const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `expenses_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function getMonthlyData(expenses: Expense[]) {
  const monthlyTotals: Record<string, Record<string, number>> = {};

  expenses.forEach(expense => {
    const month = expense.date.slice(0, 7); // YYYY-MM
    if (!monthlyTotals[month]) monthlyTotals[month] = {};
    monthlyTotals[month][expense.category] =
      (monthlyTotals[month][expense.category] || 0) + expense.amount;
  });

  return Object.entries(monthlyTotals)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, categories]) => ({
      month,
      ...categories,
      total: Object.values(categories).reduce((a, b) => a + b, 0),
    }));
}
