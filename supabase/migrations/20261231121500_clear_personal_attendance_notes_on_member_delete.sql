-- Clear free-text attendance fields when a member is removed, while retaining anonymous attendance metrics.
CREATE OR REPLACE FUNCTION private.jf_anonymize_and_delete_member(p_member_id uuid, p_organization_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
BEGIN
  UPDATE public.attendance
     SET member_id = NULL, notes = NULL, excuse_reason = NULL
   WHERE member_id = p_member_id;

  UPDATE public.clothing_movements SET new_member_id = NULL WHERE new_member_id = p_member_id;
  UPDATE public.clothing_movements SET previous_member_id = NULL WHERE previous_member_id = p_member_id;

  DELETE FROM public.documents WHERE member_id = p_member_id AND organization_id = p_organization_id;
  DELETE FROM public.fegedienst_members WHERE member_id = p_member_id;
  DELETE FROM public.locker_findings WHERE member_id = p_member_id;

  UPDATE public.jf_member_applications
     SET first_name = 'Gelöschter', last_name = 'Datensatz',
         birth_date = NULL, email = NULL, phone = NULL, street = NULL,
         postal_code = NULL, city = NULL, guardian_name = NULL,
         guardian_email = NULL, guardian_phone = NULL, notes = NULL,
         decision_note = NULL, member_id = NULL, updated_at = now()
   WHERE member_id = p_member_id AND organization_id = p_organization_id;

  DELETE FROM public.jf_member_intake_requests
   WHERE member_id = p_member_id AND organization_id = p_organization_id;

  DELETE FROM public.members WHERE id = p_member_id AND organization_id = p_organization_id;
END;
$$;

REVOKE ALL ON FUNCTION private.jf_anonymize_and_delete_member(uuid, uuid) FROM PUBLIC, anon, authenticated;
