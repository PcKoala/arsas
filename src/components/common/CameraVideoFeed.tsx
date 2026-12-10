import React, { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { Camera, CameraLocation, TrafficEvent, VehicleDetection } from '../../types/arsas';
import { formatTimeHms } from '../../utils/formatters';
import { FALLBACK_SAMPLE, isAllowedStreamUrl, isHlsUrl, sampleVideoFor } from '../../utils/video';

interface CameraVideoFeedProps {
  camera: Camera;
  location?: CameraLocation;
  currentTimeMs: number;
  activeDetection?: VehicleDetection;
  activeEvent?: TrafficEvent;
  size: 'card' | 'focus' | 'fullscreen';
  /** Kept for API compatibility with the old drawn view. */
  isPlaying?: boolean;
}

/** A live stream that has not produced a picture after this long counts as unavailable. */
const STREAM_TIMEOUT_MS = 15_000;

type FeedState = 'loading' | 'ready' | 'unavailable';

/**
 * Camera picture.
 * - With a stream URL (set by an Admin): plays the stream (HLS via hls.js, or native) with
 *   NO simulated overlays. Only a "Live stream" label is shown.
 * - Without one: plays local sample footage, clearly labelled, with the simulated readings.
 * - If the video cannot be played: "Feed unavailable".
 */
export const CameraVideoFeed: React.FC<CameraVideoFeedProps> = ({
  camera,
  location,
  currentTimeMs,
  activeDetection,
  activeEvent,
  size,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamUrl = camera.streamUrl?.trim() ?? '';
  const isLive = streamUrl !== '';
  const isOnline = camera.status === 'online';
  const isLarge = size !== 'card';

  // Camera whose own sample file was missing, so it uses sample-1 instead.
  const [usesFallbackFor, setUsesFallbackFor] = useState<string | null>(null);
  const sampleSrc = usesFallbackFor === camera.id ? FALLBACK_SAMPLE : sampleVideoFor(camera.id);
  const [state, setState] = useState<FeedState>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isOnline) return;

    let cancelled = false;
    let hls: Hls | null = null;
    let timeout: number | undefined;
    setState('loading');

    const fail = () => {
      if (cancelled) return;
      // A missing numbered sample falls back to sample-1 before giving up.
      if (!isLive && sampleSrc !== FALLBACK_SAMPLE) {
        setUsesFallbackFor(camera.id);
        return;
      }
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
    video.addEventListener('error', fail);
    video.addEventListener('loadeddata', ready);

    const playNative = (src: string) => {
      video.src = src;
      video.play().catch(() => {
        /* Autoplay can be refused; the first frame still shows. */
      });
    };

    if (!isLive) {
      playNative(sampleSrc);
    } else if (!isAllowedStreamUrl(streamUrl)) {
      fail();
    } else {
      timeout = window.setTimeout(fail, STREAM_TIMEOUT_MS);
      if (isHlsUrl(streamUrl)) {
        import('hls.js')
          .then(({ default: HlsClass }) => {
            if (cancelled) return;
            if (HlsClass.isSupported()) {
              hls = new HlsClass({ manifestLoadingMaxRetry: 2, levelLoadingMaxRetry: 2 });
              hls.on(HlsClass.Events.ERROR, (_event, data) => {
                if (data.fatal) fail();
              });
              hls.loadSource(streamUrl);
              hls.attachMedia(video);
              video.play().catch(() => {});
            } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
              playNative(streamUrl); // Safari plays HLS itself.
            } else {
              fail();
            }
          })
          .catch(fail);
      } else {
        playNative(streamUrl);
      }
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
  }, [camera.id, isOnline, isLive, streamUrl, sampleSrc, attempt]);

  // Simulated readings are shown on sample footage only, and only near the reading time.
  const showSimulated = isOnline && !isLive && state === 'ready';
  const visibleDetection =
    showSimulated &&
    activeDetection &&
    Math.abs(currentTimeMs - new Date(activeDetection.detectionTime).getTime()) <= 240_000
      ? activeDetection
      : undefined;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-md bg-slate-800 select-none ${
        size === 'fullscreen' ? 'aspect-video max-h-[60vh]' : 'aspect-video'
      }`}
    >
      {isOnline && (
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          muted
          playsInline
          autoPlay
          loop={!isLive}
          preload={size === 'card' ? 'metadata' : 'auto'}
          aria-label={`${camera.cameraName} video${isLive ? '' : ' (sample footage)'}`}
        />
      )}

      {/* Status messages */}
      {!isOnline ? (
        <Message
          title={camera.status === 'offline' ? 'No video signal' : 'Camera under maintenance'}
          text={
            camera.status === 'offline'
              ? 'The camera is offline.'
              : 'Video will return when the work is finished.'
          }
        />
      ) : state === 'unavailable' ? (
        <Message
          title="Feed unavailable"
          text={isLive ? 'The video stream could not be loaded.' : 'The sample footage file could not be found.'}
          action={
            // Cards are buttons themselves, so retry is offered in the larger views only.
            isLarge && (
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
        <Message title={isLive ? 'Connecting to stream…' : 'Loading video…'} />
      ) : null}

      {/* Real stream: label only. Nothing simulated is ever drawn over it. */}
      {isOnline && isLive && state === 'ready' && (
        <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-2">
          <span className="rounded bg-slate-900/70 px-2 py-0.5 text-xs font-medium text-white">Live stream</span>
          {isLarge && location && (
            <span className="max-w-[60%] truncate rounded bg-slate-900/60 px-2 py-0.5 text-xs text-white">
              {location.locationName}
            </span>
          )}
        </div>
      )}

      {/* Sample footage: simulated readings, clearly labelled. */}
      {showSimulated && (
        <>
          <div className="pointer-events-none absolute top-2 right-2 left-2 flex items-start justify-between gap-2">
            <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-slate-800 tabular-nums">
              {formatTimeHms(currentTimeMs)}
            </span>
            <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-slate-800">
              Limit {camera.speedLimitKmh} km/h
            </span>
          </div>
          <div className="pointer-events-none absolute right-2 bottom-2 left-2 flex flex-col items-start gap-1">
            {visibleDetection && (
              <span className="inline-flex max-w-full items-center gap-2 rounded bg-white/95 px-2 py-1 text-xs text-slate-800">
                <span className="text-slate-500">Simulated</span>
                <span className="font-mono font-semibold">{visibleDetection.licensePlate}</span>
                <span
                  className={
                    visibleDetection.detectedSpeed > camera.speedLimitKmh
                      ? 'font-semibold text-red-700'
                      : 'text-slate-700'
                  }
                >
                  {visibleDetection.detectedSpeed} km/h
                </span>
                {isLarge && <span className="truncate text-slate-600">{visibleDetection.vehicleType}</span>}
              </span>
            )}
            {activeEvent && isLarge && (
              <span className="max-w-full truncate rounded bg-white/95 px-2 py-1 text-xs text-slate-800">
                {activeEvent.description}
              </span>
            )}
            <div className="flex w-full items-end justify-between gap-2">
              {isLarge && location ? (
                <span className="max-w-[60%] truncate rounded bg-slate-900/60 px-2 py-0.5 text-xs text-white">
                  {location.locationName}
                </span>
              ) : (
                <span />
              )}
              <span className="rounded bg-slate-900/70 px-2 py-0.5 text-xs font-medium text-white">
                Sample footage
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const Message: React.FC<{ title: string; text?: string; action?: React.ReactNode }> = ({ title, text, action }) => (
  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-800 px-3 text-center text-white">
    <span className="text-base font-semibold">{title}</span>
    {text && <span className="mt-1 text-sm text-slate-200">{text}</span>}
    {action}
  </div>
);
