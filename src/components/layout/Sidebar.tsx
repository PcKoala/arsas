import React from 'react';
import {
  Car,
  LayoutDashboard,
  ListChecks,
  Lock,
  MapPinned,
  Settings,
  Video,
  X,
} from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { NavView } from '../../types/arsas';
import { SimulatedLabel } from '../ui';
import { cameraStatusToUi } from '../../data/mappings';

interface SidebarProps {
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  view: NavView;
  label: string;
  icon: React.ReactNode;
  count?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpenMobile, onCloseMobile }) => {
  const { activeView, setActiveView, currentUser, cameras, trafficEvents } = useArsas();

  const canSeeSettings = currentUser.role === 'Admin' || currentUser.role === 'Operator';
  const onlineCount = cameras.filter((c) => cameraStatusToUi(c.cameraStatus) === 'online').length;
  const maintCount = cameras.filter((c) => cameraStatusToUi(c.cameraStatus) === 'maintenance').length;
  const offlineCount = cameras.filter((c) => cameraStatusToUi(c.cameraStatus) === 'offline').length;

  const items: NavItem[] = [
    { view: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-5 w-5" /> },
    { view: 'cams', label: 'Cameras', icon: <Video className="h-5 w-5" />, count: cameras.length },
    { view: 'map', label: 'Map', icon: <MapPinned className="h-5 w-5" /> },
    {
      view: 'events',
      label: 'Events',
      icon: <ListChecks className="h-5 w-5" />,
      count: trafficEvents.length,
    },
    { view: 'vehicles', label: 'Vehicles', icon: <Car className="h-5 w-5" /> },
  ];
  if (canSeeSettings) {
    items.push({ view: 'settings', label: 'Settings', icon: <Settings className="h-5 w-5" /> });
  }

  const navigate = (view: NavView) => {
    setActiveView(view);
    onCloseMobile();
  };

  const content = (
    <aside className="flex h-full w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white">
      <div className="overflow-y-auto p-3">
        <div className="mb-2 flex items-center justify-between px-2 lg:hidden">
          <span className="text-sm font-semibold text-slate-700">Menu</span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Main menu" className="space-y-1">
          {items.map((item) => {
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => navigate(item.view)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-navy-50 text-navy-700'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className={isActive ? 'text-navy-700' : 'text-slate-500'}>{item.icon}</span>
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-200 p-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Camera status
          </div>
          <ul className="mt-2 space-y-1.5 text-sm">
            <li className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full bg-green-600" aria-hidden /> Online
              </span>
              <span className="font-medium text-slate-900">{onlineCount}</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden /> Maintenance
              </span>
              <span className="font-medium text-slate-900">{maintCount}</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full bg-red-600" aria-hidden /> Offline
              </span>
              <span className="font-medium text-slate-900">{offlineCount}</span>
            </li>
          </ul>
        </div>

        {currentUser.role === 'Viewer' && (
          <div className="flex items-center gap-2 rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-700">
            <Lock className="h-4 w-4 shrink-0 text-slate-500" />
            View only — changes are disabled
          </div>
        )}

        <SimulatedLabel className="md:hidden" />
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden h-full lg:block">{content}</div>
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/30" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
