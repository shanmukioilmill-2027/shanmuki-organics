-- V65 READ-ONLY: structure/status only, no customer data or secrets shown.
-- Run this first in the SUPABASE PROJECT USED BY THE PRODUCTION SITE.
SELECT to_regclass('public.banners') IS NOT NULL AS banners_exists,
       to_regclass('public.reviews') IS NOT NULL AS reviews_exists,
       to_regclass('public.products') IS NOT NULL AS products_exists;
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema='public'
  AND ((table_name='banners' AND column_name IN ('slug','image_settings','position','active'))
    OR (table_name='reviews' AND column_name IN
      ('id','product_id','user_id','reviewer_name','rating','title','comment','approved','created_at','photo_paths')))
ORDER BY table_name, ordinal_position;
SELECT con.conname AS foreign_key_name, con.confrelid::regclass::text AS referenced_table
FROM pg_constraint con
WHERE con.conrelid = to_regclass('public.reviews') AND con.contype='f';
SELECT schemaname, tablename, policyname, cmd, roles
FROM pg_policies WHERE schemaname='public' AND tablename IN ('banners','reviews')
ORDER BY tablename, policyname;
