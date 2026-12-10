/**
 * Demo sign-in data for the ARSAS presentation prototype.
 *
 * This is a frontend-only prototype: there is no server, so these credentials are
 * checked in the browser and are visible to anyone who opens the code. They are
 * not real accounts. Keep this file and README.md in step.
 */
import { UserProfile } from '../types/arsas';

export interface DemoAccount {
  email: string;
  password: string;
  /** The account decides the role and the name shown in the app. */
  profile: UserProfile;
}

/** The 6-digit verification code accepted for every demo account. */
export const DEMO_VERIFICATION_CODE = '246810';

/** Wrong codes allowed before the user has to sign in again. */
export const MAX_CODE_ATTEMPTS = 5;

export const DEMO_ACCOUNTS: DemoAccount[] = [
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

/** Email is matched without regard to case or surrounding spaces; the password exactly. */
export function findDemoAccount(email: string, password: string): DemoAccount | undefined {
  const normalised = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.email === normalised && a.password === password);
}
