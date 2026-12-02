-- Run in the production Supabase project after backup. Additive, no data deletion.
BEGIN;
DO $$
DECLARE missing text;
BEGIN
  IF to_regclass('public.banners') IS NULL OR to_regclass('public.reviews') IS NULL THEN
    RAISE EXCEPTION 'Required tables missing. Verify project and base schemas before continuing.';
  END IF;
  SELECT string_agg(r.t || '.' || r.c, ', ') INTO missing
  FROM (VALUES ('banners','slug'),('banners','title'),('banners','link'),('banners','image'),('banners','position'),('banners','order'),('banners','active'),('banners','updated_at'),('reviews','id'),('reviews','product_id'),('reviews','user_id'),('reviews','reviewer_name'),('reviews','rating'),('reviews','title'),('reviews','comment'),('reviews','approved'),('reviews','created_at')) AS r(t,c)
  WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns x WHERE x.table_schema='public' AND x.table_name=r.t AND x.column_name=r.c);
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'Missing required columns: %', missing; END IF;
END $$;
ALTER TABLE public.banners ADD COLUMN IF NOT EXISTS image_settings jsonb NOT NULL DEFAULT '{"desktop":{"fit":"cover","zoom":1,"x":0,"y":0},"mobile":{"fit":"cover","zoom":1,"x":0,"y":0}}'::jsonb;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS photo_paths text[] NOT NULL DEFAULT '{}'::text[];
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
-- Only the existing server role gets explicit permissions; public policies unchanged.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.banners TO service_role;
GRANT SELECT, UPDATE, DELETE ON public.reviews TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
-- Metadata only: no review contents or account information.
SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND ((table_name='banners' AND column_name='image_settings') OR (table_name='reviews' AND column_name IN ('photo_paths','updated_at'))) ORDER BY table_name,column_name;
