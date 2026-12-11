import React, { useState } from 'react';
import { X, SlidersHorizontal, Check, Info } from 'lucide-react';
import { Settings, CategoryId, CATEGORY_LIST, SUPPORTED_CURRENCIES } from '../types';
import { formatCurrency } from '../utils/formatters';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: Settings;
  onSave: (newSettings: Settings) => void;
}

export const BudgetModal: React.FC<BudgetModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
}) => {
  const [limits, setLimits] = useState<Record<CategoryId, string>>(() => {
    const init: Record<CategoryId, string> = {
      rent: '',
      groceries: '',
      transport: '',
      leisure: '',
      health: '',
      other: '',
    };
    CATEGORY_LIST.forEach((cat) => {
      const val = settings.budgetLimits[cat.id];
      init[cat.id] = val && val > 0 ? val.toString() : '';
    });
    return init;
  });

  if (!isOpen) return null;

  const currencyConfig = SUPPORTED_CURRENCIES[settings.currency] || SUPPORTED_CURRENCIES.EUR;

  const handleLimitChange = (catId: CategoryId, value: string) => {
    setLimits((prev) => ({ ...prev, [catId]: value }));
  };

  const calculatedTotal = Object.values(limits).reduce<number>((sum: number, val: string) => {
    const parsed = parseFloat(val.replace(',', '.'));
    return sum + (isNaN(parsed) || parsed < 0 ? 0 : parsed);
  }, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedLimits: Record<CategoryId, number> = {
      rent: 0,
      groceries: 0,
      transport: 0,
      leisure: 0,
      health: 0,
      other: 0,
    };

    CATEGORY_LIST.forEach((cat) => {
      const raw = limits[cat.id];
      const parsed = parseFloat(raw.replace(',', '.'));
      updatedLimits[cat.id] = !isNaN(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : 0;
    });

    onSave({
      ...settings,
      budgetLimits: updatedLimits,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 transition-colors duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Monatliche Budget-Limits festlegen
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Definiere Ausgabengrenzen je Kategorie zur visuellen Ampel-Warnung
              </p>
            </div>
          </div>
          <button
            id="close-budget-modal-btn"
            onClick={onClose}
            aria-label="Schließen"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-blue-50/60 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/50 rounded-xl text-xs text-blue-800 dark:text-blue-300 flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <span>
              Lasse ein Feld leer oder trage 0 ein, wenn für diese Kategorie kein Ausgabenlimit überwacht werden soll.
            </span>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {CATEGORY_LIST.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {cat.label}
                  </span>
                </div>

                <div className="relative w-36">
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Kein Limit"
                    value={limits[cat.id]}
                    onChange={(e) => handleLimitChange(cat.id, e.target.value)}
                    className="w-full text-xs font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg py-1.5 pl-2.5 pr-8 text-right focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="absolute right-2.5 top-1.5 text-xs text-slate-400 dark:text-slate-500 font-semibold select-none">
                    {currencyConfig.symbol}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Total Budget Preview */}
          <div className="p-3 bg-slate-100/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Gesamtes Monatsbudget:
            </span>
            <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {formatCurrency(calculatedTotal, settings.currency)}
            </span>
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
              id="save-budget-limits-btn"
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Limits speichern</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
