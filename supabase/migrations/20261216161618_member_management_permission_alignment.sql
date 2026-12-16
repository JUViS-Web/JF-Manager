DROP POLICY IF EXISTS "member_main_groups_staff_delete" ON public.member_main_groups;
DROP POLICY IF EXISTS "member_main_groups_staff_insert" ON public.member_main_groups;
DROP POLICY IF EXISTS "member_main_groups_staff_read" ON public.member_main_groups;
DROP POLICY IF EXISTS "member_main_groups_staff_update" ON public.member_main_groups;

DROP POLICY IF EXISTS "staff insert members" ON public.members;
CREATE POLICY "staff insert members" ON public.members
FOR INSERT TO authenticated
WITH CHECK (
  organization_id = (SELECT private.current_organization_id())
  AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key = 'jf_manager.members.verwalten' AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.members.%')
      AND current_juvis_role() IN ('jf_wart','jf_stellvertreter')
    )
  )
);

DROP POLICY IF EXISTS "staff update members" ON public.members;
CREATE POLICY "staff update members" ON public.members
FOR UPDATE TO authenticated
USING (
  organization_id = (SELECT private.current_organization_id())
  AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key IN ('jf_manager.members.bearbeiten','jf_manager.members.verwalten')
        AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.members.%')
      AND current_juvis_role() IN ('leader','jf_wart','jf_stellvertreter','betreuer')
    )
  )
)
WITH CHECK (
  organization_id = (SELECT private.current_organization_id())
  AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key IN ('jf_manager.members.bearbeiten','jf_manager.members.verwalten')
        AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.members.%')
      AND current_juvis_role() IN ('leader','jf_wart','jf_stellvertreter','betreuer')
    )
  )
);

DROP POLICY IF EXISTS "documents visible by audience" ON public.documents;
CREATE POLICY "documents visible by audience" ON public.documents
FOR SELECT TO authenticated
USING (
  member_id IS NULL AND (
    current_juvis_role() = ANY (ARRAY['admin','leader','jf_wart','jf_stellvertreter','betreuer'])
    OR (current_juvis_role() = ANY (ARRAY['jugendsprecher','stv_jugendsprecher','member','sonstige_funktion']) AND audience = ANY (ARRAY['members','all']))
    OR (current_juvis_role() = 'erziehungsberechtigte' AND audience = ANY (ARRAY['guardians','all']))
  )
);

DROP POLICY IF EXISTS "authorized document uploads" ON public.documents;
CREATE POLICY "authorized document uploads" ON public.documents
FOR INSERT TO authenticated
WITH CHECK (
  member_id IS NULL AND (
    current_juvis_role() = ANY (ARRAY['admin','jf_wart','jf_stellvertreter'])
    OR (current_juvis_role() = ANY (ARRAY['betreuer','leader']) AND audience = ANY (ARRAY['staff','members']))
    OR (current_juvis_role() = ANY (ARRAY['jugendsprecher','stv_jugendsprecher']) AND audience = 'members')
  )
);

DROP POLICY IF EXISTS "leadership updates documents" ON public.documents;
CREATE POLICY "leadership updates documents" ON public.documents
FOR UPDATE TO authenticated
USING (member_id IS NULL AND current_juvis_role() = ANY (ARRAY['admin','jf_wart','jf_stellvertreter']))
WITH CHECK (member_id IS NULL AND current_juvis_role() = ANY (ARRAY['admin','jf_wart','jf_stellvertreter']));

DROP POLICY IF EXISTS "leadership deletes documents" ON public.documents;
CREATE POLICY "leadership deletes documents" ON public.documents
FOR DELETE TO authenticated
USING (member_id IS NULL AND current_juvis_role() = ANY (ARRAY['admin','jf_wart','jf_stellvertreter']));

DROP POLICY IF EXISTS "member file documents update permission" ON public.documents;
CREATE POLICY "member file documents update permission" ON public.documents
FOR UPDATE TO authenticated
USING (
  member_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
    WHERE p.organization_id = (SELECT private.current_organization_id())
      AND p.role = current_juvis_role()
      AND p.permission_key = 'jf_manager.memberManagement.verwalten' AND p.enabled = true)
)
WITH CHECK (
  organization_id = (SELECT private.current_organization_id())
  AND (
    member_id IS NULL
    OR EXISTS (SELECT 1 FROM public.members m WHERE m.id = documents.member_id AND m.organization_id = documents.organization_id)
  )
  AND EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
    WHERE p.organization_id = (SELECT private.current_organization_id())
      AND p.role = current_juvis_role()
      AND p.permission_key = 'jf_manager.memberManagement.verwalten' AND p.enabled = true)
);

DROP POLICY IF EXISTS "member management service group assignment" ON public.service_group_members;
CREATE POLICY "member management service group assignment" ON public.service_group_members
FOR ALL TO authenticated
USING (
  organization_id = (SELECT private.current_organization_id())
  AND EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
    WHERE p.organization_id = (SELECT private.current_organization_id())
      AND p.role = current_juvis_role()
      AND p.permission_key IN ('jf_manager.memberManagement.bearbeiten','jf_manager.memberManagement.verwalten')
      AND p.enabled = true)
)
WITH CHECK (
  organization_id = (SELECT private.current_organization_id())
  AND EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
    WHERE p.organization_id = (SELECT private.current_organization_id())
      AND p.role = current_juvis_role()
      AND p.permission_key IN ('jf_manager.memberManagement.bearbeiten','jf_manager.memberManagement.verwalten')
      AND p.enabled = true)
);
