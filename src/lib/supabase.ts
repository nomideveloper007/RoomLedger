import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase connection settings.
 *
 * Only the *publishable* (anon) key may ever live in this file — it is a public key that is
 * protected by Row Level Security. Service-role keys, database passwords and user passwords
 * must never be added here; they would ship inside the public JavaScript bundle.
 */
export const DEFAULT_SUPABASE_URL =
  (import.meta as any).env?.VITE_SUPABASE_URL ||
  (import.meta as any).env?.NEXT_PUBLIC_SUPABASE_URL ||
  'https://eedialyavhrdipbrbjif.supabase.co';

export const DEFAULT_SUPABASE_KEY =
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY ||
  (import.meta as any).env?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_QO8PD9OMO6kIWnjVc_c4Lg__0nB3ROt';

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!DEFAULT_SUPABASE_URL || !DEFAULT_SUPABASE_KEY) return null;
  if (!client) {
    client = createClient(DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'roomledger_auth_session',
      },
    });
  }
  return client;
}

/** True when a real Supabase Auth session (access token) is available. */
export async function hasSupabaseSession(): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session?.access_token);
}

/** Active connection settings (environment first, then the built-in project defaults). */
export function getStoredSupabaseConfig(): { url: string; key: string } {
  return { url: DEFAULT_SUPABASE_URL, key: DEFAULT_SUPABASE_KEY };
}

/** Read-only connectivity probe used by the Settings screen. */
export async function testSupabaseConnection(
  url: string,
  key: string
): Promise<{ success: boolean; message: string }> {
  try {
    const testClient = createClient(url, key);
    const { error } = await testClient.from('rooms').select('id').limit(1);
    if (error && error.code !== 'PGRST116' && error.code !== 'PGRST205') {
      return { success: false, message: error.message };
    }
    return { success: true, message: 'Successfully connected to Supabase database!' };
  } catch (err: any) {
    return { success: false, message: err.message || 'Connection failed' };
  }
}

/**
 * LEGACY-ONLY bridge.
 *
 * The old (single-account) app authenticated every device with a hardcoded owner password.
 * That credential is gone. While `VITE_AUTH_MODE=legacy`, the bridge can still restore a
 * session from environment variables (`VITE_LEGACY_EMAIL` / `VITE_LEGACY_PASSWORD`) so the
 * legacy build keeps working during the migration window. In `supabase` mode this function is
 * never called: the signed-in user's own session is used instead.
 */
export async function ensureSupabaseSession(): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  const { data } = await supabase.auth.getSession();
  if (data.session?.access_token) return true;

  const email = (import.meta as any).env?.VITE_LEGACY_EMAIL as string | undefined;
  const password = (import.meta as any).env?.VITE_LEGACY_PASSWORD as string | undefined;
  if (!email || !password) return false;

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return !error;
}
