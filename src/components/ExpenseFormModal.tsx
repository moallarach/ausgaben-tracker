import React, { useState, useEffect } from 'react';
import { X, Calendar, FileText, Repeat, Edit3, PlusCircle } from 'lucide-react';
import { Expense, CategoryId, CATEGORY_LIST, SupportedCurrency, SUPPORTED_CURRENCIES } from '../types';

interface ExpenseFormModalProps {
  isOpen: boolean;
  initialData?: Expense | null;
  onClose: () => void;
  onSave: (expense: Expense) => void;
  currency: SupportedCurrency;
  defaultDate?: string;
}

export const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({
  isOpen,
  initialData,
  onClose,
  onSave,
  currency,
  defaultDate,
}) => {
  const [date, setDate] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [category, setCategory] = useState<CategoryId>('groceries');
  const [description, setDescription] = useState<string>('');
  const [isRecurring, setIsRecurring] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setDate(initialData.date);
        setAmount(initialData.amount.toString().replace('.', ','));
        setCategory(initialData.category);
        setDescription(initialData.description);
        setIsRecurring(initialData.isRecurring);
      } else {
        const today = new Date().toISOString().split('T')[0];
        setDate(defaultDate || today);
        setAmount('');
        setCategory('groceries');
        setDescription('');
        setIsRecurring(false);
      }
      setError(null);
    }
  }, [isOpen, initialData, defaultDate]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = parseFloat(amount.replace(',', '.'));
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Bitte gib einen gültigen Betrag größer als 0 ein.');
      return;
    }

    if (!date) {
      setError('Bitte wähle ein Datum aus.');
      return;
    }

    if (!description.trim()) {
      setError('Bitte gib eine kurze Beschreibung an.');
      return;
    }

    const newExpense: Expense = {
      id: initialData?.id || `exp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      date,
      amount: Math.round(parsedAmount * 100) / 100,
      category,
      description: description.trim(),
      isRecurring,
      createdAt: initialData?.createdAt || Date.now(),
    };

    onSave(newExpense);
    onClose();
  };

  const currencySymbol = SUPPORTED_CURRENCIES[currency]?.symbol || '€';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 transition-colors duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                initialData
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                  : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
              }`}
            >
              {initialData ? <Edit3 className="w-5 h-5" /> : <PlusCircle className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {initialData ? 'Ausgabe bearbeiten & korrigieren' : 'Neue Ausgabe erfassen'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {initialData
                  ? 'Passe Betrag, Datum, Kategorie oder Notiz an'
                  : 'Erfasse eine Ausgabe für die Monatsauswertung'}
              </p>
            </div>
          </div>
          <button
            id="close-expense-modal-btn"
            onClick={onClose}
            aria-label="Schließen"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Amount & Date side by side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Amount */}
            <div>
              <label htmlFor="expense-amount-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Betrag ({currencySymbol}) *
              </label>
              <div className="relative">
                <input
                  id="expense-amount-input"
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  autoFocus
                  required
                  className="w-full text-base font-bold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 pl-8 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all"
                />
                <span className="absolute left-3 top-2.5 text-slate-400 dark:text-slate-500 font-bold text-sm">
                  {currencySymbol}
                </span>
              </div>
            </div>

            {/* Date */}
            <div>
              <label htmlFor="expense-date-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Datum *
              </label>
              <div className="relative">
                <input
                  id="expense-date-input"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full text-sm font-medium text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 pl-9 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all cursor-pointer"
                />
                <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
              </div>
            </div>
          </div>

          {/* Category Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Kategorie *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORY_LIST.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-medium text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/60 text-blue-950 dark:text-blue-200 ring-1 ring-blue-600 dark:ring-blue-500 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="expense-desc-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Beschreibung / Verwendungszweck *
            </label>
            <div className="relative">
              <input
                id="expense-desc-input"
                type="text"
                placeholder="z.B. REWE Wocheneinkauf, Tankstelle, Netflix..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={200}
                required
                className="w-full text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 pl-9 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all"
              />
              <FileText className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
            </div>
          </div>

          {/* Recurring Fixed Cost Checkbox */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                id="expense-recurring-checkbox"
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded-md border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Repeat className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Wiederkehrende Fixkosten
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Markiert diese Ausgabe als regelmäßige feste Kosten (z.B. Monatsmiete, Abonnements, Verträge).
                </p>
              </div>
            </label>
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              Abbrechen
            </button>
            <button
              id="save-expense-submit-btn"
              type="submit"
              className={`px-5 py-2 text-xs font-semibold text-white rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 ${
                initialData
                  ? 'bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600'
                  : 'bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600'
              }`}
            >
              {initialData ? (
                <>
                  <Edit3 className="w-4 h-4" />
                  <span>Korrektur speichern</span>
                </>
              ) : (
                <span>Ausgabe erfassen</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
