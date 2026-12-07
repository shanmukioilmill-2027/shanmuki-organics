-- V127: existing profile uploads append #v=<timestamp> to JPEG data URLs.
-- Keep public output restricted to explicitly selected, approved reviews only.
BEGIN;
CREATE OR REPLACE FUNCTION public.so_home_reviews_public_v108()
RETURNS TABLE(review_id uuid, reviewer_name text, rating integer, comment text, avatar_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT r.id, r.reviewer_name::text, r.rating::integer, r.comment::text,
 CASE WHEN a.url ~* '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' AND length(a.url) <= 1000000 THEN a.url
      WHEN a.url ~* '^https://' AND length(a.url) <= 2048 THEN a.url ELSE NULL END::text
 FROM public.so_home_review_selection_v108 s JOIN public.reviews r ON r.id=s.review_id
 LEFT JOIN public.user_profiles p ON p.id=r.user_id
 CROSS JOIN LATERAL (SELECT regexp_replace(btrim(p.avatar_url), '#v=[0-9]+$', '') AS url) a
 WHERE r.approved IS TRUE ORDER BY s.selected_at DESC,r.id;
$$;
REVOKE ALL ON FUNCTION public.so_home_reviews_public_v108() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.so_home_reviews_public_v108() TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
