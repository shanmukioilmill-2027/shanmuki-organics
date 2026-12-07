-- V123: atomic admin-only catalog association moves. Apply after V118.
BEGIN;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS admin_order_index integer;
CREATE OR REPLACE FUNCTION public.admin_move_category_v123(p_slug text, p_expected text, p_parent text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE old_parent text; next_order integer;
BEGIN
  LOCK TABLE public.categories IN SHARE ROW EXCLUSIVE MODE;
  SELECT parent_slug INTO old_parent FROM public.categories WHERE slug=p_slug;
  IF NOT FOUND OR old_parent IS DISTINCT FROM p_expected THEN
    RAISE EXCEPTION 'Category changed; refresh and retry' USING ERRCODE='40001';
  END IF;
  IF p_parent IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.categories WHERE slug=p_parent) THEN
    RAISE EXCEPTION 'Target category not found' USING ERRCODE='23503';
  END IF;
  IF p_parent=p_slug OR EXISTS (
    WITH RECURSIVE ancestors(slug,parent_slug) AS (
      SELECT c.slug,c.parent_slug FROM public.categories c WHERE c.slug=p_parent
      UNION
      SELECT c.slug,c.parent_slug FROM public.categories c JOIN ancestors a ON c.slug=a.parent_slug
    ) SELECT 1 FROM ancestors WHERE slug=p_slug
  ) THEN RAISE EXCEPTION 'Hierarchy cycle' USING ERRCODE='23514'; END IF;
  IF old_parent IS NOT DISTINCT FROM p_parent THEN RETURN; END IF;
  -- Re-number destination siblings in their current visible order before appending.
  WITH ranks AS (
    SELECT slug, row_number() OVER (ORDER BY admin_order_index NULLS LAST, order_index, name, slug)::integer AS pos
    FROM public.categories WHERE parent_slug IS NOT DISTINCT FROM p_parent
  ) UPDATE public.categories c SET admin_order_index=r.pos FROM ranks r WHERE c.slug=r.slug AND c.admin_order_index IS DISTINCT FROM r.pos;
  SELECT count(*)::integer+1 INTO next_order FROM public.categories WHERE parent_slug IS NOT DISTINCT FROM p_parent;
  UPDATE public.categories SET parent_slug=p_parent, admin_order_index=next_order WHERE slug=p_slug;
END; $$;
CREATE OR REPLACE FUNCTION public.admin_move_product_v123(p_slug text, p_expected text, p_category text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF p_category IS NULL OR NOT EXISTS (SELECT 1 FROM public.categories WHERE slug=p_category) THEN
    RAISE EXCEPTION 'Target category not found' USING ERRCODE='23503';
  END IF;
  UPDATE public.products SET category_slug=p_category WHERE slug=p_slug AND category_slug IS NOT DISTINCT FROM p_expected;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product changed; refresh and retry' USING ERRCODE='40001'; END IF;
END; $$;
REVOKE ALL ON FUNCTION public.admin_move_category_v123(text,text,text), public.admin_move_product_v123(text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_move_category_v123(text,text,text), public.admin_move_product_v123(text,text,text) TO service_role;
COMMIT;
NOTIFY pgrst, 'reload schema';
