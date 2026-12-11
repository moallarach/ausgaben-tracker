import React from 'react';
import { Plus, SlidersHorizontal, TrendingUp, Calendar } from 'lucide-react';
import { AppLogo } from './AppLogo';
import { SupportedCurrency } from '../types';
import { formatCurrency, formatMonthYearHeader } from '../utils/formatters';

interface StartBannerProps {
  selectedMonth: string;
  totalExpenses: number;
  expenseCount: number;
  currency: SupportedCurrency;
  onOpenNewExpense: () => void;
  onOpenBudgetModal: () => void;
}

export const StartBanner: React.FC<StartBannerProps> = ({
  selectedMonth,
  totalExpenses,
  expenseCount,
  currency,
  onOpenNewExpense,
  onOpenBudgetModal,
}) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Guten Morgen';
    if (hour < 18) return 'Guten Tag';
    return 'Guten Abend';
  };

  return (
    <div
      id="start-screen-banner"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-slate-50 to-blue-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/20 border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-6 transition-colors duration-200"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        {/* Left: Prominent Logo and Title */}
        <div className="flex items-start sm:items-center gap-4">
          <AppLogo size="xl" />

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300">
                {getGreeting()}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {formatMonthYearHeader(selectedMonth)}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Ausgaben-Tracker
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-xl">
              Behalte deine monatlichen Ausgaben im Blick, kontrolliere Budgets und synchronisiere deine Daten geräteübergreifend.
            </p>
          </div>
        </div>

        {/* Right: Summary metrics & quick action */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-200/60 dark:border-slate-800">
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xs px-4 py-2.5 rounded-xl border border-slate-200/70 dark:border-slate-700/70 shadow-2xs min-w-[140px]">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Gesamtausgaben</span>
            </div>
            <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {formatCurrency(totalExpenses, currency)}
            </div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500">
              {expenseCount} {expenseCount === 1 ? 'Eintrag' : 'Einträge'} im {formatMonthYearHeader(selectedMonth)}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <button
              id="start-banner-add-expense-btn"
              onClick={onOpenNewExpense}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Ausgabe erfassen</span>
            </button>
            <button
              id="start-banner-budget-btn"
              onClick={onOpenBudgetModal}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Budgets</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
