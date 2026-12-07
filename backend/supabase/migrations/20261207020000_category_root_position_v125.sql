-- V125: atomic promotion to a main category at an exact root position.
-- Apply after V118 and V123. Does not modify data when installed.
BEGIN;
CREATE OR REPLACE FUNCTION public.admin_move_category_v125(p_slug text,p_expected text,p_anchor text,p_after boolean)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE old_parent text; root_order text[]; insert_at integer;
BEGIN
  LOCK TABLE public.categories IN SHARE ROW EXCLUSIVE MODE;
  SELECT parent_slug INTO old_parent FROM public.categories WHERE slug=p_slug;
  IF NOT FOUND OR old_parent IS DISTINCT FROM p_expected OR old_parent IS NULL THEN
    RAISE EXCEPTION 'Category changed; refresh and retry' USING ERRCODE='40001';
  END IF;
  SELECT array_agg(slug ORDER BY admin_order_index NULLS LAST,order_index,name,slug)
    INTO root_order FROM public.categories WHERE parent_slug IS NULL;
  insert_at := array_position(root_order,p_anchor);
  IF insert_at IS NULL OR p_after IS NULL THEN
    RAISE EXCEPTION 'Main category changed; refresh and retry' USING ERRCODE='40001';
  END IF;
  IF p_after THEN insert_at := insert_at+1; END IF;
  UPDATE public.categories SET parent_slug=NULL, admin_order_index=insert_at WHERE slug=p_slug;
  UPDATE public.categories c SET admin_order_index=(r.pos + CASE WHEN r.pos>=insert_at THEN 1 ELSE 0 END)::integer
    FROM unnest(root_order) WITH ORDINALITY AS r(slug,pos) WHERE c.slug=r.slug;
END; $$;
REVOKE ALL ON FUNCTION public.admin_move_category_v125(text,text,text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_move_category_v125(text,text,text,boolean) TO service_role;
COMMIT;
NOTIFY pgrst, 'reload schema';
