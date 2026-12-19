/**
 * Sign-in, sign-up and the signed-in user's profile, with Supabase Auth.
 * Email + password only. Name, badge and role come from public.profiles; the role is
 * set by an admin (Settings → Users). A new account has no role and no access.
 */
import type { AuthChangeEvent } from '@supabase/supabase-js';
import { getSupabase } from '../lib/supabase';
import { NETWORK_MESSAGE, isNetworkError } from '../lib/errors';
import { userRoleToUi } from '../data/mappings';
import type { UserProfile, UserRole } from '../types/arsas';

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  Admin: 'Full access, including all settings.',
  Operator: 'Can run simulations and record camera maintenance.',
  Viewer: 'Can view everything but cannot make changes.',
};

/** Shortest password the sign-up page accepts (Supabase's own minimum may be higher). */
export const MIN_PASSWORD_LENGTH = 8;

export class AuthFailure extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthFailure';
  }
}

function friendly(err: unknown, fallback: string): AuthFailure {
  if (isNetworkError(err)) return new AuthFailure(NETWORK_MESSAGE);
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (/invalid login credentials/i.test(msg)) return new AuthFailure('The email or password is incorrect.');
  if (/email not confirmed/i.test(msg)) {
    return new AuthFailure('Confirm your email address first, using the link we sent you, then sign in.');
  }
  if (/already registered|already exists/i.test(msg)) {
    return new AuthFailure('An account with this email already exists. Sign in instead.');
  }
  if (/rate limit|too many/i.test(msg)) return new AuthFailure('Too many attempts. Wait a minute and try again.');
  if (/password/i.test(msg)) return new AuthFailure(msg);
  return new AuthFailure(msg || fallback);
}

/** Time of the last sign-in from the login screen, so the intro plays then and not after a reload. */
let signedInAt = 0;

/** True shortly after a sign-in from the login screen (false after a reload). */
export function isFreshSignIn(): boolean {
  return signedInAt > 0 && Date.now() - signedInAt < 30_000;
}

export async function signIn(email: string, password: string): Promise<void> {
  try {
    const { error } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
    signedInAt = Date.now();
  } catch (err) {
    throw friendly(err, 'Sign-in failed.');
  }
}

export interface SignUpResult {
  /** False when the project requires email confirmation before the first sign-in. */
  signedIn: boolean;
}

/** Creates an account. The database gives it a profile with no role (see 003_auth.sql). */
export async function signUp(fullName: string, email: string, password: string): Promise<SignUpResult> {
  try {
    const { data, error } = await getSupabase().auth.signUp({
      email: email.trim(),
      password,
      // Display name only; it never grants anything.
      options: { data: { full_name: fullName.trim() } },
    });
    if (error) throw error;
    return { signedIn: Boolean(data.session) };
  } catch (err) {
    throw friendly(err, 'Could not create the account.');
  }
}

/**
 * Signs out. If the server cannot be reached, the session stored in this browser is
 * removed anyway, so the user is signed out here either way.
 */
export async function signOut(): Promise<void> {
  signedInAt = 0;
  let failed = false;
  try {
    const { error } = await getSupabase().auth.signOut({ scope: 'local' });
    failed = Boolean(error);
  } catch {
    failed = true;
  }
  if (failed) {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith('sb-') && key.endsWith('-auth-token')) window.localStorage.removeItem(key);
    }
  }
}

/** Id of the user with a stored session, or null. */
export async function getSessionUserId(): Promise<string | null> {
  const { data } = await getSupabase().auth.getSession();
  return data.session?.user.id ?? null;
}

/**
 * Calls back with the signed-in user's id (or null) whenever it changes.
 * The callback runs outside Supabase's auth lock, so it may call Supabase itself.
 */
export function onAuthChange(callback: (userId: string | null, event: AuthChangeEvent) => void): () => void {
  const { data } = getSupabase().auth.onAuthStateChange((event, session) => {
    window.setTimeout(() => callback(session?.user.id ?? null, event), 0);
  });
  return () => data.subscription.unsubscribe();
}

export type ProfileState =
  | { status: 'active'; profile: UserProfile }
  /** Signed in, but an admin has not given the account a role yet. */
  | { status: 'pending'; name: string; email: string };

/** Loads the signed-in user's profile. Throws AuthFailure if it cannot be read. */
export async function loadProfile(userId: string): Promise<ProfileState> {
  try {
    const { data, error } = await getSupabase()
      .from('profiles')
      .select('id, full_name, email, badge_id, role')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    const role = userRoleToUi(data?.role ?? null);
    const name = data?.full_name ?? '';
    const email = data?.email ?? '';
    if (!data || !role) return { status: 'pending', name, email };
    return {
      status: 'active',
      profile: { id: data.id, name: name || email, email, role, badgeId: data.badge_id ?? undefined },
    };
  } catch (err) {
    throw friendly(err, 'Could not load your profile.');
  }
}
