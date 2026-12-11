import React from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import {
  formatMonthYearHeader,
  getPreviousMonth,
  getNextMonth,
  getCurrentYearMonth,
} from '../utils/formatters';

interface MonthSelectorProps {
  selectedMonth: string; // "YYYY-MM"
  onMonthChange: (newMonth: string) => void;
}

export const MonthSelector: React.FC<MonthSelectorProps> = ({
  selectedMonth,
  onMonthChange,
}) => {
  const currentMonth = getCurrentYearMonth();
  const isCurrent = selectedMonth === currentMonth;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 shadow-xs flex flex-wrap items-center justify-between gap-3 transition-colors duration-200">
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          id="prev-month-btn"
          onClick={() => onMonthChange(getPreviousMonth(selectedMonth))}
          title="Vorheriger Monat"
          aria-label="Vorheriger Monat"
          className="p-1.5 sm:p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 hidden sm:block" />
          <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight min-w-[140px] text-center sm:text-left">
            {formatMonthYearHeader(selectedMonth)}
          </span>
        </div>

        <button
          id="next-month-btn"
          onClick={() => onMonthChange(getNextMonth(selectedMonth))}
          title="Nächster Monat"
          aria-label="Nächster Monat"
          className="p-1.5 sm:p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        {/* Native month picker for direct jumping */}
        <input
          id="month-direct-picker"
          type="month"
          value={selectedMonth}
          onChange={(e) => {
            if (e.target.value) onMonthChange(e.target.value);
          }}
          aria-label="Monat direkt auswählen"
          className="text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
        />

        {!isCurrent && (
          <button
            id="jump-to-current-month-btn"
            onClick={() => onMonthChange(currentMonth)}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            Aktueller Monat
          </button>
        )}
      </div>
    </div>
  );
};
