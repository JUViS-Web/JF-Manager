-- Align the intake workflow with the pre-existing JUViS member history table.
ALTER TABLE public.jf_member_history
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS application_id uuid REFERENCES public.jf_member_applications(id) ON DELETE SET NULL;

UPDATE public.jf_member_history
SET notes = description
WHERE notes IS NULL AND description IS NOT NULL;

ALTER TABLE public.jf_member_history
  DROP CONSTRAINT IF EXISTS jf_member_history_event_type_check;

ALTER TABLE public.jf_member_history
  ADD CONSTRAINT jf_member_history_event_type_check
  CHECK (event_type IN (
    'admission','exit','transfer','note',
    'aufnahme','austritt','uebertritt_einsatzabteilung','korrektur'
  ));

CREATE INDEX IF NOT EXISTS jf_member_history_application_idx
  ON public.jf_member_history (application_id)
  WHERE application_id IS NOT NULL;
