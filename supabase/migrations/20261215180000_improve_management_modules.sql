-- JF Manager: inventory IDs/brand and training participant management
ALTER TABLE public.jf_inventory_items
  ADD COLUMN IF NOT EXISTS brand text;

CREATE SEQUENCE IF NOT EXISTS public.jf_inventory_number_seq;
SELECT setval(
  'public.jf_inventory_number_seq',
  GREATEST(COALESCE((SELECT MAX(NULLIF(regexp_replace(inventory_number, '[^0-9]', '', 'g'), '')::bigint)
    FROM public.jf_inventory_items), 0), 0) + 1,
  false
);
CREATE OR REPLACE FUNCTION public.jf_assign_inventory_number()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.inventory_number IS NULL OR btrim(NEW.inventory_number) = '' THEN
    NEW.inventory_number := 'MAT-' || lpad(nextval('public.jf_inventory_number_seq')::text, 6, '0');
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS jf_inventory_number_autofill ON public.jf_inventory_items;
CREATE TRIGGER jf_inventory_number_autofill
BEFORE INSERT ON public.jf_inventory_items
FOR EACH ROW EXECUTE FUNCTION public.jf_assign_inventory_number();
UPDATE public.jf_inventory_items
SET inventory_number = 'MAT-' || lpad(nextval('public.jf_inventory_number_seq')::text, 6, '0')
WHERE inventory_number IS NULL OR btrim(inventory_number) = '';
CREATE UNIQUE INDEX IF NOT EXISTS jf_inventory_items_org_number_uidx
  ON public.jf_inventory_items (organization_id, inventory_number)
  WHERE inventory_number IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.exercise_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT private.current_organization_id()
    REFERENCES public.jf_platform_organizations(id),
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  attendance_status text NOT NULL DEFAULT 'registered'
    CHECK (attendance_status IN ('registered','present','absent','excused')),
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (exercise_id, member_id)
);
ALTER TABLE public.exercise_participants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS exercise_participants_tenant_guard ON public.exercise_participants;
CREATE POLICY exercise_participants_tenant_guard ON public.exercise_participants
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (organization_id = (SELECT private.current_organization_id()))
  WITH CHECK (organization_id = (SELECT private.current_organization_id()));
DROP POLICY IF EXISTS exercise_participants_staff_read ON public.exercise_participants;
CREATE POLICY exercise_participants_staff_read ON public.exercise_participants
  FOR SELECT TO authenticated
  USING (current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'));
DROP POLICY IF EXISTS exercise_participants_staff_insert ON public.exercise_participants;
CREATE POLICY exercise_participants_staff_insert ON public.exercise_participants
  FOR INSERT TO authenticated
  WITH CHECK (current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter','betreuer'));
DROP POLICY IF EXISTS exercise_participants_staff_update ON public.exercise_participants;
CREATE POLICY exercise_participants_staff_update ON public.exercise_participants
  FOR UPDATE TO authenticated
  USING (current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'))
  WITH CHECK (current_juvis_role() IN ('admin','leader','jf_wart','jf_stellvertreter','betreuer'));
DROP POLICY IF EXISTS exercise_participants_staff_delete ON public.exercise_participants;
CREATE POLICY exercise_participants_staff_delete ON public.exercise_participants
  FOR DELETE TO authenticated
  USING (current_juvis_role() IN ('admin','jf_wart','jf_stellvertreter'));
CREATE INDEX IF NOT EXISTS exercise_participants_exercise_idx
  ON public.exercise_participants (exercise_id);
CREATE INDEX IF NOT EXISTS exercise_participants_member_idx
  ON public.exercise_participants (member_id);
