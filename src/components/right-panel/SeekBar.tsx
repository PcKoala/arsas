import React, { useMemo, useRef } from 'react';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { TIMELINE_END_MS, TIMELINE_START_MS } from '../../data/mockData';
import { formatTimeHms, getSeverityStyles } from '../../utils/formatters';

const SPEEDS: Array<1 | 2 | 4> = [1, 2, 4];

export const SeekBar: React.FC = () => {
  const {
    seekTimeMs,
    setSeekTimeMs,
    isPlaying,
    togglePlay,
    playbackSpeed,
    setPlaybackSpeed,
    filteredEvents,
    eventTypes,
    cameras,
    jumpToEvent,
  } = useArsas();

  const trackRef = useRef<HTMLDivElement | null>(null);
  const totalSpan = TIMELINE_END_MS - TIMELINE_START_MS;
  const progressPct = Math.max(
    0,
    Math.min(100, ((seekTimeMs - TIMELINE_START_MS) / totalSpan) * 100),
  );

  const chronologicalEvents = useMemo(
    () =>
      [...filteredEvents].sort(
        (a, b) => new Date(a.eventTime).getTime() - new Date(b.eventTime).getTime(),
      ),
    [filteredEvents],
  );

  const handleTrackPointer = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setSeekTimeMs(TIMELINE_START_MS + ratio * totalSpan);
  };

  const stepEvent = (direction: 'prev' | 'next') => {
    if (chronologicalEvents.length === 0) return;
    if (direction === 'prev') {
      const earlier = [...chronologicalEvents]
        .reverse()
        .find((ev) => new Date(ev.eventTime).getTime() < seekTimeMs - 1000);
      const target = earlier ?? chronologicalEvents[chronologicalEvents.length - 1];
      jumpToEvent(target.cameraId, target.eventTime);
    } else {
      const later = chronologicalEvents.find(
        (ev) => new Date(ev.eventTime).getTime() > seekTimeMs + 1000,
      );
      const target = later ?? chronologicalEvents[0];
      jumpToEvent(target.cameraId, target.eventTime);
    }
  };

  return (
    <section className="shrink-0 p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Seek</h3>
          <span className="font-mono text-[11px] font-semibold text-cyan-300 tabular-nums">
            {formatTimeHms(seekTimeMs)}
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-500">08:00 – 10:00</span>
      </div>

      {/* Interactive Timeline Track + Event Markers */}
      <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 pt-3 pb-2.5">
        <div
          ref={trackRef}
          onClick={(e) => handleTrackPointer(e.clientX)}
          className="relative h-6 cursor-pointer select-none"
        >
          {/* Base rail */}
          <div className="absolute top-1/2 right-0 left-0 h-1.5 -translate-y-1/2 rounded-full bg-slate-800" />

          {/* Progress fill */}
          <div
            className="absolute top-1/2 left-0 h-1.5 -translate-y-1/2 rounded-full bg-cyan-500/80"
            style={{ width: `${progressPct}%` }}
          />

          {/* Event Markers */}
          {chronologicalEvents.map((ev) => {
            const evMs = new Date(ev.eventTime).getTime();
            const pct = ((evMs - TIMELINE_START_MS) / totalSpan) * 100;
            if (pct < 0 || pct > 100) return null;
            const evType = eventTypes.find((et) => et.id === ev.eventTypeId);
            const cam = cameras.find((c) => c.id === ev.cameraId);
            const sev = getSeverityStyles(evType?.severity ?? 'low');

            return (
              <button
                key={ev.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  jumpToEvent(ev.cameraId, ev.eventTime);
                }}
                title={`${formatTimeHms(ev.eventTime)} • ${evType?.typeName ?? 'Event'} (${
                  cam?.cameraName ?? ev.cameraId
                })`}
                className="absolute top-1/2 z-10 h-3 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-xs transition-transform hover:scale-150"
                style={{ left: `${pct}%`, backgroundColor: sev.markerBg }}
              />
            );
          })}

          {/* Scrubber Thumb */}
          <div
            className="pointer-events-none absolute top-1/2 z-20 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.85)]"
            style={{ left: `${progressPct}%` }}
          />
        </div>

        {/* Range Slider Input for smooth dragging */}
        <input
          type="range"
          min={TIMELINE_START_MS}
          max={TIMELINE_END_MS}
          step={1000}
          value={seekTimeMs}
          onChange={(e) => setSeekTimeMs(Number(e.target.value))}
          aria-label="Timeline seek scrubber"
          className="mt-1 h-1 w-full cursor-pointer accent-cyan-400"
        />

        {/* Playback Controls */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepEvent('prev')}
              title="Previous Filtered Event"
              className="rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/25"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => stepEvent('next')}
              title="Next Filtered Event"
              className="rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 rounded border border-slate-800 bg-slate-900 p-0.5">
            {SPEEDS.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setPlaybackSpeed(spd)}
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold transition ${
                  playbackSpeed === spd
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
