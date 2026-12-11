import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^['"]|['"]$/g, '').trim();
}

function isValidHttpUrl(raw: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const SUPABASE_URL = cleanEnv(import.meta.env.VITE_SUPABASE_URL);
export const SUPABASE_ANON_KEY = cleanEnv(import.meta.env.VITE_SUPABASE_ANON_KEY);

/**
 * Cloud-Sync ist nur aktiv, wenn beide Supabase-Werte beim Build gesetzt wurden.
 * Fehlen sie, läuft die App wie bisher rein lokal weiter (localStorage).
 */
export const isSupabaseMode = Boolean(
  isValidHttpUrl(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20
);

export const hasIncompleteSupabaseConfig = Boolean(
  (SUPABASE_URL || SUPABASE_ANON_KEY) && !isSupabaseMode
);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!isSupabaseMode) {
    throw new Error(
      'Supabase ist nicht konfiguriert. Bitte VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY setzen.'
    );
  }
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}
