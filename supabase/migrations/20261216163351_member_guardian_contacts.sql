-- JF Manager: centrally managed guardian contacts for one or more members.
CREATE TABLE IF NOT EXISTS public.jf_guardians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT private.current_organization_id()
    REFERENCES public.jf_platform_organizations(id) ON DELETE CASCADE,
  first_name text NOT NULL CHECK (char_length(btrim(first_name)) BETWEEN 1 AND 100),
  last_name text NOT NULL CHECK (char_length(btrim(last_name)) BETWEEN 1 AND 100),
  relationship text,
  phone text,
  email text,
  street text,
  postal_code text,
  city text,
  notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS members_id_organization_uidx
  ON public.members (id, organization_id);

CREATE TABLE IF NOT EXISTS public.jf_guardian_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT private.current_organization_id()
    REFERENCES public.jf_platform_organizations(id) ON DELETE CASCADE,
  guardian_id uuid NOT NULL,
  member_id uuid NOT NULL,
  relationship_label text,
  is_primary boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT jf_guardian_members_guardian_tenant_fkey
    FOREIGN KEY (guardian_id, organization_id)
    REFERENCES public.jf_guardians(id, organization_id) ON DELETE CASCADE,
  CONSTRAINT jf_guardian_members_member_tenant_fkey
    FOREIGN KEY (member_id, organization_id)
    REFERENCES public.members(id, organization_id) ON DELETE CASCADE,
  CONSTRAINT jf_guardian_members_guardian_member_key UNIQUE (guardian_id, member_id)
);

ALTER TABLE public.jf_guardians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jf_guardian_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS jf_guardians_tenant_guard ON public.jf_guardians;
CREATE POLICY jf_guardians_tenant_guard ON public.jf_guardians
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (organization_id = (SELECT private.current_organization_id()))
  WITH CHECK (organization_id = (SELECT private.current_organization_id()));
DROP POLICY IF EXISTS jf_guardians_staff_access ON public.jf_guardians;
CREATE POLICY jf_guardians_staff_access ON public.jf_guardians
  FOR ALL TO authenticated
  USING (public.current_juvis_role() = ANY(ARRAY['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]))
  WITH CHECK (public.current_juvis_role() = ANY(ARRAY['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]));

DROP POLICY IF EXISTS jf_guardian_members_tenant_guard ON public.jf_guardian_members;
CREATE POLICY jf_guardian_members_tenant_guard ON public.jf_guardian_members
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (organization_id = (SELECT private.current_organization_id()))
  WITH CHECK (organization_id = (SELECT private.current_organization_id()));
DROP POLICY IF EXISTS jf_guardian_members_staff_access ON public.jf_guardian_members;
CREATE POLICY jf_guardian_members_staff_access ON public.jf_guardian_members
  FOR ALL TO authenticated
  USING (public.current_juvis_role() = ANY(ARRAY['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]))
  WITH CHECK (public.current_juvis_role() = ANY(ARRAY['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]));

CREATE INDEX IF NOT EXISTS jf_guardians_org_name_idx
  ON public.jf_guardians (organization_id, last_name, first_name);
CREATE INDEX IF NOT EXISTS jf_guardian_members_member_idx
  ON public.jf_guardian_members (organization_id, member_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jf_guardians, public.jf_guardian_members TO authenticated;
