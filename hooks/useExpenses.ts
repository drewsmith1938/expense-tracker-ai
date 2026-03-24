'use client';

import { useState, useEffect, useCallback } from 'react';
import { Expense, ExpenseFormData } from '@/lib/types';
import { loadExpenses, saveExpenses } from '@/lib/storage';
import { generateId } from '@/lib/utils';

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setExpenses(loadExpenses());
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) saveExpenses(expenses);
  }, [expenses, isLoaded]);

  const addExpense = useCallback((data: ExpenseFormData) => {
    const now = new Date().toISOString();
    const expense: Expense = {
      id: generateId(),
      amount: parseFloat(data.amount),
      category: data.category,
      description: data.description,
      date: data.date,
      createdAt: now,
      updatedAt: now,
    };
    setExpenses(prev =>
      [expense, ...prev].sort((a, b) => b.date.localeCompare(a.date))
    );
  }, []);

  const updateExpense = useCallback((id: string, data: ExpenseFormData) => {
    setExpenses(prev =>
      prev
        .map(e =>
          e.id === id
            ? {
                ...e,
                amount: parseFloat(data.amount),
                category: data.category,
                description: data.description,
                date: data.date,
                updatedAt: new Date().toISOString(),
              }
            : e
        )
        .sort((a, b) => b.date.localeCompare(a.date))
    );
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
  }, []);

  return { expenses, isLoaded, addExpense, updateExpense, deleteExpense };
}
