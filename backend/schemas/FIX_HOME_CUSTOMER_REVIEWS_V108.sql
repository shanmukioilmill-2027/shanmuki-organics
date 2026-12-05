-- V108: selected customer testimonials. Run in Supabase SQL Editor as database owner.
BEGIN;
CREATE TABLE IF NOT EXISTS public.so_home_review_selection_v108 (
 review_id uuid PRIMARY KEY REFERENCES public.reviews(id) ON DELETE CASCADE,
 selected_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.so_home_review_selection_v108 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.so_home_review_selection_v108 FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.so_home_reviews_admin_list_v108()
RETURNS TABLE(review_id uuid) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.ownpay_payment_admins a WHERE a.user_id=auth.uid()) THEN
  RAISE EXCEPTION 'Approved admin required' USING ERRCODE='42501';
 END IF;
 RETURN QUERY SELECT s.review_id FROM public.so_home_review_selection_v108 s JOIN public.reviews r ON r.id=s.review_id WHERE r.approved IS TRUE;
END; $$;
CREATE OR REPLACE FUNCTION public.so_home_reviews_admin_set_v108(p_review_id uuid,p_selected boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.ownpay_payment_admins a WHERE a.user_id=auth.uid()) THEN
  RAISE EXCEPTION 'Approved admin required' USING ERRCODE='42501';
 END IF;
 IF p_selected IS TRUE THEN
  PERFORM 1 FROM public.reviews r WHERE r.id=p_review_id AND r.approved IS TRUE FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Approve the review first'; END IF;
  INSERT INTO public.so_home_review_selection_v108(review_id) VALUES (p_review_id) ON CONFLICT DO NOTHING;
 ELSE
  DELETE FROM public.so_home_review_selection_v108 s WHERE s.review_id=p_review_id;
 END IF;
END; $$;
-- Unapproving a review also clears its homepage selection; reapproval does not silently republish it.
CREATE OR REPLACE FUNCTION public.so_home_reviews_unapprove_v108()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF NEW.approved IS NOT TRUE THEN DELETE FROM public.so_home_review_selection_v108 s WHERE s.review_id=NEW.id; END IF;
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS so_home_reviews_unapprove_v108 ON public.reviews;
CREATE TRIGGER so_home_reviews_unapprove_v108 AFTER UPDATE OF approved ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.so_home_reviews_unapprove_v108();
CREATE OR REPLACE FUNCTION public.so_home_reviews_public_v108()
RETURNS TABLE(review_id uuid, reviewer_name text, rating integer, comment text, avatar_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT r.id, r.reviewer_name::text, r.rating::integer, r.comment::text,
 CASE WHEN p.avatar_url ~* '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' AND length(p.avatar_url) <= 1000000 THEN p.avatar_url
      WHEN p.avatar_url ~* '^https://' AND length(p.avatar_url) <= 2048 THEN p.avatar_url ELSE NULL END::text
 FROM public.so_home_review_selection_v108 s JOIN public.reviews r ON r.id=s.review_id
 LEFT JOIN public.user_profiles p ON p.id=r.user_id
 WHERE r.approved IS TRUE ORDER BY s.selected_at DESC,r.id;
$$;
REVOKE ALL ON FUNCTION public.so_home_reviews_admin_list_v108() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.so_home_reviews_admin_set_v108(uuid,boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.so_home_reviews_unapprove_v108() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.so_home_reviews_public_v108() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.so_home_reviews_admin_list_v108() TO authenticated;
GRANT EXECUTE ON FUNCTION public.so_home_reviews_admin_set_v108(uuid,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.so_home_reviews_public_v108() TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
