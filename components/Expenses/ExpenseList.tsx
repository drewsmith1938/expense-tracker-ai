import { Expense } from '@/lib/types';
import { ExpenseItem } from './ExpenseItem';
import { formatCurrency } from '@/lib/utils';
import { Receipt } from 'lucide-react';

interface ExpenseListProps {
  expenses: Expense[];
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
}

export function ExpenseList({ expenses, onEdit, onDelete }: ExpenseListProps) {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 py-16 flex flex-col items-center gap-3 text-center">
        <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center">
          <Receipt size={24} className="text-slate-400" />
        </div>
        <p className="text-slate-600 font-medium">No expenses found</p>
        <p className="text-sm text-slate-400">Try adjusting your filters or add a new expense</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 bg-slate-50 border-b border-slate-100">
        <span className="text-sm font-medium text-slate-600">
          {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'}
        </span>
        <span className="text-sm font-semibold text-slate-900">
          Total: {formatCurrency(total)}
        </span>
      </div>

      {/* Items */}
      <div className="divide-y divide-slate-50">
        {expenses.map(expense => (
          <ExpenseItem
            key={expense.id}
            expense={expense}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </div>
  );
}
