DROP POLICY IF EXISTS "member management service groups read" ON public.service_groups;
CREATE POLICY "member management service groups read" ON public.service_groups
FOR SELECT TO authenticated
USING (
  organization_id = (SELECT private.current_organization_id())
  AND (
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

DROP POLICY IF EXISTS "member management service group members read" ON public.service_group_members;
CREATE POLICY "member management service group members read" ON public.service_group_members
FOR SELECT TO authenticated
USING (
  organization_id = (SELECT private.current_organization_id())
  AND (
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
