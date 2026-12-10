import React, { useState } from 'react';
import { Eye, Lock, Radar, Shield, UserCog } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { ROLE_PROFILES } from '../../data/mockData';
import { UserRole } from '../../types/arsas';

const ROLE_CARDS: Array<{
  role: UserRole;
  title: string;
  subtitle: string;
  permissions: string[];
  accent: string;
  icon: React.ReactNode;
}> = [
  {
    role: 'Admin',
    title: 'System Administrator',
    subtitle: ROLE_PROFILES.Admin.name,
    permissions: [
      'Full surveillance & audit dashboards',
      'Start/Stop simulation & maintenance',
      'Full Master Config CRUD access',
    ],
    accent: 'border-cyan-500/40 hover:border-cyan-400 bg-cyan-500/5',
    icon: <Shield className="h-5 w-5 text-cyan-400" />,
  },
  {
    role: 'Operator',
    title: 'Traffic Operations',
    subtitle: ROLE_PROFILES.Operator.name,
    permissions: [
      'Live feeds, maps, logs & ANPR alerts',
      'Start/Stop simulation sessions',
      'Log camera maintenance & statuses',
    ],
    accent: 'border-emerald-500/40 hover:border-emerald-400 bg-emerald-500/5',
    icon: <UserCog className="h-5 w-5 text-emerald-400" />,
  },
  {
    role: 'Viewer',
    title: 'Audit Viewer (Read-Only)',
    subtitle: ROLE_PROFILES.Viewer.name,
    permissions: [
      'View Cams, Map, Logs, ANPR & Veh DB',
      'Use Filters, Focus Cam & Seek timeline',
      'Edit & simulation controls disabled',
    ],
    accent: 'border-slate-600/60 hover:border-slate-400 bg-slate-800/40',
    icon: <Eye className="h-5 w-5 text-slate-300" />,
  },
];

export const LoginScreen: React.FC = () => {
  const { login } = useArsas();
  const [selectedRole, setSelectedRole] = useState<UserRole>('Admin');
  const [operatorName, setOperatorName] = useState('');
  const [passcode, setPasscode] = useState('••••••••••••');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(selectedRole, operatorName);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 p-4 text-slate-100">
      {/* Subtle Command Center Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.12) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative z-10 w-full max-w-4xl rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl backdrop-blur-md md:p-8">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/15 shadow-[0_0_24px_rgba(6,182,212,0.2)]">
              <Radar className="h-6 w-6 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">ARSAS</h1>
                <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  VMS v4.2
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Advanced Road Surveillance Audit System — Command Center Access
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Simulated Telemetry Ready
          </div>
        </div>

        {/* Role Selector Cards */}
        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            1. Select Clearance Profile
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {ROLE_CARDS.map((card) => {
              const isSelected = selectedRole === card.role;
              return (
                <button
                  key={card.role}
                  type="button"
                  onClick={() => setSelectedRole(card.role)}
                  className={`flex flex-col rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-500/10 ring-1 ring-cyan-400/50'
                      : `${card.accent}`
                  }`}
                >
                  <div className="flex items-center justify-between">
                    {card.icon}
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        isSelected
                          ? 'bg-cyan-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {card.role}
                    </span>
                  </div>
                  <div className="mt-3 text-sm font-semibold text-slate-100">{card.title}</div>
                  <div className="text-[11px] text-slate-400">{card.subtitle}</div>
                  <ul className="mt-3 space-y-1 text-[11px] text-slate-300">
                    {card.permissions.map((perm) => (
                      <li key={perm} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-400" />
                        <span>{perm}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
        </div>

        {/* Credentials & Launch */}
        <form
          onSubmit={handleSubmit}
          className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-800 pt-6 md:grid-cols-3 md:items-end"
        >
          <div>
            <label className="block text-[11px] font-medium text-slate-400">
              Operator Display Name (Optional)
            </label>
            <input
              type="text"
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              placeholder={ROLE_PROFILES[selectedRole].name}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400">
              Command Token (Demo Mode)
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-500" />
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pr-3 pl-8 text-xs text-slate-300 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="flex h-[34px] items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-cyan-400"
          >
            Enter Command Center as {selectedRole}
          </button>
        </form>
      </div>
    </div>
  );
};
