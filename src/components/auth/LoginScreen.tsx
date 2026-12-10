import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { ROLE_DESCRIPTIONS, ROLE_PROFILES } from '../../data/mockData';
import { UserRole } from '../../types/arsas';
import { Button, Field, SimulatedLabel, inputClass } from '../ui';

const ROLES: UserRole[] = ['Admin', 'Operator', 'Viewer'];

export const LoginScreen: React.FC = () => {
  const { login } = useArsas();
  const [role, setRole] = useState<UserRole>('Admin');
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(role, name);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-navy-700 text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-xl font-semibold text-slate-900">ARSAS</h1>
          <p className="text-sm text-slate-600">Road Surveillance Audit System</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-slate-900">Sign in</h2>

          <Field label="Name">
            {(id) => (
              <input
                id={id}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={ROLE_PROFILES[role].name}
                autoComplete="name"
                className={inputClass}
              />
            )}
          </Field>

          <Field label="Passcode">
            {(id) => (
              <input
                id={id}
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                autoComplete="current-password"
                className={inputClass}
              />
            )}
          </Field>

          <Button type="submit" variant="primary" className="w-full">
            Sign in
          </Button>

          <div className="border-t border-slate-200 pt-4">
            <div className="flex items-center gap-2">
              <label htmlFor="demo-role" className="text-sm text-slate-600">
                <span className="mr-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">
                  Demo
                </span>
                Role
              </label>
              <select
                id="demo-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-800 focus:border-navy-600 focus:outline-none"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <p className="mt-1.5 text-sm text-slate-500">{ROLE_DESCRIPTIONS[role]}</p>
          </div>
        </form>

        <div className="mt-4 flex justify-center">
          <SimulatedLabel />
        </div>
        <p className="mt-2 text-center text-xs text-slate-500">
          Demonstration system. The name and passcode are not checked.
        </p>
      </div>
    </div>
  );
};
