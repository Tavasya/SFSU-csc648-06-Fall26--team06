-- Lets the server-only secret key (service_role) create demo events for the
-- keep-alive workflow (scripts/demo/refresh-demo-events.mjs), and delete the
-- private preview drafts it can make. In this project service_role isn't
-- granted tables by default (see 20261125120000_messaging_tables.sql), so the
-- script failed with "permission denied for table events".
-- The secret key never reaches the browser. Safe to re-run.
grant select, insert, delete on public.events to service_role;
grant select on public.locations, public.categories to service_role;
