import React, { useCallback, useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { Camera, CameraLocation } from '../../types/arsas';
import { formatDateTime, formatTimeHms } from '../../utils/formatters';
import type { SignalState } from '../../simulation/engine';
import { isAllowedStreamUrl, isHlsUrl } from '../../utils/video';
import { TrafficSimulation } from './TrafficSimulation';

type FeedSize = 'card' | 'focus' | 'fullscreen';

interface CameraVideoFeedProps {
  camera: Camera;
  location?: CameraLocation;
  currentTimeMs: number;
  size: FeedSize;
}

/**
 * Cameras shown with the pole-mounted (ETLE-style) perspective view.
 * Preview: one camera for approval before it is applied to all cameras.
 */
const PERSPECTIVE_CAMERA_IDS = new Set(['CAM-03']);

/** A live stream that has not produced a picture after this long counts as unavailable. */
const STREAM_TIMEOUT_MS = 15_000;

/**
 * Camera picture.
 * - Offline: "Feed unavailable". Under maintenance: its status.
 * - With a stream address (set by an Admin): plays the stream with NO simulated overlay,
 *   only a "Live stream" label.
 * - Without one: an animated traffic simulation, labelled "Simulation".
 */
export const CameraVideoFeed: React.FC<CameraVideoFeedProps> = ({ camera, location, currentTimeMs, size }) => {
  const streamUrl = camera.streamUrl?.trim() ?? '';
  const isLarge = size !== 'card';

  let content: React.ReactNode;
  if (camera.status === 'offline') {
    content = <Message title="Feed unavailable" text="The camera is offline." />;
  } else if (camera.status === 'maintenance') {
    content = <Message title="Camera under maintenance" text="Video will return when the work is finished." />;
  } else if (streamUrl) {
    content = (
      <StreamPlayer
        key={streamUrl}
        url={streamUrl}
        label={`${camera.cameraName} video`}
        locationName={isLarge ? location?.locationName : undefined}
        allowRetry={isLarge}
      />
    );
  } else if (PERSPECTIVE_CAMERA_IDS.has(camera.id)) {
    content = <PerspectiveFeed camera={camera} location={location} currentTimeMs={currentTimeMs} size={size} />;
  } else {
    content = (
      <>
        <TrafficSimulation
          cameraId={camera.id}
          speedLimitKmh={camera.speedLimitKmh}
          locationType={location?.locationType}
          size={size}
          label={`${camera.cameraName}: traffic simulation`}
        />
        <div className="pointer-events-none absolute top-2 right-2 left-2 flex items-start justify-between gap-2">
          <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-slate-800 tabular-nums">
            {formatTimeHms(currentTimeMs)}
          </span>
          <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-slate-800">
            Limit {camera.speedLimitKmh} km/h
          </span>
        </div>
        <div className="pointer-events-none absolute right-2 bottom-2 left-2 flex items-end justify-between gap-2">
          {isLarge && location ? (
            <span className="max-w-[60%] truncate rounded bg-slate-900/60 px-2 py-0.5 text-xs text-white">
              {location.locationName}
            </span>
          ) : (
            <span />
          )}
          <span className="rounded bg-slate-900/75 px-2 py-0.5 text-xs font-medium text-white">Simulation</span>
        </div>
      </>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-md bg-slate-800 select-none ${
        size === 'fullscreen' ? 'aspect-video max-h-[60vh]' : 'aspect-video'
      }`}
    >
      {content}
    </div>
  );
};

const SIGNAL_STYLE: Record<SignalState, { label: string; color: string }> = {
  green: { label: 'Green', color: '#22c55e' },
  amber: { label: 'Amber', color: '#f59e0b' },
  red: { label: 'Red', color: '#ef4444' },
};

/**
 * Pole-mounted camera view with an ETLE-style overlay: camera ID, location, date and time,
 * traffic light, speed limit and the "Simulation" label. The clock and light are updated
 * straight from the animation, without re-rendering React.
 */
const PerspectiveFeed: React.FC<{
  camera: Camera;
  location?: CameraLocation;
  currentTimeMs: number;
  size: FeedSize;
}> = ({ camera, location, currentTimeMs, size }) => {
  const timeRef = useRef<HTMLSpanElement | null>(null);
  const dotRef = useRef<HTMLSpanElement | null>(null);
  const signalTextRef = useRef<HTMLSpanElement | null>(null);
  // The clock starts at the app's playback time and runs with the animation.
  const clock = useRef<{ base: number; startT: number | null; lastT: number | null }>({
    base: currentTimeMs,
    startT: null,
    lastT: null,
  });
  useEffect(() => {
    clock.current.base = currentTimeMs;
    clock.current.startT = clock.current.lastT;
  }, [currentTimeMs]);

  const onFrame = useCallback((t: number, signal?: SignalState) => {
    const c = clock.current;
    if (c.startT === null) c.startT = t;
    c.lastT = t;
    const text = formatDateTime(c.base + (t - c.startT) * 1000);
    if (timeRef.current && timeRef.current.textContent !== text) timeRef.current.textContent = text;
    if (signal && dotRef.current && dotRef.current.dataset.state !== signal) {
      dotRef.current.dataset.state = signal;
      dotRef.current.style.backgroundColor = SIGNAL_STYLE[signal].color;
      if (signalTextRef.current) signalTextRef.current.textContent = SIGNAL_STYLE[signal].label;
    }
  }, []);

  const small = size === 'card';
  const chip = `rounded bg-slate-950/65 px-2 py-0.5 text-white ${small ? 'text-[11px]' : 'text-xs'}`;

  return (
    <>
      <TrafficSimulation
        cameraId={camera.id}
        speedLimitKmh={camera.speedLimitKmh}
        locationType={location?.locationType}
        size={size}
        view="perspective"
        onFrame={onFrame}
        label={`${camera.cameraName}: traffic simulation, view from a camera on a traffic-light pole`}
      />
      <div className="pointer-events-none absolute top-2 right-2 left-2 flex items-start justify-between gap-2">
        <div className={`${chip} min-w-0 max-w-[60%] leading-snug`}>
          <div className="font-semibold">{camera.id}</div>
          {location && <div className="truncate">{location.locationName}</div>}
        </div>
        <span ref={timeRef} className={`${chip} shrink-0 tabular-nums`}>
          {formatDateTime(currentTimeMs)}
        </span>
      </div>
      <div className="pointer-events-none absolute right-2 bottom-2 left-2 flex items-end justify-between gap-2">
        <span className={`${chip} inline-flex items-center gap-1.5`}>
          <span ref={dotRef} className="h-2 w-2 rounded-full bg-slate-400" aria-hidden />
          <span>
            Signal <span ref={signalTextRef}>–</span>
          </span>
          <span className="text-slate-300">·</span>
          <span>Limit {camera.speedLimitKmh} km/h</span>
        </span>
        <span className={`${chip} font-medium`}>Simulation</span>
      </div>
    </>
  );
};

/** Plays an Admin-provided stream. Nothing simulated is ever drawn over it. */
const StreamPlayer: React.FC<{
  url: string;
  label: string;
  locationName?: string;
  allowRetry: boolean;
}> = ({ url, label, locationName, allowRetry }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    let hls: Hls | null = null;
    setState('loading');

    const fail = () => {
      if (cancelled) return;
      window.clearTimeout(timeout);
      hls?.destroy();
      hls = null;
      setState('unavailable');
    };
    const ready = () => {
      if (cancelled) return;
      window.clearTimeout(timeout);
      setState('ready');
    };
    const timeout = window.setTimeout(fail, STREAM_TIMEOUT_MS);
    video.addEventListener('error', fail);
    video.addEventListener('loadeddata', ready);

    const playNative = (src: string) => {
      video.src = src;
      video.play().catch(() => {
        /* Autoplay can be refused; the first frame still shows. */
      });
    };

    if (!isAllowedStreamUrl(url)) {
      fail();
    } else if (isHlsUrl(url)) {
      // hls.js is loaded only when a camera actually has an HLS stream.
      import('hls.js')
        .then(({ default: HlsClass }) => {
          if (cancelled) return;
          if (HlsClass.isSupported()) {
            hls = new HlsClass({ manifestLoadingMaxRetry: 2, levelLoadingMaxRetry: 2 });
            hls.on(HlsClass.Events.ERROR, (_event, data) => {
              if (data.fatal) fail();
            });
            hls.loadSource(url);
            hls.attachMedia(video);
            video.play().catch(() => {});
          } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
            playNative(url); // Safari plays HLS itself.
          } else {
            fail();
          }
        })
        .catch(fail);
    } else {
      playNative(url);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      video.removeEventListener('error', fail);
      video.removeEventListener('loadeddata', ready);
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [url, attempt]);

  return (
    <>
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        muted
        playsInline
        autoPlay
        preload="auto"
        aria-label={label}
      />
      {state === 'unavailable' ? (
        <Message
          title="Feed unavailable"
          text="The video stream could not be loaded."
          action={
            // Cards are buttons themselves, so retry is offered in the larger views only.
            allowRetry && (
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="mt-3 rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-900 hover:bg-slate-100"
              >
                Try again
              </button>
            )
          }
        />
      ) : state === 'loading' ? (
        <Message title="Connecting to stream…" />
      ) : (
        <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-2">
          <span className="rounded bg-slate-900/70 px-2 py-0.5 text-xs font-medium text-white">Live stream</span>
          {locationName && (
            <span className="max-w-[60%] truncate rounded bg-slate-900/60 px-2 py-0.5 text-xs text-white">
              {locationName}
            </span>
          )}
        </div>
      )}
    </>
  );
};

const Message: React.FC<{ title: string; text?: string; action?: React.ReactNode }> = ({ title, text, action }) => (
  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-800 px-3 text-center text-white">
    <span className="text-base font-semibold">{title}</span>
    {text && <span className="mt-1 text-sm text-slate-200">{text}</span>}
    {action}
  </div>
);
