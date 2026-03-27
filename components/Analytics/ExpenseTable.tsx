'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Expense } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { sortExpenses, SortKey, SortDir } from '@/lib/analyticsUtils';
import { Badge } from '@/components/ui/Badge';
import { format, parseISO } from 'date-fns';
import { ArrowRight, ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';

interface ExpenseTableProps {
  expenses: Expense[];
}

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'date', label: 'Date' },
  { key: 'description', label: 'Description' },
  { key: 'category', label: 'Category' },
  { key: 'amount', label: 'Amount' },
];

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (col !== sortKey) return <ChevronsUpDown size={13} className="text-slate-300" />;
  return sortDir === 'asc'
    ? <ChevronUp size={13} className="text-indigo-500" />
    : <ChevronDown size={13} className="text-indigo-500" />;
}

export function ExpenseTable({ expenses }: ExpenseTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const LIMIT = 20;
  const displayed = sortExpenses(expenses, sortKey, sortDir).slice(0, LIMIT);

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Recent Expenses</h2>
          <p className="text-sm text-slate-500">
            {expenses.length === 0
              ? 'No expenses match the current filters'
              : `Showing ${displayed.length} of ${expenses.length} matching expenses`}
          </p>
        </div>
        <Link
          href="/expenses"
          className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
        >
          View all
          <ArrowRight size={14} />
        </Link>
      </div>

      {expenses.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400">
          <span className="text-4xl">🔍</span>
          <p className="text-sm">No expenses found for this period and filter combination.</p>
          <p className="text-xs text-slate-300">Try a different timeframe or category.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                {COLUMNS.map(col => (
                  <th
                    key={col.key}
                    className={`px-6 py-3 text-left font-medium text-slate-500 whitespace-nowrap ${
                      col.key === 'amount' ? 'text-right' : ''
                    }`}
                  >
                    <button
                      onClick={() => handleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-slate-900 transition-colors"
                    >
                      {col.label}
                      <SortIcon col={col.key} sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {displayed.map(expense => (
                <tr
                  key={expense.id}
                  className="hover:bg-slate-50 transition-colors"
                >
                  <td className="px-6 py-3.5 text-slate-500 whitespace-nowrap">
                    {format(parseISO(expense.date), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-3.5 text-slate-700 max-w-[220px] truncate">
                    {expense.description}
                  </td>
                  <td className="px-6 py-3.5">
                    <Badge category={expense.category} size="sm" />
                  </td>
                  <td className="px-6 py-3.5 text-right font-semibold text-slate-900 whitespace-nowrap">
                    {formatCurrency(expense.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
