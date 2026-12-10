import React, { useState } from 'react';
import { LoginScreen } from './components/auth/LoginScreen';
import { EvidencePreviewModal } from './components/common/EvidencePreviewModal';
import { FullscreenCamModal } from './components/common/FullscreenCamModal';
import { ToastContainer } from './components/common/ToastContainer';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { RightPanel } from './components/right-panel/RightPanel';
import { AnprFeedView } from './components/views/AnprFeedView';
import { CameraGridView } from './components/views/CameraGridView';
import { EventLogView } from './components/views/EventLogView';
import { InteractiveMapView } from './components/views/InteractiveMapView';
import { MasterConfigView } from './components/views/MasterConfigView';
import { SimulationMaintenanceView } from './components/views/SimulationMaintenanceView';
import { VehicleDbView } from './components/views/VehicleDbView';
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

  const renderCenterView = () => {
    switch (activeView) {
      case 'cams':
        return <CameraGridView />;
      case 'map':
        return <InteractiveMapView />;
      case 'log':
        return <EventLogView />;
      case 'anpr':
        return <AnprFeedView />;
      case 'veh-db':
        return <VehicleDbView />;
      case 'sim-maint':
        if (currentUser.role === 'Admin' || currentUser.role === 'Operator') {
          return <SimulationMaintenanceView />;
        }
        return <CameraGridView />;
      case 'master-config':
        if (currentUser.role === 'Admin') {
          return <MasterConfigView />;
        }
        return <CameraGridView />;
      default:
        return <CameraGridView />;
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <Topbar onToggleSidebar={() => setIsMobileSidebarOpen((prev) => !prev)} />

      {/* 3-Column Dashboard Workspace */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        {/* Left Column: Navigation Sidebar */}
        <Sidebar
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        {/* Center Column: Dynamic Main Viewport */}
        <main className="min-h-[420px] min-w-0 flex-1 overflow-hidden bg-slate-950/90 lg:min-h-0">
          {renderCenterView()}
        </main>

        {/* Right Column: Filters, Focus Cam, Seek */}
        <RightPanel />
      </div>

      {/* Global Modals & Toast Notifications */}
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
