'use client';

import { Expense } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Pencil, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface ExpenseItemProps {
  expense: Expense;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
}

export function ExpenseItem({ expense, onEdit, onDelete }: ExpenseItemProps) {
  return (
    <div className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition-colors group">
      <div className="flex items-center gap-4 min-w-0 flex-1">
        {/* Date */}
        <div className="hidden sm:flex flex-col items-center justify-center w-12 text-center flex-shrink-0">
          <span className="text-xs font-bold text-slate-500 uppercase">
            {format(parseISO(expense.date), 'MMM')}
          </span>
          <span className="text-lg font-bold text-slate-900 leading-tight">
            {format(parseISO(expense.date), 'd')}
          </span>
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-medium text-slate-900 truncate max-w-[240px] sm:max-w-sm">
              {expense.description}
            </p>
            <Badge category={expense.category} size="sm" />
          </div>
          <p className="text-xs text-slate-400 mt-0.5 sm:hidden">
            {format(parseISO(expense.date), 'MMM d, yyyy')}
          </p>
        </div>
      </div>

      {/* Amount + Actions */}
      <div className="flex items-center gap-2 ml-4 flex-shrink-0">
        <span className="text-base font-bold text-slate-900">
          {formatCurrency(expense.amount)}
        </span>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(expense)}
            className="!px-2 !py-1.5"
            aria-label="Edit expense"
          >
            <Pencil size={14} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(expense.id)}
            className="!px-2 !py-1.5 text-red-500 hover:text-red-600 hover:bg-red-50"
            aria-label="Delete expense"
          >
            <Trash2 size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
}
