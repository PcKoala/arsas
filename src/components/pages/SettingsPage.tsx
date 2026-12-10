import React from 'react';
import { useArsas } from '../../context/ArsasContext';
import { MasterConfigView } from '../views/MasterConfigView';
import { SimulationMaintenanceView } from '../views/SimulationMaintenanceView';

// Temporary: old views inside the new shell; replaced in the Settings step.
export const SettingsPage: React.FC = () => {
  const { settingsTab } = useArsas();
  return settingsTab === 'simulation' || settingsTab === 'maintenance' ? (
    <SimulationMaintenanceView />
  ) : (
    <MasterConfigView />
  );
};
