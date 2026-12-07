-- Admin-only ordering; public storefront order_index remains unchanged.
BEGIN;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS admin_order_index integer;
CREATE OR REPLACE FUNCTION public.admin_reorder_category_siblings_v116(
  p_parent text, p_expected text[], p_order text[]
) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE current_order text[];
BEGIN
  IF p_expected IS NULL OR p_order IS NULL OR cardinality(p_expected) NOT BETWEEN 2 AND 500
     OR cardinality(p_order) <> cardinality(p_expected)
     OR (SELECT count(DISTINCT v) FROM unnest(p_order) AS u(v)) <> cardinality(p_order)
     OR NOT (p_expected @> p_order AND p_order @> p_expected) THEN
    RAISE EXCEPTION 'Invalid category order' USING ERRCODE = '22023';
  END IF;
  -- Serialize against other catalog writes, including add/delete/reparent.
  LOCK TABLE public.categories IN SHARE ROW EXCLUSIVE MODE;
  SELECT array_agg(c.slug ORDER BY c.admin_order_index ASC NULLS LAST, c.order_index ASC, c.name ASC, c.slug ASC)
    INTO current_order FROM public.categories c WHERE c.parent_slug IS NOT DISTINCT FROM p_parent;
  IF current_order IS DISTINCT FROM p_expected THEN
    RAISE EXCEPTION 'Category list changed; refresh and retry' USING ERRCODE = '40001';
  END IF;
  UPDATE public.categories c SET admin_order_index = u.position::integer
    FROM unnest(p_order) WITH ORDINALITY AS u(slug, position)
    WHERE c.slug = u.slug AND c.parent_slug IS NOT DISTINCT FROM p_parent
      AND c.admin_order_index IS DISTINCT FROM u.position::integer;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_reorder_category_siblings_v116(text,text[],text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reorder_category_siblings_v116(text,text[],text[]) TO service_role;
COMMIT;
