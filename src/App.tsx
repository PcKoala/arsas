import React, { useState } from 'react';
import { LoginScreen } from './components/auth/LoginScreen';
import { EvidencePreviewModal } from './components/common/EvidencePreviewModal';
import { FullscreenCamModal } from './components/common/FullscreenCamModal';
import { ToastContainer } from './components/common/ToastContainer';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { CamerasPage } from './components/pages/CamerasPage';
import { EventsPage } from './components/pages/EventsPage';
import { MapPage } from './components/pages/MapPage';
import { OverviewPage } from './components/pages/OverviewPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { VehiclesPage } from './components/pages/VehiclesPage';
import { CameraDetailsPanel } from './components/panels/CameraDetailsPanel';
import { FiltersPanel } from './components/panels/FiltersPanel';
import { ArsasProvider, useArsas } from './context/ArsasContext';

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
        return <MapPage />;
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
