-- Run as the cluster administrator using psql with ON_ERROR_STOP.
SELECT pg_advisory_lock(3003);
SELECT NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'communication_user') AS new_role,
       NOT EXISTS (SELECT FROM pg_database WHERE datname = 'stayse_communication') AS new_db
\gset
\if :new_role
  \getenv app_password COMMUNICATION_DB_PASSWORD
  CREATE ROLE communication_user LOGIN PASSWORD :'app_password';
  \unset app_password
\endif
\if :new_db
  CREATE DATABASE stayse_communication;
\endif
\connect stayse_communication

BEGIN;
SELECT pg_advisory_xact_lock(3003);
REVOKE ALL ON DATABASE stayse_communication FROM PUBLIC;
GRANT CONNECT ON DATABASE stayse_communication TO communication_user;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO communication_user;

CREATE TABLE IF NOT EXISTS public.schema_migrations (
  version text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

SELECT NOT EXISTS (SELECT FROM public.schema_migrations WHERE version = '001') AS pending
\gset
\if :pending
  \ir migrations/001_communication.sql
  INSERT INTO public.schema_migrations (version) VALUES ('001');
\endif
COMMIT;
