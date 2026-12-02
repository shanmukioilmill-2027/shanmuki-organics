-- V63: minimal non-destructive compatibility fix for the V31 reviews endpoint.
-- BACK UP your Supabase database first; run only after reviewing the
-- read-only CHECK_REVIEWS_READ_ONLY_V63.sql output.
-- This does NOT delete, alter or publish existing customer review data.
-- It does NOT replace the V26/V31 security policies or storage migration.
BEGIN;
DO $$
BEGIN
  IF to_regclass('public.reviews') IS NULL THEN
    RAISE EXCEPTION 'public.reviews table missing: stop and apply your base schema first';
  END IF;
END $$;
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS photo_paths text[] NOT NULL DEFAULT '{}'::text[];
COMMIT;
