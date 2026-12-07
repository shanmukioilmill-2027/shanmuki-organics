-- V126: persisted product display order; no existing records modified on install.
BEGIN;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS admin_order_index integer;
CREATE OR REPLACE FUNCTION public.admin_reorder_products_v126(p_expected text[], p_order text[])
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE current_order text[];
BEGIN
  IF p_expected IS NULL OR p_order IS NULL OR cardinality(p_order) < 1 OR cardinality(p_order)>500 OR cardinality(p_expected)<>cardinality(p_order)
    OR EXISTS (SELECT 1 FROM unnest(p_order) AS u(slug) WHERE u.slug IS NULL)
    OR (SELECT count(DISTINCT u.slug) FROM unnest(p_order) AS u(slug))<>cardinality(p_order)
    OR NOT (p_order @> p_expected AND p_expected @> p_order) THEN
    RAISE EXCEPTION 'Invalid order' USING ERRCODE='22023';
  END IF;
  LOCK TABLE public.products IN SHARE ROW EXCLUSIVE MODE;
  SELECT array_agg(slug::text ORDER BY admin_order_index NULLS LAST, name, slug) INTO current_order FROM public.products;
  IF current_order IS DISTINCT FROM p_expected THEN
    RAISE EXCEPTION 'Catalog changed; refresh and retry' USING ERRCODE='40001';
  END IF;
  UPDATE public.products AS p SET admin_order_index = x.pos::integer
  FROM unnest(p_order) WITH ORDINALITY AS x(slug,pos)
  WHERE p.slug=x.slug AND p.admin_order_index IS DISTINCT FROM x.pos::integer;
END; $$;
REVOKE ALL ON FUNCTION public.admin_reorder_products_v126(text[],text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reorder_products_v126(text[],text[]) TO service_role;
COMMIT;
NOTIFY pgrst, 'reload schema';
