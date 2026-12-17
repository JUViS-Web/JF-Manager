-- Digital member intake workflow for JF Manager / JUViS.
CREATE TABLE IF NOT EXISTS public.jf_member_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.jf_platform_organizations(id) ON DELETE CASCADE,
  first_name text NOT NULL CHECK (char_length(btrim(first_name)) BETWEEN 1 AND 100),
  last_name text NOT NULL CHECK (char_length(btrim(last_name)) BETWEEN 1 AND 100),
  birth_date date,
  email text,
  phone text,
  street text,
  postal_code text,
  city text,
  guardian_name text,
  guardian_email text,
  guardian_phone text,
  notes text,
  status text NOT NULL DEFAULT 'anfrage' CHECK (status IN ('anfrage','pruefung','aufgenommen','abgelehnt')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  member_id uuid REFERENCES public.members(id) ON DELETE SET NULL,
  decision_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id)
);

CREATE TABLE IF NOT EXISTS public.jf_member_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT private.current_organization_id()
    REFERENCES public.jf_platform_organizations(id) ON DELETE CASCADE,
  member_id uuid NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('aufnahme','austritt','uebertritt_einsatzabteilung','korrektur')),
  event_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  application_id uuid REFERENCES public.jf_member_applications(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT jf_member_history_member_tenant_fkey
    FOREIGN KEY (member_id, organization_id)
    REFERENCES public.members(id, organization_id) ON DELETE CASCADE
);

ALTER TABLE public.jf_member_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jf_member_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS jf_member_applications_tenant_guard ON public.jf_member_applications;
CREATE POLICY jf_member_applications_tenant_guard ON public.jf_member_applications
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (organization_id = (SELECT private.current_organization_id()))
  WITH CHECK (organization_id = (SELECT private.current_organization_id()));
DROP POLICY IF EXISTS jf_member_applications_staff_access ON public.jf_member_applications;
CREATE POLICY jf_member_applications_staff_access ON public.jf_member_applications
  FOR ALL TO authenticated
  USING (public.current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'))
  WITH CHECK (public.current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'));

DROP POLICY IF EXISTS jf_member_history_tenant_guard ON public.jf_member_history;
CREATE POLICY jf_member_history_tenant_guard ON public.jf_member_history
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (organization_id = (SELECT private.current_organization_id()))
  WITH CHECK (organization_id = (SELECT private.current_organization_id()));
DROP POLICY IF EXISTS jf_member_history_staff_access ON public.jf_member_history;
CREATE POLICY jf_member_history_staff_access ON public.jf_member_history
  FOR ALL TO authenticated
  USING (public.current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'))
  WITH CHECK (public.current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'));

CREATE INDEX IF NOT EXISTS jf_member_applications_org_status_idx
  ON public.jf_member_applications (organization_id, status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS jf_member_history_member_date_idx
  ON public.jf_member_history (organization_id, member_id, event_date DESC);

-- Public intake is limited to this RPC: callers cannot read or enumerate applications.
CREATE OR REPLACE FUNCTION public.jf_submit_member_application(
  p_organization_id uuid,
  p_first_name text, p_last_name text, p_birth_date date DEFAULT NULL,
  p_email text DEFAULT NULL, p_phone text DEFAULT NULL,
  p_street text DEFAULT NULL, p_postal_code text DEFAULT NULL, p_city text DEFAULT NULL,
  p_guardian_name text DEFAULT NULL, p_guardian_email text DEFAULT NULL,
  p_guardian_phone text DEFAULT NULL, p_notes text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE v_id uuid;
BEGIN
  IF p_organization_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.jf_platform_organizations WHERE id = p_organization_id
  ) THEN RAISE EXCEPTION 'Ungültiger Anmeldelink.'; END IF;
  IF char_length(btrim(coalesce(p_first_name,''))) NOT BETWEEN 1 AND 100
     OR char_length(btrim(coalesce(p_last_name,''))) NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'Bitte Vor- und Nachnamen angeben.';
  END IF;
  INSERT INTO public.jf_member_applications (
    organization_id, first_name, last_name, birth_date, email, phone, street,
    postal_code, city, guardian_name, guardian_email, guardian_phone, notes
  ) VALUES (
    p_organization_id, btrim(p_first_name), btrim(p_last_name), p_birth_date,
    nullif(btrim(coalesce(p_email,'')),''), nullif(btrim(coalesce(p_phone,'')),''),
    nullif(btrim(coalesce(p_street,'')),''), nullif(btrim(coalesce(p_postal_code,'')),''),
    nullif(btrim(coalesce(p_city,'')),''), nullif(btrim(coalesce(p_guardian_name,'')),''),
    nullif(btrim(coalesce(p_guardian_email,'')),''), nullif(btrim(coalesce(p_guardian_phone,'')),''),
    nullif(btrim(coalesce(p_notes,'')),'')
  ) RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.jf_submit_member_application(uuid,text,text,date,text,text,text,text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.jf_submit_member_application(uuid,text,text,date,text,text,text,text,text,text,text,text,text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.jf_accept_member_application(p_application_id uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE a public.jf_member_applications%ROWTYPE; v_member_id uuid;
BEGIN
  IF auth.uid() IS NULL OR public.current_juvis_role() NOT IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer') THEN
    RAISE EXCEPTION 'Keine Berechtigung.';
  END IF;
  SELECT * INTO a FROM public.jf_member_applications
   WHERE id = p_application_id AND organization_id = private.current_organization_id()
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Aufnahmeantrag nicht gefunden.'; END IF;
  IF a.status = 'aufgenommen' AND a.member_id IS NOT NULL THEN RETURN a.member_id; END IF;
  INSERT INTO public.members (organization_id, first_name, last_name, birth_date, email, phone, join_date, known_position, notes, created_by)
  VALUES (a.organization_id, a.first_name, a.last_name, a.birth_date, a.email, a.phone, CURRENT_DATE, 'Jugendfeuerwehrmitglied', a.notes, auth.uid())
  RETURNING id INTO v_member_id;
  UPDATE public.jf_member_applications
     SET status='aufgenommen', member_id=v_member_id, reviewed_at=now(),
         reviewed_by=auth.uid(), updated_at=now()
   WHERE id=a.id;
  INSERT INTO public.jf_member_history (organization_id, member_id, event_type, event_date, notes, application_id, created_by)
  VALUES (a.organization_id, v_member_id, 'aufnahme', CURRENT_DATE, 'Digitaler Aufnahmeantrag übernommen.', a.id, auth.uid());
  RETURN v_member_id;
END;
$$;
REVOKE ALL ON FUNCTION public.jf_accept_member_application(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.jf_accept_member_application(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.jf_record_member_transition(
  p_member_id uuid, p_event_type text, p_event_date date DEFAULT CURRENT_DATE, p_notes text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE v_org uuid := private.current_organization_id(); v_history_id uuid;
BEGIN
  IF auth.uid() IS NULL OR public.current_juvis_role() NOT IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer') THEN
    RAISE EXCEPTION 'Keine Berechtigung.';
  END IF;
  IF p_event_type NOT IN ('austritt','uebertritt_einsatzabteilung') THEN RAISE EXCEPTION 'Ungültiger Vorgang.'; END IF;
  UPDATE public.members SET leave_date = CASE WHEN p_event_type='austritt' THEN p_event_date ELSE leave_date END
   WHERE id=p_member_id AND organization_id=v_org;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mitglied nicht gefunden.'; END IF;
  INSERT INTO public.jf_member_history (organization_id, member_id, event_type, event_date, notes, created_by)
  VALUES (v_org,p_member_id,p_event_type,p_event_date,nullif(btrim(coalesce(p_notes,'')),''),auth.uid())
  RETURNING id INTO v_history_id;
  RETURN v_history_id;
END;
$$;
REVOKE ALL ON FUNCTION public.jf_record_member_transition(uuid,text,date,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.jf_record_member_transition(uuid,text,date,text) TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.jf_member_applications, public.jf_member_history TO authenticated;
