import React, { useMemo, useState } from 'react';
import { Database, Lock, Search, Settings } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { getColorHex } from '../../utils/formatters';

export const VehicleDbView: React.FC = () => {
  const { vehicles, vehicleTypes, vehicleDetections, currentUser, setActiveView } = useArsas();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const filteredVehicles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (typeFilter !== 'ALL' && v.vehicleTypeId !== typeFilter) return false;
      if (!q) return true;
      return (
        v.simulatedIdentifier.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.color.toLowerCase().includes(q) ||
        v.notes.toLowerCase().includes(q)
      );
    });
  }, [vehicles, typeFilter, query]);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/50 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Database className="h-4 w-4 text-emerald-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Veh DB — Registered Vehicle Registry
            </h2>
            <p className="text-[11px] text-slate-400">
              {filteredVehicles.length} of {vehicles.length} registered identifiers
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Vehicle Types</option>
            {vehicleTypes.map((vt) => (
              <option key={vt.id} value={vt.id}>
                {vt.typeName}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plate, make, notes..."
              className="w-52 rounded-lg border border-slate-800 bg-slate-950 py-1.5 pr-3 pl-8 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          {currentUser.role === 'Admin' ? (
            <button
              type="button"
              onClick={() => setActiveView('master-config')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25"
            >
              <Settings className="h-3.5 w-3.5" />
              Manage in Master Config
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-[11px] text-slate-400">
              <Lock className="h-3 w-3" />
              Read-Only
            </span>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto p-4">
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-3.5 py-2.5">Identifier / Plate</th>
                <th className="px-3.5 py-2.5">Vehicle Type</th>
                <th className="px-3.5 py-2.5">Brand &amp; Model</th>
                <th className="px-3.5 py-2.5">Color</th>
                <th className="px-3.5 py-2.5">ANPR Sightings</th>
                <th className="px-3.5 py-2.5">Audit Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredVehicles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                    No registered vehicles match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredVehicles.map((veh) => {
                  const vType = vehicleTypes.find((vt) => vt.id === veh.vehicleTypeId);
                  const sightings = vehicleDetections.filter(
                    (d) => d.licensePlate.toUpperCase() === veh.simulatedIdentifier.toUpperCase(),
                  ).length;
                  const isAlertNote =
                    veh.notes.toLowerCase().includes('watchlist') ||
                    veh.notes.toLowerCase().includes('stolen') ||
                    veh.notes.toLowerCase().includes('expired');

                  return (
                    <tr key={veh.id} className="transition hover:bg-slate-800/50">
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
                          {veh.simulatedIdentifier}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap text-slate-300">
                        {vType?.typeName ?? veh.vehicleTypeId}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap font-medium text-slate-100">
                        {veh.brand} <span className="text-slate-400">{veh.model}</span>
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 text-slate-300">
                          <span
                            className="h-3 w-3 rounded-full border border-slate-600"
                            style={{ backgroundColor: getColorHex(veh.color) }}
                          />
                          {veh.color}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap font-mono">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] ${
                            sightings > 0
                              ? 'bg-cyan-500/15 text-cyan-300'
                              : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {sightings} hits
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[11px] ${
                            isAlertNote
                              ? 'border border-amber-500/35 bg-amber-500/15 text-amber-300'
                              : 'text-slate-300'
                          }`}
                        >
                          {veh.notes}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
