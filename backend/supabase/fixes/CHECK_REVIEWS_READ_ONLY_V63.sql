-- V63: READ ONLY diagnostic — run in your correct Supabase project SQL Editor.
-- Outputs structure only, never customer review content or credentials.
SELECT to_regclass('public.reviews') IS NOT NULL AS reviews_table_exists,
       to_regclass('public.products') IS NOT NULL AS products_table_exists;

SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema='public' AND table_name='reviews'
 AND column_name IN ('id','product_id','user_id','reviewer_name','rating',
                     'title','comment','approved','created_at','updated_at','photo_paths')
ORDER BY ordinal_position;

SELECT con.conname AS foreign_key_name,
       con.confrelid::regclass::text AS references_table
FROM pg_constraint con
WHERE con.conrelid = to_regclass('public.reviews') AND con.contype='f';

SELECT schemaname,tablename,policyname,cmd,roles
FROM pg_policies
WHERE schemaname='public' AND tablename='reviews'
ORDER BY policyname;
