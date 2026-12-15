import React, { useMemo, useState } from 'react';
import { Lock, Search, Settings } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { getColorHex } from '../../utils/formatters';
import { typeNameLabel } from '../../data/mappings';
import type { Vehicle } from '../../types/arsas';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Plate,
  TableWrap,
  inputClass,
  tdClass,
  thClass,
} from '../ui';

/** Vehicles whose registry note should stand out to an officer. */
function needsAttention(veh: Vehicle): boolean {
  const n = (veh.notes ?? '').toLowerCase();
  return veh.isWatchlisted === true || n.includes('stolen') || n.includes('expired');
}

export const VehiclesPage: React.FC = () => {
  const { vehicles, vehicleTypes, vehicleDetections, currentUser, openSettings, setEventsTab, setActiveView } =
    useArsas();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (typeFilter !== 'ALL' && String(v.vehicleTypeId) !== typeFilter) return false;
      if (!q) return true;
      return (
        v.simulatedIdentifier.toLowerCase().includes(q) ||
        (v.vehicleBrand ?? '').toLowerCase().includes(q) ||
        (v.vehicleModel ?? '').toLowerCase().includes(q) ||
        (v.vehicleColor ?? '').toLowerCase().includes(q) ||
        (v.notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [vehicles, typeFilter, query]);

  return (
    <div>
      <PageHeader
        title="Vehicles"
        description={`Vehicle register: ${visible.length} of ${vehicles.length} vehicles shown.`}
        actions={
          currentUser.role === 'Admin' ? (
            <Button icon={<Settings className="h-4 w-4" />} onClick={() => openSettings('vehicles')}>
              Edit vehicles in Settings
            </Button>
          ) : (
            <span className="inline-flex items-center gap-2 text-sm text-slate-600">
              <Lock className="h-4 w-4" /> View only
            </span>
          )
        }
      />

      <div className="space-y-4 p-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plate, make, notes"
              aria-label="Search vehicles"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Vehicle type"
            className={`${inputClass} w-auto`}
          >
            <option value="ALL">All vehicle types</option>
            {vehicleTypes.map((vt) => (
              <option key={vt.vehicleTypeId} value={vt.vehicleTypeId}>
                {typeNameLabel(vt.typeName)}
              </option>
            ))}
          </select>
        </div>

        <TableWrap>
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className={thClass}>Plate</th>
              <th className={thClass}>Type</th>
              <th className={thClass}>Make and model</th>
              <th className={thClass}>Colour</th>
              <th className={thClass}>Times seen</th>
              <th className={thClass}>Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <EmptyState title="No vehicles found" description="Try a different search or vehicle type." />
                </td>
              </tr>
            ) : (
              visible.map((veh) => {
                const vt = vehicleTypes.find((t) => t.vehicleTypeId === veh.vehicleTypeId);
                const sightings = vehicleDetections.filter((d) => d.vehicleId === veh.vehicleId).length;
                return (
                  <tr key={veh.vehicleId} className="hover:bg-slate-50">
                    <td className={`${tdClass} whitespace-nowrap`}>
                      <Plate plate={veh.simulatedIdentifier} />
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>{vt ? typeNameLabel(vt.typeName) : '—'}</td>
                    <td className={`${tdClass} whitespace-nowrap font-medium text-slate-900`}>
                      {veh.vehicleBrand} {veh.vehicleModel}
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full border border-slate-400"
                          style={{ backgroundColor: getColorHex(veh.vehicleColor) }}
                          aria-hidden
                        />
                        {veh.vehicleColor}
                      </span>
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      {sightings > 0 ? (
                        <button
                          type="button"
                          className="text-navy-700 hover:underline"
                          title="Show plate readings"
                          onClick={() => {
                            setEventsTab('plates');
                            setActiveView('events');
                          }}
                        >
                          {sightings} {sightings === 1 ? 'time' : 'times'}
                        </button>
                      ) : (
                        <span className="text-slate-500">Not seen</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      {needsAttention(veh) ? (
                        <Badge className="bg-amber-50 text-amber-800 border-amber-200">{veh.notes}</Badge>
                      ) : (
                        veh.notes
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </TableWrap>
      </div>
    </div>
  );
};
