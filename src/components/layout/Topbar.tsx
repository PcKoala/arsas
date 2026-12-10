import React from 'react';
import { Activity, LogOut, Menu, Radar, ShieldCheck } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { UserRole } from '../../types/arsas';

interface TopbarProps {
  onToggleSidebar: () => void;
}

const ROLES: UserRole[] = ['Admin', 'Operator', 'Viewer'];

export const Topbar: React.FC<TopbarProps> = ({ onToggleSidebar }) => {
  const { currentUser, switchRole, logout, activeSession, setActiveView } = useArsas();

  const canManageSim = currentUser.role === 'Admin' || currentUser.role === 'Operator';

  return (
    <header className="flex h-13 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900/95 px-3 backdrop-blur-md lg:px-4">
      {/* Left: Brand & Mobile Sidebar Toggle */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-md border border-slate-800 bg-slate-950/70 p-1.5 text-slate-400 hover:border-slate-700 hover:text-slate-100 lg:hidden"
          aria-label="Toggle navigation sidebar"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/15">
            <Radar className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-wider text-white">ARSAS</span>
              <span className="hidden rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300 sm:inline">
                COMMAND VMS
              </span>
            </div>
            <p className="hidden text-[10px] text-slate-400 md:block">
              Advanced Road Surveillance Audit System
            </p>
          </div>
        </div>
      </div>

      {/* Center: Active Simulation Session Indicator */}
      <button
        type="button"
        disabled={!canManageSim}
        onClick={() => canManageSim && setActiveView('sim-maint')}
        title={
          canManageSim
            ? 'Open Simulation & Maintenance control'
            : 'Simulation status (Read-Only)'
        }
        className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-xs transition sm:inline-flex ${
          activeSession
            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400/60'
            : 'border-slate-700 bg-slate-800/70 text-slate-400'
        } ${canManageSim ? 'cursor-pointer' : 'cursor-default'}`}
      >
        <Activity
          className={`h-3.5 w-3.5 ${
            activeSession ? 'text-emerald-400 animate-pulse' : 'text-slate-500'
          }`}
        />
        <span className="font-mono text-[11px] font-semibold">
          {activeSession ? `SIM ACTIVE: ${activeSession.sessionName}` : 'SIMULATION STOPPED'}
        </span>
      </button>

      {/* Right: Quick Role Switcher + User Profile + Logout */}
      <div className="flex items-center gap-2.5">
        <div
          className="flex items-center rounded-lg border border-slate-800 bg-slate-950 p-0.5"
          title="Quick Role Switcher (Demo RBAC)"
        >
          {ROLES.map((role) => {
            const active = currentUser.role === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => switchRole(role)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  active
                    ? role === 'Admin'
                      ? 'bg-cyan-500 text-slate-950'
                      : role === 'Operator'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-200 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {role}
              </button>
            );
          })}
        </div>

        <div className="hidden items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 xl:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
          <div className="leading-none">
            <div className="text-[11px] font-semibold text-slate-200">{currentUser.name}</div>
            <div className="mt-0.5 font-mono text-[9px] text-slate-400">
              {currentUser.badgeId} • {currentUser.role}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          title="Return to Login Screen"
          className="rounded-md border border-slate-800 bg-slate-950/70 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-300"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
