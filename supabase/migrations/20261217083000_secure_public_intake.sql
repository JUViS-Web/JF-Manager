-- Tighten public intake to active organization routes and close youth membership on transfer.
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
    SELECT 1 FROM public.jf_platform_organization_routes
    WHERE id = p_organization_id AND status = 'active'
  ) THEN RAISE EXCEPTION 'Ungültiger oder nicht freigeschalteter Anmeldelink.'; END IF;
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
  UPDATE public.members
     SET leave_date = p_event_date,
         known_position = CASE WHEN p_event_type='uebertritt_einsatzabteilung' THEN 'Übertritt in die Einsatzabteilung' ELSE known_position END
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
