import React, { useRef, useState } from 'react';
import { useArsas } from '../../context/ArsasContext';
import {
  Camera,
  CameraStatus,
  EventSeverity,
  JAKARTA_AREAS,
  JakartaArea,
  LOCATION_TYPES,
  LocationType,
} from '../../types/arsas';
import { isAllowedStreamUrl } from '../../utils/video';
import { formatDate } from '../../utils/formatters';
import {
  Button,
  Field,
  Modal,
  Plate,
  SeverityBadge,
  StatusBadge,
  TableWrap,
  inputClass,
  tdClass,
  thClass,
} from '../ui';
import { FormCard, RowActions, scrollToForm } from './shared';
import {
  cameraStatusToDb,
  cameraStatusToUi,
  severityToDb,
  severityToUi,
  typeNameCode,
  typeNameLabel,
} from '../../data/mappings';

const TableHead: React.FC<{ columns: string[] }> = ({ columns }) => (
  <thead className="border-b border-slate-200 bg-slate-50">
    <tr>
      {columns.map((c, i) => (
        <th key={c} className={`${thClass} ${i === columns.length - 1 ? 'text-right' : ''}`}>
          {c}
        </th>
      ))}
    </tr>
  </thead>
);

/* ------------------------------------------------------------------ */
/* Camera locations                                                    */
/* ------------------------------------------------------------------ */

const DEFAULT_LAT = '-6.2088';
const DEFAULT_LNG = '106.8456';

export const LocationsTab: React.FC = () => {
  const { cameraLocations, addLocation, updateLocation, deleteLocation } = useArsas();
  const formRef = useRef<HTMLFormElement>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [area, setArea] = useState<JakartaArea>('Central Jakarta');
  const [locationType, setLocationType] = useState<LocationType>('Main road');
  const [lat, setLat] = useState(DEFAULT_LAT);
  const [lng, setLng] = useState(DEFAULT_LNG);

  const reset = () => {
    setEditingId(null);
    setName('');
    setDesc('');
    setArea('Central Jakarta');
    setLocationType('Main road');
    setLat(DEFAULT_LAT);
    setLng(DEFAULT_LNG);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      locationName: name.trim(),
      locationDescription: desc.trim() || 'Monitored road',
      area,
      locationType,
      latitude: Number(lat) || Number(DEFAULT_LAT),
      longitude: Number(lng) || Number(DEFAULT_LNG),
    };
    const existing = cameraLocations.find((l) => l.locationId === editingId);
    if (existing) updateLocation({ ...existing, ...payload });
    else addLocation(payload);
    reset();
  };

  return (
    <div className="space-y-4">
      <FormCard
        ref={formRef}
        title={editingId != null ? `Edit location ${editingId}` : 'Add a location'}
        isEditing={editingId != null}
        submitLabel={editingId != null ? 'Save changes' : 'Add location'}
        onSubmit={submit}
        onCancel={reset}
      >
        <Field label="Location name">
          {(id) => (
            <input id={id} required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="e.g. Jl. Gatot Subroto, Semanggi" />
          )}
        </Field>
        <Field label="Description" className="xl:col-span-2">
          {(id) => <input id={id} value={desc} onChange={(e) => setDesc(e.target.value)} className={inputClass} />}
        </Field>
        <Field label="Area">
          {(id) => (
            <select id={id} value={area} onChange={(e) => setArea(e.target.value as JakartaArea)} className={inputClass}>
              {JAKARTA_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Type of location">
          {(id) => (
            <select
              id={id}
              value={locationType}
              onChange={(e) => setLocationType(e.target.value as LocationType)}
              className={inputClass}
            >
              {LOCATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Latitude" hint="Jakarta is around -6.2">
          {(id) => (
            <input id={id} type="number" step="0.0001" value={lat} onChange={(e) => setLat(e.target.value)} className={inputClass} />
          )}
        </Field>
        <Field label="Longitude" hint="Jakarta is around 106.8">
          {(id) => (
            <input id={id} type="number" step="0.0001" value={lng} onChange={(e) => setLng(e.target.value)} className={inputClass} />
          )}
        </Field>
      </FormCard>

      <TableWrap>
        <TableHead columns={['ID', 'Location', 'Area', 'Type', 'Coordinates', 'Actions']} />
        <tbody className="divide-y divide-slate-200">
          {cameraLocations.map((loc) => (
            <tr key={loc.locationId}>
              <td className={`${tdClass} whitespace-nowrap text-slate-600`}>{loc.locationId}</td>
              <td className={tdClass}>
                <div className="font-medium text-slate-900">{loc.locationName}</div>
                <div className="text-slate-600">{loc.locationDescription}</div>
              </td>
              <td className={`${tdClass} whitespace-nowrap`}>{loc.area}</td>
              <td className={`${tdClass} whitespace-nowrap`}>{loc.locationType}</td>
              <td className={`${tdClass} whitespace-nowrap tabular-nums`}>
                {loc.latitude?.toFixed(4)}, {loc.longitude?.toFixed(4)}
              </td>
              <td className={tdClass}>
                <RowActions
                  label={loc.locationName}
                  onEdit={() => {
                    setEditingId(loc.locationId);
                    setName(loc.locationName);
                    setDesc(loc.locationDescription ?? '');
                    setArea(loc.area ?? 'Central Jakarta');
                    setLocationType(loc.locationType ?? 'Main road');
                    setLat(String(loc.latitude ?? DEFAULT_LAT));
                    setLng(String(loc.longitude ?? DEFAULT_LNG));
                    scrollToForm(formRef);
                  }}
                  onDelete={() => deleteLocation(loc.locationId)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Cameras                                                             */
/* ------------------------------------------------------------------ */

const TODAY = '2026-12-10';

export const CamerasTab: React.FC = () => {
  const { cameras, cameraLocations, addCamera, updateCamera, deleteCamera, getCameraUsage, updateCameraStatus } =
    useArsas();
  const formRef = useRef<HTMLFormElement>(null);
  /** Camera whose delete was refused because it has recorded history. */
  const [blocked, setBlocked] = useState<Camera | null>(null);

  const requestDelete = (cam: Camera) => {
    const usage = getCameraUsage(cam.cameraId);
    if (usage.detections + usage.events + usage.maintenance > 0) setBlocked(cam);
    else deleteCamera(cam.cameraId);
  };
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [locId, setLocId] = useState<number | null>(cameraLocations[0]?.locationId ?? null);
  const [status, setStatus] = useState<CameraStatus>('online');
  const [speed, setSpeed] = useState('60');
  const [installDate, setInstallDate] = useState(TODAY);
  const [streamUrl, setStreamUrl] = useState('');
  const trimmedStream = streamUrl.trim();
  const streamError =
    trimmedStream && !isAllowedStreamUrl(trimmedStream)
      ? 'Enter a full web address starting with https:// (or leave it empty).'
      : '';

  const reset = () => {
    setEditingId(null);
    setName('');
    setLocId(cameraLocations[0]?.locationId ?? null);
    setStatus('online');
    setSpeed('60');
    setInstallDate(TODAY);
    setStreamUrl('');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || streamError) return;
    const loc = cameraLocations.find((l) => l.locationId === locId);
    if (!loc) return;
    const payload = {
      cameraName: name.trim(),
      locationId: loc.locationId,
      // cameras.location_description is NOT NULL and the coordinates are copied from the location.
      locationDescription: loc.locationName,
      latitude: loc.latitude,
      longitude: loc.longitude,
      cameraStatus: cameraStatusToDb(status),
      speedLimitKmh: Math.max(10, Number(speed) || 60),
      installationDate: installDate || null,
      streamUrl: trimmedStream,
    };
    const existing = cameras.find((c) => c.cameraId === editingId);
    if (existing) updateCamera({ ...existing, ...payload });
    else addCamera(payload);
    reset();
  };

  return (
    <div className="space-y-4">
      <FormCard
        ref={formRef}
        title={
          editingId != null
            ? `Edit camera ${cameras.find((c) => c.cameraId === editingId)?.cameraName ?? ''}`.trim()
            : 'Add a camera'
        }
        isEditing={editingId != null}
        submitLabel={editingId != null ? 'Save changes' : 'Add camera'}
        onSubmit={submit}
        onCancel={reset}
      >
        <Field label="Camera name">
          {(id) => (
            <input id={id} required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="e.g. CAM-09 Semanggi" />
          )}
        </Field>
        <Field label="Location">
          {(id) => (
            <select id={id} value={locId ?? ''} onChange={(e) => setLocId(Number(e.target.value))} className={inputClass}>
              {JAKARTA_AREAS.map((a) => (
                <optgroup key={a} label={a}>
                  {cameraLocations
                    .filter((loc) => loc.area === a)
                    .map((loc) => (
                      <option key={loc.locationId} value={loc.locationId}>
                        {loc.locationName}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          )}
        </Field>
        <Field label="Status">
          {(id) => (
            <select id={id} value={status} onChange={(e) => setStatus(e.target.value as CameraStatus)} className={inputClass}>
              <option value="online">Online</option>
              <option value="maintenance">Under maintenance</option>
              <option value="offline">Offline</option>
            </select>
          )}
        </Field>
        <Field label="Speed limit (km/h)">
          {(id) => (
            <input id={id} type="number" min={10} value={speed} onChange={(e) => setSpeed(e.target.value)} className={inputClass} />
          )}
        </Field>
        <Field label="Installation date">
          {(id) => (
            <input id={id} type="date" value={installDate} onChange={(e) => setInstallDate(e.target.value)} className={inputClass} />
          )}
        </Field>
        <Field
          label="Video stream address (optional)"
          className="md:col-span-2 xl:col-span-3"
          hint="HLS (.m3u8) or MP4 address of a stream your agency operates or is authorised to use. Leave empty to show sample footage."
        >
          {(id) => (
            <>
              <input
                id={id}
                type="url"
                inputMode="url"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                className={inputClass}
                placeholder="https://…/stream.m3u8"
                aria-invalid={Boolean(streamError)}
                aria-describedby={streamError ? `${id}-error` : undefined}
              />
              {streamError && (
                <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
                  {streamError}
                </p>
              )}
            </>
          )}
        </Field>
      </FormCard>

      <TableWrap>
        <TableHead columns={['Camera', 'Location', 'Speed limit', 'Status', 'Video', 'Installed', 'Actions']} />
        <tbody className="divide-y divide-slate-200">
          {cameras.map((cam) => {
            const loc = cameraLocations.find((l) => l.locationId === cam.locationId);
            return (
              <tr key={cam.cameraId}>
                <td className={`${tdClass} font-medium text-slate-900`}>{cam.cameraName}</td>
                <td className={tdClass}>
                  <div>{loc?.locationName ?? cam.locationDescription}</div>
                  <div className="text-slate-500">{loc?.area}</div>
                </td>
                <td className={`${tdClass} whitespace-nowrap`}>{cam.speedLimitKmh ?? '—'} km/h</td>
                <td className={tdClass}>
                  <StatusBadge status={cameraStatusToUi(cam.cameraStatus)} />
                </td>
                <td className={`${tdClass} whitespace-nowrap`} title={cam.streamUrl || undefined}>
                  {cam.streamUrl?.trim() ? 'Stream' : <span className="text-slate-500">Sample footage</span>}
                </td>
                <td className={`${tdClass} whitespace-nowrap`}>{cam.installationDate ? formatDate(cam.installationDate) : '—'}</td>
                <td className={tdClass}>
                  <RowActions
                    label={cam.cameraName}
                    onEdit={() => {
                      setEditingId(cam.cameraId);
                      setName(cam.cameraName);
                      setLocId(cam.locationId);
                      setStatus(cameraStatusToUi(cam.cameraStatus));
                      setSpeed(String(cam.speedLimitKmh ?? 60));
                      setInstallDate(cam.installationDate ?? '');
                      setStreamUrl(cam.streamUrl ?? '');
                      scrollToForm(formRef);
                    }}
                    onDelete={() => requestDelete(cam)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </TableWrap>

      {blocked && (
        <CameraInUseDialog
          camera={blocked}
          usage={getCameraUsage(blocked.cameraId)}
          onClose={() => setBlocked(null)}
          onDeactivate={() => {
            updateCameraStatus(blocked.cameraId, 'offline');
            setBlocked(null);
          }}
        />
      )}
    </div>
  );
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Shown instead of deleting a camera that has detections, events or maintenance records. */
const CameraInUseDialog: React.FC<{
  camera: Camera;
  usage: { detections: number; events: number; maintenance: number };
  onClose: () => void;
  onDeactivate: () => void;
}> = ({ camera, usage, onClose, onDeactivate }) => {
  const alreadyInactive = camera.cameraStatus === 'INACTIVE';
  const parts = [
    usage.detections > 0 && plural(usage.detections, 'plate reading'),
    usage.events > 0 && plural(usage.events, 'event'),
    usage.maintenance > 0 && plural(usage.maintenance, 'maintenance record'),
  ].filter((p): p is string => Boolean(p));
  return (
    <Modal open onClose={onClose} title={`${camera.cameraName} cannot be deleted`} widthClass="max-w-lg">
      <div className="space-y-4 p-5 text-sm text-slate-700">
        <p>
          This camera has {parts.join(', ')}. Deleting it would remove that history, so it is kept.
        </p>
        <p>
          {alreadyInactive
            ? 'The camera is already inactive (shown as Offline), so it records nothing new.'
            : 'You can deactivate it instead: it will show as Offline and record nothing new, and its history stays available.'}
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {alreadyInactive ? 'Close' : 'Cancel'}
          </Button>
          {!alreadyInactive && (
            <Button variant="primary" onClick={onDeactivate}>
              Deactivate
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};

/* ------------------------------------------------------------------ */
/* Vehicle types                                                       */
/* ------------------------------------------------------------------ */

export const VehicleTypesTab: React.FC = () => {
  const { vehicleTypes, addVehicleType, updateVehicleType, deleteVehicleType } = useArsas();
  const formRef = useRef<HTMLFormElement>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  const reset = () => {
    setEditingId(null);
    setName('');
    setDesc('');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = { typeName: typeNameCode(name), description: desc.trim() || 'Vehicle type' };
    if (editingId != null) updateVehicleType({ vehicleTypeId: editingId, ...payload });
    else addVehicleType(payload);
    reset();
  };

  return (
    <div className="space-y-4">
      <FormCard
        ref={formRef}
        title={editingId != null ? `Edit vehicle type ${editingId}` : 'Add a vehicle type'}
        isEditing={editingId != null}
        submitLabel={editingId != null ? 'Save changes' : 'Add vehicle type'}
        onSubmit={submit}
        onCancel={reset}
      >
        <Field label="Name">
          {(id) => (
            <input id={id} required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="e.g. Bus" />
          )}
        </Field>
        <Field label="Description" className="xl:col-span-2">
          {(id) => <input id={id} value={desc} onChange={(e) => setDesc(e.target.value)} className={inputClass} />}
        </Field>
      </FormCard>

      <TableWrap>
        <TableHead columns={['ID', 'Name', 'Description', 'Actions']} />
        <tbody className="divide-y divide-slate-200">
          {vehicleTypes.map((vt) => (
            <tr key={vt.vehicleTypeId}>
              <td className={`${tdClass} whitespace-nowrap text-slate-600`}>{vt.vehicleTypeId}</td>
              <td className={`${tdClass} font-medium text-slate-900`}>{typeNameLabel(vt.typeName)}</td>
              <td className={tdClass}>{vt.description}</td>
              <td className={tdClass}>
                <RowActions
                  label={typeNameLabel(vt.typeName)}
                  onEdit={() => {
                    setEditingId(vt.vehicleTypeId);
                    setName(typeNameLabel(vt.typeName));
                    setDesc(vt.description ?? '');
                    scrollToForm(formRef);
                  }}
                  onDelete={() => deleteVehicleType(vt.vehicleTypeId)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Vehicles                                                            */
/* ------------------------------------------------------------------ */

export const VehiclesTab: React.FC = () => {
  const { vehicles, vehicleTypes, addVehicle, updateVehicle, deleteVehicle } = useArsas();
  const formRef = useRef<HTMLFormElement>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [plate, setPlate] = useState('');
  const [typeId, setTypeId] = useState<number | null>(vehicleTypes[0]?.vehicleTypeId ?? null);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [notes, setNotes] = useState('');

  const reset = () => {
    setEditingId(null);
    setPlate('');
    setTypeId(vehicleTypes[0]?.vehicleTypeId ?? null);
    setBrand('');
    setModel('');
    setColor('');
    setNotes('');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plate.trim() || !brand.trim()) return;
    const trimmedNotes = notes.trim();
    const payload = {
      simulatedIdentifier: plate.trim().toUpperCase().replace(/\s+/g, ' '),
      vehicleTypeId: typeId,
      vehicleBrand: brand.trim(),
      vehicleModel: model.trim() || 'Unknown',
      vehicleColor: color.trim() || 'Unknown',
      notes: trimmedNotes || 'No issues on record',
      isWatchlisted: /watchlist/i.test(trimmedNotes),
    };
    const existing = vehicles.find((v) => v.vehicleId === editingId);
    if (existing) updateVehicle({ ...existing, ...payload });
    else addVehicle(payload);
    reset();
  };

  return (
    <div className="space-y-4">
      <FormCard
        ref={formRef}
        title={editingId != null ? `Edit vehicle ${editingId}` : 'Add a vehicle'}
        isEditing={editingId != null}
        submitLabel={editingId != null ? 'Save changes' : 'Add vehicle'}
        onSubmit={submit}
        onCancel={reset}
      >
        <Field label="Plate number" hint="Indonesian format, e.g. B 1234 KJA">
          {(id) => (
            <input id={id} required value={plate} onChange={(e) => setPlate(e.target.value)} className={`${inputClass} font-mono`} placeholder="B 1234 KJA" />
          )}
        </Field>
        <Field label="Vehicle type">
          {(id) => (
            <select id={id} value={typeId ?? ''} onChange={(e) => setTypeId(Number(e.target.value))} className={inputClass}>
              {vehicleTypes.map((vt) => (
                <option key={vt.vehicleTypeId} value={vt.vehicleTypeId}>
                  {typeNameLabel(vt.typeName)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Make">
          {(id) => (
            <input id={id} required value={brand} onChange={(e) => setBrand(e.target.value)} className={inputClass} placeholder="e.g. Toyota" />
          )}
        </Field>
        <Field label="Model">
          {(id) => <input id={id} value={model} onChange={(e) => setModel(e.target.value)} className={inputClass} placeholder="e.g. Avanza" />}
        </Field>
        <Field label="Colour">
          {(id) => <input id={id} value={color} onChange={(e) => setColor(e.target.value)} className={inputClass} />}
        </Field>
        <Field label="Notes">
          {(id) => <input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} placeholder="e.g. Watchlist — repeated speeding" />}
        </Field>
      </FormCard>

      <TableWrap>
        <TableHead columns={['Plate', 'Type', 'Make and model', 'Colour', 'Notes', 'Actions']} />
        <tbody className="divide-y divide-slate-200">
          {vehicles.map((v) => {
            const vt = vehicleTypes.find((t) => t.vehicleTypeId === v.vehicleTypeId);
            return (
              <tr key={v.vehicleId}>
                <td className={`${tdClass} whitespace-nowrap`}>
                  <Plate plate={v.simulatedIdentifier} />
                </td>
                <td className={tdClass}>{vt ? typeNameLabel(vt.typeName) : '—'}</td>
                <td className={`${tdClass} whitespace-nowrap font-medium text-slate-900`}>
                  {v.vehicleBrand} {v.vehicleModel}
                </td>
                <td className={tdClass}>{v.vehicleColor}</td>
                <td className={tdClass}>{v.notes}</td>
                <td className={tdClass}>
                  <RowActions
                    label={v.simulatedIdentifier}
                    onEdit={() => {
                      setEditingId(v.vehicleId);
                      setPlate(v.simulatedIdentifier);
                      setTypeId(v.vehicleTypeId);
                      setBrand(v.vehicleBrand ?? '');
                      setModel(v.vehicleModel ?? '');
                      setColor(v.vehicleColor ?? '');
                      setNotes(v.notes ?? '');
                      scrollToForm(formRef);
                    }}
                    onDelete={() => deleteVehicle(v.vehicleId)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </TableWrap>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Event types                                                         */
/* ------------------------------------------------------------------ */

export const EventTypesTab: React.FC = () => {
  const { eventTypes, addEventType, updateEventType, deleteEventType } = useArsas();
  const formRef = useRef<HTMLFormElement>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [severity, setSeverity] = useState<EventSeverity>('medium');

  const reset = () => {
    setEditingId(null);
    setName('');
    setDesc('');
    setSeverity('medium');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      typeName: typeNameCode(name),
      description: desc.trim() || 'Camera event',
      severity: severityToDb(severity),
    };
    if (editingId != null) updateEventType({ eventTypeId: editingId, ...payload });
    else addEventType(payload);
    reset();
  };

  return (
    <div className="space-y-4">
      <FormCard
        ref={formRef}
        title={editingId != null ? `Edit event type ${editingId}` : 'Add an event type'}
        isEditing={editingId != null}
        submitLabel={editingId != null ? 'Save changes' : 'Add event type'}
        onSubmit={submit}
        onCancel={reset}
      >
        <Field label="Name">
          {(id) => <input id={id} required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />}
        </Field>
        <Field label="Priority" hint="High and Critical events appear under 'Events that need action'.">
          {(id) => (
            <select id={id} value={severity} onChange={(e) => setSeverity(e.target.value as EventSeverity)} className={inputClass}>
              <option value="info">Info</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          )}
        </Field>
        <Field label="Description">
          {(id) => <input id={id} value={desc} onChange={(e) => setDesc(e.target.value)} className={inputClass} />}
        </Field>
      </FormCard>

      <TableWrap>
        <TableHead columns={['ID', 'Event type', 'Priority', 'Description', 'Actions']} />
        <tbody className="divide-y divide-slate-200">
          {eventTypes.map((et) => (
            <tr key={et.eventTypeId}>
              <td className={`${tdClass} whitespace-nowrap text-slate-600`}>{et.eventTypeId}</td>
              <td className={`${tdClass} font-medium text-slate-900`}>{typeNameLabel(et.typeName)}</td>
              <td className={tdClass}>
                <SeverityBadge severity={severityToUi(et.severity)} />
              </td>
              <td className={tdClass}>{et.description}</td>
              <td className={tdClass}>
                <RowActions
                  label={typeNameLabel(et.typeName)}
                  onEdit={() => {
                    setEditingId(et.eventTypeId);
                    setName(typeNameLabel(et.typeName));
                    setDesc(et.description ?? '');
                    setSeverity(severityToUi(et.severity));
                    scrollToForm(formRef);
                  }}
                  onDelete={() => deleteEventType(et.eventTypeId)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </div>
  );
};
