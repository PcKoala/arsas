-- =============================================================================
-- 003_auth.sql: user profiles and app roles. Run once, after 002.
--
-- Accounts live in Supabase Auth (auth.users). Every account gets one row in
-- public.profiles, created by a trigger with role NULL. A user with no role
-- has no access to any data (see 004_rls.sql) until an admin assigns one.
--
-- The role is read ONLY from public.profiles, never from user_metadata:
-- users can edit their own user_metadata, so it must not grant anything.
--
-- First admin: after this file has run and you have signed up in the app,
-- run this once in the SQL editor (it runs as postgres, so RLS does not apply):
--   UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
-- =============================================================================

BEGIN;

-- Helpers live in a schema the Data API does not expose.
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated;

-- Profiles ----------------------------------------------------------------------

CREATE TABLE public.profiles (
    id         uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    full_name  varchar(100),
    -- Copy of auth.users.email so admins can list users (auth.users is not exposed).
    email      varchar(255),
    badge_id   varchar(20),
    role       varchar(20)
        CONSTRAINT profiles_role_check CHECK (role IN ('admin', 'operator', 'viewer')),
    created_at timestamptz NOT NULL DEFAULT now()
);

-- The Users tab lists pending (role IS NULL) accounts first.
CREATE INDEX idx_profiles_role ON public.profiles USING btree (role);

-- Caller's role ---------------------------------------------------------------------

-- SECURITY DEFINER so RLS policies on profiles do not recurse into themselves.
-- It only ever returns the role of the calling user (auth.uid()).
CREATE FUNCTION private.current_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT p.role
    FROM   public.profiles AS p
    WHERE  p.id = (SELECT auth.uid());
$$;

REVOKE EXECUTE ON FUNCTION private.current_app_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.current_app_role() TO authenticated;

-- New accounts --------------------------------------------------------------------

-- Creates the profile for a new account. The sign-up page sends the name as
-- user_metadata.full_name; that is only a display name. The role is always NULL.
CREATE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, role, created_at)
    VALUES (
        NEW.id,
        nullif(left(trim(NEW.raw_user_meta_data ->> 'full_name'), 100), ''),
        NEW.email,
        NULL,
        coalesce(NEW.created_at, now())
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

-- Keeps profiles.email in step when a user changes their email address.
CREATE FUNCTION private.handle_user_email_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    UPDATE public.profiles SET email = NEW.email WHERE id = NEW.id;
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_email_changed
    AFTER UPDATE OF email ON auth.users
    FOR EACH ROW
    WHEN (OLD.email IS DISTINCT FROM NEW.email)
    EXECUTE FUNCTION private.handle_user_email_change();

-- Trigger functions are not meant to be called directly.
REVOKE EXECUTE ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION private.handle_user_email_change() FROM PUBLIC, anon, authenticated;

-- Accounts created before this file ran also get a profile (role NULL).
INSERT INTO public.profiles (id, full_name, email, role, created_at)
SELECT u.id,
       nullif(left(trim(u.raw_user_meta_data ->> 'full_name'), 100), ''),
       u.email,
       NULL,
       coalesce(u.created_at, now())
FROM   auth.users AS u
ON CONFLICT (id) DO NOTHING;

COMMIT;
