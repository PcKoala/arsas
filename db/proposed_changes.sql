-- =============================================================================
-- PROPOSED schema changes. NOT APPLIED. For review by the team before running.
-- Base: db/test_db_localhost-2026_12_10_17_00_44-dump.sql
-- =============================================================================
--
-- Why
-- ---
-- 1. traffic_events.detection_id is NOT NULL, but some events have no vehicle
--    detection (e.g. CAMERA_OFFLINE when staff mark a camera offline).
--    -> make detection_id nullable and add camera_id so every event still
--       belongs to a camera.
-- 2. The app uses event types the seed does not have (WATCHLIST_MATCH,
--    WRONG_WAY, RED_LIGHT, MOVEMENT_DETECTED) and a vehicle type SUV.
--    The app looks event types up by type_name, so ids do not matter.
--
-- Everything runs in one transaction: if any step fails, nothing changes.

BEGIN;

-- 1. traffic_events: camera_id + nullable detection_id -----------------------

ALTER TABLE public.traffic_events
    ADD COLUMN camera_id bigint;

-- Backfill from the linked detection (every existing row has one).
UPDATE public.traffic_events AS te
SET    camera_id = vd.camera_id
FROM   public.vehicle_detections AS vd
WHERE  vd.detection_id = te.detection_id
  AND  te.camera_id IS NULL;

ALTER TABLE public.traffic_events
    ALTER COLUMN camera_id SET NOT NULL,
    ALTER COLUMN detection_id DROP NOT NULL,
    ADD CONSTRAINT traffic_events_camera_id_fkey
        FOREIGN KEY (camera_id) REFERENCES public.cameras(camera_id);

-- Postgres does not index foreign keys automatically; the app filters events
-- by camera, so index it (like idx_event_detection for detection_id).
CREATE INDEX idx_event_camera ON public.traffic_events USING btree (camera_id);

-- Open question for review: should the app also check that, when detection_id
-- is set, camera_id equals that detection's camera_id? A CHECK constraint
-- cannot look at another table; it would need a trigger. The app keeps them
-- consistent today.

-- 2. Event types and vehicle type used by the app ------------------------------

INSERT INTO public.event_types (type_name, description, severity) VALUES
    ('WATCHLIST_MATCH',   'Plate matches a vehicle on the watchlist or with a registry note.', 'MEDIUM'),
    ('WRONG_WAY',         'Vehicle driving against the direction of traffic.',                'CRITICAL'),
    ('RED_LIGHT',         'Vehicle crossed the stop line while the traffic light was red.',   'HIGH'),
    ('MOVEMENT_DETECTED', 'Camera detected movement in a monitored lane.',                     'LOW')
ON CONFLICT (type_name) DO NOTHING;

INSERT INTO public.vehicle_types (type_name, description) VALUES
    ('SUV', 'Sport utility vehicles')
ON CONFLICT (type_name) DO NOTHING;

COMMIT;

-- Rollback (if needed, before any event without a detection is stored):
--   BEGIN;
--   DROP INDEX public.idx_event_camera;
--   ALTER TABLE public.traffic_events DROP CONSTRAINT traffic_events_camera_id_fkey,
--                                     DROP COLUMN camera_id,
--                                     ALTER COLUMN detection_id SET NOT NULL;
--   DELETE FROM public.event_types WHERE type_name IN
--       ('WATCHLIST_MATCH','WRONG_WAY','RED_LIGHT','MOVEMENT_DETECTED');
--   DELETE FROM public.vehicle_types WHERE type_name = 'SUV';
--   COMMIT;
