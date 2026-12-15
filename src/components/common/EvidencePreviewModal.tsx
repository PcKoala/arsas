import React from 'react';
import { Crosshair } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { formatDateTime, formatTravelDirection, getColorHex } from '../../utils/formatters';
import { Badge, Button, Modal, Plate } from '../ui';

/** Simulated evidence photo for a plate reading. */
export const EvidencePreviewModal: React.FC = () => {
  const {
    evidenceDetectionId,
    setEvidenceDetectionId,
    vehicleDetections,
    cameras,
    cameraLocations,
    simulatorSessions,
    openCameraDetails,
    getPlate,
    getVehicle,
    getMediaForDetection,
  } = useArsas();

  const detection = evidenceDetectionId
    ? vehicleDetections.find((d) => d.detectionId === evidenceDetectionId)
    : undefined;
  if (!detection) return null;

  const camera = cameras.find((c) => c.cameraId === detection.cameraId);
  const location = cameraLocations.find((l) => l.locationId === camera?.locationId);
  const registered = getVehicle(detection.vehicleId);
  const media = getMediaForDetection(detection.detectionId);
  const session = simulatorSessions.find((s) => s.sessionId === detection.sessionId);
  const limit = camera?.speedLimitKmh ?? 80;
  const speed = detection.detectedSpeed ?? 0;
  const over = speed - limit;
  const close = () => setEvidenceDetectionId(null);

  return (
    <Modal
      open
      onClose={close}
      title="Plate reading"
      subtitle={`${camera?.cameraName ?? detection.cameraId}, ${formatDateTime(detection.detectionTime)}`}
    >
      <div className="space-y-5 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Plate plate={getPlate(detection)} size="lg" />
          {over > 0 && (
            <Badge className="bg-red-50 text-red-700 border-red-200">{over} km/h over the limit</Badge>
          )}
          {registered && <Badge>In vehicle register</Badge>}
        </div>

        {/* Simulated photo */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="relative flex h-52 flex-col justify-between rounded-md bg-slate-200 p-3 md:col-span-2">
            <div className="flex justify-between text-xs text-slate-600">
              <span>{location?.locationName}</span>
              <span className="rounded bg-slate-900/60 px-2 py-0.5 text-white">Simulated photo</span>
            </div>
            <div className="mx-auto flex flex-col items-center rounded border-2 border-navy-700 bg-white/80 px-6 py-4">
              <div className="flex items-center gap-2">
                <span
                  className="h-4 w-4 rounded-full border border-slate-400"
                  style={{ backgroundColor: getColorHex(detection.vehicleColor) }}
                  aria-hidden
                />
                <span className="text-base font-semibold text-slate-900">
                  {detection.vehicleBrand} {detection.vehicleModel}
                </span>
              </div>
              <span className="mt-1 text-sm text-slate-600">
                {detection.vehicleColor} {detection.vehicleType?.toLowerCase()}
              </span>
            </div>
            <div className="text-right text-xs text-slate-600">{formatTravelDirection(detection)}</div>
          </div>

          <div className="flex flex-col justify-between rounded-md border border-slate-200 p-4">
            <div className="text-sm font-medium text-slate-700">Plate close-up</div>
            <div className="my-3 flex items-center justify-center rounded border-2 border-slate-900 bg-white px-3 py-3">
              <span className="font-mono text-xl font-bold tracking-wider text-slate-900">
                {getPlate(detection)}
              </span>
            </div>
            <div className="text-sm text-slate-700">
              Read accuracy{' '}
              <span className="font-semibold text-slate-900">
                {detection.recognitionConfidence != null ? `${detection.recognitionConfidence.toFixed(1)}%` : '—'}
              </span>
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Speed / limit</dt>
            <dd className={`mt-1 font-medium ${over > 0 ? 'text-red-700' : 'text-slate-900'}`}>
              {detection.detectedSpeed ?? '—'} km/h / {limit} km/h
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Direction</dt>
            <dd className="mt-1 text-slate-900">{formatTravelDirection(detection)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Vehicle register note</dt>
            <dd className="mt-1 text-slate-900">{registered ? (registered.notes ?? '—') : 'Not in the vehicle register'}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Simulation session</dt>
            <dd className="mt-1 text-slate-900">{session?.sessionName ?? detection.sessionId}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Evidence file</dt>
            <dd className="mt-1 break-all text-slate-900">
              {media.length > 0 ? media.map((m) => m.mediaReference).join(', ') : '—'}
            </dd>
          </div>
        </dl>

        <div className="flex justify-end">
          <Button
            variant="primary"
            icon={<Crosshair className="h-4 w-4" />}
            onClick={() => {
              close();
              openCameraDetails(detection.cameraId, detection.detectionTime);
            }}
          >
            Open camera at this time
          </Button>
        </div>
      </div>
    </Modal>
  );
};
