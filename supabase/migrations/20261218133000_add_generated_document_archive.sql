-- Zentrales Archiv für Urkunden und Bescheinigungen
CREATE TABLE IF NOT EXISTS public.jf_generated_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT private.current_organization_id()
    REFERENCES public.jf_platform_organizations(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  document_type text NOT NULL CHECK (char_length(btrim(document_type)) BETWEEN 1 AND 80),
  storage_path text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL DEFAULT 'application/pdf',
  file_size bigint NOT NULL DEFAULT 0 CHECK (file_size >= 0),
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  issued_at date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  version_group_id uuid NOT NULL DEFAULT gen_random_uuid(),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  previous_version_id uuid REFERENCES public.jf_generated_documents(id) ON DELETE SET NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, storage_path),
  UNIQUE (version_group_id, version)
);

CREATE TABLE IF NOT EXISTS public.jf_generated_document_members (
  document_id uuid NOT NULL REFERENCES public.jf_generated_documents(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL DEFAULT private.current_organization_id()
    REFERENCES public.jf_platform_organizations(id) ON DELETE CASCADE,
  PRIMARY KEY (document_id, member_id)
);

CREATE INDEX IF NOT EXISTS jf_generated_documents_org_created_idx
  ON public.jf_generated_documents (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS jf_generated_documents_org_type_idx
  ON public.jf_generated_documents (organization_id, document_type);
CREATE INDEX IF NOT EXISTS jf_generated_documents_event_idx
  ON public.jf_generated_documents (event_id);
CREATE INDEX IF NOT EXISTS jf_generated_documents_version_group_idx
  ON public.jf_generated_documents (version_group_id, version DESC);
CREATE INDEX IF NOT EXISTS jf_generated_document_members_member_idx
  ON public.jf_generated_document_members (organization_id, member_id);

ALTER TABLE public.jf_generated_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jf_generated_document_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS jf_generated_documents_tenant_boundary ON public.jf_generated_documents;
CREATE POLICY jf_generated_documents_tenant_boundary ON public.jf_generated_documents
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (organization_id = (SELECT private.current_organization_id()))
  WITH CHECK (organization_id = (SELECT private.current_organization_id()));

DROP POLICY IF EXISTS jf_generated_documents_staff_read ON public.jf_generated_documents;
CREATE POLICY jf_generated_documents_staff_read ON public.jf_generated_documents
  FOR SELECT TO authenticated
  USING (current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'));

DROP POLICY IF EXISTS jf_generated_documents_staff_insert ON public.jf_generated_documents;
CREATE POLICY jf_generated_documents_staff_insert ON public.jf_generated_documents
  FOR INSERT TO authenticated
  WITH CHECK (current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'));

DROP POLICY IF EXISTS jf_generated_documents_leadership_delete ON public.jf_generated_documents;
CREATE POLICY jf_generated_documents_leadership_delete ON public.jf_generated_documents
  FOR DELETE TO authenticated
  USING (current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter'));

DROP POLICY IF EXISTS jf_generated_document_members_tenant_boundary ON public.jf_generated_document_members;
CREATE POLICY jf_generated_document_members_tenant_boundary ON public.jf_generated_document_members
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (organization_id = (SELECT private.current_organization_id()))
  WITH CHECK (
    organization_id = (SELECT private.current_organization_id())
    AND EXISTS (
      SELECT 1 FROM public.jf_generated_documents d
      WHERE d.id = document_id AND d.organization_id = jf_generated_document_members.organization_id
    )
    AND EXISTS (
      SELECT 1 FROM public.members m
      WHERE m.id = member_id AND m.organization_id = jf_generated_document_members.organization_id
    )
  );

DROP POLICY IF EXISTS jf_generated_document_members_staff_access ON public.jf_generated_document_members;
CREATE POLICY jf_generated_document_members_staff_access ON public.jf_generated_document_members
  FOR ALL TO authenticated
  USING (current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'))
  WITH CHECK (current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'));

-- Privater Bucket: Dateien sind niemals über öffentliche URLs abrufbar.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('jf-generated-documents', 'jf-generated-documents', false, 20971520, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = ARRAY['application/pdf'];

DROP POLICY IF EXISTS jf_generated_documents_storage_read ON storage.objects;
CREATE POLICY jf_generated_documents_storage_read ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'jf-generated-documents'
    AND (storage.foldername(name))[1] = (SELECT private.current_organization_id())::text
    AND current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer')
  );

DROP POLICY IF EXISTS jf_generated_documents_storage_insert ON storage.objects;
CREATE POLICY jf_generated_documents_storage_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'jf-generated-documents'
    AND (storage.foldername(name))[1] = (SELECT private.current_organization_id())::text
    AND current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer')
  );

DROP POLICY IF EXISTS jf_generated_documents_storage_delete ON storage.objects;
CREATE POLICY jf_generated_documents_storage_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'jf-generated-documents'
    AND (storage.foldername(name))[1] = (SELECT private.current_organization_id())::text
    AND current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter')
  );
