'use client';

import { useState } from 'react';
import { Zap } from 'lucide-react';
import { useExpenses } from '@/hooks/useExpenses';
import { calculateSummary } from '@/lib/utils';
import { SummaryCards } from '@/components/Dashboard/SummaryCards';
import { SpendingChart } from '@/components/Dashboard/SpendingChart';
import { RecentExpenses } from '@/components/Dashboard/RecentExpenses';
import { ExportHub } from '@/components/Export/ExportHub';

export default function DashboardPage() {
  const { expenses, isLoaded } = useExpenses();
  const summary = calculateSummary(expenses);
  const [hubOpen, setHubOpen] = useState(false);

  if (!isLoaded) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl h-28 shadow-sm border border-slate-100" />
            ))}
          </div>
          <div className="bg-white rounded-2xl h-72 shadow-sm border border-slate-100" />
          <div className="bg-white rounded-2xl h-64 shadow-sm border border-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-1">Track and analyze your spending habits</p>
        </div>
        <button
          onClick={() => setHubOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors shadow-sm"
        >
          <Zap size={14} />
          Export & Sync
        </button>
      </div>

      <ExportHub isOpen={hubOpen} onClose={() => setHubOpen(false)} expenses={expenses} />

      {/* Summary cards */}
      <SummaryCards summary={summary} />

      {/* Charts */}
      <SpendingChart expenses={expenses} />

      {/* Recent expenses */}
      <RecentExpenses expenses={expenses} />
    </div>
  );
}
