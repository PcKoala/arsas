import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { MIN_PASSWORD_LENGTH, signIn, signUp } from '../../auth/auth';
import { Button, Field, inputClass } from '../ui';
import { AuthLayout } from './StatusScreens';

const PasswordInput: React.FC<{
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
}> = ({ id, value, onChange, autoComplete }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className={`${inputClass} pr-10`}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Hide password' : 'Show password'}
        aria-pressed={show}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-slate-800"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
};

const Alert: React.FC<{ kind: 'error' | 'notice'; children: React.ReactNode }> = ({ kind, children }) =>
  kind === 'error' ? (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
      {children}
    </p>
  ) : (
    <p role="status" className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
      {children}
    </p>
  );

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/**
 * Sign in and create an account (Supabase Auth, email + password).
 * After signing in, src/auth/AuthGate.tsx takes over: it loads the profile and decides
 * between the app and the "waiting for access" screen.
 */
export const LoginScreen: React.FC<{ notice?: string }> = ({ notice: initialNotice = '' }) => {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(initialNotice);
  const [busy, setBusy] = useState(false);

  const switchMode = (next: 'sign-in' | 'sign-up') => {
    setMode(next);
    setPassword('');
    setError('');
    setNotice('');
  };

  const submitSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      await signIn(email, password);
      // Stay busy: the gate replaces this screen once the profile is loaded.
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
      setBusy(false);
    }
  };

  const submitSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!name.trim()) return setError('Enter your full name.');
    if (!isEmail(email)) return setError('Enter a valid email address.');
    if (password.length < MIN_PASSWORD_LENGTH) {
      return setError(`Use a password of at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    setBusy(true);
    try {
      const { signedIn } = await signUp(name, email, password);
      if (!signedIn) {
        setMode('sign-in');
        setPassword('');
        setNotice(
          `If ${email.trim()} can be registered, we sent a confirmation link to it. ` +
            'Open the link, then sign in here.',
        );
      }
      // When signed in straight away, the gate shows the "waiting for access" screen.
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  };

  const emailField = (
    <Field label="Email">
      {(id) => (
        <input
          id={id}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete={mode === 'sign-in' ? 'username' : 'email'}
          autoFocus={mode === 'sign-in'}
          className={inputClass}
        />
      )}
    </Field>
  );

  return (
    <AuthLayout
      footer={
        <div className="mt-4 flex justify-center">
          <span className="rounded border border-slate-300 bg-white/80 px-2 py-0.5 text-xs font-medium text-slate-600">
            Prototype - simulated data
          </span>
        </div>
      }
    >
      {mode === 'sign-in' ? (
        <form onSubmit={submitSignIn} noValidate className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Sign in</h2>
          {emailField}
          <Field label="Password">
            {(id) => (
              <PasswordInput id={id} value={password} onChange={setPassword} autoComplete="current-password" />
            )}
          </Field>

          {error && <Alert kind="error">{error}</Alert>}
          {notice && <Alert kind="notice">{notice}</Alert>}

          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>

          <p className="text-center text-sm text-slate-600">
            New to ARSAS?{' '}
            <button
              type="button"
              onClick={() => switchMode('sign-up')}
              className="font-medium text-navy-700 hover:underline"
            >
              Create an account
            </button>
          </p>
        </form>
      ) : (
        <form onSubmit={submitSignUp} noValidate className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Create an account</h2>
            <p className="mt-1 text-sm text-slate-600">
              An administrator gives new accounts access before they can see any data.
            </p>
          </div>
          <Field label="Full name">
            {(id) => (
              <input
                id={id}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                autoFocus
                maxLength={100}
                className={inputClass}
              />
            )}
          </Field>
          {emailField}
          <Field label="Password" hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
            {(id) => <PasswordInput id={id} value={password} onChange={setPassword} autoComplete="new-password" />}
          </Field>

          {error && <Alert kind="error">{error}</Alert>}

          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </Button>

          <p className="text-center text-sm text-slate-600">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => switchMode('sign-in')}
              className="font-medium text-navy-700 hover:underline"
            >
              Sign in
            </button>
          </p>
        </form>
      )}
    </AuthLayout>
  );
};
