import { useEffect, useRef } from 'react';

/** Last activity, shared by every open tab of the app (and kept across reloads). */
const STORAGE_KEY = 'arsas.lastActivity';
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'wheel', 'keydown', 'touchstart', 'pointerdown'] as const;
/** localStorage is written at most this often while the user is active. */
const WRITE_EVERY_MS = 5_000;
const CHECK_EVERY_MS = 15_000;

function readStored(): number {
  const value = Number(window.localStorage.getItem(STORAGE_KEY));
  return Number.isFinite(value) ? value : 0;
}

/** True when the last recorded activity (in any tab, before a reload too) is older than idleMs. */
export function isIdleExpired(idleMs: number): boolean {
  const stored = readStored();
  return stored > 0 && Date.now() - stored >= idleMs;
}

/** Forgets the last activity (on sign-out), so the next sign-in starts a fresh timer. */
export function clearLastActivity(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

/**
 * Calls onIdle once the user has not used the mouse, keyboard or touch screen for idleMs,
 * in any tab of the app. Also catches time spent with the computer asleep or the tab
 * closed: a stored activity time older than idleMs signs out straight away.
 */
export function useIdleLogout(enabled: boolean, idleMs: number, onIdle: () => void): void {
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;

  useEffect(() => {
    if (!enabled) return;
    if (isIdleExpired(idleMs)) {
      onIdleRef.current();
      return;
    }

    let last = Date.now();
    let written = 0;
    let fired = false;
    const record = () => {
      last = Date.now();
      if (last - written >= WRITE_EVERY_MS) {
        written = last;
        window.localStorage.setItem(STORAGE_KEY, String(last));
      }
    };
    const check = () => {
      if (fired) return;
      if (Date.now() - Math.max(last, readStored()) >= idleMs) {
        fired = true;
        onIdleRef.current();
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') check();
    };

    record();
    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, record, { passive: true }));
    document.addEventListener('visibilitychange', onVisibility);
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    return () => {
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, record));
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(timer);
    };
  }, [enabled, idleMs]);
}
