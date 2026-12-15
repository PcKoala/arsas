import React, { useMemo } from 'react';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { TIMELINE_END_MS, TIMELINE_START_MS } from '../../config/app';
import { formatTimeHms, getSeverityStyles } from '../../utils/formatters';
import { typeNameLabel } from '../../data/mappings';

const SPEEDS: Array<1 | 2 | 4> = [1, 2, 4];

/**
 * Playback timeline for the simulated recording window. Event markers can be clicked to
 * jump to that moment; Previous/Next step through events that match the current filters.
 */
export const PlaybackBar: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const {
    seekTimeMs,
    setSeekTimeMs,
    isPlaying,
    togglePlay,
    playbackSpeed,
    setPlaybackSpeed,
    filteredEvents,
    cameras,
    jumpToEvent,
    getEventType,
    getEventSeverity,
  } = useArsas();

  const totalSpan = TIMELINE_END_MS - TIMELINE_START_MS;
  const chronological = useMemo(
    () =>
      [...filteredEvents].sort(
        (a, b) => new Date(a.eventTime).getTime() - new Date(b.eventTime).getTime(),
      ),
    [filteredEvents],
  );

  const stepEvent = (direction: 'prev' | 'next') => {
    if (chronological.length === 0) return;
    const target =
      direction === 'prev'
        ? ([...chronological].reverse().find((ev) => new Date(ev.eventTime).getTime() < seekTimeMs - 1000) ??
          chronological[chronological.length - 1])
        : (chronological.find((ev) => new Date(ev.eventTime).getTime() > seekTimeMs + 1000) ??
          chronological[0]);
    jumpToEvent(target.cameraId, target.eventTime);
  };

  const controls = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => stepEvent('prev')}
        aria-label="Previous event"
        title="Previous event"
        className="rounded-md border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-50"
      >
        <SkipBack className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={togglePlay}
        className="inline-flex min-w-[88px] items-center justify-center gap-2 rounded-md bg-navy-700 px-3 py-2 text-sm font-medium text-white hover:bg-navy-800"
      >
        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        {isPlaying ? 'Pause' : 'Play'}
      </button>
      <button
        type="button"
        onClick={() => stepEvent('next')}
        aria-label="Next event"
        title="Next event"
        className="rounded-md border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-50"
      >
        <SkipForward className="h-4 w-4" />
      </button>
      <div
        className="ml-1 flex items-center rounded-md border border-slate-300 bg-white p-0.5"
        role="group"
        aria-label="Playback speed"
      >
        {SPEEDS.map((spd) => (
          <button
            key={spd}
            type="button"
            onClick={() => setPlaybackSpeed(spd)}
            aria-pressed={playbackSpeed === spd}
            className={`rounded px-2 py-1 text-sm ${
              playbackSpeed === spd ? 'bg-navy-700 text-white' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {spd}×
          </button>
        ))}
      </div>
    </div>
  );

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <div className="text-sm text-slate-600">
          Playback time{' '}
          <span className="font-semibold text-slate-900 tabular-nums">{formatTimeHms(seekTimeMs)}</span>
        </div>
        {controls}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-sm font-semibold text-slate-900">Playback</span>
        <span className="text-sm text-slate-600">
          <span className="font-semibold text-slate-900 tabular-nums">{formatTimeHms(seekTimeMs)}</span>{' '}
          (08:00 – 10:00)
        </span>
      </div>

      {/* Event markers above the slider */}
      <div className="relative mx-2 h-4" aria-hidden>
        {chronological.map((ev) => {
          const pct = ((new Date(ev.eventTime).getTime() - TIMELINE_START_MS) / totalSpan) * 100;
          if (pct < 0 || pct > 100) return null;
          const et = getEventType(ev);
          const cam = cameras.find((c) => c.cameraId === ev.cameraId);
          return (
            <button
              key={ev.eventId}
              type="button"
              tabIndex={-1}
              onClick={() => jumpToEvent(ev.cameraId, ev.eventTime)}
              title={`${formatTimeHms(ev.eventTime)} — ${(et ? typeNameLabel(et.typeName) : 'Event')} (${cam?.cameraName ?? 'Unknown camera'})`}
              className="absolute top-0.5 h-3 w-1.5 -translate-x-1/2 rounded-sm"
              style={{ left: `${pct}%`, backgroundColor: getSeverityStyles(getEventSeverity(ev)).markerBg }}
            />
          );
        })}
      </div>
      <input
        type="range"
        min={TIMELINE_START_MS}
        max={TIMELINE_END_MS}
        step={1000}
        value={seekTimeMs}
        onChange={(e) => setSeekTimeMs(Number(e.target.value))}
        aria-label="Playback position"
        aria-valuetext={formatTimeHms(seekTimeMs)}
        className="w-full cursor-pointer accent-navy-700"
      />
      <div className="mt-0.5 flex justify-between text-xs text-slate-500">
        <span>08:00</span>
        <span>09:00</span>
        <span>10:00</span>
      </div>
      <div className="mt-3">{controls}</div>
    </div>
  );
};
