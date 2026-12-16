DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='members_id_organization_unique') THEN
    ALTER TABLE public.members ADD CONSTRAINT members_id_organization_unique UNIQUE (id, organization_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='member_main_groups_id_organization_unique') THEN
    ALTER TABLE public.member_main_groups ADD CONSTRAINT member_main_groups_id_organization_unique UNIQUE (id, organization_id);
  END IF;
END $$;

ALTER TABLE public.members DROP CONSTRAINT IF EXISTS members_main_group_id_fkey;
ALTER TABLE public.members ADD CONSTRAINT members_main_group_tenant_fkey
  FOREIGN KEY (main_group_id, organization_id)
  REFERENCES public.member_main_groups(id, organization_id) ON DELETE RESTRICT;

ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_member_id_fkey;
ALTER TABLE public.documents ADD CONSTRAINT documents_member_tenant_fkey
  FOREIGN KEY (member_id, organization_id)
  REFERENCES public.members(id, organization_id) ON DELETE RESTRICT;

DROP POLICY IF EXISTS "member file documents read permission" ON public.documents;
CREATE POLICY "member file documents read permission" ON public.documents
  FOR SELECT TO authenticated USING (
    member_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id=(SELECT private.current_organization_id())
        AND p.role=current_juvis_role()
        AND p.permission_key='jf_manager.memberManagement.lesen' AND p.enabled=true
    )
  );

DROP POLICY IF EXISTS "member file documents insert permission" ON public.documents;
CREATE POLICY "member file documents insert permission" ON public.documents
  FOR INSERT TO authenticated WITH CHECK (
    member_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id=(SELECT private.current_organization_id())
        AND p.role=current_juvis_role()
        AND p.permission_key='jf_manager.memberManagement.verwalten' AND p.enabled=true
    )
  );

DROP POLICY IF EXISTS "member file documents update permission" ON public.documents;
CREATE POLICY "member file documents update permission" ON public.documents
  FOR UPDATE TO authenticated USING (
    member_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id=(SELECT private.current_organization_id())
        AND p.role=current_juvis_role()
        AND p.permission_key='jf_manager.memberManagement.verwalten' AND p.enabled=true
    )
  ) WITH CHECK (
    member_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id=(SELECT private.current_organization_id())
        AND p.role=current_juvis_role()
        AND p.permission_key='jf_manager.memberManagement.verwalten' AND p.enabled=true
    )
  );

DROP POLICY IF EXISTS "member file documents delete permission" ON public.documents;
CREATE POLICY "member file documents delete permission" ON public.documents
  FOR DELETE TO authenticated USING (
    member_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id=(SELECT private.current_organization_id())
        AND p.role=current_juvis_role()
        AND p.permission_key='jf_manager.memberManagement.verwalten' AND p.enabled=true
    )
  );
