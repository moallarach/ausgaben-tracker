import React, { useState, useRef } from 'react';
import Papa from 'papaparse';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  Check,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { Expense, CategoryId, CATEGORY_LIST } from '../types';

interface CSVImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (expenses: Expense[]) => void;
}

export const CSVImportModal: React.FC<CSVImportModalProps> = ({
  isOpen,
  onClose,
  onImport,
}) => {
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [dateColumn, setDateColumn] = useState<string>('');
  const [amountColumn, setAmountColumn] = useState<string>('');
  const [descriptionColumn, setDescriptionColumn] = useState<string>('');
  const [categoryColumn, setCategoryColumn] = useState<string>('');
  const [defaultCategory, setDefaultCategory] = useState<CategoryId>('other');
  const [dateFormat, setDateFormat] = useState<'auto' | 'DD.MM.YYYY' | 'YYYY-MM-DD' | 'MM/DD/YYYY'>('auto');
  const [decimalSeparator, setDecimalSeparator] = useState<'auto' | ',' | '.'>('auto');
  const [parsingError, setParsingError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (file: File) => {
    setCsvFile(file);
    setParsingError(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      encoding: 'UTF-8',
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          setParsingError('Fehler beim Einlesen der CSV-Datei. Bitte prüfe das Format.');
          return;
        }

        const detectedHeaders = results.meta.fields || [];
        if (detectedHeaders.length === 0) {
          setParsingError('In der CSV-Datei wurden keine Spaltenüberschriften gefunden.');
          return;
        }

        setHeaders(detectedHeaders);
        setRows(results.data as Record<string, string>[]);

        // Auto-detect columns heuristically based on common names
        const lowerHeaders = detectedHeaders.map((h) => h.toLowerCase());

        // Date match
        const dateIdx = lowerHeaders.findIndex((h) =>
          ['datum', 'date', 'buchungstag', 'valuta', 'wertstellung'].some((k) => h.includes(k))
        );
        if (dateIdx !== -1) setDateColumn(detectedHeaders[dateIdx]);
        else setDateColumn(detectedHeaders[0] || '');

        // Amount match
        const amountIdx = lowerHeaders.findIndex((h) =>
          ['betrag', 'amount', 'umsatz', 'summe', 'preis', 'wert'].some((k) => h.includes(k))
        );
        if (amountIdx !== -1) setAmountColumn(detectedHeaders[amountIdx]);
        else setAmountColumn(detectedHeaders[1] || '');

        // Description match
        const descIdx = lowerHeaders.findIndex((h) =>
          ['beschreibung', 'description', 'verwendungszweck', 'empfänger', 'name', 'text', 'zahlungsempfänger'].some(
            (k) => h.includes(k)
          )
        );
        if (descIdx !== -1) setDescriptionColumn(detectedHeaders[descIdx]);
        else setDescriptionColumn(detectedHeaders[2] || detectedHeaders[0] || '');

        // Category match
        const catIdx = lowerHeaders.findIndex((h) =>
          ['kategorie', 'category', 'rubrik', 'bereich'].some((k) => h.includes(k))
        );
        if (catIdx !== -1) setCategoryColumn(detectedHeaders[catIdx]);
      },
      error: (err) => {
        setParsingError(`Fehler: ${err.message}`);
      },
    });
  };

  // Helper to parse date string into ISO "YYYY-MM-DD"
  const parseDateString = (rawDate: string): string => {
    if (!rawDate) return new Date().toISOString().split('T')[0];
    const trimmed = rawDate.trim();

    // Already YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }

    // DD.MM.YYYY (German standard)
    if (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(trimmed)) {
      const parts = trimmed.split('.');
      const day = parts[0].padStart(2, '0');
      const month = parts[1].padStart(2, '0');
      const year = parts[2];
      return `${year}-${month}-${day}`;
    }

    // DD/MM/YYYY or MM/DD/YYYY
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(trimmed)) {
      const parts = trimmed.split('/');
      if (dateFormat === 'MM/DD/YYYY') {
        const month = parts[0].padStart(2, '0');
        const day = parts[1].padStart(2, '0');
        const year = parts[2];
        return `${year}-${month}-${day}`;
      } else {
        const day = parts[0].padStart(2, '0');
        const month = parts[1].padStart(2, '0');
        const year = parts[2];
        return `${year}-${month}-${day}`;
      }
    }

    // Fallback try standard date parser
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().split('T')[0];
    }

    return new Date().toISOString().split('T')[0];
  };

  // Helper to parse amount into positive number
  const parseAmountString = (rawAmount: string): number => {
    if (!rawAmount) return 0;
    // Strip currency symbols and spaces
    let clean = rawAmount.replace(/[€$£\s]/g, '').trim();

    // Handle comma / dot separators
    if (decimalSeparator === ',') {
      clean = clean.replace(/\./g, '').replace(',', '.');
    } else if (decimalSeparator === '.') {
      clean = clean.replace(/,/g, '');
    } else {
      // Auto: if contains comma and dot (e.g. 1.250,50)
      if (clean.includes('.') && clean.includes(',')) {
        if (clean.lastIndexOf(',') > clean.lastIndexOf('.')) {
          clean = clean.replace(/\./g, '').replace(',', '.');
        } else {
          clean = clean.replace(/,/g, '');
        }
      } else if (clean.includes(',')) {
        clean = clean.replace(',', '.');
      }
    }

    const num = parseFloat(clean);
    if (isNaN(num)) return 0;
    // Bank statements often represent expenses as negative numbers; we store expenses as positive costs
    return Math.abs(num);
  };

  // Helper to map category from text
  const detectCategory = (rawCat: string): CategoryId => {
    if (!rawCat) return defaultCategory;
    const lower = rawCat.toLowerCase();
    if (lower.includes('miete') || lower.includes('wohn') || lower.includes('rent')) return 'rent';
    if (lower.includes('lebensmittel') || lower.includes('supermarkt') || lower.includes('rewe') || lower.includes('edeka') || lower.includes('food')) return 'groceries';
    if (lower.includes('transport') || lower.includes('tanken') || lower.includes('bahn') || lower.includes('ticket') || lower.includes('auto')) return 'transport';
    if (lower.includes('freizeit') || lower.includes('restaurant') || lower.includes('kino') || lower.includes('bar') || lower.includes('urlaub')) return 'leisure';
    if (lower.includes('gesundheit') || lower.includes('apotheke') || lower.includes('arzt') || lower.includes('health')) return 'health';
    return defaultCategory;
  };

  const handleProcessImport = () => {
    if (!dateColumn || !amountColumn || !descriptionColumn) {
      setParsingError('Bitte ordne mindestens Datum, Betrag und Beschreibung einer Spalte zu.');
      return;
    }

    const parsedExpenses: Expense[] = [];

    rows.forEach((row, index) => {
      const rawDate = row[dateColumn] || '';
      const rawAmount = row[amountColumn] || '';
      const rawDesc = row[descriptionColumn] || '';
      const rawCategory = categoryColumn ? row[categoryColumn] : '';

      const amount = parseAmountString(rawAmount);
      if (amount <= 0) return; // Skip zero or invalid rows

      const date = parseDateString(rawDate);
      const description = rawDesc.trim() || `Importierte Ausgabe #${index + 1}`;
      const category = detectCategory(rawCategory);

      parsedExpenses.push({
        id: `imp_${Date.now()}_${index}_${Math.random().toString(36).substring(2, 6)}`,
        date,
        amount: Math.round(amount * 100) / 100,
        category,
        description,
        isRecurring: false,
        createdAt: Date.now() + index,
      });
    });

    if (parsedExpenses.length === 0) {
      setParsingError('Es konnten keine gültigen Ausgabenzeilen aus der Datei gelesen werden.');
      return;
    }

    onImport(parsedExpenses);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150 transition-colors duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                CSV-Import mit freier Spaltenzuordnung
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ordne die Spalten deiner Bank- oder Ausgaben-CSV flexibel zu
              </p>
            </div>
          </div>
          <button
            id="close-csv-modal-btn"
            onClick={onClose}
            aria-label="Schließen"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {parsingError && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{parsingError}</span>
            </div>
          )}

          {/* Step 1: Upload or Drop CSV */}
          {!csvFile ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 rounded-2xl p-8 text-center cursor-pointer bg-slate-50/50 dark:bg-slate-800/30 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition-colors group"
            >
              <UploadCloud className="w-10 h-10 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 mx-auto mb-3 transition-colors" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Klicke hier oder ziehe eine CSV-Datei hierher
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                Unterstützt beliebige CSV-Formate (Kontoauszüge, Excel-Exporte usw.)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileChange(file);
                }}
              />
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{csvFile.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {rows.length} Zeilen erkannt • {headers.length} Spalten
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCsvFile(null);
                  setHeaders([]);
                  setRows([]);
                }}
                className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 px-2 py-1 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
              >
                Andere Datei wählen
              </button>
            </div>
          )}

          {/* Step 2: Column Mapping */}
          {headers.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-1">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Spaltenzuordnung konfigurieren
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Date column */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Datum-Spalte *
                  </label>
                  <select
                    value={dateColumn}
                    onChange={(e) => setDateColumn(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">-- Spalte auswählen --</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Amount column */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Betrag-Spalte *
                  </label>
                  <select
                    value={amountColumn}
                    onChange={(e) => setAmountColumn(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">-- Spalte auswählen --</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Description column */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Beschreibung / Verwendungszweck *
                  </label>
                  <select
                    value={descriptionColumn}
                    onChange={(e) => setDescriptionColumn(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">-- Spalte auswählen --</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Category column (optional) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kategorie-Spalte (optional)
                  </label>
                  <select
                    value={categoryColumn}
                    onChange={(e) => setCategoryColumn(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">(Keine Spalte - Standardkategorie nutzen)</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Advanced format settings (Decimal & Default Category) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Standard-Kategorie bei Import
                  </label>
                  <select
                    value={defaultCategory}
                    onChange={(e) => setDefaultCategory(e.target.value as CategoryId)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden"
                  >
                    {CATEGORY_LIST.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Dezimaltrennzeichen
                  </label>
                  <select
                    value={decimalSeparator}
                    onChange={(e) => setDecimalSeparator(e.target.value as any)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden"
                  >
                    <option value="auto">Automatisch erkennen</option>
                    <option value=",">Komma (z.B. 19,99)</option>
                    <option value=".">Punkt (z.B. 19.99)</option>
                  </select>
                </div>
              </div>

              {/* Data Preview Table (First 3 rows) */}
              {rows.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Vorschau der ersten Zeilen:
                  </div>
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl max-h-36">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700 sticky top-0">
                        <tr>
                          <th className="p-2">Datum ({dateColumn || '-'})</th>
                          <th className="p-2">Betrag ({amountColumn || '-'})</th>
                          <th className="p-2">Beschreibung ({descriptionColumn || '-'})</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {rows.slice(0, 3).map((row, i) => (
                          <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="p-2 whitespace-nowrap text-slate-700 dark:text-slate-300">
                              {dateColumn ? row[dateColumn] : '-'}
                            </td>
                            <td className="p-2 whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100">
                              {amountColumn ? row[amountColumn] : '-'}
                            </td>
                            <td className="p-2 max-w-xs truncate text-slate-600 dark:text-slate-400">
                              {descriptionColumn ? row[descriptionColumn] : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Modal Actions */}
          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              Abbrechen
            </button>
            <button
              id="confirm-csv-import-btn"
              type="button"
              disabled={!csvFile || !dateColumn || !amountColumn || !descriptionColumn}
              onClick={handleProcessImport}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{rows.length > 0 ? `${rows.length} Zeilen importieren` : 'Importieren'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
