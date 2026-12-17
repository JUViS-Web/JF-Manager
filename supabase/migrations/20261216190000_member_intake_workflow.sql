-- Digital member intake workflow for JF Manager / JUViS.
-- Existing intake tables are reused; no duplicate member master data is introduced.
CREATE OR REPLACE FUNCTION public.jf_review_member_intake(
  p_request_id uuid,
  p_status text,
  p_event_date date DEFAULT CURRENT_DATE,
  p_description text DEFAULT NULL,
  p_destination text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_org uuid := private.current_organization_id();
  v_role text := public.current_juvis_role();
  v_request public.jf_member_intake_requests%ROWTYPE;
  v_member_id uuid;
BEGIN
  IF v_org IS NULL OR v_role NOT IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer') THEN
    RAISE EXCEPTION 'Keine Berechtigung für die Mitgliederaufnahme.' USING ERRCODE = '42501';
  END IF;
  IF p_status NOT IN ('review','accepted','rejected') THEN
    RAISE EXCEPTION 'Ungültiger Aufnahmestatus.';
  END IF;
  SELECT * INTO v_request
    FROM public.jf_member_intake_requests
    WHERE id = p_request_id AND organization_id = v_org
    FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Aufnahmeanfrage nicht gefunden.'; END IF;
  IF p_status = 'accepted' AND v_request.member_id IS NULL THEN
    INSERT INTO public.members (
      organization_id, first_name, last_name, birth_date, email, phone,
      street, postal_code, city, guardian_name, guardian_phone, notes,
      join_date, membership_status, created_by
    ) VALUES (
      v_org, v_request.first_name, v_request.last_name, v_request.birth_date,
      v_request.email, v_request.phone, v_request.street, v_request.postal_code,
      v_request.city, v_request.guardian_name, v_request.guardian_phone,
      v_request.notes, COALESCE(p_event_date, CURRENT_DATE), 'active', auth.uid()
    ) RETURNING id INTO v_member_id;
    INSERT INTO public.jf_member_history (
      organization_id, member_id, event_type, event_date, description, created_by
    ) VALUES (
      v_org, v_member_id, 'admission', COALESCE(p_event_date, CURRENT_DATE),
      COALESCE(NULLIF(btrim(p_description), ''), 'Aufnahme über das digitale Aufnahmeformular.'), auth.uid()
    );
  ELSE
    v_member_id := v_request.member_id;
  END IF;
  UPDATE public.jf_member_intake_requests
    SET status = p_status, member_id = COALESCE(v_member_id, member_id),
        reviewed_at = now(), reviewed_by = auth.uid()
    WHERE id = p_request_id AND organization_id = v_org;
  RETURN v_member_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.jf_record_member_transition(
  p_member_id uuid,
  p_event_type text,
  p_event_date date,
  p_description text DEFAULT NULL,
  p_destination text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_org uuid := private.current_organization_id();
  v_role text := public.current_juvis_role();
BEGIN
  IF v_org IS NULL OR v_role NOT IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer') THEN
    RAISE EXCEPTION 'Keine Berechtigung für die Mitgliederhistorie.' USING ERRCODE = '42501';
  END IF;
  IF p_event_type NOT IN ('exit','transfer') THEN RAISE EXCEPTION 'Ungültiger Vorgang.'; END IF;
  UPDATE public.members
    SET leave_date = CASE WHEN p_event_type = 'exit' THEN p_event_date ELSE leave_date END,
        membership_status = CASE WHEN p_event_type = 'exit' THEN 'left' ELSE 'transferred' END,
        archived_at = now(),
        exit_reason = CASE WHEN p_event_type = 'exit' THEN NULLIF(btrim(p_description), '') ELSE exit_reason END,
        transfer_destination = CASE WHEN p_event_type = 'transfer' THEN NULLIF(btrim(p_destination), '') ELSE transfer_destination END,
        transfer_date = CASE WHEN p_event_type = 'transfer' THEN p_event_date ELSE transfer_date END
    WHERE id = p_member_id AND organization_id = v_org;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mitglied nicht gefunden.'; END IF;
  INSERT INTO public.jf_member_history (
    organization_id, member_id, event_type, event_date, description, destination, created_by
  ) VALUES (v_org, p_member_id, p_event_type, p_event_date, NULLIF(btrim(p_description), ''), NULLIF(btrim(p_destination), ''), auth.uid());
END;
$$;

REVOKE ALL ON FUNCTION public.jf_review_member_intake(uuid,text,date,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.jf_review_member_intake(uuid,text,date,text,text) TO authenticated;
REVOKE ALL ON FUNCTION public.jf_record_member_transition(uuid,text,date,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.jf_record_member_transition(uuid,text,date,text,text) TO authenticated;
