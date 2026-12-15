/**
 * Fake sign-in for the ARSAS presentation prototype. This is the only place that knows
 * about accounts, passwords and the verification code; swap this module for real auth
 * (e.g. Supabase Auth) without touching the screens.
 *
 * There is no server, so these credentials are checked in the browser and are visible to
 * anyone who opens the code. They are not real accounts. Keep this file and README.md in step.
 */
import type { UserProfile, UserRole } from '../types/arsas';

interface DemoAccount {
  email: string;
  password: string;
  /** The account decides the role and the name shown in the app. */
  profile: UserProfile;
}

/** The 6-digit verification code accepted for every demo account. */
const DEMO_VERIFICATION_CODE = '246810';

/** Wrong codes allowed before the user has to sign in again. */
export const MAX_CODE_ATTEMPTS = 5;

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'dewi.lestari@arsas.example',
    password: 'Admin-Demo-2026',
    profile: { name: 'Dewi Lestari', role: 'Admin', badgeId: 'ADM-001', email: 'dewi.lestari@arsas.example' },
  },
  {
    email: 'andi.saputra@arsas.example',
    password: 'Operator-Demo-2026',
    profile: { name: 'Andi Saputra', role: 'Operator', badgeId: 'OPR-214', email: 'andi.saputra@arsas.example' },
  },
  {
    email: 'rina.hartono@arsas.example',
    password: 'Viewer-Demo-2026',
    profile: { name: 'Rina Hartono', role: 'Viewer', badgeId: 'VWR-089', email: 'rina.hartono@arsas.example' },
  },
];

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  Admin: 'Full access, including all settings.',
  Operator: 'Can run simulations and record camera maintenance.',
  Viewer: 'Can view everything but cannot make changes.',
};

/** Profile held while nobody is signed in (never shown: the login screen covers the app). */
export const SIGNED_OUT_PROFILE: UserProfile = { name: '', role: 'Viewer', email: '' };

/** First step passed: the password was right and a code is expected for this email. */
export interface PendingSignIn {
  email: string;
}

/** Email is matched without regard to case or surrounding spaces; the password exactly. */
export async function signInWithPassword(email: string, password: string): Promise<PendingSignIn | null> {
  const normalised = email.trim().toLowerCase();
  const account = DEMO_ACCOUNTS.find((a) => a.email === normalised && a.password === password);
  return account ? { email: account.email } : null;
}

/** Returns the signed-in profile, or null if the code is wrong. */
export async function verifySignInCode(pending: PendingSignIn, code: string): Promise<UserProfile | null> {
  if (code !== DEMO_VERIFICATION_CODE) return null;
  const account = DEMO_ACCOUNTS.find((a) => a.email === pending.email);
  return account ? { ...account.profile } : null;
}

/** "Send a new code": nothing is sent in the prototype. */
export async function resendSignInCode(_pending: PendingSignIn): Promise<void> {}

export async function signOut(): Promise<void> {}
