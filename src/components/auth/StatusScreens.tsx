import React from 'react';
import { AlertTriangle, Clock, Loader2, Settings2 } from 'lucide-react';
import { Button } from '../ui';

const EMBLEM_URL = `${import.meta.env.BASE_URL}arsas-emblem.svg`;

/** Emblem, product name and a white card: the frame of every screen shown before the app. */
export const AuthLayout: React.FC<{ children: React.ReactNode; footer?: React.ReactNode }> = ({
  children,
  footer,
}) => (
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
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">{children}</div>
      {footer}
    </div>
  </div>
);

const MessageCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  role?: 'alert' | 'status';
}> = ({ icon, title, children, actions, role = 'status' }) => (
  <AuthLayout>
    <div role={role} className="space-y-3 text-center">
      <div className="flex justify-center">{icon}</div>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {children && <div className="text-sm text-slate-600">{children}</div>}
    </div>
    {actions && <div className="mt-5 flex flex-col gap-2">{actions}</div>}
  </AuthLayout>
);

export const LoadingScreen: React.FC<{ message?: string }> = ({ message = 'Loading…' }) => (
  <MessageCard icon={<Loader2 className="h-6 w-6 animate-spin text-navy-700" aria-hidden="true" />} title={message} />
);

/** Shown when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing or wrong. */
export const SetupScreen: React.FC<{ problem: string }> = ({ problem }) => (
  <MessageCard
    role="alert"
    icon={<Settings2 className="h-6 w-6 text-amber-600" aria-hidden="true" />}
    title="The app is not connected to its database yet"
  >
    <p>{problem}</p>
    <p className="mt-3">
      Copy <code className="rounded bg-slate-100 px-1">.env.example</code> to{' '}
      <code className="rounded bg-slate-100 px-1">.env</code>, fill in the project URL and anon key from Supabase
      (Project Settings → API), then restart the app.
    </p>
  </MessageCard>
);

export const LoadErrorScreen: React.FC<{ message: string; onRetry: () => void; onSignOut: () => void }> = ({
  message,
  onRetry,
  onSignOut,
}) => (
  <MessageCard
    role="alert"
    icon={<AlertTriangle className="h-6 w-6 text-red-600" aria-hidden="true" />}
    title="Couldn't load the data"
    actions={
      <>
        <Button variant="primary" className="w-full" onClick={onRetry}>
          Try again
        </Button>
        <Button className="w-full" onClick={onSignOut}>
          Sign out
        </Button>
      </>
    }
  >
    <p>{message}</p>
  </MessageCard>
);

/** Signed in, but no role in profiles yet: no data is loaded. */
export const PendingAccessScreen: React.FC<{
  name: string;
  email: string;
  checking: boolean;
  onCheckAgain: () => void;
  onSignOut: () => void;
}> = ({ name, email, checking, onCheckAgain, onSignOut }) => (
  <MessageCard
    icon={<Clock className="h-6 w-6 text-navy-700" aria-hidden="true" />}
    title="Your account is waiting for access"
    actions={
      <>
        <Button variant="primary" className="w-full" onClick={onCheckAgain} disabled={checking}>
          {checking ? 'Checking…' : 'Check again'}
        </Button>
        <Button className="w-full" onClick={onSignOut}>
          Sign out
        </Button>
      </>
    }
  >
    <p>Contact your administrator.</p>
    {(name || email) && (
      <p className="mt-3 text-xs text-slate-500">
        Signed in as {name ? `${name} · ` : ''}
        {email}
      </p>
    )}
  </MessageCard>
);
