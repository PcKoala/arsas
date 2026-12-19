-- =============================================================================
-- 002_changes.sql: schema changes the app needs on top of 001_schema.sql.
-- Run once, after 001.
--
--   1. traffic_events: camera_id (NOT NULL) and a nullable detection_id
--      (from db/proposed_changes.sql). CAMERA_OFFLINE events have no detection.
--   2. Nullable columns for fields the app keeps that the original schema lacks.
--   3. Two functions the app calls with supabase-js rpc() so that a change that
--      writes several rows happens in one transaction. They are SECURITY INVOKER:
--      the caller's RLS policies (004_rls.sql) still apply to every row.
--
-- The extra event types (WATCHLIST_MATCH, WRONG_WAY, RED_LIGHT,
-- MOVEMENT_DETECTED) and the SUV vehicle type are inserted in 005_seed.sql.
-- =============================================================================

BEGIN;

-- 1. traffic_events: camera_id + nullable detection_id -------------------------

ALTER TABLE public.traffic_events
    ADD COLUMN camera_id bigint;

-- Backfill from the linked detection (a no-op on a fresh database).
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

-- Foreign keys are not indexed automatically; events are filtered by camera.
CREATE INDEX idx_event_camera ON public.traffic_events USING btree (camera_id);

-- 2. Extra fields used by the app (all nullable) -------------------------------

ALTER TABLE public.camera_locations
    ADD COLUMN area varchar(30)
        CONSTRAINT camera_locations_area_check CHECK (area IN (
            'Central Jakarta', 'North Jakarta', 'West Jakarta', 'South Jakarta', 'East Jakarta')),
    ADD COLUMN location_type varchar(30)
        CONSTRAINT camera_locations_location_type_check CHECK (location_type IN (
            'Main road', 'Toll gate', 'Toll road', 'Port', 'School zone'));

ALTER TABLE public.cameras
    ADD COLUMN stream_url text;

ALTER TABLE public.vehicles
    ADD COLUMN is_watchlisted boolean;

-- 3. Multi-row writes as single transactions ------------------------------------

-- Sets a camera's status, logs it in camera_status_logs and, for INACTIVE,
-- records a CAMERA_OFFLINE traffic event. Returns the rows it wrote as JSON.
CREATE FUNCTION public.set_camera_status(
    p_camera_id bigint,
    p_status    varchar,
    p_at        timestamptz DEFAULT now(),
    p_notes     text        DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_camera public.cameras;
    v_log    public.camera_status_logs;
    v_event  public.traffic_events;
    v_type   public.event_types;
BEGIN
    UPDATE public.cameras
    SET    camera_status = p_status
    WHERE  camera_id = p_camera_id
    RETURNING * INTO v_camera;

    IF NOT FOUND THEN
        -- Visible but not updated means RLS refused the update.
        IF EXISTS (SELECT 1 FROM public.cameras WHERE camera_id = p_camera_id) THEN
            RAISE EXCEPTION 'Not allowed to change the status of camera %', p_camera_id
                USING ERRCODE = '42501';
        END IF;
        RAISE EXCEPTION 'Camera % not found', p_camera_id USING ERRCODE = 'P0002';
    END IF;

    INSERT INTO public.camera_status_logs (camera_id, camera_status, status_changed_at, notes)
    VALUES (p_camera_id, p_status, p_at, p_notes)
    RETURNING * INTO v_log;

    IF p_status = 'INACTIVE' THEN
        SELECT * INTO v_type FROM public.event_types WHERE type_name = 'CAMERA_OFFLINE';
        IF FOUND THEN
            INSERT INTO public.traffic_events
                (detection_id, camera_id, event_type, description, event_time, event_type_id)
            VALUES
                (NULL, p_camera_id, v_type.type_name,
                 v_camera.camera_name || ' was marked offline by staff.', p_at, v_type.event_type_id)
            RETURNING * INTO v_event;
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'camera',     to_jsonb(v_camera),
        'status_log', to_jsonb(v_log),
        'event',      CASE WHEN v_event.event_id IS NULL THEN NULL ELSE to_jsonb(v_event) END
    );
END;
$$;

-- Records one simulated detection with its evidence image and its traffic event.
-- The plate is not stored on the detection: it comes from vehicles.simulated_identifier.
CREATE FUNCTION public.record_simulated_detection(
    p_camera_id              bigint,
    p_vehicle_id             bigint,
    p_session_id             bigint,
    p_detection_time         timestamptz,
    p_detected_speed         numeric,
    p_travel_direction       varchar,
    p_recognition_confidence numeric,
    p_event_type_name        varchar,
    p_event_description      text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_camera    public.cameras;
    v_vehicle   public.vehicles;
    v_vtype     public.vehicle_types;
    v_etype     public.event_types;
    v_detection public.vehicle_detections;
    v_media     public.detection_media;
    v_event     public.traffic_events;
BEGIN
    SELECT * INTO v_camera FROM public.cameras WHERE camera_id = p_camera_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Camera % not found', p_camera_id USING ERRCODE = 'P0002';
    END IF;
    SELECT * INTO v_vehicle FROM public.vehicles WHERE vehicle_id = p_vehicle_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Vehicle % not found', p_vehicle_id USING ERRCODE = 'P0002';
    END IF;
    SELECT * INTO v_etype FROM public.event_types WHERE type_name = p_event_type_name;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Event type % not found', p_event_type_name USING ERRCODE = 'P0002';
    END IF;
    SELECT * INTO v_vtype FROM public.vehicle_types WHERE vehicle_type_id = v_vehicle.vehicle_type_id;

    INSERT INTO public.vehicle_detections
        (camera_id, vehicle_type, vehicle_brand, vehicle_model, vehicle_color, detection_time,
         travel_direction, detected_speed, recognition_confidence, additional_data,
         vehicle_id, vehicle_type_id, session_id)
    VALUES
        (p_camera_id, v_vtype.type_name, v_vehicle.vehicle_brand, v_vehicle.vehicle_model,
         v_vehicle.vehicle_color, p_detection_time, left(p_travel_direction, 20), p_detected_speed,
         p_recognition_confidence, '{"simulated": true}'::jsonb,
         p_vehicle_id, v_vehicle.vehicle_type_id, p_session_id)
    RETURNING * INTO v_detection;

    INSERT INTO public.detection_media (detection_id, media_type, media_reference, captured_at, description)
    VALUES (v_detection.detection_id, 'IMAGE',
            'EVD_SIM_' || v_detection.detection_id || '_' || split_part(v_camera.camera_name, ' ', 1) || '.jpg',
            p_detection_time, 'Plate capture (simulated)')
    RETURNING * INTO v_media;

    INSERT INTO public.traffic_events
        (detection_id, camera_id, event_type, description, event_time, event_type_id)
    VALUES
        (v_detection.detection_id, p_camera_id, v_etype.type_name, p_event_description,
         p_detection_time, v_etype.event_type_id)
    RETURNING * INTO v_event;

    RETURN jsonb_build_object(
        'detection', to_jsonb(v_detection),
        'media',     jsonb_build_array(to_jsonb(v_media)),
        'event',     to_jsonb(v_event)
    );
END;
$$;

-- Only signed-in users may call these (RLS then decides what they may write).
REVOKE EXECUTE ON FUNCTION public.set_camera_status(bigint, varchar, timestamptz, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.record_simulated_detection(
    bigint, bigint, bigint, timestamptz, numeric, varchar, numeric, varchar, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_camera_status(bigint, varchar, timestamptz, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_simulated_detection(
    bigint, bigint, bigint, timestamptz, numeric, varchar, numeric, varchar, text) TO authenticated;

COMMIT;
