-- Digitales Dienstbuch: strukturierte Dienstberichte und verantwortliche Ausbilder
ALTER TABLE public.service_book_entries
  ADD COLUMN IF NOT EXISTS topic text,
  ADD COLUMN IF NOT EXISTS learning_objectives text,
  ADD COLUMN IF NOT EXISTS activities text,
  ADD COLUMN IF NOT EXISTS responsible_user_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  ADD COLUMN IF NOT EXISTS notes text;

COMMENT ON COLUMN public.service_book_entries.topic IS 'Kurzbezeichnung des Dienstthemas';
COMMENT ON COLUMN public.service_book_entries.learning_objectives IS 'Lernziele des Dienstes';
COMMENT ON COLUMN public.service_book_entries.activities IS 'Durchgeführte Übungen und Aktivitäten';
COMMENT ON COLUMN public.service_book_entries.responsible_user_ids IS 'Profile der verantwortlichen Betreuer und Ausbilder';
COMMENT ON COLUMN public.service_book_entries.notes IS 'Bemerkungen und besondere Vorkommnisse';

CREATE INDEX IF NOT EXISTS service_book_entries_event_idx
  ON public.service_book_entries (event_id);
