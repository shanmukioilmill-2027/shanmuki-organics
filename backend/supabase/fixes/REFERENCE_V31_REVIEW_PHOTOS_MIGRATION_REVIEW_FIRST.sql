-- V31: authenticated review-photo uploads, private media, approved-only media
-- viewing, and an accurate (all reviews) 5-star rating distribution.
-- Run after 20261130000000_customer_product_reviews_live.sql, in Supabase SQL Editor.
-- Images are private; a signed media URL is issued only for approved reviews
-- (or to the uploading owner / approved administrator for moderation).
BEGIN;

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS photo_paths text[] NOT NULL DEFAULT '{}'::text[];

ALTER TABLE public.reviews
  DROP CONSTRAINT IF EXISTS reviews_photo_paths_max_v31;
ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_photo_paths_max_v31
  CHECK (coalesce(cardinality(photo_paths), 0) <= 3);

-- Keep the V26 approved-only reader policy and its column-level restrictions.
REVOKE ALL ON public.reviews FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, product_id, rating, title, comment, reviewer_name,
              approved, created_at, photo_paths)
  ON public.reviews TO anon, authenticated;
GRANT INSERT (id, product_id, user_id, rating, title, comment,
              reviewer_name, approved, photo_paths)
  ON public.reviews TO authenticated;

DROP POLICY IF EXISTS shanmuga_submit_pending_v26 ON public.reviews;
DROP POLICY IF EXISTS shanmuga_submit_pending_v31 ON public.reviews;
CREATE POLICY shanmuga_submit_pending_v31 ON public.reviews
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id AND approved IS FALSE
    AND rating BETWEEN 1 AND 5
    AND length(btrim(coalesce(title, ''))) BETWEEN 1 AND 100
    AND length(btrim(comment)) BETWEEN 10 AND 1500
    AND length(btrim(reviewer_name)) BETWEEN 1 AND 80
    AND coalesce(cardinality(photo_paths),0) <= 3
    AND NOT EXISTS (
      SELECT 1 FROM unnest(photo_paths) AS media(path)
      WHERE media.path !~ ('^' || auth.uid()::text || '/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}\.jpg$')
    )
  );

-- The bucket is PRIVATE. No public object URLs; use signed URLs only.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('shanmuga-review-photos', 'shanmuga-review-photos', false,
        3145728, ARRAY['image/jpeg'])
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS shanmuga_review_photo_insert_v31 ON storage.objects;
CREATE POLICY shanmuga_review_photo_insert_v31 ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'shanmuga-review-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND name ~ ('^' || auth.uid()::text || '/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}\.jpg$')
  );
DROP POLICY IF EXISTS shanmuga_review_photo_select_v31 ON storage.objects;
CREATE POLICY shanmuga_review_photo_select_v31 ON storage.objects
  FOR SELECT TO anon, authenticated USING (
    bucket_id = 'shanmuga-review-photos' AND (
      ((select auth.uid()) IS NOT NULL AND (storage.foldername(name))[1] = (select auth.uid())::text)
      OR EXISTS (
        SELECT 1 FROM public.reviews AS r
        WHERE r.approved IS TRUE AND name = ANY(r.photo_paths)
      )
    )
  );
DROP POLICY IF EXISTS shanmuga_review_photo_delete_v31 ON storage.objects;
CREATE POLICY shanmuga_review_photo_delete_v31 ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'shanmuga-review-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND NOT EXISTS (
      SELECT 1 FROM public.reviews r
      WHERE r.approved IS TRUE AND name = ANY(r.photo_paths)
    )
  );

-- All five rating counts in one database query; includes no pending reviews.
CREATE OR REPLACE FUNCTION public.shanmuga_review_rating_breakdown_v31(p_product_id uuid)
RETURNS TABLE (star_rating integer, review_count bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, pg_temp AS $$
  SELECT n.rating::integer, count(r.id)::bigint
  FROM generate_series(5, 1, -1) AS n(rating)
  LEFT JOIN public.reviews AS r
    ON r.product_id = p_product_id AND r.approved IS TRUE AND r.rating = n.rating
  GROUP BY n.rating ORDER BY n.rating DESC;
$$;
REVOKE ALL ON FUNCTION public.shanmuga_review_rating_breakdown_v31(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shanmuga_review_rating_breakdown_v31(uuid) TO anon, authenticated;
COMMIT;
