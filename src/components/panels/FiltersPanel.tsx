import React, { useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { JAKARTA_AREAS } from '../../types/arsas';
import { getSeverityStyles, getStatusStyles } from '../../utils/formatters';
import { Button, SlideOver, inputClass } from '../ui';
import { cameraStatusToUi, severityToUi, typeNameLabel } from '../../data/mappings';

/** Number of filter groups that are narrowed down from "everything". */
function useActiveFilterCount() {
  const { cameras, eventTypes, selectedAreas, selectedCameraIds, selectedEventTypeIds } = useArsas();
  return (
    (selectedAreas.length < JAKARTA_AREAS.length ? 1 : 0) +
    (selectedCameraIds.length < cameras.length ? 1 : 0) +
    (selectedEventTypeIds.length < eventTypes.length ? 1 : 0)
  );
}

/** "Filters" button for page headers. Shows how many filter groups are active. */
export const FiltersButton: React.FC = () => {
  const { setFiltersOpen } = useArsas();
  const active = useActiveFilterCount();
  return (
    <Button
      variant={active > 0 ? 'primary' : 'secondary'}
      icon={<SlidersHorizontal className="h-4 w-4" />}
      onClick={() => setFiltersOpen(true)}
    >
      Filters{active > 0 ? ` (${active} active)` : ''}
    </Button>
  );
};

function CheckList<Id extends string | number>({
  title,
  searchPlaceholder,
  items,
  selected,
  onToggle,
  onAll,
  onNone,
}: {
  title: string;
  searchPlaceholder: string;
  items: Array<{ id: Id; label: string; dotClass?: string; hint: string }>;
  selected: Id[];
  onToggle: (id: Id) => void;
  onAll: () => void;
  onNone: () => void;
}) {
  const [query, setQuery] = useState('');
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.label.toLowerCase().includes(q)) : items;
  }, [items, query]);

  return (
    <section className="px-5 py-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">
          {title}{' '}
          <span className="font-normal text-slate-500">
            ({selected.length} of {items.length})
          </span>
        </h3>
        <div className="flex gap-3 text-sm">
          <button type="button" onClick={onAll} className="text-navy-700 hover:underline">
            Select all
          </button>
          <button type="button" onClick={onNone} className="text-slate-600 hover:underline">
            Clear
          </button>
        </div>
      </div>
      {items.length > 6 && (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          className={`${inputClass} mb-2`}
          aria-label={searchPlaceholder}
        />
      )}
      <ul className="space-y-0.5">
        {visible.map((item) => (
          <li key={item.id}>
            <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-slate-50">
              <input
                type="checkbox"
                checked={selected.includes(item.id)}
                onChange={() => onToggle(item.id)}
                className="h-4 w-4 shrink-0 accent-navy-700"
              />
              {item.dotClass && (
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.dotClass}`} aria-hidden />
              )}
              <span className="min-w-0 flex-1 truncate text-slate-800">{item.label}</span>
              <span className="shrink-0 text-xs text-slate-500">{item.hint}</span>
            </label>
          </li>
        ))}
        {visible.length === 0 && <li className="px-2 py-2 text-sm text-slate-500">No match</li>}
      </ul>
    </section>
  );
}

export const FiltersPanel: React.FC = () => {
  const {
    isFiltersOpen,
    setFiltersOpen,
    cameras,
    eventTypes,
    selectedAreas,
    toggleAreaFilter,
    selectAllAreas,
    clearAllAreas,
    getCameraArea,
    selectedCameraIds,
    selectedEventTypeIds,
    toggleCameraFilter,
    selectAllCameras,
    clearAllCameras,
    toggleEventTypeFilter,
    selectAllEventTypes,
    clearAllEventTypes,
    resetAllFilters,
    filteredCameras,
    filteredEvents,
  } = useArsas();
  const active = useActiveFilterCount();

  return (
    <SlideOver
      open={isFiltersOpen}
      onClose={() => setFiltersOpen(false)}
      title="Filters"
      subtitle="Filters apply to the Cameras, Map and Events pages."
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-600">
            Showing {filteredCameras.length} cameras, {filteredEvents.length} events
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={resetAllFilters} disabled={active === 0}>
              Reset
            </Button>
            <Button variant="primary" onClick={() => setFiltersOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      }
    >
      <div className="divide-y divide-slate-200">
        <CheckList
          title="Areas"
          searchPlaceholder="Search areas"
          items={JAKARTA_AREAS.map((area) => ({
            id: area,
            label: area,
            hint: `${cameras.filter((c) => getCameraArea(c.cameraId) === area).length} cameras`,
          }))}
          selected={selectedAreas}
          onToggle={toggleAreaFilter}
          onAll={selectAllAreas}
          onNone={clearAllAreas}
        />
        <CheckList
          title="Cameras"
          searchPlaceholder="Search cameras"
          items={cameras.map((c) => {
            const s = getStatusStyles(cameraStatusToUi(c.cameraStatus));
            return { id: c.cameraId, label: c.cameraName, dotClass: s.dotClass, hint: getCameraArea(c.cameraId) ?? s.label };
          })}
          selected={selectedCameraIds}
          onToggle={toggleCameraFilter}
          onAll={selectAllCameras}
          onNone={clearAllCameras}
        />
        <CheckList
          title="Event types"
          searchPlaceholder="Search event types"
          items={eventTypes.map((et) => {
            const s = getSeverityStyles(severityToUi(et.severity));
            return { id: et.eventTypeId, label: typeNameLabel(et.typeName), dotClass: s.dotClass, hint: s.label };
          })}
          selected={selectedEventTypeIds}
          onToggle={toggleEventTypeFilter}
          onAll={selectAllEventTypes}
          onNone={clearAllEventTypes}
        />
      </div>
    </SlideOver>
  );
};
