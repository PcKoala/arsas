import React, { useState } from 'react';
import { Edit2, Plus, Settings, Trash2, X } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { CameraStatus, EventSeverity } from '../../types/arsas';
import { getSeverityStyles, getStatusStyles } from '../../utils/formatters';

type ConfigTab = 'locations' | 'cameras' | 'vehicle-types' | 'vehicles' | 'event-types';

const TABS: Array<{ id: ConfigTab; label: string }> = [
  { id: 'locations', label: 'Camera Locations' },
  { id: 'cameras', label: 'Cameras & Speed Limits' },
  { id: 'vehicle-types', label: 'Vehicle Types' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'event-types', label: 'Event Types' },
];

export const MasterConfigView: React.FC = () => {
  const {
    cameraLocations,
    addLocation,
    updateLocation,
    deleteLocation,
    cameras,
    addCamera,
    updateCamera,
    deleteCamera,
    vehicleTypes,
    addVehicleType,
    updateVehicleType,
    deleteVehicleType,
    vehicles,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    eventTypes,
    addEventType,
    updateEventType,
    deleteEventType,
  } = useArsas();

  const [activeTab, setActiveTab] = useState<ConfigTab>('cameras');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Location Form
  const [locName, setLocName] = useState('');
  const [locDesc, setLocDesc] = useState('');
  const [locLat, setLocLat] = useState('37.7810');
  const [locLng, setLocLng] = useState('-122.4110');

  // Camera Form
  const [camName, setCamName] = useState('');
  const [camLocId, setCamLocId] = useState(cameraLocations[0]?.id ?? 'LOC-01');
  const [camStatus, setCamStatus] = useState<CameraStatus>('online');
  const [camSpeed, setCamSpeed] = useState('80');
  const [camInstallDate, setCamInstallDate] = useState('2026-12-10');

  // Vehicle Type Form
  const [vtName, setVtName] = useState('');
  const [vtDesc, setVtDesc] = useState('');

  // Vehicle Form
  const [vehPlate, setVehPlate] = useState('');
  const [vehTypeId, setVehTypeId] = useState(vehicleTypes[0]?.id ?? 'VT-01');
  const [vehBrand, setVehBrand] = useState('');
  const [vehModel, setVehModel] = useState('');
  const [vehColor, setVehColor] = useState('');
  const [vehNotes, setVehNotes] = useState('');

  // Event Type Form
  const [etName, setEtName] = useState('');
  const [etDesc, setEtDesc] = useState('');
  const [etSeverity, setEtSeverity] = useState<EventSeverity>('medium');

  const resetForms = () => {
    setEditingId(null);
    setLocName('');
    setLocDesc('');
    setLocLat('37.7810');
    setLocLng('-122.4110');

    setCamName('');
    setCamLocId(cameraLocations[0]?.id ?? 'LOC-01');
    setCamStatus('online');
    setCamSpeed('80');
    setCamInstallDate('2026-12-10');

    setVtName('');
    setVtDesc('');

    setVehPlate('');
    setVehTypeId(vehicleTypes[0]?.id ?? 'VT-01');
    setVehBrand('');
    setVehModel('');
    setVehColor('');
    setVehNotes('');

    setEtName('');
    setEtDesc('');
    setEtSeverity('medium');
  };

  const switchTab = (tab: ConfigTab) => {
    setActiveTab(tab);
    resetForms();
  };

  const handleSaveLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locName.trim()) return;
    const payload = {
      locationName: locName.trim(),
      description: locDesc.trim() || 'Monitored roadway corridor',
      latitude: Number(locLat) || 37.78,
      longitude: Number(locLng) || -122.41,
    };
    if (editingId) {
      updateLocation({ id: editingId, ...payload });
    } else {
      addLocation(payload);
    }
    resetForms();
  };

  const handleSaveCamera = (e: React.FormEvent) => {
    e.preventDefault();
    if (!camName.trim()) return;
    const payload = {
      cameraName: camName.trim(),
      locationId: camLocId,
      status: camStatus,
      speedLimitKmh: Math.max(10, Number(camSpeed) || 60),
      installationDate: camInstallDate,
    };
    if (editingId) {
      updateCamera({ id: editingId, ...payload });
    } else {
      addCamera(payload);
    }
    resetForms();
  };

  const handleSaveVehicleType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vtName.trim()) return;
    const payload = {
      typeName: vtName.trim(),
      description: vtDesc.trim() || 'Roadway vehicle classification',
    };
    if (editingId) {
      updateVehicleType({ id: editingId, ...payload });
    } else {
      addVehicleType(payload);
    }
    resetForms();
  };

  const handleSaveVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehPlate.trim() || !vehBrand.trim()) return;
    const payload = {
      simulatedIdentifier: vehPlate.trim().toUpperCase(),
      vehicleTypeId: vehTypeId,
      brand: vehBrand.trim(),
      model: vehModel.trim() || 'Standard',
      color: vehColor.trim() || 'Black',
      notes: vehNotes.trim() || 'Standard Registry Entry',
    };
    if (editingId) {
      updateVehicle({ id: editingId, ...payload });
    } else {
      addVehicle(payload);
    }
    resetForms();
  };

  const handleSaveEventType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!etName.trim()) return;
    const payload = {
      typeName: etName.trim(),
      description: etDesc.trim() || 'Surveillance event trigger',
      severity: etSeverity,
    };
    if (editingId) {
      updateEventType({ id: editingId, ...payload });
    } else {
      addEventType(payload);
    }
    resetForms();
  };

  const inputClass =
    'rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none';

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/50 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Settings className="h-4 w-4 text-cyan-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Master Config — System Administration
            </h2>
            <p className="text-[11px] text-slate-400">
              Admin CRUD • Changes synchronize immediately across all views &amp; filters
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-800 bg-slate-950/60 px-4 py-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => switchTab(tab.id)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* 1. CAMERA LOCATIONS */}
        {activeTab === 'locations' && (
          <>
            <form
              onSubmit={handleSaveLocation}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 md:grid-cols-6"
            >
              <input
                type="text"
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="Location Name"
                required
                className={`${inputClass} md:col-span-2`}
              />
              <input
                type="text"
                value={locDesc}
                onChange={(e) => setLocDesc(e.target.value)}
                placeholder="Description"
                className={`${inputClass} md:col-span-2`}
              />
              <input
                type="number"
                step="0.0001"
                value={locLat}
                onChange={(e) => setLocLat(e.target.value)}
                placeholder="Latitude"
                className={inputClass}
              />
              <input
                type="number"
                step="0.0001"
                value={locLng}
                onChange={(e) => setLocLng(e.target.value)}
                placeholder="Longitude"
                className={inputClass}
              />
              <div className="flex gap-2 md:col-span-6">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingId ? 'Update Location' : 'Add Location'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForms}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/80 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-3.5 py-2.5">ID</th>
                    <th className="px-3.5 py-2.5">Location Name</th>
                    <th className="px-3.5 py-2.5">Description</th>
                    <th className="px-3.5 py-2.5">Coordinates</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {cameraLocations.map((loc) => (
                    <tr key={loc.id} className="hover:bg-slate-800/40">
                      <td className="px-3.5 py-2.5 font-mono text-cyan-300">{loc.id}</td>
                      <td className="px-3.5 py-2.5 font-medium text-slate-100">
                        {loc.locationName}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-400">{loc.description}</td>
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-300">
                        {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(loc.id);
                            setLocName(loc.locationName);
                            setLocDesc(loc.description);
                            setLocLat(String(loc.latitude));
                            setLocLng(String(loc.longitude));
                          }}
                          className="mr-1.5 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLocation(loc.id)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* 2. CAMERAS & SPEED LIMITS */}
        {activeTab === 'cameras' && (
          <>
            <form
              onSubmit={handleSaveCamera}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 md:grid-cols-6"
            >
              <input
                type="text"
                value={camName}
                onChange={(e) => setCamName(e.target.value)}
                placeholder="Camera Name (e.g., CAM-09 North)"
                required
                className={`${inputClass} md:col-span-2`}
              />
              <select
                value={camLocId}
                onChange={(e) => setCamLocId(e.target.value)}
                className={inputClass}
              >
                {cameraLocations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.locationName}
                  </option>
                ))}
              </select>
              <select
                value={camStatus}
                onChange={(e) => setCamStatus(e.target.value as CameraStatus)}
                className={inputClass}
              >
                <option value="online">Online</option>
                <option value="maintenance">Maintenance</option>
                <option value="offline">Offline</option>
              </select>
              <input
                type="number"
                value={camSpeed}
                onChange={(e) => setCamSpeed(e.target.value)}
                placeholder="Speed Limit (km/h)"
                className={inputClass}
              />
              <input
                type="date"
                value={camInstallDate}
                onChange={(e) => setCamInstallDate(e.target.value)}
                className={inputClass}
              />
              <div className="flex gap-2 md:col-span-6">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingId ? 'Update Camera' : 'Add Camera'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForms}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/80 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-3.5 py-2.5">ID</th>
                    <th className="px-3.5 py-2.5">Camera Name</th>
                    <th className="px-3.5 py-2.5">Location</th>
                    <th className="px-3.5 py-2.5">Speed Limit</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    <th className="px-3.5 py-2.5">Install Date</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {cameras.map((cam) => {
                    const loc = cameraLocations.find((l) => l.id === cam.locationId);
                    const st = getStatusStyles(cam.status);
                    return (
                      <tr key={cam.id} className="hover:bg-slate-800/40">
                        <td className="px-3.5 py-2.5 font-mono text-cyan-300">{cam.id}</td>
                        <td className="px-3.5 py-2.5 font-medium text-slate-100">
                          {cam.cameraName}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-400">
                          {loc?.locationName ?? cam.locationId}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-amber-300">
                          {cam.speedLimitKmh} km/h
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-400">
                          {cam.installationDate}
                        </td>
                        <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(cam.id);
                              setCamName(cam.cameraName);
                              setCamLocId(cam.locationId);
                              setCamStatus(cam.status);
                              setCamSpeed(String(cam.speedLimitKmh));
                              setCamInstallDate(cam.installationDate);
                            }}
                            className="mr-1.5 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCamera(cam.id)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* 3. VEHICLE TYPES */}
        {activeTab === 'vehicle-types' && (
          <>
            <form
              onSubmit={handleSaveVehicleType}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 md:grid-cols-4"
            >
              <input
                type="text"
                value={vtName}
                onChange={(e) => setVtName(e.target.value)}
                placeholder="Vehicle Type Name (e.g., Bus)"
                required
                className={inputClass}
              />
              <input
                type="text"
                value={vtDesc}
                onChange={(e) => setVtDesc(e.target.value)}
                placeholder="Classification description"
                className={`${inputClass} md:col-span-2`}
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingId ? 'Update' : 'Add Type'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForms}
                    className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/80 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-3.5 py-2.5">ID</th>
                    <th className="px-3.5 py-2.5">Type Name</th>
                    <th className="px-3.5 py-2.5">Description</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {vehicleTypes.map((vt) => (
                    <tr key={vt.id} className="hover:bg-slate-800/40">
                      <td className="px-3.5 py-2.5 font-mono text-cyan-300">{vt.id}</td>
                      <td className="px-3.5 py-2.5 font-medium text-slate-100">{vt.typeName}</td>
                      <td className="px-3.5 py-2.5 text-slate-400">{vt.description}</td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(vt.id);
                            setVtName(vt.typeName);
                            setVtDesc(vt.description);
                          }}
                          className="mr-1.5 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteVehicleType(vt.id)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* 4. VEHICLES */}
        {activeTab === 'vehicles' && (
          <>
            <form
              onSubmit={handleSaveVehicle}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 md:grid-cols-6"
            >
              <input
                type="text"
                value={vehPlate}
                onChange={(e) => setVehPlate(e.target.value)}
                placeholder="Plate (e.g., CA-9X110)"
                required
                className={inputClass}
              />
              <select
                value={vehTypeId}
                onChange={(e) => setVehTypeId(e.target.value)}
                className={inputClass}
              >
                {vehicleTypes.map((vt) => (
                  <option key={vt.id} value={vt.id}>
                    {vt.typeName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={vehBrand}
                onChange={(e) => setVehBrand(e.target.value)}
                placeholder="Brand (e.g., Ford)"
                required
                className={inputClass}
              />
              <input
                type="text"
                value={vehModel}
                onChange={(e) => setVehModel(e.target.value)}
                placeholder="Model"
                className={inputClass}
              />
              <input
                type="text"
                value={vehColor}
                onChange={(e) => setVehColor(e.target.value)}
                placeholder="Color"
                className={inputClass}
              />
              <input
                type="text"
                value={vehNotes}
                onChange={(e) => setVehNotes(e.target.value)}
                placeholder="Audit Notes"
                className={inputClass}
              />
              <div className="flex gap-2 md:col-span-6">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingId ? 'Update Vehicle' : 'Register Vehicle'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForms}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/80 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-3.5 py-2.5">Identifier</th>
                    <th className="px-3.5 py-2.5">Type</th>
                    <th className="px-3.5 py-2.5">Make / Model</th>
                    <th className="px-3.5 py-2.5">Color</th>
                    <th className="px-3.5 py-2.5">Notes</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {vehicles.map((v) => {
                    const vt = vehicleTypes.find((t) => t.id === v.vehicleTypeId);
                    return (
                      <tr key={v.id} className="hover:bg-slate-800/40">
                        <td className="px-3.5 py-2.5 font-mono font-bold text-cyan-300">
                          {v.simulatedIdentifier}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-300">
                          {vt?.typeName ?? v.vehicleTypeId}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-100">
                          {v.brand} {v.model}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-300">{v.color}</td>
                        <td className="px-3.5 py-2.5 text-slate-400">{v.notes}</td>
                        <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(v.id);
                              setVehPlate(v.simulatedIdentifier);
                              setVehTypeId(v.vehicleTypeId);
                              setVehBrand(v.brand);
                              setVehModel(v.model);
                              setVehColor(v.color);
                              setVehNotes(v.notes);
                            }}
                            className="mr-1.5 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteVehicle(v.id)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* 5. EVENT TYPES */}
        {activeTab === 'event-types' && (
          <>
            <form
              onSubmit={handleSaveEventType}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 md:grid-cols-5"
            >
              <input
                type="text"
                value={etName}
                onChange={(e) => setEtName(e.target.value)}
                placeholder="Event Type Name"
                required
                className={inputClass}
              />
              <input
                type="text"
                value={etDesc}
                onChange={(e) => setEtDesc(e.target.value)}
                placeholder="Event description"
                className={`${inputClass} md:col-span-2`}
              />
              <select
                value={etSeverity}
                onChange={(e) => setEtSeverity(e.target.value as EventSeverity)}
                className={inputClass}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingId ? 'Update' : 'Add Event'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForms}
                    className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/80 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-3.5 py-2.5">ID</th>
                    <th className="px-3.5 py-2.5">Event Type</th>
                    <th className="px-3.5 py-2.5">Severity</th>
                    <th className="px-3.5 py-2.5">Description</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {eventTypes.map((et) => {
                    const sev = getSeverityStyles(et.severity);
                    return (
                      <tr key={et.id} className="hover:bg-slate-800/40">
                        <td className="px-3.5 py-2.5 font-mono text-cyan-300">{et.id}</td>
                        <td className="px-3.5 py-2.5 font-medium text-slate-100">{et.typeName}</td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${sev.badgeClass}`}
                          >
                            {sev.label}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-400">{et.description}</td>
                        <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(et.id);
                              setEtName(et.typeName);
                              setEtDesc(et.description);
                              setEtSeverity(et.severity);
                            }}
                            className="mr-1.5 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEventType(et.id)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
