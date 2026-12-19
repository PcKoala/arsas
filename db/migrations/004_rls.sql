-- =============================================================================
-- 004_rls.sql: row level security. Run once, after 003.
--
-- Every table has RLS on. Policies apply to signed-in users ("authenticated")
-- only; there are none for "anon", and anon's table privileges are revoked.
-- Each policy checks the caller's role from public.profiles through
-- private.current_app_role(). A user whose role is NULL matches no policy,
-- so they can read and write nothing.
--
--   Role      | Master data*  | cameras             | maintenance, status logs, | detections, media,
--             |               |                     | simulator sessions        | traffic events
--   ----------+---------------+---------------------+---------------------------+-------------------
--   admin     | CRUD          | CRUD                | CRUD                      | CRUD
--   operator  | read          | read, update status | read, insert, update      | read, insert
--   viewer    | read          | read                | read                      | read
--
--   * camera_locations, vehicle_types, vehicles, event_types
--
--   profiles: everyone reads their own row; Admin reads all and changes the
--   role of other users (not their own). Nobody else can update profiles.
-- =============================================================================

BEGIN;

-- No access at all for anonymous (signed-out) requests.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;

-- Master data: Admin full CRUD, everyone with a role reads.

ALTER TABLE public.camera_locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY camera_locations_select ON public.camera_locations FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY camera_locations_insert ON public.camera_locations FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY camera_locations_update ON public.camera_locations FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin')
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY camera_locations_delete ON public.camera_locations FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

ALTER TABLE public.vehicle_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY vehicle_types_select ON public.vehicle_types FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY vehicle_types_insert ON public.vehicle_types FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY vehicle_types_update ON public.vehicle_types FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin')
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY vehicle_types_delete ON public.vehicle_types FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY vehicles_select ON public.vehicles FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY vehicles_insert ON public.vehicles FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY vehicles_update ON public.vehicles FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin')
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY vehicles_delete ON public.vehicles FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

ALTER TABLE public.event_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY event_types_select ON public.event_types FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY event_types_insert ON public.event_types FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY event_types_update ON public.event_types FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin')
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY event_types_delete ON public.event_types FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

-- Cameras: Admin full CRUD. Operator may update, but only camera_status
-- (enforced by the trigger below; RLS cannot limit columns per role).

ALTER TABLE public.cameras ENABLE ROW LEVEL SECURITY;
CREATE POLICY cameras_select ON public.cameras FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY cameras_insert ON public.cameras FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY cameras_update ON public.cameras FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator'))
    WITH CHECK ((SELECT private.current_app_role()) IN ('admin', 'operator'));
CREATE POLICY cameras_delete ON public.cameras FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

-- Operations: Operator inserts and updates; only Admin deletes.

ALTER TABLE public.camera_maintenance ENABLE ROW LEVEL SECURITY;
CREATE POLICY camera_maintenance_select ON public.camera_maintenance FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY camera_maintenance_insert ON public.camera_maintenance FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) IN ('admin', 'operator'));
CREATE POLICY camera_maintenance_update ON public.camera_maintenance FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator'))
    WITH CHECK ((SELECT private.current_app_role()) IN ('admin', 'operator'));
CREATE POLICY camera_maintenance_delete ON public.camera_maintenance FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

ALTER TABLE public.camera_status_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY camera_status_logs_select ON public.camera_status_logs FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY camera_status_logs_insert ON public.camera_status_logs FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) IN ('admin', 'operator'));
CREATE POLICY camera_status_logs_update ON public.camera_status_logs FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator'))
    WITH CHECK ((SELECT private.current_app_role()) IN ('admin', 'operator'));
CREATE POLICY camera_status_logs_delete ON public.camera_status_logs FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

ALTER TABLE public.simulator_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY simulator_sessions_select ON public.simulator_sessions FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY simulator_sessions_insert ON public.simulator_sessions FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) IN ('admin', 'operator'));
CREATE POLICY simulator_sessions_update ON public.simulator_sessions FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator'))
    WITH CHECK ((SELECT private.current_app_role()) IN ('admin', 'operator'));
CREATE POLICY simulator_sessions_delete ON public.simulator_sessions FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

-- Detections, media and events: Operator inserts; only Admin updates or deletes.

ALTER TABLE public.vehicle_detections ENABLE ROW LEVEL SECURITY;
CREATE POLICY vehicle_detections_select ON public.vehicle_detections FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY vehicle_detections_insert ON public.vehicle_detections FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) IN ('admin', 'operator'));
CREATE POLICY vehicle_detections_update ON public.vehicle_detections FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin')
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY vehicle_detections_delete ON public.vehicle_detections FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

ALTER TABLE public.detection_media ENABLE ROW LEVEL SECURITY;
CREATE POLICY detection_media_select ON public.detection_media FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY detection_media_insert ON public.detection_media FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) IN ('admin', 'operator'));
CREATE POLICY detection_media_update ON public.detection_media FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin')
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY detection_media_delete ON public.detection_media FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

ALTER TABLE public.traffic_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY traffic_events_select ON public.traffic_events FOR SELECT TO authenticated
    USING ((SELECT private.current_app_role()) IN ('admin', 'operator', 'viewer'));
CREATE POLICY traffic_events_insert ON public.traffic_events FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.current_app_role()) IN ('admin', 'operator'));
CREATE POLICY traffic_events_update ON public.traffic_events FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin')
    WITH CHECK ((SELECT private.current_app_role()) = 'admin');
CREATE POLICY traffic_events_delete ON public.traffic_events FOR DELETE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin');

-- Operators may change only cameras.camera_status. Any other column change by a
-- signed-in non-admin is refused with "insufficient privilege" (42501).
-- Changes made without a signed-in user (SQL editor, service role) are allowed.
CREATE FUNCTION private.guard_camera_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF (SELECT auth.uid()) IS NOT NULL
       AND (SELECT private.current_app_role()) IS DISTINCT FROM 'admin'
       AND (to_jsonb(NEW) - 'camera_status') IS DISTINCT FROM (to_jsonb(OLD) - 'camera_status')
    THEN
        RAISE EXCEPTION 'Only an admin can change camera details; operators can change the status only'
            USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION private.guard_camera_update() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER cameras_guard_update
    BEFORE UPDATE ON public.cameras
    FOR EACH ROW EXECUTE FUNCTION private.guard_camera_update();

-- Profiles ------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
    USING (id = (SELECT auth.uid()) OR (SELECT private.current_app_role()) = 'admin');

-- Admins change other users' roles; never their own (so an admin cannot lock
-- themselves out, and there is always at least the acting admin left).
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated
    USING ((SELECT private.current_app_role()) = 'admin' AND id <> (SELECT auth.uid()))
    WITH CHECK ((SELECT private.current_app_role()) = 'admin' AND id <> (SELECT auth.uid()));

-- Rows are created by the sign-up trigger and removed with the auth user.
-- Signed-in users may update the role column only (and only as admin, above).
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM authenticated;
GRANT UPDATE (role) ON public.profiles TO authenticated;

COMMIT;
