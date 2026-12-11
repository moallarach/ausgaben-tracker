import React, { useState, useEffect, useMemo, useRef } from 'react';
import { StorageService } from './services/storageService';
import {
  Expense,
  Settings,
  DEFAULT_SETTINGS,
  CategoryId,
  SupportedCurrency,
  ThemeMode,
  AppUser,
} from './types';
import { getCurrentYearMonth, generateCSV, downloadCSV } from './utils/formatters';
import { Header } from './components/Header';
import { StartBanner } from './components/StartBanner';
import { MonthSelector } from './components/MonthSelector';
import { BudgetOverview } from './components/BudgetOverview';
import { ExpenseList } from './components/ExpenseList';
import { TrendAnalysis } from './components/TrendAnalysis';
import { ExpenseFormModal } from './components/ExpenseFormModal';
import { BudgetModal } from './components/BudgetModal';
import { CSVImportModal } from './components/CSVImportModal';
import { SyncModal } from './components/SyncModal';

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentYearMonth());
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<CategoryId | null>(null);

  // Theme state: dark / light
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('theme_mode');
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  // Apply dark mode class to root HTML element
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('theme_mode', theme);
    } catch {
      // safe fallback
    }
  }, [theme]);

  // Modals state
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isCSVModalOpen, setIsCSVModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  // Toast / notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Auth listener
  const lastSyncedUserId = useRef<string | null>(null);
  useEffect(() => {
    const unsubAuth = StorageService.onAuthChange((user) => {
      setCurrentUser(user);

      // Lokale Eingaben beim ersten Login automatisch in die Cloud übernehmen,
      // damit nichts verloren geht.
      if (user && lastSyncedUserId.current !== user.id) {
        lastSyncedUserId.current = user.id;
        StorageService.autoMigrateLocalDataIfCloudEmpty()
          .then((count) => {
            if (count > 0) {
              showToast(
                `${count} lokal gespeicherte ${count === 1 ? 'Ausgabe wurde' : 'Ausgaben wurden'} in die Cloud übernommen.`
              );
            }
          })
          .catch((err) => console.error('Automatische Cloud-Übernahme fehlgeschlagen:', err));
      } else if (!user) {
        lastSyncedUserId.current = null;
      }
    });
    return () => unsubAuth();
  }, []);

  // Subscribe to expenses and settings
  useEffect(() => {
    const unsubExpenses = StorageService.subscribeExpenses(
      (data) => setExpenses(data),
      (err) => console.error('Expenses subscription error:', err)
    );
    const unsubSettings = StorageService.subscribeSettings(
      (data) => {
        setSettings(data);
        if (data.theme) {
          setTheme(data.theme);
        }
      },
      (err) => console.error('Settings subscription error:', err)
    );

    return () => {
      unsubExpenses();
      unsubSettings();
    };
  }, [currentUser]);

  // Filter expenses for selected month
  const currentMonthExpenses = useMemo(() => {
    return expenses.filter((exp) => exp.date.startsWith(selectedMonth));
  }, [expenses, selectedMonth]);

  const currentMonthTotal = useMemo(() => {
    return currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [currentMonthExpenses]);

  // Handlers
  const handleSaveExpense = async (expense: Expense) => {
    try {
      await StorageService.saveExpense(expense);
      // Optimistic update so UI reflects the correction immediately
      setExpenses((prev) => {
        const idx = prev.findIndex((e) => e.id === expense.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = expense;
          return updated;
        }
        return [expense, ...prev];
      });
      showToast(editingExpense ? 'Ausgabe erfolgreich korrigiert & aktualisiert.' : 'Ausgabe erfolgreich erfasst.');
      setEditingExpense(null);
    } catch (err) {
      console.error(err);
      showToast('Fehler beim Speichern der Ausgabe.');
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    try {
      await StorageService.deleteExpense(expenseId);
      setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
      showToast('Ausgabe gelöscht.');
    } catch (err) {
      console.error(err);
      showToast('Fehler beim Löschen der Ausgabe.');
    }
  };

  const handleImportExpenses = async (newExpenses: Expense[]) => {
    try {
      await StorageService.importExpenses(newExpenses);
      showToast(`${newExpenses.length} Ausgaben erfolgreich importiert.`);
      // If any expenses belong to another month, switch to the latest month in the batch
      if (newExpenses.length > 0) {
        const latestMonth = newExpenses[0].date.substring(0, 7);
        if (latestMonth) {
          setSelectedMonth(latestMonth);
        }
      }
    } catch (err) {
      console.error(err);
      showToast('Fehler beim Importieren der Ausgaben.');
    }
  };

  const handleSaveSettings = async (newSettings: Settings) => {
    try {
      await StorageService.saveSettings(newSettings);
      setSettings(newSettings);
      showToast('Budget-Einstellungen gespeichert.');
    } catch (err) {
      console.error(err);
      showToast('Fehler beim Speichern der Einstellungen.');
    }
  };

  const handleCurrencyChange = async (newCurrency: SupportedCurrency) => {
    const updated: Settings = { ...settings, currency: newCurrency };
    await handleSaveSettings(updated);
  };

  const handleToggleTheme = () => {
    const nextTheme: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    const updatedSettings: Settings = { ...settings, theme: nextTheme };
    StorageService.saveSettings(updatedSettings).catch(console.error);
  };

  const handleExportCSV = () => {
    if (expenses.length === 0) {
      showToast('Keine Ausgaben zum Exportieren vorhanden.');
      return;
    }
    const csvData = generateCSV(expenses);
    downloadCSV(csvData, `ausgaben_export_${selectedMonth}.csv`);
    showToast(`${expenses.length} Ausgaben exportiert.`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased transition-colors duration-200">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 dark:border-slate-300 animate-in fade-in slide-in-from-bottom-2 duration-200">
          {toastMessage}
        </div>
      )}

      {/* Main Header */}
      <Header
        currentCurrency={settings.currency}
        onCurrencyChange={handleCurrencyChange}
        currentUser={currentUser}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenSync={() => setIsSyncModalOpen(true)}
        onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
        onOpenNewExpense={() => {
          setEditingExpense(null);
          setIsExpenseModalOpen(true);
        }}
        onOpenCSVImport={() => setIsCSVModalOpen(true)}
        onExportCSV={handleExportCSV}
        onLogout={async () => {
          await StorageService.logout();
          showToast('Erfolgreich abgemeldet.');
        }}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Startbildschirm: Brand Hero Banner with Logo & Monthly Overview */}
        <StartBanner
          selectedMonth={selectedMonth}
          totalExpenses={currentMonthTotal}
          expenseCount={currentMonthExpenses.length}
          currency={settings.currency}
          onOpenNewExpense={() => {
            setEditingExpense(null);
            setIsExpenseModalOpen(true);
          }}
          onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
        />

        {/* Month Selector Bar */}
        <MonthSelector
          selectedMonth={selectedMonth}
          onMonthChange={(newMonth) => {
            setSelectedMonth(newMonth);
            setSelectedCategoryFilter(null);
          }}
        />

        {/* Primary Focus: Monthly Budget Overview & Status BarChart */}
        <BudgetOverview
          expenses={currentMonthExpenses}
          settings={settings}
          onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
          onSelectCategoryFilter={(cat) => setSelectedCategoryFilter(cat)}
        />

        {/* Expenses List & Management */}
        <ExpenseList
          expenses={currentMonthExpenses}
          currency={settings.currency}
          onEdit={(exp) => {
            setEditingExpense(exp);
            setIsExpenseModalOpen(true);
          }}
          onDelete={handleDeleteExpense}
          onAddNew={() => {
            setEditingExpense(null);
            setIsExpenseModalOpen(true);
          }}
          selectedCategoryFilter={selectedCategoryFilter}
          onCategoryFilterChange={(cat) => setSelectedCategoryFilter(cat)}
        />

        {/* Secondary: Multi-Month Trend Chart */}
        <TrendAnalysis
          allExpenses={expenses}
          settings={settings}
          currentSelectedMonth={selectedMonth}
          theme={theme}
        />
      </main>

      {/* Modals */}
      <ExpenseFormModal
        isOpen={isExpenseModalOpen}
        initialData={editingExpense}
        onClose={() => {
          setIsExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
        currency={settings.currency}
        defaultDate={`${selectedMonth}-${new Date().toISOString().split('T')[0].split('-')[2] || '01'}`}
      />

      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => setIsBudgetModalOpen(false)}
        settings={settings}
        onSave={handleSaveSettings}
      />

      <CSVImportModal
        isOpen={isCSVModalOpen}
        onClose={() => setIsCSVModalOpen(false)}
        onImport={handleImportExpenses}
      />

      <SyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        currentUser={currentUser}
      />
    </div>
  );
}
