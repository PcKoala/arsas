import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronRight,
  Database,
  Lock,
  Map,
  ScanLine,
  ScrollText,
  Settings,
  Wrench,
  X,
} from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { NavView } from '../../types/arsas';

interface SidebarProps {
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpenMobile, onCloseMobile }) => {
  const {
    activeView,
    setActiveView,
    currentUser,
    cameras,
    filteredCameras,
    filteredEvents,
    filteredDetections,
  } = useArsas();

  const [eventsExpanded, setEventsExpanded] = useState(true);

  const isAdmin = currentUser.role === 'Admin';
  const isOperatorOrAdmin = currentUser.role === 'Admin' || currentUser.role === 'Operator';

  const onlineCount = cameras.filter((c) => c.status === 'online').length;
  const maintCount = cameras.filter((c) => c.status === 'maintenance').length;
  const offlineCount = cameras.filter((c) => c.status === 'offline').length;

  const navigate = (view: NavView) => {
    setActiveView(view);
    onCloseMobile();
  };

  const navBtnClass = (view: NavView) =>
    `flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition ${
      activeView === view
        ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-300 shadow-[inset_0_0_12px_rgba(6,182,212,0.1)]'
        : 'border border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white'
    }`;

  const sidebarContent = (
    <aside className="flex h-full w-56 shrink-0 flex-col justify-between border-r border-slate-800 bg-slate-900/90 p-3">
      <div className="space-y-1.5 overflow-y-auto">
        <div className="mb-2 flex items-center justify-between px-1 lg:hidden">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded p-1 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <button type="button" onClick={() => navigate('cams')} className={navBtnClass('cams')}>
          <span className="flex items-center gap-2.5">
            <Camera className="h-4 w-4 text-cyan-400" />
            <span>Cams</span>
          </span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
            {filteredCameras.length}
          </span>
        </button>

        <button type="button" onClick={() => navigate('map')} className={navBtnClass('map')}>
          <span className="flex items-center gap-2.5">
            <Map className="h-4 w-4 text-cyan-400" />
            <span>Map</span>
          </span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
            GIS
          </span>
        </button>

        {/* Events Collapsible Dropdown */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setEventsExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:bg-slate-800/40 hover:text-slate-200"
          >
            <span>Events</span>
            {eventsExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>

          {eventsExpanded && (
            <div className="mt-1 space-y-1 border-l border-slate-800 pl-2.5">
              <button type="button" onClick={() => navigate('log')} className={navBtnClass('log')}>
                <span className="flex items-center gap-2">
                  <ScrollText className="h-3.5 w-3.5 text-amber-400" />
                  <span>Log</span>
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                  {filteredEvents.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('anpr')}
                className={navBtnClass('anpr')}
              >
                <span className="flex items-center gap-2">
                  <ScanLine className="h-3.5 w-3.5 text-cyan-400" />
                  <span>ANPR</span>
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                  {filteredDetections.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('veh-db')}
                className={navBtnClass('veh-db')}
              >
                <span className="flex items-center gap-2">
                  <Database className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Veh DB</span>
                </span>
              </button>

              {isOperatorOrAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('sim-maint')}
                  className={navBtnClass('sim-maint')}
                >
                  <span className="flex items-center gap-2 text-left">
                    <Wrench className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span className="leading-tight">Simulation &amp; Maintenance</span>
                  </span>
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('master-config')}
                  className={navBtnClass('master-config')}
                >
                  <span className="flex items-center gap-2">
                    <Settings className="h-3.5 w-3.5 text-cyan-400" />
                    <span>Master Config</span>
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Fleet Health & Role Mode Card */}
      <div className="space-y-2.5 border-t border-slate-800 pt-3">
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Camera Fleet Status
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center font-mono text-[10px]">
            <div className="rounded bg-emerald-500/10 py-1 text-emerald-300">
              <div className="text-xs font-bold">{onlineCount}</div>
              <div>ON</div>
            </div>
            <div className="rounded bg-amber-500/10 py-1 text-amber-300">
              <div className="text-xs font-bold">{maintCount}</div>
              <div>MNT</div>
            </div>
            <div className="rounded bg-red-500/10 py-1 text-red-300">
              <div className="text-xs font-bold">{offlineCount}</div>
              <div>OFF</div>
            </div>
          </div>
        </div>

        {currentUser.role === 'Viewer' && (
          <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/50 px-2.5 py-2 text-[11px] text-slate-300">
            <Lock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>Read-Only Audit Mode</span>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden h-full lg:block">{sidebarContent}</div>

      {/* Mobile Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
