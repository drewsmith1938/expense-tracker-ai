'use client';

import { useState } from 'react';
import { useExpenses } from '@/hooks/useExpenses';
import { useToast } from '@/components/ui/Toast';
import { filterExpenses } from '@/lib/utils';
import { Expense, ExpenseFormData, FilterState } from '@/lib/types';
import { FilterBar } from '@/components/Expenses/FilterBar';
import { ExpenseList } from '@/components/Expenses/ExpenseList';
import { ExpenseForm } from '@/components/Expenses/ExpenseForm';
import { ExportModal } from '@/components/Export/ExportModal';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Plus, Download } from 'lucide-react';

const defaultFilters: FilterState = {
  search: '',
  category: 'All',
  dateFrom: '',
  dateTo: '',
};

export default function ExpensesPage() {
  const { expenses, isLoaded, addExpense, updateExpense, deleteExpense } = useExpenses();
  const { showToast } = useToast();

  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = filterExpenses(expenses, filters);

  function handleOpenAdd() {
    setEditingExpense(null);
    setIsModalOpen(true);
  }

  function handleOpenEdit(expense: Expense) {
    setEditingExpense(expense);
    setIsModalOpen(true);
  }

  function handleCloseModal() {
    setIsModalOpen(false);
    setEditingExpense(null);
  }

  function handleSubmit(data: ExpenseFormData) {
    if (editingExpense) {
      updateExpense(editingExpense.id, data);
      showToast('Expense updated successfully');
    } else {
      addExpense(data);
      showToast('Expense added successfully');
    }
    handleCloseModal();
  }

  function handleDelete(id: string) {
    deleteExpense(id);
    showToast('Expense deleted', 'error');
  }

  function handleOpenExport() {
    setIsExportOpen(true);
  }

  if (!isLoaded) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-4">
          <div className="bg-white rounded-2xl h-28 shadow-sm border border-slate-100" />
          <div className="bg-white rounded-2xl h-96 shadow-sm border border-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Expenses</h1>
          <p className="text-slate-500 mt-1">Manage all your transactions</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={handleOpenExport} size="md">
            <Download size={16} />
            Export
          </Button>
          <Button variant="primary" onClick={handleOpenAdd} size="md">
            <Plus size={16} />
            Add Expense
          </Button>
        </div>
      </div>

      {/* Filters */}
      <FilterBar filters={filters} onChange={setFilters} />

      {/* List */}
      <ExpenseList
        expenses={filtered}
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingExpense ? 'Edit Expense' : 'Add Expense'}
      >
        <ExpenseForm
          initialData={editingExpense ?? undefined}
          onSubmit={handleSubmit}
          onCancel={handleCloseModal}
        />
      </Modal>

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        expenses={expenses}
        onSuccess={msg => showToast(msg, 'success')}
        onError={msg => showToast(msg, 'error')}
      />
    </div>
  );
}
