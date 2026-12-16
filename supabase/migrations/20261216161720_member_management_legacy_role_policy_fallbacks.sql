DROP POLICY IF EXISTS "member management insert permission" ON public.members;
CREATE POLICY "member management insert permission" ON public.members
FOR INSERT TO authenticated
WITH CHECK (
  organization_id = (SELECT private.current_organization_id())
  AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key = 'jf_manager.memberManagement.verwalten' AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.memberManagement.%')
      AND current_juvis_role() IN ('jf_wart','jf_stellvertreter')
    )
  )
);

DROP POLICY IF EXISTS "member management update permission" ON public.members;
CREATE POLICY "member management update permission" ON public.members
FOR UPDATE TO authenticated
USING (
  organization_id = (SELECT private.current_organization_id())
  AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key IN ('jf_manager.memberManagement.bearbeiten','jf_manager.memberManagement.verwalten')
        AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.memberManagement.%')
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
        AND p.permission_key IN ('jf_manager.memberManagement.bearbeiten','jf_manager.memberManagement.verwalten')
        AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.memberManagement.%')
      AND current_juvis_role() IN ('leader','jf_wart','jf_stellvertreter','betreuer')
    )
  )
);

DROP POLICY IF EXISTS "member file documents read permission" ON public.documents;
CREATE POLICY "member file documents read permission" ON public.documents
FOR SELECT TO authenticated
USING (
  member_id IS NOT NULL AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key = 'jf_manager.memberManagement.lesen' AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.memberManagement.%')
      AND current_juvis_role() IN ('leader','jf_wart','jf_stellvertreter','betreuer')
    )
  )
);

DROP POLICY IF EXISTS "member file documents insert permission" ON public.documents;
CREATE POLICY "member file documents insert permission" ON public.documents
FOR INSERT TO authenticated
WITH CHECK (
  member_id IS NOT NULL AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key = 'jf_manager.memberManagement.verwalten' AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.memberManagement.%')
      AND current_juvis_role() IN ('jf_wart','jf_stellvertreter')
    )
  )
);

DROP POLICY IF EXISTS "member file documents update permission" ON public.documents;
CREATE POLICY "member file documents update permission" ON public.documents
FOR UPDATE TO authenticated
USING (
  member_id IS NOT NULL AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key = 'jf_manager.memberManagement.verwalten' AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.memberManagement.%')
      AND current_juvis_role() IN ('jf_wart','jf_stellvertreter')
    )
  )
)
WITH CHECK (
  organization_id = (SELECT private.current_organization_id())
  AND (member_id IS NULL OR EXISTS (
    SELECT 1 FROM public.members m WHERE m.id = documents.member_id AND m.organization_id = documents.organization_id
  ))
  AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key = 'jf_manager.memberManagement.verwalten' AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.memberManagement.%')
      AND current_juvis_role() IN ('jf_wart','jf_stellvertreter')
    )
  )
);

DROP POLICY IF EXISTS "member file documents delete permission" ON public.documents;
CREATE POLICY "member file documents delete permission" ON public.documents
FOR DELETE TO authenticated
USING (
  member_id IS NOT NULL AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key = 'jf_manager.memberManagement.verwalten' AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.memberManagement.%')
      AND current_juvis_role() IN ('jf_wart','jf_stellvertreter')
    )
  )
);

DROP POLICY IF EXISTS "member management service group assignment" ON public.service_group_members;
CREATE POLICY "member management service group assignment" ON public.service_group_members
FOR ALL TO authenticated
USING (
  organization_id = (SELECT private.current_organization_id())
  AND (
    current_juvis_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
      WHERE p.organization_id = (SELECT private.current_organization_id())
        AND p.role = current_juvis_role()
        AND p.permission_key IN ('jf_manager.memberManagement.bearbeiten','jf_manager.memberManagement.verwalten')
        AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.memberManagement.%')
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
        AND p.permission_key IN ('jf_manager.memberManagement.bearbeiten','jf_manager.memberManagement.verwalten')
        AND p.enabled = true)
    OR (
      NOT EXISTS (SELECT 1 FROM public.jf_manager_role_permissions p
        WHERE p.organization_id = (SELECT private.current_organization_id())
          AND p.role = current_juvis_role()
          AND p.permission_key LIKE 'jf_manager.memberManagement.%')
      AND current_juvis_role() IN ('leader','jf_wart','jf_stellvertreter','betreuer')
    )
  )
);
