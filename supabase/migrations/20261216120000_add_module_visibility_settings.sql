-- Per-organization switches for optional JF Manager modules.
-- Missing keys intentionally mean enabled, preserving the current experience.
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS module_visibility jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.app_settings.module_visibility IS
  'Per-organization visibility switches for optional JF Manager modules; absent keys default to enabled.';
