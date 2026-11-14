import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from './supabase';
import { AuthUser } from './auth';

/**
 * Authentication mode.
 *
 * - `legacy`   : the original single-account flow (kept until the new flow passes every test)
 * - `supabase` : real Supabase Auth (email + password, email confirmation, password reset)
 *
 * Switch with `VITE_AUTH_MODE=supabase` (see .env.example). No password, service-role key or
 * secret is ever stored in this file.
 */
export const AUTH_MODE: 'legacy' | 'supabase' =
  String((import.meta as any).env?.VITE_AUTH_MODE || '')
    .trim()
    .toLowerCase() === 'supabase'
    ? 'supabase'
    : 'legacy';

/** True when the current URL is a Supabase password-recovery redirect. */
export function isPasswordRecoveryLink(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  return /(?:^|[#&?])type=recovery/.test(hash) || /(?:^|[?&])reset=1/.test(search);
}

export interface AuthResult {
  success: boolean;
  user?: AuthUser;
  error?: string;
  /** Sign-up succeeded but the address still has to be confirmed by email. */
  needsEmailConfirmation?: boolean;
}

/** Real Supabase Auth service used when AUTH_MODE === 'supabase'. */
export class SupabaseAuthService {
  private static async toAuthUser(user: User): Promise<AuthUser> {
    const supabase = getSupabaseClient();
    let name = (user.user_metadata?.full_name as string) || (user.email || '').split('@')[0];

    if (supabase) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name,email')
        .eq('id', user.id)
        .maybeSingle();
      if (profile?.full_name) name = profile.full_name;
    }

    return { id: user.id, email: user.email || '', name };
  }

  /** Restores the session on page load (Supabase refreshes the token automatically). */
  static async getCurrentUser(): Promise<AuthUser | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return this.toAuthUser(data.user);
  }

  static async signIn(email: string, password: string): Promise<AuthResult> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase is not configured.' };

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user) {
      const message =
        error?.message === 'Email not confirmed'
          ? 'Please confirm your email address first — check your inbox for the confirmation link.'
          : error?.message === 'Invalid login credentials'
          ? 'Incorrect email or password.'
          : error?.message || 'Could not sign in.';
      return { success: false, error: message };
    }

    return { success: true, user: await this.toAuthUser(data.user) };
  }

  static async signUp(email: string, password: string, fullName: string): Promise<AuthResult> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase is not configured.' };
    if (!email.includes('@')) return { success: false, error: 'Please enter a valid email address.' };
    if (password.length < 8) {
      return { success: false, error: 'Password must be at least 8 characters long.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { full_name: fullName.trim() || email.split('@')[0] },
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      },
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // Supabase returns a user but no session while email confirmation is pending.
    if (!data.session) {
      return { success: true, needsEmailConfirmation: true };
    }

    return { success: true, user: await this.toAuthUser(data.user as User) };
  }

  static async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  static async resetPassword(email: string): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase is not configured.' };

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: typeof window !== 'undefined' ? `${window.location.origin}/?reset=1` : undefined,
    });
    return error ? { success: false, error: error.message } : { success: true };
  }

  /** Used on the "set a new password" screen after clicking the recovery link. */
  static async updatePassword(password: string): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase is not configured.' };
    if (password.length < 8) {
      return { success: false, error: 'Password must be at least 8 characters long.' };
    }
    const { error } = await supabase.auth.updateUser({ password });
    return error ? { success: false, error: error.message } : { success: true };
  }

  /** Fires on sign-in, sign-out, token refresh and password recovery. Returns an unsubscribe fn. */
  static onAuthStateChange(callback: (user: AuthUser | null, event: string) => void): () => void {
    const supabase = getSupabaseClient();
    if (!supabase) return () => {};
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session?.user) {
        callback(null, event);
        return;
      }
      // Defer the profile read so it never runs inside the auth callback lock.
      setTimeout(() => {
        void SupabaseAuthService.getCurrentUser().then((user) => callback(user, event));
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }
}
