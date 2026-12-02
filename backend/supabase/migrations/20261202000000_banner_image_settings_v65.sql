-- V65: safe, additive banner alignment support. Run in the correct Supabase project.
-- Banners, images, active flags, order, titles and links are NOT replaced.
-- Database backup recommended before any production migration.
BEGIN;
DO $$ BEGIN
  IF to_regclass('public.banners') IS NULL THEN
    RAISE EXCEPTION 'public.banners is missing. Apply the existing secure banner schema before V65.';
  END IF;
END $$;
ALTER TABLE public.banners
  ADD COLUMN IF NOT EXISTS image_settings jsonb NOT NULL DEFAULT
    '{"desktop":{"fit":"cover","zoom":1,"x":0,"y":0},"mobile":{"fit":"cover","zoom":1,"x":0,"y":0}}'::jsonb;
COMMENT ON COLUMN public.banners.image_settings IS
  'Per-device non-stretched banner image zoom and X/Y position for Shanmuki admin editor.';
-- Preserve existing RLS and grants. This migration does NOT add public write access.
COMMIT;
