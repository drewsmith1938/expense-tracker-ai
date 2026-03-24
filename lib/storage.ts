import { Expense, Category } from './types';
import { generateId } from './utils';

const STORAGE_KEY = 'expense_tracker_data';

function generateSeedData(): Expense[] {
  const now = new Date();
  const expenses: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>[] = [
    // This month (March 2026)
    { amount: 85.40, category: 'Food', description: 'Weekly groceries at Whole Foods', date: '2026-03-20' },
    { amount: 42.00, category: 'Transportation', description: 'Monthly bus pass', date: '2026-03-18' },
    { amount: 120.00, category: 'Bills', description: 'Electric bill', date: '2026-03-15' },
    { amount: 34.99, category: 'Entertainment', description: 'Netflix + Spotify subscriptions', date: '2026-03-12' },
    { amount: 67.50, category: 'Shopping', description: 'New running shoes (sale)', date: '2026-03-10' },
    { amount: 22.80, category: 'Food', description: 'Lunch with colleagues', date: '2026-03-08' },
    { amount: 15.00, category: 'Transportation', description: 'Uber to airport', date: '2026-03-05' },

    // February 2026
    { amount: 92.30, category: 'Food', description: 'Grocery shopping at Trader Joe\'s', date: '2026-02-22' },
    { amount: 55.00, category: 'Entertainment', description: 'Movie night + dinner', date: '2026-02-18' },
    { amount: 250.00, category: 'Bills', description: 'Internet + phone bill', date: '2026-02-15' },
    { amount: 138.00, category: 'Shopping', description: 'Winter jacket clearance sale', date: '2026-02-10' },
    { amount: 28.50, category: 'Food', description: 'Coffee shop work session', date: '2026-02-07' },
    { amount: 45.00, category: 'Transportation', description: 'Gas station fill-up', date: '2026-02-03' },

    // January 2026
    { amount: 310.00, category: 'Bills', description: 'Annual software subscription', date: '2026-01-28' },
    { amount: 78.90, category: 'Food', description: 'New Year dinner supplies', date: '2026-01-20' },
    { amount: 95.00, category: 'Entertainment', description: 'Concert tickets', date: '2026-01-15' },
    { amount: 200.00, category: 'Shopping', description: 'Home office supplies', date: '2026-01-10' },
    { amount: 35.00, category: 'Transportation', description: 'Parking fees downtown', date: '2026-01-08' },
    { amount: 18.75, category: 'Food', description: 'Quick lunch takeout', date: '2026-01-05' },
    { amount: 60.00, category: 'Other', description: 'Charity donation', date: '2026-01-02' },
  ];

  const isoNow = now.toISOString();
  return expenses.map(e => ({
    ...e,
    id: generateId(),
    createdAt: isoNow,
    updatedAt: isoNow,
  }));
}

export function loadExpenses(): Expense[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
    // Seed with sample data on first load
    const seedData = generateSeedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedData));
    return seedData;
  } catch {
    return [];
  }
}

export function saveExpenses(expenses: Expense[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}
