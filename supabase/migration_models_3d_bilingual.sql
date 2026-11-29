-- ============================================================================
-- Migrasi: Menambahkan dukungan dwibahasa (Indonesia & English) pada models_3d
-- Jalankan skrip ini di SQL Editor Supabase untuk menambah kolom versi English.
-- ============================================================================

ALTER TABLE public.models_3d
  ADD COLUMN IF NOT EXISTS title_en text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS category_en text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS introduction_en text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS audio_path_en text NOT NULL DEFAULT '';
