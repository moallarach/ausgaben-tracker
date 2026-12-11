/**
 * Data model types for Personal Expense Tracking & Monthly Budgeting
 */

export type CategoryId =
  | 'rent'
  | 'groceries'
  | 'transport'
  | 'leisure'
  | 'health'
  | 'other';

export interface CategoryInfo {
  id: CategoryId;
  label: string;
  icon: string;
  color: string;
  bgLight: string;
  borderLight: string;
}

export const CATEGORIES: Record<CategoryId, CategoryInfo> = {
  rent: {
    id: 'rent',
    label: 'Miete & Wohnen',
    icon: 'Home',
    color: '#3b82f6', // blue-500
    bgLight: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300',
    borderLight: 'border-blue-200 dark:border-blue-800',
  },
  groceries: {
    id: 'groceries',
    label: 'Lebensmittel',
    icon: 'ShoppingCart',
    color: '#10b981', // emerald-500
    bgLight: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
    borderLight: 'border-emerald-200 dark:border-emerald-800',
  },
  transport: {
    id: 'transport',
    label: 'Transport & Mobilität',
    icon: 'Car',
    color: '#f59e0b', // amber-500
    bgLight: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    borderLight: 'border-amber-200 dark:border-amber-800',
  },
  leisure: {
    id: 'leisure',
    label: 'Freizeit & Kultur',
    icon: 'Smile',
    color: '#8b5cf6', // purple-500
    bgLight: 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300',
    borderLight: 'border-purple-200 dark:border-purple-800',
  },
  health: {
    id: 'health',
    label: 'Gesundheit',
    icon: 'HeartPulse',
    color: '#ec4899', // pink-500
    bgLight: 'bg-pink-50 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300',
    borderLight: 'border-pink-200 dark:border-pink-800',
  },
  other: {
    id: 'other',
    label: 'Sonstiges',
    icon: 'MoreHorizontal',
    color: '#64748b', // slate-500
    bgLight: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    borderLight: 'border-slate-200 dark:border-slate-700',
  },
};

export const CATEGORY_LIST: CategoryInfo[] = Object.values(CATEGORIES);

export interface Expense {
  id: string;
  date: string;          // ISO Date format: "YYYY-MM-DD"
  amount: number;        // e.g. 49.99
  category: CategoryId;  // genau eine der Standardkategorien
  description: string;   // Verwendungszweck / Name
  isRecurring: boolean;  // Checkbox: wiederkehrende Fixkosten (z.B. Miete, Abos)
  createdAt: number;     // Timestamp zur chronologischen Sortierung
}

/** Angemeldeter Supabase-Benutzer (reduziert auf die Felder, die die UI braucht). */
export interface AppUser {
  id: string;
  email: string;
  displayName?: string;
}

export type SupportedCurrency = 'EUR' | 'USD' | 'MAD' | 'CHF' | 'GBP';
export type ThemeMode = 'light' | 'dark';

export interface CurrencyConfig {
  code: SupportedCurrency;
  symbol: string;
  label: string;
  locale: string;
}

export const SUPPORTED_CURRENCIES: Record<SupportedCurrency, CurrencyConfig> = {
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)', locale: 'de-DE' },
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', locale: 'en-US' },
  MAD: { code: 'MAD', symbol: 'DH', label: 'MAD (DH)', locale: 'fr-MA' },
  CHF: { code: 'CHF', symbol: 'CHF', label: 'CHF (Fr.)', locale: 'de-CH' },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', locale: 'en-GB' },
};

export interface Settings {
  currency: SupportedCurrency;
  budgetLimits: Record<CategoryId, number>; // 0 means no limit defined
  theme?: ThemeMode;
}

export const DEFAULT_SETTINGS: Settings = {
  currency: 'EUR',
  budgetLimits: {
    rent: 0,
    groceries: 0,
    transport: 0,
    leisure: 0,
    health: 0,
    other: 0,
  },
  theme: 'light',
};

export interface CSVMappingConfig {
  dateColumn: string;
  amountColumn: string;
  descriptionColumn: string;
  categoryColumn?: string;
  isRecurringColumn?: string;
  dateFormat: 'auto' | 'YYYY-MM-DD' | 'DD.MM.YYYY' | 'MM/DD/YYYY';
  decimalSeparator: 'auto' | '.' | ',';
}
