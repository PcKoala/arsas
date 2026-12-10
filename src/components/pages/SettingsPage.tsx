import React from 'react';
import { useArsas } from '../../context/ArsasContext';
import { SettingsTab } from '../../types/arsas';
import {
  CamerasTab,
  EventTypesTab,
  LocationsTab,
  VehiclesTab,
  VehicleTypesTab,
} from '../settings/MasterDataTabs';
import { MaintenanceTab, SimulationTab } from '../settings/OperationsTabs';
import { PageHeader, Tabs } from '../ui';

const ALL_TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'locations', label: 'Locations' },
  { id: 'cameras', label: 'Cameras' },
  { id: 'vehicle-types', label: 'Vehicle Types' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'event-types', label: 'Event Types' },
  { id: 'simulation', label: 'Simulation' },
  { id: 'maintenance', label: 'Maintenance' },
];

/** Admin sees every tab; Operator sees Simulation and Maintenance only. */
export const SettingsPage: React.FC = () => {
  const { currentUser, settingsTab, setSettingsTab, canAccessSettingsTab } = useArsas();
  const tabs = ALL_TABS.filter((t) => canAccessSettingsTab(t.id));
  const active = canAccessSettingsTab(settingsTab) ? settingsTab : tabs[0]?.id;

  const renderTab = () => {
    switch (active) {
      case 'locations':
        return <LocationsTab />;
      case 'cameras':
        return <CamerasTab />;
      case 'vehicle-types':
        return <VehicleTypesTab />;
      case 'vehicles':
        return <VehiclesTab />;
      case 'event-types':
        return <EventTypesTab />;
      case 'simulation':
        return <SimulationTab />;
      case 'maintenance':
        return <MaintenanceTab />;
      default:
        return null;
    }
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description={
          currentUser.role === 'Admin'
            ? 'Manage locations, cameras, vehicles, event types, simulation and maintenance. Changes apply immediately.'
            : 'Run simulations and record camera maintenance.'
        }
      />
      {active && <Tabs tabs={tabs} active={active} onChange={setSettingsTab} />}
      {/* key resets the tab's form when switching tabs */}
      <div key={active} className="p-6">
        {renderTab()}
      </div>
    </div>
  );
};
