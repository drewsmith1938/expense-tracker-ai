export interface Expense {
  id: string;
  amount: number;
  category: Category;
  description: string;
  date: string; // ISO date string
  createdAt: string;
  updatedAt: string;
}

export type Category = 'Food' | 'Transportation' | 'Entertainment' | 'Shopping' | 'Bills' | 'Other';

export interface ExpenseFormData {
  amount: string;
  category: Category;
  description: string;
  date: string;
}

export interface FilterState {
  search: string;
  category: Category | 'All';
  dateFrom: string;
  dateTo: string;
}

export interface SpendingSummary {
  total: number;
  thisMonth: number;
  thisWeek: number;
  topCategory: Category | null;
  byCategory: Record<Category, number>;
}
