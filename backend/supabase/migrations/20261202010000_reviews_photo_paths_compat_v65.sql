-- V65: small compatibility upgrade for the existing live customer reviews.
-- Does not delete or approve any reviews, alter ratings, or touch login accounts.
-- Run after CHECK_BANNERS_REVIEWS_READ_ONLY_V65.sql and a production backup.
BEGIN;
DO $$ BEGIN
  IF to_regclass('public.reviews') IS NULL THEN
    RAISE EXCEPTION 'public.reviews is missing. STOP: verify the correct Supabase project and base schema.';
  END IF;
END $$;
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS photo_paths text[] NOT NULL DEFAULT '{}'::text[];
-- Existing V26/V31 RLS and column grants are deliberately not weakened here.
-- For customer photo upload support, apply/review the existing V31 photo migration
-- separately after verifying its current status.
COMMIT;
