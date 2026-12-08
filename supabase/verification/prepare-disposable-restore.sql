-- ONLY for the newly created disposable restore target, before schema.sql.
-- The caller enforces explicit opt-in and a loopback PostgreSQL destination.
-- Fresh Supabase defaults must not resurrect privileges revoked in the source.
-- The dump subsequently restores the source's explicit grants and defaults.
-- https://supabase.com/docs/reference/cli/supabase-db-dump

DO $disposable_restore_guard$
BEGIN
    IF to_regnamespace('radar_private') IS NOT NULL
       OR EXISTS (
           SELECT 1
           FROM pg_class c
           JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE n.nspname = 'public' AND c.relkind IN ('r','p','v','m','S','f')
             AND NOT EXISTS (
                 SELECT 1 FROM pg_depend d
                 WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid
                   AND d.deptype = 'e'
             )
       )
       OR EXISTS (
           SELECT 1
           FROM pg_proc p
           JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE n.nspname = 'public' AND p.prokind IN ('f','p')
             AND NOT EXISTS (
                 SELECT 1 FROM pg_depend d
                 WHERE d.classid = 'pg_proc'::regclass AND d.objid = p.oid
                   AND d.deptype = 'e'
             )
       ) THEN
        RAISE EXCEPTION 'DISPOSABLE_RESTORE_TARGET_NOT_EMPTY: application objects already exist';
    END IF;
END
$disposable_restore_guard$;

REVOKE ALL ON SCHEMA public FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE ALL ON SEQUENCES FROM anon, authenticated;
