import React, { useState } from 'react';
import { Play, Plus, Square } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { CameraStatus, MaintenanceStatus } from '../../types/arsas';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { Badge, Button, Card, Field, StatusBadge, TableWrap, inputClass, tdClass, thClass } from '../ui';
import { cameraStatusToUi, maintenanceStatusToDb, maintenanceStatusToUi, sessionStatusLabel } from '../../data/mappings';

/* ------------------------------------------------------------------ */
/* Simulation                                                          */
/* ------------------------------------------------------------------ */

export const SimulationTab: React.FC = () => {
  const {
    activeSession,
    simulatorSessions,
    startSimulationSession,
    stopSimulationSession,
    injectSimulatedEvent,
    vehicleDetections,
  } = useArsas();
  const [sessionName, setSessionName] = useState('');

  const capturedCount = activeSession
    ? vehicleDetections.filter((d) => d.sessionId === activeSession.sessionId).length
    : 0;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        The simulator creates example traffic so the system can be demonstrated and tested. Only one
        simulation runs at a time.
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-base font-semibold text-slate-900">Current simulation</h2>
          {activeSession ? (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-slate-900">{activeSession.sessionName}</span>
                <Badge className="bg-green-50 text-green-800 border-green-200">Running</Badge>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-slate-500">Started</dt>
                  <dd className="text-slate-900">{formatDateTime(activeSession.startTime)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Vehicles recorded</dt>
                  <dd className="text-slate-900">{capturedCount}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={injectSimulatedEvent}>
                  Add a simulated vehicle
                </Button>
                <Button
                  variant="danger"
                  icon={<Square className="h-4 w-4" />}
                  onClick={() => stopSimulationSession(activeSession.sessionId)}
                >
                  Stop simulation
                </Button>
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-600">No simulation is running.</p>
          )}
        </Card>

        <Card className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              startSimulationSession(sessionName);
              setSessionName('');
            }}
          >
            <h2 className="text-base font-semibold text-slate-900">Start a new simulation</h2>
            <p className="mt-1 text-sm text-slate-600">
              {activeSession ? 'Starting a new one stops the current simulation.' : 'Give it a name you will recognise later.'}
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
              <Field label="Name" className="flex-1">
                {(id) => (
                  <input
                    id={id}
                    value={sessionName}
                    onChange={(e) => setSessionName(e.target.value)}
                    placeholder="e.g. Afternoon rush hour #43"
                    className={inputClass}
                  />
                )}
              </Field>
              <Button type="submit" variant="primary" icon={<Play className="h-4 w-4" />}>
                Start
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <h2 className="pt-2 text-base font-semibold text-slate-900">Simulation history</h2>
      <TableWrap>
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            <th className={thClass}>ID</th>
            <th className={thClass}>Name</th>
            <th className={thClass}>Started</th>
            <th className={thClass}>Ended</th>
            <th className={thClass}>Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {simulatorSessions.map((s) => (
            <tr key={s.sessionId}>
              <td className={`${tdClass} text-slate-600`}>{s.sessionId}</td>
              <td className={`${tdClass} font-medium text-slate-900`}>{s.sessionName}</td>
              <td className={`${tdClass} whitespace-nowrap`}>{formatDateTime(s.startTime)}</td>
              <td className={`${tdClass} whitespace-nowrap`}>{s.endTime ? formatDateTime(s.endTime) : '—'}</td>
              <td className={tdClass}>
                {s.sessionStatus === 'RUNNING' ? (
                  <Badge className="bg-green-50 text-green-800 border-green-200">{sessionStatusLabel(s.sessionStatus)}</Badge>
                ) : (
                  <Badge>{sessionStatusLabel(s.sessionStatus)}</Badge>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Maintenance                                                         */
/* ------------------------------------------------------------------ */

const MAINT_STATUSES: MaintenanceStatus[] = ['Scheduled', 'In Progress', 'Completed'];

export const MaintenanceTab: React.FC = () => {
  const {
    cameras,
    cameraLocations,
    updateCameraStatus,
    cameraMaintenance,
    addMaintenanceRecord,
    updateMaintenanceStatus,
  } = useArsas();

  const [cameraId, setCameraId] = useState<number | null>(cameras[0]?.cameraId ?? null);
  const [type, setType] = useState('');
  const [date, setDate] = useState('2026-12-10');
  const [status, setStatus] = useState<MaintenanceStatus>('Scheduled');
  const [tech, setTech] = useState('');
  const [notes, setNotes] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!type.trim() || !tech.trim() || cameraId == null) return;
    addMaintenanceRecord({
      cameraId,
      maintenanceType: type.trim(),
      description: null,
      maintenanceDate: `${date}T09:00:00+07:00`,
      maintenanceStatus: maintenanceStatusToDb(status),
      technicianName: tech.trim(),
      notes: notes.trim() || 'Routine inspection.',
    });
    setType('');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Camera status */}
      <section>
        <h2 className="text-base font-semibold text-slate-900">Camera status</h2>
        <p className="mt-1 text-sm text-slate-600">
          Change a camera's status here. Marking a camera offline adds a "Camera Offline" event.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cameras.map((cam) => {
            const loc = cameraLocations.find((l) => l.locationId === cam.locationId);
            return (
              <Card key={cam.cameraId} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900">{cam.cameraName}</div>
                    <div className="truncate text-sm text-slate-600">{loc?.locationName}</div>
                  </div>
                  <StatusBadge status={cameraStatusToUi(cam.cameraStatus)} />
                </div>
                <select
                  value={cameraStatusToUi(cam.cameraStatus)}
                  onChange={(e) => updateCameraStatus(cam.cameraId, e.target.value as CameraStatus)}
                  aria-label={`Status for ${cam.cameraName}`}
                  className={`${inputClass} mt-3`}
                >
                  <option value="online">Online</option>
                  <option value="maintenance">Under maintenance</option>
                  <option value="offline">Offline</option>
                </select>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Log work */}
      <Card>
        <form onSubmit={submit}>
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-base font-semibold text-slate-900">Record maintenance work</h2>
            <p className="text-sm text-slate-600">
              Setting a job to "In Progress" puts the camera into maintenance. "Completed" brings it back online.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            <Field label="Camera">
              {(id) => (
                <select id={id} value={cameraId ?? ''} onChange={(e) => setCameraId(Number(e.target.value))} className={inputClass}>
                  {cameras.map((c) => (
                    <option key={c.cameraId} value={c.cameraId}>
                      {c.cameraName}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Type of work">
              {(id) => (
                <input id={id} required value={type} onChange={(e) => setType(e.target.value)} className={inputClass} placeholder="e.g. Lens cleaning" />
              )}
            </Field>
            <Field label="Date">
              {(id) => <input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />}
            </Field>
            <Field label="Status">
              {(id) => (
                <select id={id} value={status} onChange={(e) => setStatus(e.target.value as MaintenanceStatus)} className={inputClass}>
                  {MAINT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Technician">
              {(id) => (
                <input id={id} required value={tech} onChange={(e) => setTech(e.target.value)} className={inputClass} placeholder="e.g. D. Kurniawan" />
              )}
            </Field>
            <Field label="Notes">
              {(id) => <input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />}
            </Field>
          </div>
          <div className="border-t border-slate-200 px-5 py-3">
            <Button type="submit" variant="primary" icon={<Plus className="h-4 w-4" />}>
              Record work
            </Button>
          </div>
        </form>
      </Card>

      {/* Records */}
      <section>
        <h2 className="text-base font-semibold text-slate-900">Maintenance records</h2>
        <div className="mt-3">
          <TableWrap>
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={thClass}>Camera</th>
                <th className={thClass}>Work</th>
                <th className={thClass}>Date</th>
                <th className={thClass}>Technician</th>
                <th className={thClass}>Notes</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {cameraMaintenance.map((rec) => {
                const cam = cameras.find((c) => c.cameraId === rec.cameraId);
                return (
                  <tr key={rec.maintenanceId}>
                    <td className={`${tdClass} whitespace-nowrap font-medium text-slate-900`}>
                      {cam?.cameraName ?? 'Unknown camera'}
                    </td>
                    <td className={tdClass}>{rec.maintenanceType}</td>
                    <td className={`${tdClass} whitespace-nowrap`}>{formatDate(rec.maintenanceDate)}</td>
                    <td className={`${tdClass} whitespace-nowrap`}>{rec.technicianName}</td>
                    <td className={`${tdClass} min-w-[220px]`}>{rec.notes}</td>
                    <td className={tdClass}>
                      <select
                        value={maintenanceStatusToUi(rec.maintenanceStatus)}
                        onChange={(e) => updateMaintenanceStatus(rec.maintenanceId, e.target.value as MaintenanceStatus)}
                        aria-label={`Status for ${rec.maintenanceType}`}
                        className={`${inputClass} w-auto`}
                      >
                        {MAINT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        </div>
      </section>
    </div>
  );
};
