/**
 * The one Supabase client of the app, built from VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY (see .env.example). Only the public anon / publishable key
 * belongs in the frontend: a service_role / secret key is refused here, because it
 * would bypass row level security for anyone who opens the site.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/** Role claim of a legacy JWT-style key ("anon", "service_role"), or null. */
function jwtRole(token: string): string | null {
  const payload = token.split('.')[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof json.role === 'string' ? json.role : null;
  } catch {
    return null;
  }
}

function findConfigProblem(): string | null {
  if (!url || !key) {
    return 'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must both be set in the .env file.';
  }
  if (!/^https?:\/\//.test(url)) return 'VITE_SUPABASE_URL must be a full address starting with https://.';
  if (key.startsWith('sb_secret_') || jwtRole(key) === 'service_role') {
    return 'VITE_SUPABASE_ANON_KEY holds a secret (service_role) key. Use the anon / publishable key instead.';
  }
  return null;
}

/** Why the app cannot connect, or null when it is configured. */
export const supabaseConfigProblem = findConfigProblem();

export const supabase: SupabaseClient | null = supabaseConfigProblem
  ? null
  : createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

/** The client; only call this after checking supabaseConfigProblem (the app does at start-up). */
export function getSupabase(): SupabaseClient {
  if (!supabase) throw new Error(supabaseConfigProblem ?? 'Supabase is not configured.');
  return supabase;
}
