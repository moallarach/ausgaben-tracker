import React, { useState, useMemo } from 'react';
import {
  Search,
  Edit3,
  Trash2,
  Repeat,
  Plus,
  Tag,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { Expense, CategoryId, CATEGORIES, CATEGORY_LIST, SupportedCurrency } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';

interface ExpenseListProps {
  expenses: Expense[];
  currency: SupportedCurrency;
  onEdit: (expense: Expense) => void;
  onDelete: (expenseId: string) => void;
  onAddNew: () => void;
  selectedCategoryFilter: CategoryId | null;
  onCategoryFilterChange: (cat: CategoryId | null) => void;
}

export const ExpenseList: React.FC<ExpenseListProps> = ({
  expenses,
  currency,
  onEdit,
  onDelete,
  onAddNew,
  selectedCategoryFilter,
  onCategoryFilterChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyRecurring, setOnlyRecurring] = useState(false);
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((exp) => {
        // Category filter
        if (selectedCategoryFilter && exp.category !== selectedCategoryFilter) {
          return false;
        }
        // Recurring filter
        if (onlyRecurring && !exp.isRecurring) {
          return false;
        }
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchDesc = exp.description.toLowerCase().includes(q);
          const matchAmount = exp.amount.toString().includes(q);
          const matchCat = CATEGORIES[exp.category]?.label.toLowerCase().includes(q);
          if (!matchDesc && !matchAmount && !matchCat) return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'date-desc':
            return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
          case 'date-asc':
            return a.date.localeCompare(b.date) || a.createdAt - b.createdAt;
          case 'amount-desc':
            return b.amount - a.amount;
          case 'amount-asc':
            return a.amount - b.amount;
          default:
            return 0;
        }
      });
  }, [expenses, selectedCategoryFilter, onlyRecurring, searchQuery, sortBy]);

  const handleDeleteConfirm = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    onDelete(id);
    setDeletingId(null);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-colors duration-200">
      {/* List Header & Controls */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Erfasste Monatsausgaben
            </h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {filteredExpenses.length} von {expenses.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="list-add-expense-btn"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg transition-colors cursor-pointer self-start sm:self-auto shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ausgabe erfassen</span>
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Suchen nach Beschreibung..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg pl-8 pr-3 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-1">
            <select
              value={selectedCategoryFilter || ''}
              onChange={(e) => onCategoryFilterChange((e.target.value as CategoryId) || null)}
              aria-label="Kategorie filtern"
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden cursor-pointer"
            >
              <option value="">Alle Kategorien</option>
              {CATEGORY_LIST.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div className="flex items-center gap-1">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sortieren nach"
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden cursor-pointer"
            >
              <option value="date-desc">Neueste zuerst</option>
              <option value="date-asc">Älteste zuerst</option>
              <option value="amount-desc">Höchster Betrag</option>
              <option value="amount-asc">Niedrigster Betrag</option>
            </select>
          </div>

          {/* Recurring filter checkbox */}
          <div className="flex items-center">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyRecurring}
                onChange={(e) => setOnlyRecurring(e.target.checked)}
                className="w-3.5 h-3.5 rounded-sm border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span className="flex items-center gap-1">
                <Repeat className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Nur Fixkosten
              </span>
            </label>
          </div>
        </div>

        {/* Tip for editing and correcting */}
        {filteredExpenses.length > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-750">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>
              <strong>Tipp:</strong> Klicke auf eine beliebige Zeile oder auf <strong>Bearbeiten</strong>, um Betrag, Datum, Kategorie oder Notiz zu korrigieren.
            </span>
          </div>
        )}
      </div>

      {/* Content: Empty State OR List */}
      {filteredExpenses.length === 0 ? (
        <div className="p-12 text-center">
          <Tag className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Keine Ausgaben gefunden</h4>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm mx-auto">
            {expenses.length === 0
              ? 'In diesem Monat wurden noch keine Ausgaben erfasst. Lege jetzt deinen ersten Eintrag an oder importiere eine CSV-Datei.'
              : 'Keine Einträge entsprechen deinen aktuellen Filtereinstellungen.'}
          </p>
          {expenses.length === 0 && (
            <button
              onClick={onAddNew}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Erste Ausgabe erfassen</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Card View (sm:hidden) */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 sm:hidden">
            {filteredExpenses.map((expense) => {
              const catInfo = CATEGORIES[expense.category] || CATEGORIES.other;
              const isDeleting = deletingId === expense.id;

              return (
                <div
                  key={expense.id}
                  onClick={() => onEdit(expense)}
                  className="p-4 hover:bg-blue-50/40 dark:hover:bg-slate-800/50 transition-colors cursor-pointer space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-[11px]"
                          style={{
                            backgroundColor: `${catInfo.color}15`,
                            color: catInfo.color,
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: catInfo.color }}
                          />
                          {catInfo.label}
                        </span>
                        {expense.isRecurring && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                            <Repeat className="w-2.5 h-2.5 text-blue-600 dark:text-blue-400" />
                            Fixkosten
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {expense.description}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {formatCurrency(expense.amount, currency)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 justify-end mt-0.5">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>{formatDate(expense.date)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar for Mobile */}
                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                    {isDeleting ? (
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                          Wirklich löschen?
                        </span>
                        <button
                          onClick={(e) => handleDeleteConfirm(expense.id, e)}
                          className="px-2.5 py-1 rounded-md bg-rose-600 text-white font-bold text-xs"
                        >
                          Ja
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingId(null);
                          }}
                          className="px-2.5 py-1 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs"
                        >
                          Nein
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(expense);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 text-xs font-semibold transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>Korrigieren</span>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingId(expense.id);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950 text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Löschen</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View (hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-4">Datum</th>
                  <th className="py-2.5 px-4">Kategorie</th>
                  <th className="py-2.5 px-4">Beschreibung</th>
                  <th className="py-2.5 px-4 text-center">Fixkosten</th>
                  <th className="py-2.5 px-4 text-right">Betrag</th>
                  <th className="py-2.5 px-4 text-center">Aktionen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredExpenses.map((expense) => {
                  const catInfo = CATEGORIES[expense.category] || CATEGORIES.other;
                  const isDeleting = deletingId === expense.id;

                  return (
                    <tr
                      key={expense.id}
                      onClick={() => onEdit(expense)}
                      title="Klicken zum Bearbeiten & Korrigieren dieser Ausgabe"
                      className="hover:bg-blue-50/40 dark:hover:bg-slate-800/60 transition-colors group cursor-pointer"
                    >
                      {/* Date */}
                      <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatDate(expense.date)}
                      </td>

                      {/* Category */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-semibold text-[11px]"
                          style={{
                            backgroundColor: `${catInfo.color}15`,
                            color: catInfo.color,
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: catInfo.color }}
                          />
                          {catInfo.label}
                        </span>
                      </td>

                      {/* Description */}
                      <td className="py-3 px-4 text-slate-900 dark:text-slate-100 font-medium max-w-xs truncate">
                        <div className="flex items-center gap-1.5">
                          <span>{expense.description}</span>
                          <span className="opacity-0 group-hover:opacity-100 text-[10px] text-blue-600 dark:text-blue-400 font-normal transition-opacity">
                            (Klicken zum Bearbeiten)
                          </span>
                        </div>
                      </td>

                      {/* Recurring badge */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {expense.isRecurring ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                            <Repeat className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            Fixkosten
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600">-</span>
                        )}
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap text-sm">
                        {formatCurrency(expense.amount, currency)}
                      </td>

                      {/* Action buttons */}
                      <td
                        className="py-3 px-4 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isDeleting ? (
                          <div className="flex items-center justify-center gap-1.5 animate-in fade-in">
                            <span className="text-[11px] text-rose-700 dark:text-rose-400 font-semibold">
                              Löschen?
                            </span>
                            <button
                              onClick={(e) => handleDeleteConfirm(expense.id, e)}
                              className="px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] cursor-pointer"
                            >
                              Ja
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingId(null);
                              }}
                              className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-semibold text-[10px] cursor-pointer"
                            >
                              Nein
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onEdit(expense);
                              }}
                              title="Ausgabe bearbeiten & korrigieren"
                              aria-label={`Ausgabe ${expense.description} bearbeiten und korrigieren`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer text-[11px] font-semibold border border-transparent hover:border-blue-200 dark:hover:border-blue-900"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                              <span>Bearbeiten</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingId(expense.id);
                              }}
                              title="Ausgabe löschen"
                              aria-label={`Ausgabe ${expense.description} löschen`}
                              className="p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
