-- Stammdaten: organisationsbezogene Standorte für die Dienstplanung.
CREATE TABLE IF NOT EXISTS public.jf_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT private.current_organization_id()
    REFERENCES public.jf_platform_organizations(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 160),
  street text,
  postal_code text,
  city text,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS jf_locations_org_name_unique
  ON public.jf_locations (organization_id, lower(btrim(name)));
CREATE INDEX IF NOT EXISTS jf_locations_org_active_name_idx
  ON public.jf_locations (organization_id, is_active, name);

ALTER TABLE public.jf_locations ENABLE ROW LEVEL SECURITY;

-- Explizite Data-API-Rechte: keine anonymen Zugriffe, angemeldete Nutzer nur gemäß RLS.
REVOKE ALL ON TABLE public.jf_locations FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.jf_locations TO authenticated;

DROP POLICY IF EXISTS jf_locations_tenant_boundary ON public.jf_locations;
CREATE POLICY jf_locations_tenant_boundary ON public.jf_locations
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (organization_id = (SELECT private.current_organization_id()))
  WITH CHECK (organization_id = (SELECT private.current_organization_id()));

DROP POLICY IF EXISTS jf_locations_staff_read ON public.jf_locations;
CREATE POLICY jf_locations_staff_read ON public.jf_locations
  FOR SELECT TO authenticated
  USING (current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer','jugendsprecher','stv_jugendsprecher'));

DROP POLICY IF EXISTS jf_locations_staff_insert ON public.jf_locations;
CREATE POLICY jf_locations_staff_insert ON public.jf_locations
  FOR INSERT TO authenticated
  WITH CHECK (current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter'));

DROP POLICY IF EXISTS jf_locations_staff_update ON public.jf_locations;
CREATE POLICY jf_locations_staff_update ON public.jf_locations
  FOR UPDATE TO authenticated
  USING (current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter'))
  WITH CHECK (current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter'));

-- Ein Dienst speichert zusätzlich den ausgewählten Stammdaten-Standort.
-- Das bisherige Freitextfeld location bleibt als lesbarer Snapshot erhalten.
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS location_id uuid;

-- Die zusammengesetzte Referenz verhindert organisationsübergreifende Verknüpfungen.
-- Beim Löschen eines Standorts wird nur location_id geleert; organization_id bleibt erhalten.
ALTER TABLE public.events
  ADD CONSTRAINT events_location_tenant_fkey
  FOREIGN KEY (location_id, organization_id)
  REFERENCES public.jf_locations (id, organization_id)
  ON DELETE SET NULL (location_id);

CREATE INDEX IF NOT EXISTS events_location_id_idx
  ON public.events (location_id)
  WHERE location_id IS NOT NULL;
