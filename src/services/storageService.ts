import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabase, isSupabaseMode } from '../lib/supabase';
import {
  Expense,
  Settings,
  DEFAULT_SETTINGS,
  CategoryId,
  SupportedCurrency,
  ThemeMode,
  AppUser,
} from '../types';

const LOCAL_STORAGE_EXPENSES_KEY = 'ausgaben_app_expenses_v1';
const LOCAL_STORAGE_SETTINGS_KEY = 'ausgaben_app_settings_v1';
const LOCAL_STORAGE_MIGRATION_FLAG = 'ausgaben_app_cloud_migrated_v1_';

const VALID_CATEGORIES: CategoryId[] = [
  'rent',
  'groceries',
  'transport',
  'leisure',
  'health',
  'other',
];

const VALID_CURRENCIES: SupportedCurrency[] = ['EUR', 'USD', 'MAD', 'CHF', 'GBP'];

interface ExpenseRow {
  id: string;
  user_id: string;
  date: string;
  amount: number | string;
  category: string;
  description: string | null;
  is_recurring: boolean | null;
  created_at: string | null;
}

interface SettingsRow {
  user_id: string;
  currency: string | null;
  budget_limits: Record<string, number> | null;
  theme: string | null;
}

function logError(operation: string, error: unknown, context?: string): Error {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error);
  console.error(`[Supabase] ${operation}${context ? ` (${context})` : ''} fehlgeschlagen:`, error);
  return new Error(message || 'Datenbank-Anfrage fehlgeschlagen.');
}

function mapExpenseRow(row: ExpenseRow): Expense {
  const createdAt = row.created_at ? Date.parse(row.created_at) : NaN;
  return {
    id: row.id,
    date: row.date || '',
    amount: Number(row.amount) || 0,
    category: (VALID_CATEGORIES.includes(row.category as CategoryId)
      ? (row.category as CategoryId)
      : 'other'),
    description: row.description || '',
    isRecurring: Boolean(row.is_recurring),
    createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
  };
}

function mapSettingsRow(row: SettingsRow | null): Settings {
  if (!row) return DEFAULT_SETTINGS;
  return {
    currency: (VALID_CURRENCIES.includes(row.currency as SupportedCurrency)
      ? row.currency
      : DEFAULT_SETTINGS.currency) as SupportedCurrency,
    budgetLimits: {
      ...DEFAULT_SETTINGS.budgetLimits,
      ...(row.budget_limits || {}),
    },
    theme: (row.theme === 'dark' || row.theme === 'light'
      ? row.theme
      : DEFAULT_SETTINGS.theme) as ThemeMode,
  };
}

function mapUser(user: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}): AppUser {
  const meta = user.user_metadata || {};
  const displayName =
    (typeof meta.display_name === 'string' && meta.display_name) ||
    (typeof meta.full_name === 'string' && meta.full_name) ||
    user.email?.split('@')[0] ||
    'Angemeldet';

  return {
    id: user.id,
    email: user.email || '',
    displayName,
  };
}

export class StorageService {
  private static currentUser: AppUser | null = null;
  private static unsubscribeExpensesRealtime: (() => void) | null = null;
  private static unsubscribeSettingsRealtime: (() => void) | null = null;
  private static localExpenseListeners: Set<(expenses: Expense[]) => void> = new Set();
  private static localSettingsListeners: Set<(settings: Settings) => void> = new Set();

  public static get isCloudEnabled(): boolean {
    return isSupabaseMode;
  }

  public static getCurrentUser(): AppUser | null {
    return this.currentUser;
  }

  // --------------------------------------------------------------------------
  // Auth
  // --------------------------------------------------------------------------

  public static onAuthChange(callback: (user: AppUser | null) => void): () => void {
    if (!isSupabaseMode) {
      this.currentUser = null;
      callback(null);
      return () => {};
    }

    const supabase = getSupabase();
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const user = data.session?.user ? mapUser(data.session.user) : null;
        this.currentUser = user;
        callback(user);
      })
      .catch((error) => {
        console.error('[Supabase] Session konnte nicht geladen werden:', error);
        if (active) callback(null);
      });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ? mapUser(session.user) : null;
      this.currentUser = user;
      callback(user);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }

  public static async login(email: string, password: string): Promise<AppUser> {
    if (!isSupabaseMode) {
      throw new Error(
        'Cloud-Sync ist nicht konfiguriert. Bitte VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY setzen.'
      );
    }
    const { data, error } = await getSupabase().auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw logError('Anmeldung', error);
    if (!data.user) throw new Error('Anmeldung fehlgeschlagen.');
    const user = mapUser(data.user);
    this.currentUser = user;
    return user;
  }

  public static async signUp(
    email: string,
    password: string
  ): Promise<{ user: AppUser | null; needsEmailConfirmation: boolean }> {
    if (!isSupabaseMode) {
      throw new Error(
        'Cloud-Sync ist nicht konfiguriert. Bitte VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY setzen.'
      );
    }
    const { data, error } = await getSupabase().auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      },
    });
    if (error) throw logError('Registrierung', error);

    const user = data.user ? mapUser(data.user) : null;
    this.currentUser = user;
    return {
      user,
      needsEmailConfirmation: Boolean(user && !data.session),
    };
  }

  public static async logout(): Promise<void> {
    if (this.unsubscribeExpensesRealtime) {
      this.unsubscribeExpensesRealtime();
      this.unsubscribeExpensesRealtime = null;
    }
    if (this.unsubscribeSettingsRealtime) {
      this.unsubscribeSettingsRealtime();
      this.unsubscribeSettingsRealtime = null;
    }

    if (isSupabaseMode) {
      const { error } = await getSupabase().auth.signOut();
      if (error) throw logError('Abmeldung', error);
    }
    this.currentUser = null;
  }

  // --------------------------------------------------------------------------
  // Local storage
  // --------------------------------------------------------------------------

  public static getLocalExpenses(): Expense[] {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_EXPENSES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Failed reading local expenses', e);
      return [];
    }
  }

  public static setLocalExpenses(expenses: Expense[]): void {
    try {
      localStorage.setItem(LOCAL_STORAGE_EXPENSES_KEY, JSON.stringify(expenses));
      this.localExpenseListeners.forEach((fn) => fn(expenses));
    } catch (e) {
      console.error('Failed saving local expenses', e);
    }
  }

  public static getLocalSettings(): Settings {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch (e) {
      return DEFAULT_SETTINGS;
    }
  }

  public static setLocalSettings(settings: Settings): void {
    try {
      localStorage.setItem(LOCAL_STORAGE_SETTINGS_KEY, JSON.stringify(settings));
      this.localSettingsListeners.forEach((fn) => fn(settings));
    } catch (e) {
      console.error('Failed saving local settings', e);
    }
  }

  // --------------------------------------------------------------------------
  // Cloud subscriptions
  // --------------------------------------------------------------------------

  private static async fetchExpenses(userId: string): Promise<Expense[]> {
    const { data, error } = await getSupabase()
      .from('expenses')
      .select('id,user_id,date,amount,category,description,is_recurring,created_at')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw logError('Ausgaben laden', error);
    return (data as ExpenseRow[]).map(mapExpenseRow);
  }

  private static async fetchSettings(userId: string): Promise<Settings> {
    const { data, error } = await getSupabase()
      .from('settings')
      .select('user_id,currency,budget_limits,theme')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw logError('Einstellungen laden', error);
    return mapSettingsRow((data as SettingsRow | null) ?? null);
  }

  public static subscribeExpenses(
    callback: (expenses: Expense[]) => void,
    onError?: (err: Error) => void
  ): () => void {
    const user = this.currentUser;
    if (!isSupabaseMode || !user) {
      const initial = this.getLocalExpenses();
      callback(initial);
      this.localExpenseListeners.add(callback);

      const onStorage = () => {
        callback(this.getLocalExpenses());
      };
      window.addEventListener('storage', onStorage);

      return () => {
        this.localExpenseListeners.delete(callback);
        window.removeEventListener('storage', onStorage);
      };
    }

    let active = true;
    let channel: RealtimeChannel | null = null;

    const refresh = async () => {
      try {
        const list = await this.fetchExpenses(user.id);
        if (active) callback(list);
      } catch (error) {
        if (active) onError?.(error as Error);
      }
    };

    void refresh();

    channel = getSupabase()
      .channel(`expenses-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'expenses',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void refresh();
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[Supabase] Realtime-Verbindung für Ausgaben unterbrochen.');
        }
      });

    this.unsubscribeExpensesRealtime = () => {
      active = false;
      if (channel) {
        void getSupabase().removeChannel(channel);
      }
    };

    return () => {
      if (this.unsubscribeExpensesRealtime) {
        this.unsubscribeExpensesRealtime();
        this.unsubscribeExpensesRealtime = null;
      }
    };
  }

  public static subscribeSettings(
    callback: (settings: Settings) => void,
    onError?: (err: Error) => void
  ): () => void {
    const user = this.currentUser;
    if (!isSupabaseMode || !user) {
      const initial = this.getLocalSettings();
      callback(initial);
      this.localSettingsListeners.add(callback);

      const onStorage = () => {
        callback(this.getLocalSettings());
      };
      window.addEventListener('storage', onStorage);

      return () => {
        this.localSettingsListeners.delete(callback);
        window.removeEventListener('storage', onStorage);
      };
    }

    let active = true;
    let channel: RealtimeChannel | null = null;

    const refresh = async () => {
      try {
        const settings = await this.fetchSettings(user.id);
        if (active) callback(settings);
      } catch (error) {
        if (active) onError?.(error as Error);
      }
    };

    void refresh();

    channel = getSupabase()
      .channel(`settings-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'settings',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void refresh();
        }
      )
      .subscribe();

    this.unsubscribeSettingsRealtime = () => {
      active = false;
      if (channel) {
        void getSupabase().removeChannel(channel);
      }
    };

    return () => {
      if (this.unsubscribeSettingsRealtime) {
        this.unsubscribeSettingsRealtime();
        this.unsubscribeSettingsRealtime = null;
      }
    };
  }

  // --------------------------------------------------------------------------
  // Writes
  // --------------------------------------------------------------------------

  private static toRow(expense: Expense, userId: string) {
    return {
      id: expense.id,
      user_id: userId,
      date: expense.date,
      amount: expense.amount,
      category: expense.category,
      description: expense.description.trim().slice(0, 200),
      is_recurring: expense.isRecurring,
      created_at: new Date(expense.createdAt || Date.now()).toISOString(),
    };
  }

  public static async saveExpense(expense: Expense): Promise<void> {
    const user = this.currentUser;
    if (!isSupabaseMode || !user) {
      const current = this.getLocalExpenses();
      const existingIndex = current.findIndex((e) => e.id === expense.id);
      let updated: Expense[];
      if (existingIndex >= 0) {
        updated = [...current];
        updated[existingIndex] = expense;
      } else {
        updated = [expense, ...current];
      }
      this.setLocalExpenses(updated);
      return;
    }

    const { error } = await getSupabase()
      .from('expenses')
      .upsert(this.toRow(expense, user.id), { onConflict: 'user_id,id' });

    if (error) throw logError('Ausgabe speichern', error, expense.id);
  }

  public static async importExpenses(newExpenses: Expense[]): Promise<void> {
    const user = this.currentUser;
    if (!isSupabaseMode || !user) {
      const current = this.getLocalExpenses();
      const merged = [...newExpenses, ...current];
      this.setLocalExpenses(merged);
      return;
    }

    const rows = newExpenses.map((expense) => this.toRow(expense, user.id));
    const chunkSize = 400;

    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const { error } = await getSupabase()
        .from('expenses')
        .upsert(chunk, { onConflict: 'user_id,id' });
      if (error) throw logError('Ausgaben importieren', error, `Chunk ${i / chunkSize + 1}`);
    }
  }

  public static async deleteExpense(expenseId: string): Promise<void> {
    const user = this.currentUser;
    if (!isSupabaseMode || !user) {
      const current = this.getLocalExpenses();
      this.setLocalExpenses(current.filter((e) => e.id !== expenseId));
      return;
    }

    const { error } = await getSupabase()
      .from('expenses')
      .delete()
      .eq('user_id', user.id)
      .eq('id', expenseId);

    if (error) throw logError('Ausgabe löschen', error, expenseId);
  }

  public static async saveSettings(settings: Settings): Promise<void> {
    const user = this.currentUser;
    if (!isSupabaseMode || !user) {
      this.setLocalSettings(settings);
      return;
    }

    const { error } = await getSupabase().from('settings').upsert(
      {
        user_id: user.id,
        currency: settings.currency,
        budget_limits: settings.budgetLimits,
        theme: settings.theme || 'light',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (error) throw logError('Einstellungen speichern', error);
  }

  /**
   * Lädt die lokal gespeicherten Ausgaben in das angemeldete Cloud-Konto hoch.
   * Bereits vorhandene IDs werden überschrieben, es entstehen keine Duplikate.
   * Existiert in der Cloud noch keine Einstellungszeile, werden auch die
   * lokalen Budget-Limits und die Währung übernommen.
   */
  public static async migrateLocalDataToCloud(): Promise<number> {
    const user = this.currentUser;
    if (!isSupabaseMode || !user) return 0;

    const localExpenses = this.getLocalExpenses();
    if (localExpenses.length > 0) {
      await this.importExpenses(localExpenses);
    }

    const { data: existingSettings, error } = await getSupabase()
      .from('settings')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!error && !existingSettings) {
      await this.saveSettings(this.getLocalSettings());
    }

    return localExpenses.length;
  }

  /**
   * Übernimmt lokale Daten nach dem ersten Login automatisch in die Cloud,
   * damit Eingaben von vor der Anmeldung nicht verloren gehen. Läuft pro
   * Konto und Gerät nur einmal und nur, wenn das Cloud-Konto noch leer ist.
   */
  public static async autoMigrateLocalDataIfCloudEmpty(): Promise<number> {
    const user = this.currentUser;
    if (!isSupabaseMode || !user) return 0;
    if (this.getLocalExpenses().length === 0) return 0;

    const flagKey = `${LOCAL_STORAGE_MIGRATION_FLAG}${user.id}`;
    try {
      if (localStorage.getItem(flagKey) === '1') return 0;
    } catch {
      return 0;
    }

    const [expensesCheck, settingsCheck] = await Promise.all([
      getSupabase()
        .from('expenses')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .limit(1),
      getSupabase()
        .from('settings')
        .select('user_id', { head: true })
        .eq('user_id', user.id)
        .maybeSingle(),
    ]);

    if (expensesCheck.error) {
      console.warn('[Supabase] Automatische Datenübernahme übersprungen:', expensesCheck.error);
      return 0;
    }

    const cloudHasData =
      (expensesCheck.count ?? 0) > 0 || (!settingsCheck.error && Boolean(settingsCheck.data));
    if (cloudHasData) {
      try {
        localStorage.setItem(flagKey, '1');
      } catch {
        // ignorieren
      }
      return 0;
    }

    const count = await this.migrateLocalDataToCloud();
    try {
      localStorage.setItem(flagKey, '1');
    } catch {
      // ignorieren
    }
    return count;
  }
}
