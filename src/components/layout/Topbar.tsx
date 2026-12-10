import React from 'react';
import { LogOut, Menu, ShieldCheck } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { UserRole } from '../../types/arsas';
import { SimulatedLabel } from '../ui';

interface TopbarProps {
  onToggleSidebar: () => void;
}

const ROLES: UserRole[] = ['Admin', 'Operator', 'Viewer'];

export const Topbar: React.FC<TopbarProps> = ({ onToggleSidebar }) => {
  const { currentUser, switchRole, logout, activeSession, openSettings } = useArsas();
  const canManageSim = currentUser.role === 'Admin' || currentUser.role === 'Operator';

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 lg:px-6">
      {/* Left: menu toggle (mobile) + app name */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-md border border-slate-300 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-navy-700 text-white">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="text-base font-semibold text-slate-900">ARSAS</div>
          <div className="hidden truncate text-xs text-slate-600 sm:block">
            Road Surveillance Audit System
          </div>
        </div>
        <SimulatedLabel className="ml-1 hidden md:inline-flex" />
      </div>

      {/* Right: simulation status, demo role switcher, user, sign out */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!canManageSim}
          onClick={() => openSettings('simulation')}
          title={canManageSim ? 'Open simulation settings' : 'Simulation status'}
          className="hidden items-center gap-2 rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 enabled:hover:bg-slate-50 disabled:cursor-default xl:inline-flex"
        >
          <span
            className={`h-2 w-2 rounded-full ${activeSession ? 'bg-green-600' : 'bg-slate-400'}`}
            aria-hidden
          />
          {activeSession ? 'Simulation running' : 'Simulation stopped'}
        </button>

        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span className="hidden sm:inline">Demo role</span>
          <select
            value={currentUser.role}
            onChange={(e) => switchRole(e.target.value as UserRole)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 focus:border-navy-600 focus:outline-none"
            aria-label="Demo: switch role"
          >
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </label>

        <div className="hidden border-l border-slate-200 pl-3 text-right leading-tight lg:block">
          <div className="text-sm font-medium text-slate-900">{currentUser.name}</div>
          <div className="text-xs text-slate-600">
            {currentUser.role} · {currentUser.badgeId}
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
};
