CREATE INDEX IF NOT EXISTS events_location_org_idx
  ON public.events (location_id, organization_id)
  WHERE location_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS jf_locations_created_by_idx
  ON public.jf_locations (created_by)
  WHERE created_by IS NOT NULL;
DROP INDEX IF EXISTS public.events_location_id_idx;
