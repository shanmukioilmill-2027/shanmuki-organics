-- V26: Customer product reviews -> approved-only public ratings and admin moderation.
-- Run ONCE in the intended Supabase production project's SQL Editor AFTER BACKUP.
-- Run with a privileged database administrator; never embed admin credentials in JS.
-- This script does not create or modify auth users, passwords or API keys.
BEGIN;

-- Public review data is only visible after moderation. Client cannot approve.
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS approved_reviews ON public.reviews;
DROP POLICY IF EXISTS submit_review ON public.reviews;
DROP POLICY IF EXISTS "Authenticated users can submit reviews" ON public.reviews;
DROP POLICY IF EXISTS "Approved reviews are viewable by everyone" ON public.reviews;
DROP POLICY IF EXISTS shanmuga_submit_pending_review_v8 ON public.reviews;
DROP POLICY IF EXISTS shanmuga_public_approved_reviews_v8 ON public.reviews;
DROP POLICY IF EXISTS shanmuga_live_approved_reviews_v26 ON public.reviews;
DROP POLICY IF EXISTS shanmuga_submit_pending_v26 ON public.reviews;
CREATE POLICY shanmuga_live_approved_reviews_v26 ON public.reviews
  FOR SELECT TO anon, authenticated USING (approved IS TRUE);
CREATE POLICY shanmuga_submit_pending_v26 ON public.reviews
  FOR INSERT TO authenticated WITH CHECK (
    (select auth.uid()) = user_id AND approved IS FALSE
    AND rating BETWEEN 1 AND 5
    AND length(btrim(coalesce(title, ''))) BETWEEN 1 AND 100
    AND length(btrim(comment)) BETWEEN 10 AND 1500
    AND length(btrim(reviewer_name)) BETWEEN 1 AND 80
  );

-- Do not expose user_id/reviewer_email to public product-review queries.
-- Moderation uses the SERVICE ROLE on the Edge Function, after the admin UID check.
REVOKE ALL ON public.reviews FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, product_id, rating, title, comment, reviewer_name, approved, created_at)
  ON public.reviews TO anon, authenticated;
GRANT INSERT (product_id, user_id, rating, title, comment, reviewer_name, approved)
  ON public.reviews TO authenticated;

-- Reviews can be added, deleted and approved/unapproved. Recompute only from
-- approved rows; zero ratings/counts when a product has no approved reviews.
CREATE OR REPLACE FUNCTION public.shanmuga_recalculate_approved_product_v26(p_product_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_product_id IS NULL THEN RETURN; END IF;
  UPDATE public.products AS p SET
    rating = COALESCE((SELECT round(avg(r.rating)::numeric, 1)
                       FROM public.reviews AS r
                       WHERE r.product_id = p_product_id AND r.approved IS TRUE), 0),
    reviews_count = (SELECT count(*)::integer FROM public.reviews AS r
                     WHERE r.product_id = p_product_id AND r.approved IS TRUE)
  WHERE p.id = p_product_id;
END;
$$;
CREATE OR REPLACE FUNCTION public.shanmuga_refresh_approved_reviews_v26()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.approved THEN PERFORM public.shanmuga_recalculate_approved_product_v26(NEW.product_id); END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.approved THEN PERFORM public.shanmuga_recalculate_approved_product_v26(OLD.product_id); END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.approved OR NEW.approved THEN
      PERFORM public.shanmuga_recalculate_approved_product_v26(NEW.product_id);
      IF OLD.product_id IS DISTINCT FROM NEW.product_id THEN
        PERFORM public.shanmuga_recalculate_approved_product_v26(OLD.product_id);
      END IF;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.shanmuga_recalculate_approved_product_v26(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.shanmuga_refresh_approved_reviews_v26() FROM PUBLIC, anon, authenticated;
-- Remove old V8 trigger; otherwise the database would do redundant recalculations.
DROP TRIGGER IF EXISTS shanmuga_review_rating_v8 ON public.reviews;
DROP TRIGGER IF EXISTS shanmuga_review_rating_v26 ON public.reviews;
CREATE TRIGGER shanmuga_review_rating_v26
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.shanmuga_refresh_approved_reviews_v26();

-- Replace old hard-coded/demo rating/count for every product, including zero-review products.
UPDATE public.products AS p SET
  rating = COALESCE((SELECT round(avg(r.rating)::numeric,1)
                     FROM public.reviews AS r
                     WHERE r.product_id = p.id AND r.approved IS TRUE), 0),
  reviews_count = (SELECT count(*)::integer FROM public.reviews AS r
                   WHERE r.product_id = p.id AND r.approved IS TRUE);
COMMIT;
