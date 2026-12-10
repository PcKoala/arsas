import React, { useState } from 'react';
import {
  Activity,
  Play,
  Plus,
  Square,
  Wrench,
  Zap,
} from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { CameraStatus, MaintenanceStatus } from '../../types/arsas';
import { formatDateTime, getStatusStyles } from '../../utils/formatters';

export const SimulationMaintenanceView: React.FC = () => {
  const {
    activeSession,
    simulatorSessions,
    startSimulationSession,
    stopSimulationSession,
    injectSimulatedEvent,
    cameras,
    cameraLocations,
    updateCameraStatus,
    cameraMaintenance,
    addMaintenanceRecord,
    updateMaintenanceStatus,
    vehicleDetections,
  } = useArsas();

  const [sessionName, setSessionName] = useState('');
  const [maintCameraId, setMaintCameraId] = useState(cameras[0]?.id ?? 'CAM-01');
  const [maintType, setMaintType] = useState('Optical Sensor Calibration');
  const [maintDate, setMaintDate] = useState('2026-12-10');
  const [maintStatus, setMaintStatus] = useState<MaintenanceStatus>('Scheduled');
  const [maintTech, setMaintTech] = useState('D. Kowalski');
  const [maintNotes, setMaintNotes] = useState('');

  const handleStartSession = (e: React.FormEvent) => {
    e.preventDefault();
    startSimulationSession(sessionName);
    setSessionName('');
  };

  const handleAddMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintType.trim() || !maintTech.trim()) return;
    addMaintenanceRecord({
      cameraId: maintCameraId,
      maintenanceType: maintType.trim(),
      maintenanceDate: maintDate,
      status: maintStatus,
      technicianName: maintTech.trim(),
      notes: maintNotes.trim() || 'Standard field inspection logged.',
    });
    setMaintNotes('');
  };

  const activeDetectionsCount = activeSession
    ? vehicleDetections.filter((d) => d.sessionId === activeSession.id).length
    : 0;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/50 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Wrench className="h-4 w-4 text-amber-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Simulation &amp; Maintenance Control
            </h2>
            <p className="text-[11px] text-slate-400">
              Operator/Admin Console • Manage traffic simulator sessions &amp; camera health
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {/* SECTION 1: SIMULATION SESSION CONTROL */}
        <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Activity
                className={`h-4 w-4 ${
                  activeSession ? 'text-emerald-400 animate-pulse' : 'text-slate-500'
                }`}
              />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Traffic Simulator Engine
              </h3>
            </div>
            {activeSession && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={injectSimulatedEvent}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Inject Live Detection
                </button>
                <button
                  type="button"
                  onClick={() => stopSimulationSession(activeSession.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                >
                  <Square className="h-3.5 w-3.5" />
                  Stop Active Session
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Active Status Card */}
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Current Simulator State
              </div>
              {activeSession ? (
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-emerald-300">
                      {activeSession.sessionName}
                    </span>
                    <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                      ACTIVE
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-400">
                    <div>Started: {formatDateTime(activeSession.startTime)}</div>
                    <div>Logged Captures: {activeDetectionsCount}</div>
                  </div>
                </div>
              ) : (
                <div className="mt-2 text-xs text-slate-400">
                  No simulation session is currently running. Launch a new session to stream
                  telemetry.
                </div>
              )}
            </div>

            {/* Start New Session Form */}
            <form
              onSubmit={handleStartSession}
              className="flex flex-col justify-between rounded-lg border border-slate-800 bg-slate-950/70 p-3.5"
            >
              <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Start New Simulation Session
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={sessionName}
                  onChange={(e) => setSessionName(e.target.value)}
                  placeholder="e.g., Afternoon Rush Corridor Audit #43"
                  className="flex-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <Play className="h-3.5 w-3.5" />
                  Start
                </button>
              </div>
            </form>
          </div>

          {/* Session History Table */}
          <div className="mt-4 overflow-hidden rounded-lg border border-slate-800">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="px-3 py-2">Session ID</th>
                  <th className="px-3 py-2">Session Name</th>
                  <th className="px-3 py-2">Start Time</th>
                  <th className="px-3 py-2">End Time</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {simulatorSessions.map((ses) => (
                  <tr key={ses.id} className="bg-slate-900/40">
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-400">{ses.id}</td>
                    <td className="px-3 py-2 font-medium text-slate-200">{ses.sessionName}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-400">
                      {formatDateTime(ses.startTime)}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-400">
                      {ses.endTime ? formatDateTime(ses.endTime) : '—'}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          ses.status === 'active'
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-700 bg-slate-800 text-slate-400'
                        }`}
                      >
                        {ses.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 2: CAMERA STATUS MATRIX */}
        <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Quick Camera Operational Status Override
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            {cameras.map((cam) => {
              const loc = cameraLocations.find((l) => l.id === cam.locationId);
              const statusStyle = getStatusStyles(cam.status);
              return (
                <div
                  key={cam.id}
                  className="flex flex-col justify-between rounded-lg border border-slate-800 bg-slate-950/70 p-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-100">
                        {cam.cameraName}
                      </span>
                      <span className={`h-2 w-2 shrink-0 rounded-full ${statusStyle.dotClass}`} />
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-slate-400">
                      {loc?.locationName}
                    </p>
                  </div>
                  <select
                    value={cam.status}
                    onChange={(e) => updateCameraStatus(cam.id, e.target.value as CameraStatus)}
                    className="mt-2.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="online">Online</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 3: MAINTENANCE LOGS & FORM */}
        <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Camera Maintenance Tracker
          </h3>

          <form
            onSubmit={handleAddMaintenance}
            className="mt-3 grid grid-cols-1 gap-2.5 rounded-lg border border-slate-800 bg-slate-950/70 p-3 md:grid-cols-6"
          >
            <select
              value={maintCameraId}
              onChange={(e) => setMaintCameraId(e.target.value)}
              className="rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              {cameras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.cameraName}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={maintType}
              onChange={(e) => setMaintType(e.target.value)}
              placeholder="Maintenance type"
              className="rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            />

            <input
              type="date"
              value={maintDate}
              onChange={(e) => setMaintDate(e.target.value)}
              className="rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            />

            <select
              value={maintStatus}
              onChange={(e) => setMaintStatus(e.target.value as MaintenanceStatus)}
              className="rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              <option value="Scheduled">Scheduled</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

            <input
              type="text"
              value={maintTech}
              onChange={(e) => setMaintTech(e.target.value)}
              placeholder="Technician"
              className="rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            />

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Work
            </button>

            <input
              type="text"
              value={maintNotes}
              onChange={(e) => setMaintNotes(e.target.value)}
              placeholder="Maintenance notes / findings..."
              className="rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none md:col-span-6"
            />
          </form>

          <div className="mt-4 overflow-hidden rounded-lg border border-slate-800">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="px-3 py-2">Camera</th>
                  <th className="px-3 py-2">Maintenance Type</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Technician</th>
                  <th className="px-3 py-2">Notes</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {cameraMaintenance.map((rec) => {
                  const cam = cameras.find((c) => c.id === rec.cameraId);
                  return (
                    <tr key={rec.id} className="bg-slate-900/40">
                      <td className="px-3 py-2 font-medium text-slate-200 whitespace-nowrap">
                        {cam?.cameraName ?? rec.cameraId}
                      </td>
                      <td className="px-3 py-2 text-slate-300">{rec.maintenanceType}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {rec.maintenanceDate}
                      </td>
                      <td className="px-3 py-2 text-slate-300 whitespace-nowrap">
                        {rec.technicianName}
                      </td>
                      <td className="max-w-xs px-3 py-2 text-slate-400">{rec.notes}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <select
                          value={rec.status}
                          onChange={(e) =>
                            updateMaintenanceStatus(rec.id, e.target.value as MaintenanceStatus)
                          }
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 focus:border-cyan-500 focus:outline-none"
                        >
                          <option value="Scheduled">Scheduled</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
