import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import {
  MAX_CODE_ATTEMPTS,
  PendingSignIn,
  resendSignInCode,
  signInWithPassword,
  verifySignInCode,
} from '../../auth/fakeAuth';
import { Button, Field, inputClass } from '../ui';

const EMBLEM_URL = `${import.meta.env.BASE_URL}arsas-emblem.svg`;
/** Short pause so the steps feel like a real sign-in. */
const CHECK_DELAY_MS = 500;

type Step = 'credentials' | 'code';

/** "dewi.lestari@arsas.example" -> "d•••••••••••@arsas.example" */
function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  return `${user.slice(0, 1)}${'•'.repeat(Math.max(user.length - 1, 3))}@${domain}`;
}

export const LoginScreen: React.FC = () => {
  const { login } = useArsas();
  const [step, setStep] = useState<Step>('credentials');
  const [account, setAccount] = useState<PendingSignIn | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const codeRef = useRef<HTMLInputElement | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (step === 'code') codeRef.current?.focus();
  }, [step]);

  const afterDelay = (fn: () => Promise<void>) => {
    setBusy(true);
    timer.current = window.setTimeout(() => {
      void fn().finally(() => setBusy(false));
    }, CHECK_DELAY_MS);
  };

  const backToCredentials = (message = '') => {
    setStep('credentials');
    setAccount(null);
    setPassword('');
    setCode('');
    setNotice('');
    setError(message);
  };

  const submitCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    afterDelay(async () => {
      const found = await signInWithPassword(email, password);
      if (!found) {
        setError('The email or password is incorrect.');
        return;
      }
      setAccount(found);
      setCode('');
      setAttempts(0);
      setStep('code');
    });
  };

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;
    setError('');
    setNotice('');
    if (code.length !== 6) {
      setError('Enter the 6-digit code.');
      return;
    }
    afterDelay(async () => {
      const profile = await verifySignInCode(account, code);
      if (profile) {
        login(profile);
        return;
      }
      const used = attempts + 1;
      setAttempts(used);
      setCode('');
      if (used >= MAX_CODE_ATTEMPTS) {
        backToCredentials('Too many incorrect codes. Please sign in again.');
        return;
      }
      const left = MAX_CODE_ATTEMPTS - used;
      setError(`That code is not correct. ${left} ${left === 1 ? 'attempt' : 'attempts'} left.`);
      codeRef.current?.focus();
    });
  };

  const resendCode = () => {
    if (account) void resendSignInCode(account);
    setError('');
    setNotice('A new code has been sent.');
    setCode('');
    codeRef.current?.focus();
  };

  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-100 px-4 py-10">
      {/* Large decorative emblem behind the form: fades from 25% to 6% once (see index.css). */}
      <img
        src={EMBLEM_URL}
        alt=""
        aria-hidden="true"
        className="login-emblem pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[min(90vh,90vw)] w-[min(90vh,90vw)] -translate-x-1/2 -translate-y-1/2 select-none"
      />
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <img src={EMBLEM_URL} alt="" className="h-14 w-14" />
          <h1 className="mt-3 text-xl font-semibold text-slate-900">ARSAS</h1>
          <p className="text-sm text-slate-600">Road Surveillance Audit System</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          {step === 'credentials' ? (
            <form onSubmit={submitCredentials} noValidate className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">Sign in</h2>

              <Field label="Email">
                {(id) => (
                  <input
                    id={id}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                    autoFocus
                    className={inputClass}
                  />
                )}
              </Field>

              <Field label="Password">
                {(id) => (
                  <div className="relative">
                    <input
                      id={id}
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-slate-800"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                )}
              </Field>

              {error && (
                <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
                  {error}
                </p>
              )}

              <Button type="submit" variant="primary" className="w-full" disabled={busy}>
                {busy ? 'Checking…' : 'Continue'}
              </Button>
            </form>
          ) : (
            <form onSubmit={submitCode} noValidate className="space-y-4">
              <button
                type="button"
                onClick={() => backToCredentials()}
                className="-ml-1 inline-flex items-center gap-1 rounded px-1 text-sm text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="h-4 w-4" />
                Use a different account
              </button>

              <div>
                <h2 className="text-lg font-semibold text-slate-900">Enter verification code</h2>
                <p className="mt-1 text-sm text-slate-600">
                  We sent a 6-digit code to{' '}
                  <span className="font-medium text-slate-800">{account && maskEmail(account.email)}</span>.
                </p>
              </div>

              <Field label="Verification code">
                {(id) => (
                  <input
                    id={id}
                    ref={codeRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className={`${inputClass} text-center text-lg tracking-[0.5em] tabular-nums`}
                    aria-invalid={Boolean(error)}
                  />
                )}
              </Field>

              {error && (
                <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  {notice}
                </p>
              )}

              <Button type="submit" variant="primary" className="w-full" disabled={busy}>
                {busy ? 'Verifying…' : 'Verify and sign in'}
              </Button>

              <p className="text-center text-sm text-slate-600">
                Didn’t get a code?{' '}
                <button type="button" onClick={resendCode} className="font-medium text-navy-700 hover:underline">
                  Send a new code
                </button>
              </p>
            </form>
          )}
        </div>

        <div className="mt-4 flex justify-center">
          <span className="rounded border border-slate-300 bg-white/80 px-2 py-0.5 text-xs font-medium text-slate-600">
            Prototype - demo data
          </span>
        </div>
      </div>
    </div>
  );
};
