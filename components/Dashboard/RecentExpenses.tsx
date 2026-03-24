import Link from 'next/link';
import { Expense } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { format, parseISO } from 'date-fns';
import { ArrowRight } from 'lucide-react';

interface RecentExpensesProps {
  expenses: Expense[];
}

export function RecentExpenses({ expenses }: RecentExpensesProps) {
  const recent = expenses.slice(0, 6);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Recent Expenses</h2>
          <p className="text-sm text-slate-500">Your latest transactions</p>
        </div>
        <Link
          href="/expenses"
          className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
        >
          View all
          <ArrowRight size={14} />
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-sm">
          No expenses yet. Add your first one!
        </div>
      ) : (
        <div className="divide-y divide-slate-50">
          {recent.map(expense => (
            <div
              key={expense.id}
              className="flex items-center justify-between px-6 py-3.5 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Badge category={expense.category} size="sm" />
                <span className="text-sm text-slate-700 truncate max-w-[200px]">
                  {expense.description}
                </span>
              </div>
              <div className="flex items-center gap-4 ml-3 flex-shrink-0">
                <span className="text-xs text-slate-400">
                  {format(parseISO(expense.date), 'MMM d')}
                </span>
                <span className="text-sm font-semibold text-slate-900">
                  {formatCurrency(expense.amount)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
