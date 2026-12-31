-- Member deletion with anonymized attendance retention and scheduled 90-day cleanup.
ALTER TABLE public.attendance ALTER COLUMN member_id DROP NOT NULL;

CREATE OR REPLACE FUNCTION private.jf_anonymize_and_delete_member(p_member_id uuid, p_organization_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
BEGIN
  -- Keep attendance timestamps, event references and status for statistics, but sever the identity link.
  UPDATE public.attendance SET member_id = NULL WHERE member_id = p_member_id;

  -- Keep equipment movement history without retaining the former member reference.
  UPDATE public.clothing_movements SET new_member_id = NULL WHERE new_member_id = p_member_id;
  UPDATE public.clothing_movements SET previous_member_id = NULL WHERE previous_member_id = p_member_id;

  -- Remove restrictive personal attachments and records before deleting the member.
  DELETE FROM public.documents WHERE member_id = p_member_id AND organization_id = p_organization_id;
  DELETE FROM public.fegedienst_members WHERE member_id = p_member_id;
  DELETE FROM public.locker_findings WHERE member_id = p_member_id;

  -- Applications can outlive a member link; scrub their personal fields as well.
  UPDATE public.jf_member_applications
     SET first_name = 'Gelöschter', last_name = 'Datensatz',
         birth_date = NULL, email = NULL, phone = NULL, street = NULL,
         postal_code = NULL, city = NULL, guardian_name = NULL,
         guardian_email = NULL, guardian_phone = NULL, notes = NULL,
         decision_note = NULL, member_id = NULL, updated_at = now()
   WHERE member_id = p_member_id AND organization_id = p_organization_id;

  -- Pending intake requests contain application PII and are removed.
  DELETE FROM public.jf_member_intake_requests
   WHERE member_id = p_member_id AND organization_id = p_organization_id;

  DELETE FROM public.members WHERE id = p_member_id AND organization_id = p_organization_id;
END;
$$;

REVOKE ALL ON FUNCTION private.jf_anonymize_and_delete_member(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.jf_delete_member(p_member_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_org uuid := private.current_organization_id();
  v_role text := public.current_juvis_role();
BEGIN
  IF auth.uid() IS NULL OR v_org IS NULL
     OR v_role NOT IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer') THEN
    RAISE EXCEPTION 'Keine Berechtigung zum Löschen von Mitgliedern.' USING ERRCODE = '42501';
  END IF;
  PERFORM 1 FROM public.members WHERE id = p_member_id AND organization_id = v_org FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mitglied nicht gefunden.'; END IF;
  PERFORM private.jf_anonymize_and_delete_member(p_member_id, v_org);
END;
$$;

REVOKE ALL ON FUNCTION public.jf_delete_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.jf_delete_member(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.jf_purge_departed_members()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE v_member record; v_deleted integer := 0;
BEGIN
  FOR v_member IN
    SELECT id, organization_id FROM public.members
     WHERE leave_date IS NOT NULL AND leave_date <= CURRENT_DATE - 90
     ORDER BY leave_date FOR UPDATE SKIP LOCKED
  LOOP
    PERFORM private.jf_anonymize_and_delete_member(v_member.id, v_member.organization_id);
    v_deleted := v_deleted + 1;
  END LOOP;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.jf_purge_departed_members() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.jf_purge_departed_members() TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'jf-manager-purge-departed-members') THEN
    PERFORM cron.unschedule('jf-manager-purge-departed-members');
  END IF;
  PERFORM cron.schedule('jf-manager-purge-departed-members', '17 3 * * *',
                        'select public.jf_purge_departed_members();');
END;
$$;
