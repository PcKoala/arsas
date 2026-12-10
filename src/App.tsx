import React, { Suspense, lazy, useState } from 'react';
import { LoginScreen } from './components/auth/LoginScreen';
import { EvidencePreviewModal } from './components/common/EvidencePreviewModal';
import { FullscreenCamModal } from './components/common/FullscreenCamModal';
import { ToastContainer } from './components/common/ToastContainer';
import { IntroOverlay } from './components/layout/IntroOverlay';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { CamerasPage } from './components/pages/CamerasPage';
import { EventsPage } from './components/pages/EventsPage';
import { OverviewPage } from './components/pages/OverviewPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { VehiclesPage } from './components/pages/VehiclesPage';
import { CameraDetailsPanel } from './components/panels/CameraDetailsPanel';
import { FiltersPanel } from './components/panels/FiltersPanel';
import { ArsasProvider, useArsas } from './context/ArsasContext';

// The map library is large, so the Map page is loaded only when it is opened.
const MapPage = lazy(() => import('./components/pages/MapPage'));

const ArsasWorkspace: React.FC = () => {
  const { isAuthenticated, activeView, currentUser } = useArsas();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  if (!isAuthenticated) {
    return (
      <>
        <LoginScreen />
        <ToastContainer />
      </>
    );
  }

  const renderPage = () => {
    switch (activeView) {
      case 'cams':
        return <CamerasPage />;
      case 'map':
        return (
          <Suspense fallback={<p className="p-6 text-sm text-slate-600">Loading map…</p>}>
            <MapPage />
          </Suspense>
        );
      case 'events':
        return <EventsPage />;
      case 'vehicles':
        return <VehiclesPage />;
      case 'settings':
        // Settings is for Admin and Operator only; the page itself limits Operator tabs.
        return currentUser.role === 'Viewer' ? <OverviewPage /> : <SettingsPage />;
      case 'overview':
      default:
        return <OverviewPage />;
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50 text-slate-900">
      <Topbar onToggleSidebar={() => setIsMobileSidebarOpen((prev) => !prev)} />
      <div className="flex min-h-0 flex-1">
        <Sidebar
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />
        <main className="min-w-0 flex-1 overflow-y-auto">{renderPage()}</main>
      </div>

      {/* Panels that open on demand */}
      <FiltersPanel />
      <CameraDetailsPanel />
      <FullscreenCamModal />
      <EvidencePreviewModal />
      <ToastContainer />

      {/* Short emblem intro, shown only right after signing in */}
      <IntroOverlay />
    </div>
  );
};

export function App() {
  return (
    <ArsasProvider>
      <ArsasWorkspace />
    </ArsasProvider>
  );
}

export default App;
