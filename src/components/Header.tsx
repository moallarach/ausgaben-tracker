import React from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  Upload,
  Plus,
  SlidersHorizontal,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import { AppLogo } from './AppLogo';
import { AppUser, SupportedCurrency, SUPPORTED_CURRENCIES, ThemeMode } from '../types';

interface HeaderProps {
  currentCurrency: SupportedCurrency;
  onCurrencyChange: (currency: SupportedCurrency) => void;
  currentUser: AppUser | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSync: () => void;
  onOpenBudgetModal: () => void;
  onOpenNewExpense: () => void;
  onOpenCSVImport: () => void;
  onExportCSV: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentCurrency,
  onCurrencyChange,
  currentUser,
  theme,
  onToggleTheme,
  onOpenSync,
  onOpenBudgetModal,
  onOpenNewExpense,
  onOpenCSVImport,
  onExportCSV,
  onLogout,
}) => {
  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 shadow-xs transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Brand & Title */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AppLogo size="md" />
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
                Ausgaben-Tracker
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Monatsauswertung & Budgetkontrolle
              </p>
            </div>
          </div>

          {/* Mobile action buttons */}
          <div className="flex items-center gap-1.5 md:hidden">
            {/* Theme Toggle Mobile */}
            <button
              id="mobile-theme-toggle-btn"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Zu hellem Design wechseln' : 'Zu dunklem Design wechseln'}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>

            <button
              id="header-mobile-add-btn"
              onClick={onOpenNewExpense}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Neu</span>
            </button>
          </div>
        </div>

        {/* Global Controls & Actions */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Theme Selector (Desktop) */}
          <button
            id="theme-toggle-btn"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Hellmodus aktivieren' : 'Dunkelmodus aktivieren'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Hell</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-600" />
                <span>Dunkel</span>
              </>
            )}
          </button>

          {/* Currency selector */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700 text-xs">
            <span className="px-2 py-1 text-slate-500 dark:text-slate-400 font-medium select-none">
              Währung:
            </span>
            <select
              id="currency-selector"
              value={currentCurrency}
              onChange={(e) => onCurrencyChange(e.target.value as SupportedCurrency)}
              aria-label="Währung auswählen"
              className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold px-2 py-1 rounded-md border-0 shadow-xs focus:outline-hidden cursor-pointer"
            >
              {(Object.keys(SUPPORTED_CURRENCIES) as SupportedCurrency[]).map((code) => (
                <option key={code} value={code}>
                  {SUPPORTED_CURRENCIES[code].label}
                </option>
              ))}
            </select>
          </div>

          {/* Budget limits config button */}
          <button
            id="open-budget-modal-btn"
            onClick={onOpenBudgetModal}
            title="Monatslimits für Kategorien anpassen"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden sm:inline">Limits</span>
          </button>

          {/* CSV Import */}
          <button
            id="open-csv-import-btn"
            onClick={onOpenCSVImport}
            title="Ausgaben aus CSV importieren mit freier Spaltenzuordnung"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden sm:inline">CSV-Import</span>
          </button>

          {/* CSV Export */}
          <button
            id="export-csv-btn"
            onClick={onExportCSV}
            title="Alle Ausgabendaten als CSV herunterladen"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {/* Cloud Sync / Auth Status */}
          {currentUser ? (
            <div className="flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-lg px-2.5 py-1 text-xs font-medium">
              <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden lg:inline max-w-[120px] truncate" title={currentUser.email || ''}>
                {currentUser.displayName || currentUser.email?.split('@')[0] || 'Verbunden'}
              </span>
              <button
                id="logout-btn"
                onClick={onLogout}
                title="Abmelden"
                className="ml-1 p-0.5 text-emerald-700 dark:text-emerald-400 hover:text-emerald-950 dark:hover:text-emerald-200 rounded-sm cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              id="open-sync-btn"
              onClick={onOpenSync}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800 rounded-lg transition-colors cursor-pointer"
              title="Geräte-Synchronisation einrichten"
            >
              <CloudOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Geräte-Sync</span>
            </button>
          )}

          {/* Add expense button (Desktop) */}
          <button
            id="header-add-expense-btn"
            onClick={onOpenNewExpense}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ausgabe erfassen</span>
          </button>
        </div>
      </div>
    </header>
  );
};
