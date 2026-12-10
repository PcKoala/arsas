import React, { useRef, useState } from 'react';
import { useArsas } from '../../context/ArsasContext';
import {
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
  Field,
  Plate,
  SeverityBadge,
  StatusBadge,
  TableWrap,
  inputClass,
  tdClass,
  thClass,
} from '../ui';
import { FormCard, RowActions, scrollToForm } from './shared';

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
  const [editingId, setEditingId] = useState<string | null>(null);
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
      description: desc.trim() || 'Monitored road',
      area,
      locationType,
      latitude: Number(lat) || Number(DEFAULT_LAT),
      longitude: Number(lng) || Number(DEFAULT_LNG),
    };
    if (editingId) updateLocation({ id: editingId, ...payload });
    else addLocation(payload);
    reset();
  };

  return (
    <div className="space-y-4">
      <FormCard
        ref={formRef}
        title={editingId ? `Edit location ${editingId}` : 'Add a location'}
        isEditing={Boolean(editingId)}
        submitLabel={editingId ? 'Save changes' : 'Add location'}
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
            <tr key={loc.id}>
              <td className={`${tdClass} whitespace-nowrap text-slate-600`}>{loc.id}</td>
              <td className={tdClass}>
                <div className="font-medium text-slate-900">{loc.locationName}</div>
                <div className="text-slate-600">{loc.description}</div>
              </td>
              <td className={`${tdClass} whitespace-nowrap`}>{loc.area}</td>
              <td className={`${tdClass} whitespace-nowrap`}>{loc.locationType}</td>
              <td className={`${tdClass} whitespace-nowrap tabular-nums`}>
                {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
              </td>
              <td className={tdClass}>
                <RowActions
                  label={loc.locationName}
                  onEdit={() => {
                    setEditingId(loc.id);
                    setName(loc.locationName);
                    setDesc(loc.description);
                    setArea(loc.area);
                    setLocationType(loc.locationType);
                    setLat(String(loc.latitude));
                    setLng(String(loc.longitude));
                    scrollToForm(formRef);
                  }}
                  onDelete={() => deleteLocation(loc.id)}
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
  const { cameras, cameraLocations, addCamera, updateCamera, deleteCamera } = useArsas();
  const formRef = useRef<HTMLFormElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [locId, setLocId] = useState(cameraLocations[0]?.id ?? '');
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
    setLocId(cameraLocations[0]?.id ?? '');
    setStatus('online');
    setSpeed('60');
    setInstallDate(TODAY);
    setStreamUrl('');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || streamError) return;
    const payload = {
      cameraName: name.trim(),
      locationId: locId,
      status,
      speedLimitKmh: Math.max(10, Number(speed) || 60),
      installationDate: installDate,
      streamUrl: trimmedStream,
    };
    if (editingId) updateCamera({ id: editingId, ...payload });
    else addCamera(payload);
    reset();
  };

  return (
    <div className="space-y-4">
      <FormCard
        ref={formRef}
        title={editingId ? `Edit camera ${editingId}` : 'Add a camera'}
        isEditing={Boolean(editingId)}
        submitLabel={editingId ? 'Save changes' : 'Add camera'}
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
            <select id={id} value={locId} onChange={(e) => setLocId(e.target.value)} className={inputClass}>
              {JAKARTA_AREAS.map((a) => (
                <optgroup key={a} label={a}>
                  {cameraLocations
                    .filter((loc) => loc.area === a)
                    .map((loc) => (
                      <option key={loc.id} value={loc.id}>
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
        <TableHead columns={['ID', 'Camera', 'Location', 'Speed limit', 'Status', 'Video', 'Installed', 'Actions']} />
        <tbody className="divide-y divide-slate-200">
          {cameras.map((cam) => {
            const loc = cameraLocations.find((l) => l.id === cam.locationId);
            return (
              <tr key={cam.id}>
                <td className={`${tdClass} whitespace-nowrap text-slate-600`}>{cam.id}</td>
                <td className={`${tdClass} font-medium text-slate-900`}>{cam.cameraName}</td>
                <td className={tdClass}>
                  <div>{loc?.locationName ?? cam.locationId}</div>
                  <div className="text-slate-500">{loc?.area}</div>
                </td>
                <td className={`${tdClass} whitespace-nowrap`}>{cam.speedLimitKmh} km/h</td>
                <td className={tdClass}>
                  <StatusBadge status={cam.status} />
                </td>
                <td className={`${tdClass} whitespace-nowrap`} title={cam.streamUrl || undefined}>
                  {cam.streamUrl?.trim() ? 'Stream' : <span className="text-slate-500">Sample footage</span>}
                </td>
                <td className={`${tdClass} whitespace-nowrap`}>{formatDate(cam.installationDate)}</td>
                <td className={tdClass}>
                  <RowActions
                    label={cam.cameraName}
                    onEdit={() => {
                      setEditingId(cam.id);
                      setName(cam.cameraName);
                      setLocId(cam.locationId);
                      setStatus(cam.status);
                      setSpeed(String(cam.speedLimitKmh));
                      setInstallDate(cam.installationDate);
                      setStreamUrl(cam.streamUrl ?? '');
                      scrollToForm(formRef);
                    }}
                    onDelete={() => deleteCamera(cam.id)}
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
/* Vehicle types                                                       */
/* ------------------------------------------------------------------ */

export const VehicleTypesTab: React.FC = () => {
  const { vehicleTypes, addVehicleType, updateVehicleType, deleteVehicleType } = useArsas();
  const formRef = useRef<HTMLFormElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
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
    const payload = { typeName: name.trim(), description: desc.trim() || 'Vehicle type' };
    if (editingId) updateVehicleType({ id: editingId, ...payload });
    else addVehicleType(payload);
    reset();
  };

  return (
    <div className="space-y-4">
      <FormCard
        ref={formRef}
        title={editingId ? `Edit vehicle type ${editingId}` : 'Add a vehicle type'}
        isEditing={Boolean(editingId)}
        submitLabel={editingId ? 'Save changes' : 'Add vehicle type'}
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
            <tr key={vt.id}>
              <td className={`${tdClass} whitespace-nowrap text-slate-600`}>{vt.id}</td>
              <td className={`${tdClass} font-medium text-slate-900`}>{vt.typeName}</td>
              <td className={tdClass}>{vt.description}</td>
              <td className={tdClass}>
                <RowActions
                  label={vt.typeName}
                  onEdit={() => {
                    setEditingId(vt.id);
                    setName(vt.typeName);
                    setDesc(vt.description);
                    scrollToForm(formRef);
                  }}
                  onDelete={() => deleteVehicleType(vt.id)}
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [plate, setPlate] = useState('');
  const [typeId, setTypeId] = useState(vehicleTypes[0]?.id ?? '');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [notes, setNotes] = useState('');

  const reset = () => {
    setEditingId(null);
    setPlate('');
    setTypeId(vehicleTypes[0]?.id ?? '');
    setBrand('');
    setModel('');
    setColor('');
    setNotes('');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plate.trim() || !brand.trim()) return;
    const payload = {
      simulatedIdentifier: plate.trim().toUpperCase().replace(/\s+/g, ' '),
      vehicleTypeId: typeId,
      brand: brand.trim(),
      model: model.trim() || 'Unknown',
      color: color.trim() || 'Unknown',
      notes: notes.trim() || 'No issues on record',
    };
    if (editingId) updateVehicle({ id: editingId, ...payload });
    else addVehicle(payload);
    reset();
  };

  return (
    <div className="space-y-4">
      <FormCard
        ref={formRef}
        title={editingId ? `Edit vehicle ${editingId}` : 'Add a vehicle'}
        isEditing={Boolean(editingId)}
        submitLabel={editingId ? 'Save changes' : 'Add vehicle'}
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
            <select id={id} value={typeId} onChange={(e) => setTypeId(e.target.value)} className={inputClass}>
              {vehicleTypes.map((vt) => (
                <option key={vt.id} value={vt.id}>
                  {vt.typeName}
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
            const vt = vehicleTypes.find((t) => t.id === v.vehicleTypeId);
            return (
              <tr key={v.id}>
                <td className={`${tdClass} whitespace-nowrap`}>
                  <Plate plate={v.simulatedIdentifier} />
                </td>
                <td className={tdClass}>{vt?.typeName ?? v.vehicleTypeId}</td>
                <td className={`${tdClass} whitespace-nowrap font-medium text-slate-900`}>
                  {v.brand} {v.model}
                </td>
                <td className={tdClass}>{v.color}</td>
                <td className={tdClass}>{v.notes}</td>
                <td className={tdClass}>
                  <RowActions
                    label={v.simulatedIdentifier}
                    onEdit={() => {
                      setEditingId(v.id);
                      setPlate(v.simulatedIdentifier);
                      setTypeId(v.vehicleTypeId);
                      setBrand(v.brand);
                      setModel(v.model);
                      setColor(v.color);
                      setNotes(v.notes);
                      scrollToForm(formRef);
                    }}
                    onDelete={() => deleteVehicle(v.id)}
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
  const [editingId, setEditingId] = useState<string | null>(null);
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
    const payload = { typeName: name.trim(), description: desc.trim() || 'Camera event', severity };
    if (editingId) updateEventType({ id: editingId, ...payload });
    else addEventType(payload);
    reset();
  };

  return (
    <div className="space-y-4">
      <FormCard
        ref={formRef}
        title={editingId ? `Edit event type ${editingId}` : 'Add an event type'}
        isEditing={Boolean(editingId)}
        submitLabel={editingId ? 'Save changes' : 'Add event type'}
        onSubmit={submit}
        onCancel={reset}
      >
        <Field label="Name">
          {(id) => <input id={id} required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />}
        </Field>
        <Field label="Priority" hint="High and Critical events appear under 'Events that need action'.">
          {(id) => (
            <select id={id} value={severity} onChange={(e) => setSeverity(e.target.value as EventSeverity)} className={inputClass}>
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
            <tr key={et.id}>
              <td className={`${tdClass} whitespace-nowrap text-slate-600`}>{et.id}</td>
              <td className={`${tdClass} font-medium text-slate-900`}>{et.typeName}</td>
              <td className={tdClass}>
                <SeverityBadge severity={et.severity} />
              </td>
              <td className={tdClass}>{et.description}</td>
              <td className={tdClass}>
                <RowActions
                  label={et.typeName}
                  onEdit={() => {
                    setEditingId(et.id);
                    setName(et.typeName);
                    setDesc(et.description);
                    setSeverity(et.severity);
                    scrollToForm(formRef);
                  }}
                  onDelete={() => deleteEventType(et.id)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </div>
  );
};
