import { SupportedCurrency, SUPPORTED_CURRENCIES, Expense, CategoryId, CATEGORIES } from '../types';

export function formatCurrency(amount: number, currencyCode: SupportedCurrency): string {
  const config = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.EUR;
  try {
    return new Intl.NumberFormat(config.locale, {
      style: 'currency',
      currency: config.code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${config.symbol}`;
  }
}

export function formatDate(dateString: string): string {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  if (!year || !month || !day) return dateString;
  return `${day}.${month}.${year}`;
}

export function getCurrentYearMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthYearHeader(yearMonth: string): string {
  const [year, month] = yearMonth.split('-');
  const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
  return date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
}

export function getPreviousMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number);
  const date = new Date(year, month - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getNextMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number);
  const date = new Date(year, month, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function generateCSV(expenses: Expense[]): string {
  const headers = ['Datum', 'Betrag', 'Währung', 'Kategorie', 'Beschreibung', 'Fixkosten', 'ID'];
  const rows = expenses.map(exp => {
    const categoryLabel = CATEGORIES[exp.category]?.label || exp.category;
    const cleanDesc = `"${(exp.description || '').replace(/"/g, '""')}"`;
    return [
      exp.date,
      exp.amount.toFixed(2),
      'GLOBAL',
      categoryLabel,
      cleanDesc,
      exp.isRecurring ? 'Ja' : 'Nein',
      exp.id,
    ].join(';');
  });

  return [headers.join(';'), ...rows].join('\r\n');
}

export function downloadCSV(content: string, filename = 'ausgaben_export.csv') {
  // UTF-8 BOM for Excel German compatibility
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
