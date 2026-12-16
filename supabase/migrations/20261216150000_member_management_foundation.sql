ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS street text,
  ADD COLUMN IF NOT EXISTS postal_code text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS guardian_name text,
  ADD COLUMN IF NOT EXISTS guardian_phone text,
  ADD COLUMN IF NOT EXISTS emergency_contact_name text,
  ADD COLUMN IF NOT EXISTS emergency_contact_phone text,
  ADD COLUMN IF NOT EXISTS main_group_id uuid,
  ADD COLUMN IF NOT EXISTS membership_status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS archived_at timestamptz,
  ADD COLUMN IF NOT EXISTS exit_reason text,
  ADD COLUMN IF NOT EXISTS transfer_destination text,
  ADD COLUMN IF NOT EXISTS transfer_date date;

UPDATE public.members
SET membership_status = CASE
  WHEN leave_date IS NOT NULL AND membership_status = 'active' THEN 'left'
  ELSE membership_status
END;

ALTER TABLE public.members DROP CONSTRAINT IF EXISTS members_membership_status_check;
ALTER TABLE public.members ADD CONSTRAINT members_membership_status_check
  CHECK (membership_status IN ('active','left','transferred'));

CREATE TABLE IF NOT EXISTS public.member_main_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT private.current_organization_id()
    REFERENCES public.jf_platform_organizations(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, name)
);

ALTER TABLE public.members
  ADD CONSTRAINT members_main_group_id_fkey
  FOREIGN KEY (main_group_id) REFERENCES public.member_main_groups(id) ON DELETE SET NULL;

ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS member_id uuid;
ALTER TABLE public.documents
  ADD CONSTRAINT documents_member_id_fkey
  FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.member_main_groups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS member_main_groups_tenant_guard ON public.member_main_groups;
CREATE POLICY member_main_groups_tenant_guard ON public.member_main_groups
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (organization_id = (SELECT private.current_organization_id()))
  WITH CHECK (organization_id = (SELECT private.current_organization_id()));

DROP POLICY IF EXISTS member_main_groups_staff_read ON public.member_main_groups;
CREATE POLICY member_main_groups_staff_read ON public.member_main_groups
  FOR SELECT TO authenticated
  USING (current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer','jugendsprecher','stv_jugendsprecher'));

DROP POLICY IF EXISTS member_main_groups_staff_insert ON public.member_main_groups;
CREATE POLICY member_main_groups_staff_insert ON public.member_main_groups
  FOR INSERT TO authenticated
  WITH CHECK (current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter'));

DROP POLICY IF EXISTS member_main_groups_staff_update ON public.member_main_groups;
CREATE POLICY member_main_groups_staff_update ON public.member_main_groups
  FOR UPDATE TO authenticated
  USING (current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter'))
  WITH CHECK (current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter'));

DROP POLICY IF EXISTS member_main_groups_staff_delete ON public.member_main_groups;
CREATE POLICY member_main_groups_staff_delete ON public.member_main_groups
  FOR DELETE TO authenticated
  USING (current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter'));

CREATE INDEX IF NOT EXISTS members_org_last_name_idx ON public.members (organization_id, last_name, first_name);
CREATE INDEX IF NOT EXISTS members_org_membership_status_idx ON public.members (organization_id, membership_status, archived_at);
CREATE INDEX IF NOT EXISTS member_main_groups_org_active_idx ON public.member_main_groups (organization_id, is_active, name);
CREATE INDEX IF NOT EXISTS documents_member_id_idx ON public.documents (member_id) WHERE member_id IS NOT NULL;
