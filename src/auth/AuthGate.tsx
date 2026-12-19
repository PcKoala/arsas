/**
 * Decides what the visitor sees: the setup message (no Supabase settings), the login and
 * sign-up screens, the "waiting for access" screen (signed in, no role), or the app.
 * The app's data is loaded only for a user whose profile has a role.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { IDLE_LOGOUT_MS } from '../config/app';
import { supabaseConfigProblem } from '../lib/supabase';
import { ArsasProvider } from '../context/ArsasContext';
import { LoginScreen } from '../components/auth/LoginScreen';
import {
  LoadErrorScreen,
  LoadingScreen,
  PendingAccessScreen,
  SetupScreen,
} from '../components/auth/StatusScreens';
import type { UserProfile } from '../types/arsas';
import { loadProfile, onAuthChange, signOut, type ProfileState } from './auth';
import { clearLastActivity, isIdleExpired, useIdleLogout } from './useIdleLogout';

type GateState =
  | { status: 'checking' }
  | { status: 'signed-out'; notice?: string }
  | { status: 'pending'; userId: string; name: string; email: string; checking: boolean }
  | { status: 'active'; profile: UserProfile }
  | { status: 'error'; userId: string; message: string };

const IDLE_NOTICE = `You were signed out after ${IDLE_LOGOUT_MS / 60_000} minutes without activity.`;

function userIdOf(state: GateState): string | null {
  if (state.status === 'active') return state.profile.id;
  if (state.status === 'pending' || state.status === 'error') return state.userId;
  return null;
}

function sameProfile(a: UserProfile, b: UserProfile): boolean {
  return a.id === b.id && a.role === b.role && a.name === b.name && a.email === b.email && a.badgeId === b.badgeId;
}

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  if (supabaseConfigProblem) return <SetupScreen problem={supabaseConfigProblem} />;
  return <ConnectedGate>{children}</ConnectedGate>;
};

const ConnectedGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GateState>({ status: 'checking' });
  const stateRef = useRef(state);
  stateRef.current = state;
  /** Message for the login screen after the next sign-out. */
  const signOutNotice = useRef<string | undefined>(undefined);

  const showProfile = useCallback((userId: string, result: ProfileState) => {
    if (userIdOf(stateRef.current) !== userId && stateRef.current.status !== 'checking') return;
    if (result.status === 'active') {
      setState((prev) =>
        prev.status === 'active' && sameProfile(prev.profile, result.profile)
          ? prev
          : { status: 'active', profile: result.profile },
      );
    } else {
      setState({ status: 'pending', userId, name: result.name, email: result.email, checking: false });
    }
  }, []);

  /** Loads the profile; quiet = refresh in the background without replacing the screen. */
  const load = useCallback(
    async (userId: string, quiet: boolean) => {
      if (!quiet) setState({ status: 'checking' });
      try {
        showProfile(userId, await loadProfile(userId));
      } catch (err) {
        if (quiet && stateRef.current.status !== 'pending') return;
        if (userIdOf(stateRef.current) !== userId && stateRef.current.status !== 'checking') return;
        setState({ status: 'error', userId, message: err instanceof Error ? err.message : String(err) });
      }
    },
    [showProfile],
  );

  const signOutNow = useCallback(async (notice?: string) => {
    signOutNotice.current = notice;
    await signOut();
    clearLastActivity();
    setState({ status: 'signed-out', notice });
    signOutNotice.current = undefined;
  }, []);
  const handleSignOut = useCallback((notice?: string) => void signOutNow(notice), [signOutNow]);

  useEffect(
    () =>
      onAuthChange((userId, event) => {
        if (!userId) {
          clearLastActivity();
          setState({ status: 'signed-out', notice: signOutNotice.current });
          signOutNotice.current = undefined;
          return;
        }
        // A session kept from an earlier visit that has been idle too long: sign out before loading.
        if (event === 'INITIAL_SESSION' && isIdleExpired(IDLE_LOGOUT_MS)) {
          handleSignOut(IDLE_NOTICE);
          return;
        }
        // Same user (token refresh, another tab): refresh the role quietly.
        void load(userId, userIdOf(stateRef.current) === userId);
      }),
    [load, handleSignOut],
  );

  const signedIn = userIdOf(state) !== null;
  useIdleLogout(signedIn, IDLE_LOGOUT_MS, () => handleSignOut(IDLE_NOTICE));

  switch (state.status) {
    case 'checking':
      return <LoadingScreen message="Signing in…" />;
    case 'signed-out':
      return <LoginScreen notice={state.notice} />;
    case 'error':
      return (
        <LoadErrorScreen
          message={state.message}
          onRetry={() => void load(state.userId, false)}
          onSignOut={() => handleSignOut()}
        />
      );
    case 'pending':
      return (
        <PendingAccessScreen
          name={state.name}
          email={state.email}
          checking={state.checking}
          onCheckAgain={() => {
            setState({ ...state, checking: true });
            void load(state.userId, true);
          }}
          onSignOut={() => handleSignOut()}
        />
      );
    case 'active':
      return (
        <ArsasProvider key={state.profile.id} user={state.profile} onSignOut={handleSignOut}>
          {children}
        </ArsasProvider>
      );
  }
};
