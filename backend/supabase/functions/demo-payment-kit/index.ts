import { createClient } from 'npm:@supabase/supabase-js@2';

const BACKEND_VERSION = 'v127-review-avatar-grid-fill';
const env = (key: string) => Deno.env.get(key) || '';
const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const reply = (value: object, status = 200, origin = '') => new Response(JSON.stringify(value), { status, headers: { ...headers, ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) } });
const safe = (v: unknown, limit: number) => typeof v === 'string' ? v.trim().slice(0, limit) : '';

Deno.serve(async req => {
  const origin = req.headers.get('origin') || '';
  // Production admin operations are allowed only from explicitly approved origins.
  // This is CORS hygiene, NOT the security boundary: auth + DB allowlist below are mandatory.
  const localOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const defaultOrigins = [
    'https://shanmugaorganics.netlify.app',
    'https://karthickpoorvika2023-arch.github.io',
    // Current Cloudflare production storefront (exact origin; no wildcard).
    'https://shop.shanmukiorg.workers.dev',
  ];
  const extraOrigins = env('ADMIN_ALLOWED_ORIGINS').split(',').map(s => s.trim()).filter(Boolean);
  const allowedOrigin = !origin || localOrigin || [...defaultOrigins, ...extraOrigins].includes(origin);
  const url = new URL(req.url);
  const isAdminAction = /^\/admin-(check|payments|orders|customers|categories|category-upsert|category-delete|category-reorder|category-move|products|product-upsert|product-delete|product-move|product-reorder|image-upload|store-settings|site-content|banners|homepage-sections|reviews)$/.test(
    url.pathname.replace(/^.*\/demo-payment-kit/, '')
  );
  // Never expose demo checkout to hosted origins.
  if (!allowedOrigin || (!isAdminAction && !localOrigin))
    return reply({ error: 'Origin not allowed' }, 403);
  if (req.method === 'OPTIONS') return reply({}, 200, origin);
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405, origin);
  const cors = origin;
  try {
    if (!env('SUPABASE_URL') || !env('SUPABASE_SERVICE_ROLE_KEY')) return reply({ error: 'Demo backend not configured' }, 503, cors);
    const token = req.headers.get('authorization') || '';
    if (!token.startsWith('Bearer ')) return reply({ error: 'Sign in as an approved admin' }, 401, cors);
    const client = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
    const { data: auth, error: authError } = await client.auth.getUser(token.slice(7));
    if (authError || !auth.user) return reply({ error: 'Sign in as an approved admin' }, 401, cors);
    const { data: admin, error: adminError } = await client.from('ownpay_payment_admins').select('user_id').eq('user_id', auth.user.id).maybeSingle();
    if (adminError) throw adminError;
    if (!admin) return reply({ error: 'Approved admin access required' }, 403, cors);

    if (url.pathname.endsWith('/admin-check')) return reply({ admin: true, mode: 'demo', backendVersion: BACKEND_VERSION }, 200, cors);

    // Live customer reviews moderation. The auth UID + allowlisted-admin checks
    // above must pass before any pending review or customer account is returned.
    if (url.pathname.endsWith('/admin-reviews')) {
      const raw = await req.text();
      if (raw.length > 2000) return reply({ error: 'Review request too large' }, 413, cors);
      let body: Record<string, unknown>;
      try { body = JSON.parse(raw || '{}'); } catch { return reply({ error: 'Invalid review request' }, 400, cors); }
      const action = body.action;
      if (action === 'list') {
        const page = Number(body.page ?? 0);
        if (!Number.isInteger(page) || page < 0 || page > 10000) return reply({ error: 'Invalid reviews page' }, 400, cors);
        const size = 100;
        // Do not depend on PostgREST's reviews -> products FK join. Legacy
        // databases sometimes have no discoverable relationship after migration.
        // Load product titles separately; never expose pending reviews publicly.
        const cols = 'id,product_id,user_id,reviewer_name,rating,title,comment,approved,created_at,photo_paths';
        let { data: rows, error, count } = await client.from('reviews')
          .select(cols, { count: 'exact' })
          .order('created_at', { ascending: false }).range(page * size, (page + 1) * size - 1);
        // V26 installs may predate the V31 photo_paths column. Keep existing
        // review moderation working even before the optional photo migration.
        if (error && (error.code === '42703' || error.code === 'PGRST204') && /photo_paths/i.test(error.message || '')) {
          const legacy = await client.from('reviews')
            .select('id,product_id,user_id,reviewer_name,rating,title,comment,approved,created_at', { count: 'exact' })
            .order('created_at', { ascending: false }).range(page * size, (page + 1) * size - 1);
          rows = legacy.data as typeof rows;
          error = legacy.error;
          count = legacy.count;
        }
        if (error) {
          // Error code only: do not return internal SQL/schema details to clients.
          console.error('[admin-reviews] list failed', error.code || 'unknown');
          const errorCode = typeof error.code === 'string' && /^[A-Z0-9]{3,12}$/.test(error.code) ? error.code : 'UNKNOWN';
          return reply({ error: 'Could not read customer reviews. Check the reviews schema and deployed function.', code: errorCode }, 503, cors);
        }
        const reviewRows = rows || [];
        const productIds = [...new Set(reviewRows.map(r => r.product_id).filter(Boolean))];
        const productMap = new Map<string, { name?: string | null; slug?: string | null }>();
        if (productIds.length) {
          const found = await client.from('products').select('id,name,slug').in('id', productIds);
          if (found.error) console.warn('[admin-reviews] product lookup unavailable', found.error.code || 'unknown');
          else (found.data || []).forEach(p => productMap.set(p.id, p));
        }
        const users = [...new Set(reviewRows.map(r => r.user_id).filter(Boolean))];
        let profiles = new Map<string, { full_name?: string | null; email?: string | null; avatar_url?: string | null }>();
        if (users.length) {
          const result = await client.from('user_profiles').select('id,full_name,email,avatar_url').in('id', users);
          if (result.error) {
            // Preserve moderation and account details if an old schema lacks avatar_url.
            const legacy = await client.from('user_profiles').select('id,full_name,email').in('id', users);
            if (legacy.error) console.warn('[admin-reviews] profile lookup unavailable', legacy.error.code || 'unknown');
            else profiles = new Map((legacy.data || []).map(p => [p.id, p]));
          } else profiles = new Map((result.data || []).map(p => [p.id, p]));
        }
        const reviews = await Promise.all(reviewRows.map(async r => {
          const profile = profiles.get(r.user_id);
          const rawAvatar = typeof profile?.avatar_url === 'string' ? profile.avatar_url.trim().replace(/#v=[0-9]+$/, '') : '';
          const avatar = (rawAvatar.length <= 1000000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(rawAvatar)) || (rawAvatar.length <= 2048 && /^https:\/\//i.test(rawAvatar)) ? rawAvatar : null;
          const item = productMap.get(r.product_id);
          const paths = Array.isArray(r.photo_paths) ? r.photo_paths.slice(0, 3) : [];
          const photos = (await Promise.all(paths.map(async (path: string) => {
            if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/i.test(path)) return '';
            const signed = await client.storage.from('shanmuga-review-photos').createSignedUrl(path, 1800);
            return signed.error ? '' : signed.data?.signedUrl || '';
          }))).filter(Boolean);
          return { id: r.id, product_id: r.product_id,
            product: item?.name || 'Deleted product', product_slug: item?.slug || '',
            user_id: r.user_id, reviewer_name: r.reviewer_name || profile?.full_name || 'Customer',
            account_name: profile?.full_name || '', account_email: profile?.email || '', avatar_url: avatar,
            rating: r.rating, title: r.title || '', comment: r.comment || '',
            photos, approved: r.approved === true, created_at: r.created_at };
        }));
        return reply({ reviews, total: count || 0, page, pageSize: size, backendVersion: BACKEND_VERSION }, 200, cors);
      }
      const id = typeof body.id === 'string' && /^[0-9a-fA-F-]{36}$/.test(body.id) ? body.id : '';
      if (!id) return reply({ error: 'Invalid review ID' }, 400, cors);
      if (action === 'set-approval' && typeof body.approved === 'boolean') {
        const { data, error } = await client.from('reviews')
          .update({ approved: body.approved, updated_at: new Date().toISOString() })
          .eq('id', id).select('id,approved').maybeSingle();
        if (error) { console.error('[admin-reviews] moderate', error.code); return reply({ error: 'Could not update review approval' }, 500, cors); }
        if (!data) return reply({ error: 'Review no longer exists' }, 404, cors);
        return reply({ saved: true, review: data }, 200, cors);
      }
      if (action === 'delete') {
        // Remove associated private media after a successful DB delete to
        // avoid accumulating orphan customer photos in Storage.
        const existing = await client.from('reviews').select('photo_paths').eq('id', id).maybeSingle();
        if (existing.error) return reply({ error: 'Could not read review photos' }, 500, cors);
        const { data, error } = await client.from('reviews').delete().eq('id', id).select('id').maybeSingle();
        if (error) { console.error('[admin-reviews] delete', error.code); return reply({ error: 'Could not delete review' }, 500, cors); }
        if (!data) return reply({ error: 'Review no longer exists' }, 404, cors);
        const paths = Array.isArray(existing.data?.photo_paths) ? existing.data.photo_paths.slice(0, 3) : [];
        if (paths.length) {
          const removed = await client.storage.from('shanmuga-review-photos').remove(paths);
          if (removed.error) console.warn('[admin-reviews] Private media cleanup failed:', removed.error.message);
        }
        return reply({ deleted: true }, 200, cors);
      }
      return reply({ error: 'Unknown reviews action' }, 400, cors);
    }

    // Curated homepage category collections. The existing approved-admin UID
    // check above is mandatory; public clients have SELECT ONLY through RLS.
if (url.pathname.endsWith('/admin-homepage-sections')) {
  const raw = await req.text();
  if (raw.length > 30000) return reply({ error: 'Homepage request too large' }, 413, cors);
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw || '{}'); } catch { return reply({ error: 'Invalid JSON' }, 400, cors); }
  if (body.action === 'list') {
    const { data, error } = await client.from('homepage_product_sections')
      .select('section_key,category_slugs,product_slugs,product_limit,updated_at').order('section_key');
    if (error) { console.error('[homepage-sections] read', error.code); return reply({ error: 'Homepage settings unavailable (' + error.code + '). Run the v17 SQL migration.' }, 503, cors); }
    return reply({ sections: data || [] }, 200, cors);
  }
  if (body.action !== 'save') return reply({ error: 'Unknown homepage action' }, 400, cors);
  const sectionKey = String(body.section_key || '');
  if (!['featured','bestseller'].includes(sectionKey))
    return reply({ error: 'Invalid homepage section' }, 400, cors);
  const validSlug = (s: unknown) => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,99}$/.test(s);
  if (!Array.isArray(body.category_slugs) || body.category_slugs.length < 1 || body.category_slugs.length > 50 ||
      body.category_slugs.some(s => !validSlug(s)) ||
      new Set(body.category_slugs).size !== body.category_slugs.length)
    return reply({ error: 'Select 1 to 50 valid categories.' }, 400, cors);
  const productSlugs = body.product_slugs;
  if (!Array.isArray(productSlugs) || (sectionKey === 'featured' && productSlugs.length !== 4) ||
      (sectionKey === 'bestseller' && (productSlugs.length < 1 || productSlugs.length > 200)) ||
      productSlugs.some(s => !validSlug(s)) || new Set(productSlugs).size !== productSlugs.length)
    return reply({ error: sectionKey === 'featured' ? 'Select exactly four Featured Products.' : 'Select 1 to 200 Best Selling products.' }, 400, cors);
  // All product slugs must exist and belong to the chosen category or a
  // nested subcategory. Do not trust catalog metadata from the browser.
  const { data: categories, error: categoriesError } = await client.from('categories').select('slug,parent_slug');
  if (categoriesError || !Array.isArray(categories)) return reply({ error: 'Could not verify categories' }, 503, cors);
  const categoryMap = new Map<string, string | null>(categories.map(c => [c.slug, c.parent_slug || null]));
  if (body.category_slugs.some(s => !categoryMap.has(s as string)))
    return reply({ error: 'A chosen category no longer exists. Refresh and reselect.' }, 409, cors);
  const { data: products, error: productsError } = await client.from('products')
    .select('slug,category_slug').in('slug', productSlugs as string[]);
  if (productsError || !Array.isArray(products)) return reply({ error: 'Could not verify products' }, 503, cors);
  if (products.length !== productSlugs.length)
    return reply({ error: 'A chosen product no longer exists. Refresh and reselect.' }, 409, cors);
  const isDescendant = (ancestor: string, category: string) => {
    let current: string | null = category;
    const seen = new Set<string>();
    while (current && !seen.has(current)) {
      if (current === ancestor) return true;
      seen.add(current);
      current = categoryMap.get(current) || null;
    }
    return false;
  };
  if (products.some(p => !(body.category_slugs as string[]).some(c => isDescendant(c, p.category_slug))))
    return reply({ error: 'A selected product is outside the chosen categories. Refresh the page.' }, 400, cors);
  const record = { section_key: sectionKey,
    category_slugs: body.category_slugs, product_slugs: productSlugs,
    product_limit: productSlugs.length, updated_at: new Date().toISOString() };
  const { data, error } = await client.from('homepage_product_sections')
    .upsert(record, { onConflict: 'section_key' })
    .select('section_key,category_slugs,product_slugs,product_limit,updated_at').single();
  if (error) { console.error('[homepage-sections] save', error.code); return reply({ error: 'Homepage product selection save failed (' + error.code + ')' }, 500, cors); }
  return reply({ saved: true, section: data }, 200, cors);
}

    // Approved-admin banner CRUD. All writes are made with the server-only service role.
    // The storefront reads active rows through the separate read-only RLS policy.
    if (url.pathname.endsWith('/admin-banners')) {
      const raw = await req.text();
      if (raw.length > 180000) return reply({ error: 'Banner request too large' }, 413, cors);
      let body: Record<string, unknown>;
      try { body = JSON.parse(raw || '{}'); } catch { return reply({ error: 'Invalid JSON' }, 400, cors); }
      const list = async () => {
        const { data, error } = await client.from('banners')
          .select('slug,title,link,image,position,"order",active,image_settings')
          .order('order', { ascending: true }).order('slug', { ascending: true });
        if (error) {
          console.error('[admin-banners] list', error.code || 'unknown');
          return reply({ error: 'Banner image_settings column is unavailable. Apply V65 banner SQL migration.',
            code: error.code || 'UNKNOWN' }, 503, cors);
        }
        return reply({ banners: data || [], backendVersion: BACKEND_VERSION, heroShapeSupport: true }, 200, cors);
      };
      if (body.action === 'list') return await list();
      const validSlug = (v: unknown) => typeof v === 'string' && /^b[a-z0-9-]{1,48}$/i.test(v);
      const validLink = (v: unknown) => typeof v === 'string' && v.length <= 512 &&
        (v === '' || /^(?:[a-z0-9_-]+\.html(?:\?[a-z0-9_=&%-]+)?|https:\/\/[^\s"'<>]+)$/i.test(v));
      const validImage = (v: unknown) => typeof v === 'string' && v.length <= 1600 &&
        (/^assets\/img\/[a-z0-9_./-]+\.(?:png|jpg|jpeg|webp|svg)$/i.test(v) || /^https:\/\/[^\s"'<>]+$/i.test(v));
      // Settings are saved PER DEVICE. Numeric values are bounded; malicious
      // or malformed values cannot be stored as arbitrary JSON or CSS.
      const cleanView = (value: unknown, allowZoomOut = false) => {
        if (value !== null && value !== undefined &&
            (typeof value !== 'object' || Array.isArray(value))) return null;
        const v = (value || {}) as Record<string, unknown>;
        const zoom = v.zoom === undefined ? 1 : Number(v.zoom);
        const x = v.x === undefined ? 0 : Number(v.x);
        const y = v.y === undefined ? 0 : Number(v.y);
        if (v.fit !== undefined && v.fit !== 'cover') return null;
        if (![zoom,x,y].every(Number.isFinite) || zoom < (allowZoomOut ? .1 : 1) || zoom > 2 ||
            x < -50 || x > 50 || y < -50 || y > 50) return null;
        const shape = v.shape === undefined ? '' : v.shape;
        // Only PNG objects in this project's existing public image bucket.
        if (typeof shape !== 'string' || shape.length > 1600) return null;
        if (shape) {
          const prefix = client.storage.from('shanmuga-variant-photos').getPublicUrl('shape-marker.png').data.publicUrl.replace(/shape-marker\.png$/, '');
          if (!shape.startsWith(prefix) || !/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.png$/i.test(shape.slice(prefix.length))) return null;
        }
        return { fit: 'cover', zoom, x, y, shape };
      };
      const cleanImageSettings = (raw: unknown, position: string) => {
        if (raw !== null && raw !== undefined &&
            (typeof raw !== 'object' || Array.isArray(raw))) return null;
        const settings = (raw || {}) as Record<string, unknown>;
        const desktop = cleanView(settings.desktop, position === 'hero'), mobile = cleanView(settings.mobile);
        return desktop && mobile ? { desktop, mobile } : null;
      };
      const clean = (value: unknown) => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
        const b = value as Record<string, unknown>;
        const slug = String(b.slug || '').toLowerCase();
        const title = safe(b.title, 120);
        const position = String(b.position || '');
        const order = Number(b.order);
        const settings = cleanImageSettings(b.image_settings, position);
        if (!validSlug(slug) || !title || title.length > 120 || /[<>]/.test(title) ||
            !validImage(b.image) || !validLink(b.link) || !['hero', 'promo', 'sidebar'].includes(position) ||
            !Number.isInteger(order) || order < 1 || order > 100 ||
            typeof b.active !== 'boolean' || !settings || (position !== 'hero' && (settings.desktop.shape || settings.mobile.shape))) return null;
        return { slug, title, link: b.link || '', image: b.image, position, order,
          active: b.active, image_settings: settings, updated_at: new Date().toISOString() };
      };
      if (body.action === 'upsert') {
        const item = clean(body.banner);
        if (!item) return reply({ error: 'Invalid banner fields or image position settings.' }, 400, cors);
        const { data, error } = await client.from('banners')
          .upsert(item, { onConflict: 'slug' }).select('slug,image_settings').single();
        if (error) { console.error('[admin-banners] upsert', error.code || 'unknown');
          return reply({ error: 'Could not save banner. Check V65 migration and function deployment.', code: error.code || 'UNKNOWN' }, 500, cors); }
        return reply({ saved: true, banner: data, backendVersion: BACKEND_VERSION }, 200, cors);
      }
      if (body.action === 'toggle') {
        if (!validSlug(body.slug) || typeof body.active !== 'boolean') return reply({ error: 'Invalid banner status' }, 400, cors);
        const { data, error } = await client.from('banners').update({ active: body.active, updated_at: new Date().toISOString() })
          .eq('slug', String(body.slug).toLowerCase()).select('slug').maybeSingle();
        if (error || !data) return reply({ error: 'Could not update banner status' }, error ? 500 : 404, cors);
        return reply({ saved: true }, 200, cors);
      }
      if (body.action === 'delete') {
        if (!validSlug(body.slug)) return reply({ error: 'Invalid banner ID' }, 400, cors);
        const { error } = await client.from('banners').delete().eq('slug', String(body.slug).toLowerCase());
        if (error) return reply({ error: 'Could not delete banner' }, 500, cors);
        return reply({ deleted: true }, 200, cors);
      }
      if (body.action === 'import') {
        if (!Array.isArray(body.banners) || body.banners.length > 50) return reply({ error: 'Invalid import list' }, 400, cors);
        const records = body.banners.map(clean);
        if (records.some(x => !x) || !records.length ||
            new Set(records.map(x => x!.slug)).size !== records.length)
          return reply({ error: 'Invalid import banners or duplicate IDs' }, 400, cors);
        const { error } = await client.from('banners').upsert(records, { onConflict: 'slug' });
        if (error) return reply({ error: 'Could not import banners' }, 500, cors);
        return reply({ imported: records.length }, 200, cors);
      }
      return reply({ error: 'Unknown banners action' }, 400, cors);
    }


    // Existing Auth session + ownpay_payment_admins UID was verified above.
    // A customer with a valid login may NOT publish website changes.
    if (url.pathname.endsWith('/admin-site-content')) {
      const raw = await req.text();
      if (raw.length > 1600000) return reply({ error: 'Website content exceeds 1.6 MB.' }, 413, cors);
      let body: Record<string, unknown>;
      try { body = JSON.parse(raw || '{}'); } catch { return reply({ error: 'Invalid JSON' }, 400, cors); }
      if (body.action === 'read') {
        const { data, error } = await client.from('site_content').select('payload').eq('id', 'global').maybeSingle();
        if (error) return reply({ error: 'Website content table missing. Apply the editor SQL migration.' }, 503, cors);
        return reply({ content: data?.payload ?? null }, 200, cors);
      }
      if (body.action !== 'publish') return reply({ error: 'Unknown website content action' }, 400, cors);
      const payload = body.content;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return reply({ error: 'Invalid website content' }, 400, cors);
      const value = payload as Record<string, unknown>;
      if (!value.nodes || typeof value.nodes !== 'object' || Array.isArray(value.nodes) ||
          !value.inserts || typeof value.inserts !== 'object' || Array.isArray(value.inserts))
        return reply({ error: 'Invalid document structure' }, 400, cors);
      if (Object.keys(value.nodes as object).length > 1000 || Object.keys(value.inserts as object).length > 75)
        return reply({ error: 'Too many website elements' }, 400, cors);
      const permittedUrl = (v: unknown) => typeof v === 'string' && v.length <= 350000 &&
        (/^https:\/\/[^\s"'<>]+$/.test(v) || /^(?:assets\/img\/|[a-z0-9._/-]+\.html|#|\/)[^\s"'<>]*$/i.test(v) ||
          /^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(v));
      for (const [key, record] of Object.entries(value.nodes as Record<string, unknown>)) {
        if (key.length > 1024 || !record || typeof record !== 'object' || Array.isArray(record))
          return reply({ error: 'Invalid content element' }, 400, cors);
        const r = record as Record<string, unknown>;
        if (typeof r.text === 'string' && r.text.length > 4000) return reply({ error: 'Text too long' }, 400, cors);
        for (const field of ['src', 'bg', 'href']) {
          if (r[field] !== undefined && r[field] !== '' && !permittedUrl(r[field]))
            return reply({ error: 'Unsafe image or link' }, 400, cors);
        }
        for (const field of ['bgColor', 'textColor']) {
          if (r[field] !== undefined && r[field] !== '' &&
              (typeof r[field] !== 'string' || !/^#[a-fA-F0-9]{6}$/.test(r[field] as string)))
            return reply({ error: 'Invalid color' }, 400, cors);
        }
      }
      for (const [scope, entries] of Object.entries(value.inserts as Record<string, unknown>)) {
        if (scope.length > 80 || !Array.isArray(entries) || entries.length > 40)
          return reply({ error: 'Too many added elements' }, 400, cors);
        for (const entry of entries) {
          if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return reply({ error: 'Invalid added element' }, 400, cors);
          const e = entry as Record<string, unknown>;
          if (!['heading', 'text', 'button', 'icon', 'image', 'spacer'].includes(String(e.type)) ||
              (typeof e.text === 'string' && e.text.length > 4000) ||
              (typeof e.src === 'string' && !permittedUrl(e.src)) ||
              (typeof e.href === 'string' && !permittedUrl(e.href)))
            return reply({ error: 'Invalid added element content' }, 400, cors);
        }
      }
      const layout = value.layout;
      if (layout !== undefined) {
        if (!layout || typeof layout !== 'object' || Array.isArray(layout)) return reply({ error: 'Invalid layout' }, 400, cors);
        const l = layout as Record<string, unknown>;
        const ids = ['hero','categories','featured','promos','story','reviews','bestsellers'];
        if (l.homeOrder !== undefined && (!Array.isArray(l.homeOrder) || l.homeOrder.length !== 7 ||
            new Set(l.homeOrder).size !== 7 || l.homeOrder.some(id => !ids.includes(String(id)))))
          return reply({ error: 'Invalid homepage section order' }, 400, cors);
        if (l.promoColumns !== undefined && ![1,2,3].includes(Number(l.promoColumns)))
          return reply({ error: 'Invalid promo layout' }, 400, cors);
        if (l.storyColumns !== undefined && ![1,2,3].includes(Number(l.storyColumns)))
          return reply({ error: 'Invalid story layout' }, 400, cors);
      }
      const stored = { ...value, v: 1, updatedAt: Date.now() };
      const { error } = await client.from('site_content').upsert({ id: 'global', payload: stored, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      if (error) return reply({ error: 'Website content could not be published. Apply the editor SQL migration.' }, 503, cors);
      return reply({ published: true, updatedAt: stored.updatedAt }, 200, cors);
    }

    // Central store settings: server-side allowlisted admin only. Public read
    // happens through Supabase RLS; the storefront never receives write access.
    if (url.pathname.endsWith('/admin-store-settings')) {
      const raw = await req.text();
      if (raw.length > 4000) return reply({ error: 'Settings request too large' }, 413, cors);
      let body: Record<string, unknown>;
      try { body = JSON.parse(raw || '{}'); } catch { return reply({ error: 'Invalid JSON' }, 400, cors); }
      if (body.action === 'read') {
        const { data, error } = await client.from('storefront_settings').select('*').eq('id', 1).maybeSingle();
        if (error) return reply({ error: 'Store settings table unavailable. Apply the SQL migration.' }, 503, cors);
        return reply({ settings: data }, 200, cors);
      }
      if (body.action !== 'save' || !body.settings || typeof body.settings !== 'object' || Array.isArray(body.settings))
        return reply({ error: 'Invalid settings action' }, 400, cors);
      const input = body.settings as Record<string, unknown>;
      const name = safe(input.storeName, 121);
      const email = safe(input.storeEmail, 255);
      const phone = safe(input.storePhone, 33);
      const address = safe(input.address, 501);
      const currency = input.currency;
      const taxRate = Number(input.taxRate);
      const min = Number(input.freeShipMin);
      if (!name || name.length > 120 || /[<>]/.test(name + address) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
          !/^[+0-9 ()-]{6,32}$/.test(phone) || !address || address.length > 500 ||
          !['INR', 'USD'].includes(String(currency)) || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100 ||
          !Number.isInteger(min) || min < 0 || min > 10000000 ||
          typeof input.enableCod !== 'boolean' || typeof input.enableOnline !== 'boolean')
        return reply({ error: 'Check store information and shipping settings' }, 400, cors);
      const payload = { id: 1, store_name: name, store_email: email, store_phone: phone,
        address, currency, tax_rate: taxRate, free_ship_min: min,
        enable_cod: input.enableCod, enable_online: input.enableOnline, updated_at: new Date().toISOString() };
      const { data, error } = await client.from('storefront_settings').upsert(payload, { onConflict: 'id' }).select('*').single();
      if (error) { console.error('[admin-store-settings] save', error.code); return reply({ error: 'Could not save store settings' }, 500, cors); }
      return reply({ saved: true, settings: data }, 200, cors);
    }

    // Authenticated and allowlisted admin-only image upload. The browser NEVER
    // receives the service-role key or direct Storage write access.
    if (url.pathname.endsWith('/admin-image-upload')) {
      const raw = await req.text();
      if (raw.length > 7500000) return reply({ error: 'Photo exceeds the 5 MB upload limit.' }, 413, cors);
      let payload: { image?: string };
      try { payload = JSON.parse(raw); } catch { return reply({ error: 'Invalid upload request' }, 400, cors); }
      const match = typeof payload.image === 'string' ?
        /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(payload.image) : null;
      if (!match) return reply({ error: 'Upload a PNG, JPEG or WebP photo' }, 400, cors);
      const mime = `image/${match[1]}`;
      let bytes: Uint8Array;
      try {
        // 5 MiB binary can expand to ~6.99M base64 characters.
        if (match[2].length > Math.ceil(5 * 1024 * 1024 / 3) * 4) {
          return reply({ error: 'Image must be 5 MB or smaller' }, 413, cors);
        }
        const binary = atob(match[2]);
        if (binary.length < 20 || binary.length > 5 * 1024 * 1024) return reply({ error: 'Image must be 5 MB or smaller' }, 413, cors);
        bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      } catch { return reply({ error: 'Invalid image bytes' }, 400, cors); }
      const isPNG = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
      const isJPEG = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      const isWebP = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
      if (!((mime === 'image/png' && isPNG) || (mime === 'image/jpeg' && isJPEG) ||
            (mime === 'image/webp' && isWebP))) return reply({ error: 'File is not a valid image' }, 400, cors);
      const extension = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp';
      const path = `${auth.user.id}/${crypto.randomUUID()}.${extension}`;
      const bucket = 'shanmuga-variant-photos';
      const { error: uploadError } = await client.storage.from(bucket).upload(path, bytes, {
        contentType: mime, upsert: false, cacheControl: '31536000'
      });
      if (uploadError) {
        console.error('[admin-image-upload] upload', uploadError);
        return reply({ error: 'Photo upload failed. Ensure the shanmuga-variant-photos bucket exists and is public.' }, 500, cors);
      }
      const { data: publicData } = client.storage.from(bucket).getPublicUrl(path);
      return reply({ url: publicData.publicUrl }, 201, cors);
    }
    // ADMIN PRODUCTS: every request runs AFTER getUser() + ownpay_payment_admins check.
    if (url.pathname.endsWith('/admin-products')) {
      const { data, error } = await client.from('products')
        .select('id,slug,name,category_slug,price,unit,in_stock,image_url,description,mrp,admin_details')
        .order('admin_order_index', { ascending: true, nullsFirst: false }).order('name', { ascending: true }).order('slug', { ascending: true }).limit(500);
      if (error) { console.error('[admin-products] list', error); return reply({ error: 'Could not load products (' + error.code + ')' }, 500, cors); }
      return reply({ products: data || [] }, 200, cors);
    }
    if (url.pathname.endsWith('/admin-product-reorder')) {
      const raw = await req.text();
      if (raw.length > 100000) return reply({error:'Request too large'},413,cors);
      let body: any; try { body=JSON.parse(raw); } catch { return reply({error:'Invalid JSON'},400,cors); }
      const validList = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.length <= 500 && v.every(s=>typeof s==='string' && s.length<=90 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)) && new Set(v).size===v.length;
      if (!body || !validList(body.expected) || !validList(body.order) || body.expected.length!==body.order.length || !body.order.every((s:string)=>body.expected.includes(s))) return reply({error:'Invalid product order'},400,cors);
      const result=await client.rpc('admin_reorder_products_v126',{p_expected:body.expected,p_order:body.order});
      if(result.error){const code=result.error.code;return reply({error:code==='40001'?'Product catalog changed or exceeds the 500-product reorder limit. Refresh and retry.':code==='PGRST202'?'Apply the V126 product order SQL migration first.':'Product order save failed ('+code+')'},code==='40001'?409:500,cors);}
      return reply({saved:true},200,cors);
    }
    if (url.pathname.endsWith('/admin-product-upsert')) {
      const raw = await req.text();
      if (raw.length > 2600000) return reply({ error: 'Product images are too large. Use at most 5 compressed images.' }, 413, cors);
      let body: { product?: Record<string, unknown>; originalSlug?: string | null };
      try { body = JSON.parse(raw); } catch { return reply({ error: 'Invalid product JSON' }, 400, cors); }
      const p = body?.product;
      if (!p || typeof p !== 'object') return reply({ error: 'Missing product' }, 400, cors);
      const name = safe(p.name, 150);
      const slug = safe(p.slug, 90);
      const category_slug = safe(p.cat, 90);
      const unit = safe(p.unit, 60);
      if (!name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
          !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category_slug) || !unit)
        return reply({ error: 'Product name, slug, category, and size are required' }, 400, cors);
      const price = Number(p.price);
      const mrp = Number(p.mrp ?? p.price);
      if (!Number.isFinite(price) || price <= 0 || price > 10000000 ||
          !Number.isFinite(mrp) || mrp < 0 || mrp > 10000000)
        return reply({ error: 'Invalid price or MRP' }, 400, cors);
      if (!Array.isArray(p.sizes) || !p.sizes.length || p.sizes.length > 20)
        return reply({ error: 'Provide 1 to 20 size variants' }, 400, cors);
      const sizes: [string, number, number][] = [];
      for (const s of p.sizes) {
        if (!Array.isArray(s) || s.length < 3) return reply({ error: 'Invalid size row' }, 400, cors);
        const label = safe(s[0], 60), cost = Number(s[1]), max = Number(s[2]);
        if (!label || !Number.isFinite(cost) || cost <= 0 || cost > 10000000 ||
            !Number.isFinite(max) || max < 0 || max > 10000000)
          return reply({ error: 'Invalid size price' }, 400, cors);
        sizes.push([label, cost, max]);
      }
      if (sizes[0][0] !== unit || sizes[0][1] !== price || sizes[0][2] !== mrp)
        return reply({ error: 'First size must match primary unit, price and MRP' }, 400, cors);
      const { data: category, error: categoryError } = await client.from('categories')
        .select('id').eq('slug', category_slug).maybeSingle();
      if (categoryError || !category) return reply({ error: 'Category not found in Supabase' }, 400, cors);
      const validImage = (value: unknown) => typeof value === 'string' &&
        value.length <= 420000 &&
        /^(?:data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s]+|assets\/img\/[A-Za-z0-9_./-]+)$/.test(value);
      if (!Array.isArray(p.images) || p.images.length > 5 ||
          p.images.some(item => !validImage(item)) ||
          p.images.reduce((sum: number, item: string) => sum + item.length, 0) > 1900000)
        return reply({ error: 'Please use up to five compressed product images' }, 400, cors);
      const img = typeof p.img === 'string' ? p.img : '';
      if (img && !validImage(img)) return reply({ error: 'Invalid main product image' }, 400, cors);
      const hl = Array.isArray(p.highlights) ? p.highlights : [];
      if (hl.length > 10 || hl.some(item => typeof item !== 'string' || item.length > 200))
        return reply({ error: 'Invalid highlights' }, 400, cors);
      // Tamil text is optional, separately validated, and stored in admin_details JSONB.
      const hlTa = Array.isArray(p.highlights_ta) ? p.highlights_ta : [];
      if (hlTa.length > 10 || hlTa.some(item => typeof item !== 'string' || item.length > 200))
        return reply({ error: 'Invalid Tamil highlights' }, 400, cors);
      // Galleries are stored as URLs in admin_details JSONB rather than
      // base64 blobs. The 5-image legacy gallery limit is not applied here.
      const variantInput = p.variant_images === undefined ? {} : p.variant_images;
      if (!variantInput || typeof variantInput !== 'object' || Array.isArray(variantInput))
        return reply({ error: 'Invalid size galleries' }, 400, cors);
      const variant_images: Record<string, string[]> = {};
      const storagePrefix = env('SUPABASE_URL') + '/storage/v1/object/public/shanmuga-variant-photos/';
      let totalVariantPhotos = 0;
      const allowedSizes = new Set(sizes.map(item => item[0]));
      for (const [label, photos] of Object.entries(variantInput)) {
        if (!allowedSizes.has(label) || !Array.isArray(photos))
          return reply({ error: 'Image gallery belongs to an unknown size' }, 400, cors);
        const urls: string[] = [];
        for (const rawUrl of photos) {
          if (typeof rawUrl !== 'string' || rawUrl.length > 2048 || !rawUrl.startsWith(storagePrefix) ||
              !/^https:\/\/[^\s"'<>]+$/.test(rawUrl))
            return reply({ error: 'Size gallery images must be uploaded through the admin uploader' }, 400, cors);
          if (!urls.includes(rawUrl)) urls.push(rawUrl);
          totalVariantPhotos++;
          if (totalVariantPhotos > 200) return reply({ error: 'Maximum 200 variant photos per product; contact support for bulk galleries' }, 400, cors);
        }
        if (urls.length) variant_images[label] = urls;
      }
      // Per-photo display scale is optional, stored in admin_details only.
      // Require the same number of scales as image URLs for every size.
      const scaleInput = p.variant_image_scales === undefined ? {} : p.variant_image_scales;
      if (!scaleInput || typeof scaleInput !== 'object' || Array.isArray(scaleInput))
        return reply({ error: 'Invalid image size settings' }, 400, cors);
      const variant_image_scales: Record<string, number[]> = {};
      for (const [label, rawScales] of Object.entries(scaleInput)) {
        const photos = variant_images[label] || [];
        if (!allowedSizes.has(label) || !Array.isArray(rawScales) || rawScales.length !== photos.length)
          return reply({ error: 'Image sizes must match uploaded photos for each variant' }, 400, cors);
        const scales = rawScales.map((value: unknown) => Number(value));
        if (scales.some((n: number) => !Number.isInteger(n) || n < 50 || n > 300))
          return reply({ error: 'Image size must be 50–300% in 1% steps' }, 400, cors);
        variant_image_scales[label] = scales;
      }
      // Per-size per-photo alignment, not an image upload/transformation.
      // Backwards-compatible defaults for records saved before this feature.
      const positionsInput = p.variant_image_positions === undefined ? {} : p.variant_image_positions;
      if (!positionsInput || typeof positionsInput !== 'object' || Array.isArray(positionsInput))
        return reply({ error: 'Invalid image alignment settings' }, 400, cors);
      const variant_image_positions: Record<string, { x: number; y: number; background?: "white" | "transparent" }[]> = {};
      for (const [label, rawPositions] of Object.entries(positionsInput)) {
        const photos = variant_images[label] || [];
        if (!allowedSizes.has(label) || !Array.isArray(rawPositions) || rawPositions.length !== photos.length)
          return reply({ error: 'Image positions must match uploaded photos for each variant' }, 400, cors);
        const positions: { x: number; y: number; background?: "white" | "transparent" }[] = [];
        for (const position of rawPositions) {
          if (!position || typeof position !== 'object' || Array.isArray(position) ||
              !Number.isInteger((position as any).x) || !Number.isInteger((position as any).y) ||
              Math.abs((position as any).x) > 50 || Math.abs((position as any).y) > 50)
            return reply({ error: 'Image alignment must be between -50% and 50%' }, 400, cors);
          const background = (position as any).background;
          if (background !== undefined && background !== 'white' && background !== 'transparent')
            return reply({ error: 'Invalid product photo background' }, 400, cors);
          positions.push({ x: (position as any).x, y: (position as any).y, ...(background === 'white' || background === 'transparent' ? { background } : {}) });
        }
        variant_image_positions[label] = positions;
      }
      // Mobile variants are optional for backwards compatibility. When not
      // specified, storefront styling falls back to the desktop values.
      const mobileScaleInput = p.variant_image_mobile_scales === undefined ? {} : p.variant_image_mobile_scales;
      if (!mobileScaleInput || typeof mobileScaleInput !== 'object' || Array.isArray(mobileScaleInput))
        return reply({ error: 'Invalid mobile image sizes' }, 400, cors);
      const variant_image_mobile_scales: Record<string, number[]> = {};
      for (const [label, rawScales] of Object.entries(mobileScaleInput)) {
        const photos = variant_images[label] || [];
        if (!allowedSizes.has(label) || !Array.isArray(rawScales) || rawScales.length !== photos.length)
          return reply({ error: 'Mobile image sizes must match uploaded photos' }, 400, cors);
        const scales = rawScales.map((value: unknown) => Number(value));
        if (scales.some((n: number) => !Number.isInteger(n) || n < 50 || n > 300))
          return reply({ error: 'Mobile image zoom must be 50–300% in 1% steps' }, 400, cors);
        variant_image_mobile_scales[label] = scales;
      }
      const mobilePositionInput = p.variant_image_mobile_positions === undefined ? {} : p.variant_image_mobile_positions;
      if (!mobilePositionInput || typeof mobilePositionInput !== 'object' || Array.isArray(mobilePositionInput))
        return reply({ error: 'Invalid mobile image positions' }, 400, cors);
      const variant_image_mobile_positions: Record<string, { x: number; y: number; background?: "white" | "transparent" }[]> = {};
      for (const [label, rawPositions] of Object.entries(mobilePositionInput)) {
        const photos = variant_images[label] || [];
        if (!allowedSizes.has(label) || !Array.isArray(rawPositions) || rawPositions.length !== photos.length)
          return reply({ error: 'Mobile image positions must match uploaded photos' }, 400, cors);
        const positions: { x: number; y: number; background?: "white" | "transparent" }[] = [];
        for (const position of rawPositions) {
          if (!position || typeof position !== 'object' || Array.isArray(position) ||
              !Number.isInteger((position as any).x) || !Number.isInteger((position as any).y) ||
              Math.abs((position as any).x) > 50 || Math.abs((position as any).y) > 50)
            return reply({ error: 'Mobile image alignment must be between -50% and 50%' }, 400, cors);
          const background = (position as any).background;
          if (background !== undefined && background !== 'white' && background !== 'transparent')
            return reply({ error: 'Invalid product photo background' }, 400, cors);
          positions.push({ x: (position as any).x, y: (position as any).y, ...(background === 'white' || background === 'transparent' ? { background } : {}) });
        }
        variant_image_mobile_positions[label] = positions;
      }
      const details = {
        ta: safe(p.ta, 150), badge: safe(p.badge, 80),
        desc_ta: safe(p.desc_ta, 10000), highlights_ta: hlTa.map(item => item.trim()).filter(Boolean),
        images: p.images, img, sizes, variant_images, variant_image_scales, variant_image_positions,
        variant_image_mobile_scales, variant_image_mobile_positions,
        highlights: hl,
        custom: p.custom === true
      };
      const payload = { name, slug, category_slug, price, mrp, unit,
        in_stock: p.stock !== false, image_url: img || null,
        description: safe(p.desc, 10000), admin_details: details };
      const columns = 'id,slug,name,category_slug,price,unit,in_stock,image_url,description,mrp,admin_details';
      const originalSlug = safe(body?.originalSlug, 90);
      if (originalSlug) {
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(originalSlug) || originalSlug !== slug)
          return reply({ error: 'Changing product slugs is not supported' }, 400, cors);
        const { data, error } = await client.from('products').update(payload)
          .eq('slug', originalSlug).select(columns).maybeSingle();
        if (error) { console.error('[admin-products] update', error); return reply({ error: 'Product update failed (' + error.code + ')' }, 500, cors); }
        if (!data) return reply({ error: 'Product not found; refresh the page' }, 404, cors);
        return reply({ product: data }, 200, cors);
      }
      const { data, error } = await client.from('products').insert(payload).select(columns).single();
      if (error) { console.error('[admin-products] insert', error);
        return reply({ error: error.code === '23505' ? 'Product slug already exists' : 'Product insert failed (' + error.code + ')' }, error.code === '23505' ? 409 : 500, cors); }
      return reply({ product: data }, 201, cors);
    }
    if (url.pathname.endsWith('/admin-product-delete')) {
      const raw = await req.text();
      if (raw.length > 1000) return reply({ error: 'Request too large' }, 413, cors);
      let body: { slug?: string };
      try { body = JSON.parse(raw); } catch { return reply({ error: 'Invalid JSON' }, 400, cors); }
      const slug = safe(body?.slug, 90);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return reply({ error: 'Invalid product slug' }, 400, cors);
      // Foreign-key constraints protect sold products. Do not cascade-delete order history.
      const { data, error } = await client.from('products').delete().eq('slug', slug).select('id').maybeSingle();
      if (error) { console.error('[admin-products] delete', error);
        return reply({ error: error.code === '23503' ? 'Product has related records and cannot be deleted.' : 'Product delete failed (' + error.code + ')' }, error.code === '23503' ? 409 : 500, cors); }
      if (!data) return reply({ error: 'Product not found; refresh the page' }, 404, cors);
      return reply({ deleted: true, slug }, 200, cors);
    }

    // All category endpoints run after getUser() + ownpay_payment_admins verification.
    // No PUBLIC/anon/authenticated write grant is required on public.categories.
    if (url.pathname.endsWith('/admin-categories')) {
      const options = await req.json().catch(() => ({}));
      const adminListOrder = options?.adminListOrder === true;
      let query = client.from('categories')
        .select('id, name, name_tamil, slug, parent_slug, description, icon, image_url, image_alignment, order_index');
      if (adminListOrder) query = query.order('admin_order_index', { ascending: true, nullsFirst: false });
      const { data, error } = await query.order('order_index', { ascending: true }).order('name', { ascending: true }).order('slug', { ascending: true }).limit(500);
      if (error) { console.error('[admin-categories] list', error); return reply({ error: 'Could not load categories (' + error.code + ')' }, 500, cors); }
      return reply({ categories: data || [] }, 200, cors);
    }
    if (url.pathname.endsWith('/admin-category-move') || url.pathname.endsWith('/admin-product-move')) {
      const raw = await req.text();
      if (raw.length > 2000) return reply({error:'Request too large'},413,cors);
      let body: any; try {body=JSON.parse(raw);} catch {return reply({error:'Invalid JSON'},400,cors);}
      const valid = (v: unknown): v is string => typeof v==='string' && v.length<=90 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
      if (!body || !valid(body.slug)) return reply({error:'Invalid slug'},400,cors);
      const isCategory=url.pathname.endsWith('/admin-category-move');
      const target=isCategory?body.parentSlug:body.categorySlug;
      const expected=isCategory?body.expectedParent:body.expectedCategory;
      if ((target!==null && !valid(target)) || (!isCategory && target===null) || (expected!==null && !valid(expected)) || (isCategory && target===body.slug))
        return reply({error:'Invalid category association'},400,cors);
      const anchor=body.anchorSlug ?? null;
      if(isCategory && anchor!==null && (!valid(anchor) || anchor===body.slug || target!==null || typeof body.after!=='boolean')) return reply({error:'Invalid root insertion position'},400,cors);
      const result=await client.rpc(isCategory?(anchor===null?'admin_move_category_v123':'admin_move_category_v125'):'admin_move_product_v123',isCategory?(anchor===null?{p_slug:body.slug,p_expected:expected,p_parent:target}:{p_slug:body.slug,p_expected:expected,p_anchor:anchor,p_after:body.after}):{p_slug:body.slug,p_expected:expected,p_category:target});
      if(result.error){const code=result.error.code;console.error('[admin-move]',code);return reply({error:code==='40001'?'Catalog changed. Refresh and retry.':code==='23514'?'Cannot move a category into itself or its descendants.':code==='23503'?'Target category no longer exists.':code==='PGRST202'?'Apply the category move SQL migrations (V123 and V125) first.':'Move failed ('+code+')'},['40001','23514','23503'].includes(code)?409:500,cors);}
      return reply({saved:true},200,cors);
    }
    if (url.pathname.endsWith('/admin-category-reorder')) {
      const raw = await req.text();
      if (raw.length > 110000) return reply({ error: 'Category order request too large' }, 413, cors);
      let body: Record<string, unknown>;
      try { body = JSON.parse(raw); } catch { return reply({ error: 'Invalid JSON' }, 400, cors); }
      const validSlug = (v: unknown): v is string => typeof v === 'string' && v.length <= 90 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
      const validOrder = (v: unknown): v is string[] => Array.isArray(v) && v.length >= 2 && v.length <= 500 && v.every(validSlug) && new Set(v).size === v.length;
      if (!body || (body.parentSlug !== null && !validSlug(body.parentSlug)) || !validOrder(body.expected) || !validOrder(body.order) || body.expected.length !== body.order.length || body.order.some(s => !(body.expected as string[]).includes(s)))
        return reply({ error: 'Invalid category order' }, 400, cors);
      const { error } = await client.rpc('admin_reorder_category_siblings_v116', { p_parent: body.parentSlug, p_expected: body.expected, p_order: body.order });
      if (error) {
        console.error('[admin-category-reorder]', error.code);
        return reply({ error: error.code === '40001' ? 'Category list changed. Refresh and retry.' : 'Could not save category order. Check the V116 migration.' }, error.code === '40001' ? 409 : 500, cors);
      }
      return reply({ saved: true }, 200, cors);
    }
    if (url.pathname.endsWith('/admin-category-upsert')) {
      const raw = await req.text();
      if (raw.length > 410000) return reply({ error: 'Category image or icon is too large.' }, 413, cors);
      let body: { category?: Record<string, unknown>; originalSlug?: string | null };
      try { body = JSON.parse(raw); } catch { return reply({ error: 'Invalid JSON' }, 400, cors); }
      const incoming = body?.category;
      if (!incoming || typeof incoming !== 'object') return reply({ error: 'Category missing' }, 400, cors);
      const name = safe(incoming.name, 120);
      const slug = safe(incoming.slug, 90);
      const name_tamil = safe(incoming.ta, 150);
      const description = safe(incoming.blurb, 2000);
      // Any saved category may be a parent; database rejects self-links and cycles.
      const parent_slug = incoming.parent_slug == null || incoming.parent_slug === '' ? null : safe(incoming.parent_slug, 90);
      const image_url = typeof incoming.img === 'string' ? incoming.img.trim() : '';
      if (!name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
        return reply({ error: 'Invalid name or slug' }, 400, cors);
      if (parent_slug && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(parent_slug) || parent_slug === slug))
        return reply({ error: 'Invalid Parent Category' }, 400, cors);
      if (parent_slug) {
        const { data: parent, error: parentError } = await client.from('categories')
          .select('slug, parent_slug').eq('slug', parent_slug).maybeSingle();
        if (parentError) return reply({ error: 'Could not validate Parent Category' }, 500, cors);
        if (!parent) return reply({ error: 'Selected Parent Category no longer exists' }, 400, cors);
      }
      if (image_url.length > 280000 ||
          (image_url && !/^(data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s]+|assets\/img\/[A-Za-z0-9_./-]+)$/.test(image_url)))
        return reply({ error: 'Invalid or oversized category image' }, 400, cors);
      const inputAlignment = incoming.image_alignment;
      if (inputAlignment !== undefined && (typeof inputAlignment !== 'object' || inputAlignment === null || Array.isArray(inputAlignment)))
        return reply({ error: 'Invalid category image alignment' }, 400, cors);
      const align = inputAlignment as Record<string, unknown> | undefined;
      function alignValue(v: unknown, min: number, max: number, fallback: number): number | null {
        if (v === undefined || v === null || v === '') return fallback;
        if (typeof v !== 'number' || !Number.isFinite(v) || !Number.isInteger(v) || v < min || v > max) return null;
        return v;
      }
      const scale = alignValue(align?.scale, 50, 160, 100);
      const x = alignValue(align?.x, -50, 50, 0);
      const y = alignValue(align?.y, -50, 50, 0);
      if (scale === null || x === null || y === null) return reply({ error: 'Category image alignment out of range' }, 400, cors);
      const image_alignment = { scale, x, y };
      const mobileIcon = incoming.mobile_icon;
      if (mobileIcon !== undefined && (typeof mobileIcon !== 'string' || mobileIcon.length > 80000 || (mobileIcon !== '' && !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(mobileIcon))))
        return reply({ error: 'Invalid mobile category icon' }, 400, cors);
      const payload = { name, name_tamil, description, image_url: image_url || null, image_alignment, parent_slug, ...(mobileIcon === undefined ? {} : { icon: mobileIcon || null }) };
      const originalSlug = safe(body.originalSlug, 90);
      if (originalSlug) {
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(originalSlug) || slug !== originalSlug)
          return reply({ error: 'Changing existing category slugs is not supported' }, 400, cors);
        const { data, error } = await client.from('categories').update(payload)
          .eq('slug', originalSlug).select('id, name, name_tamil, slug, parent_slug, description, icon, image_url, image_alignment, order_index').maybeSingle();
        if (error) { console.error('[admin-categories] update', error); return reply({ error: error.code === '23514' ? 'Invalid category hierarchy: cannot assign a category under itself or its descendant.' : 'Category update failed (' + error.code + ')' }, error.code === '23514' ? 409 : 500, cors); }
        if (!data) return reply({ error: 'Category not found. Reload and try again.' }, 404, cors);
        return reply({ category: data }, 200, cors);
      }
      const { data: last, error: orderError } = await client.from('categories')
        .select('order_index').order('order_index', { ascending: false }).limit(1);
      if (orderError) { console.error('[admin-categories] order', orderError); return reply({ error: 'Could not determine category order' }, 500, cors); }
      const order_index = (Number(last?.[0]?.order_index) || 0) + 1;
      const { data, error } = await client.from('categories')
        .insert({ ...payload, slug, order_index }).select('id, name, name_tamil, slug, parent_slug, description, icon, image_url, image_alignment, order_index').single();
      if (error) {
        console.error('[admin-categories] insert', error);
        return reply({ error: error.code === '23505' ? 'Category slug already exists' : error.code === '23514' ? 'Invalid category hierarchy (cycle).' : 'Category insert failed (' + error.code + ')' }, error.code === '23505' || error.code === '23514' ? 409 : 500, cors);
      }
      return reply({ category: data }, 201, cors);
    }
    if (url.pathname.endsWith('/admin-category-delete')) {
      const raw = await req.text();
      if (raw.length > 1000) return reply({ error: 'Request too large' }, 413, cors);
      let body: { slug?: string };
      try { body = JSON.parse(raw); } catch { return reply({ error: 'Invalid JSON' }, 400, cors); }
      const slug = safe(body?.slug, 90);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return reply({ error: 'Invalid slug' }, 400, cors);
      // Protect categories used in real DB products (not only local browser catalog).
      const { count, error: referenceError } = await client.from('products')
        .select('id', { count: 'exact', head: true }).eq('category_slug', slug);
      if (referenceError) { console.error('[admin-categories] references', referenceError); return reply({ error: 'Could not verify product references' }, 500, cors); }
      if (count && count > 0) return reply({ error: 'This category has ' + count + ' products; move them before deleting.' }, 409, cors);
      const { count: childCount, error: childError } = await client.from('categories')
        .select('id', { count: 'exact', head: true }).eq('parent_slug', slug);
      if (childError) return reply({ error: 'Could not verify Subcategory references' }, 500, cors);
      if (childCount && childCount > 0) return reply({ error: 'This Category has Subcategories. Move or delete them first.' }, 409, cors);
      const { data, error } = await client.from('categories').delete().eq('slug', slug).select('id').maybeSingle();
      if (error) { console.error('[admin-categories] delete', error); return reply({ error: 'Category delete failed (' + error.code + ')' }, 500, cors); }
      if (!data) return reply({ error: 'Category not found. Reload and try again.' }, 404, cors);
      return reply({ deleted: true, slug }, 200, cors);
    }
    if (url.pathname.endsWith('/admin-payments')) {
      const body = await req.text();
      if (body.length > 2000) return reply({ error: 'Request too large' }, 413, cors);
      const page = JSON.parse(body || '{}').page ?? 0;
      if (!Number.isInteger(page) || page < 0 || page > 10000) return reply({ error: 'Invalid page' }, 400, cors);
      const { data, error, count } = await client.from('demo_payment_attempts')
        .select('reference, total, currency, status, snapshot, created_at', { count: 'exact' })
        .order('created_at', { ascending: false }).range(page * 50, page * 50 + 49);
      if (error) throw error;
      return reply({ total: count || 0, payments: (data || []).map(r => ({ reference: r.reference, amount: r.total, currency: r.currency,
        status: 'demo', createdAt: r.created_at, customer: r.snapshot.address, items: r.snapshot.lines })) }, 200, cors);
    }
    if (url.pathname.endsWith('/admin-orders')) {
      const { data, error } = await client.from('orders').select('id, order_number, customer_name, customer_email, customer_phone, user_id, created_at, total, status, payment_method, payment_status, shipping_address, shipping_city, shipping_state, shipping_pincode, order_items(product_name, quantity, price, subtotal)')
        .order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return reply({ orders: data || [] }, 200, cors);
    }
    if (url.pathname.endsWith('/admin-customers')) {
      const { data, error } = await client.from('user_profiles').select('id, full_name, email, phone, default_shipping_address, default_shipping_city, default_shipping_state, default_shipping_pincode, created_at').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return reply({ customers: data || [] }, 200, cors);
    }
    if (url.pathname.endsWith('/create')) {
      const raw = await req.text();
      if (raw.length > 12000) return reply({ error: 'Request too large' }, 413, cors);
      const input = JSON.parse(raw);
      if (!input || typeof input !== 'object') return reply({ error: 'Invalid demo request' }, 400, cors);
      const address = input.address;
      // Never store real contact details by mistake: require reserved examples.
      // 0000000000 is intentionally unreachable by phone/SMS.
      const demoEmail = safe(address?.email, 200).toLowerCase();
      const demoPhone = safe(address?.phone, 20);
      if (!address || !safe(address.name, 150) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safe(address.email, 200)) ||
        !demoEmail.endsWith('@example.com') || demoPhone !== '0000000000' ||
        !safe(address.state, 100))
        return reply({ error: 'Use an @example.com email and 0000000000 for demo testing only' }, 400, cors);
      if (!['standard', 'express', 'pickup'].includes(input.ship) || !Array.isArray(input.items) || input.items.length < 1 || input.items.length > 50)
        return reply({ error: 'Invalid demo cart' }, 400, cors);
      if (input.coupon) return reply({ error: 'Discounts are not supported in the demo' }, 400, cors);
      const slugs = input.items.map((i: any) => i?.slug);
      if (slugs.some((s: unknown) => typeof s !== 'string' || !/^[a-z0-9-]{1,90}$/.test(s))) return reply({ error: 'Invalid item' }, 400, cors);
      const { data: products, error: productError } = await client.from('products').select('slug,name,price,unit,in_stock').in('slug', slugs);
      if (productError) throw productError;
      const lines = input.items.map((i: any) => {
        const product = (products || []).find(p => p.slug === i.slug && p.in_stock);
        const price = Number(product?.price);
        if (!product || i.size !== product.unit || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 99 ||
          !Number.isSafeInteger(price) || price <= 0) return null;
        return { slug: product.slug, name: product.name, size: product.unit, price, qty: i.qty, total: price * i.qty };
      });
      if (lines.some((line: unknown) => !line)) return reply({ error: 'Product or size unavailable for demo' }, 400, cors);
      if (new Set(slugs).size !== slugs.length) return reply({ error: 'Duplicate demo item' }, 400, cors);
      const sub = lines.reduce((sum: number, item: any) => sum + item.total, 0);
      const shipping = input.ship === 'pickup' ? 0 : (sub < 999 ? (address.state === 'Tamil Nadu' ? 60 : 90) : 0) + (input.ship === 'express' ? 90 : 0);
      const total = sub + shipping;
      if (!Number.isSafeInteger(total) || total <= 0 || total > 10000000) return reply({ error: 'Invalid demo total' }, 400, cors);
      const reference = 'DEMO-' + crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase();
      const { error } = await client.from('demo_payment_attempts').insert({ user_id: auth.user.id, reference, total,
        snapshot: { address: { name: safe(address.name, 150), email: safe(address.email, 200), phone: safe(address.phone, 20) },
          lines, ship: input.ship, sub, shipping } });
      if (error) throw error;
      return reply({ status: 'demo', reference, total, message: 'Demo saved. No payment was collected and no real order was created.' }, 200, cors);
    }
    return reply({ error: 'Not found' }, 404, cors);
  } catch (error) {
    console.error('[demo-payment-kit]', error);
    return reply({ error: 'Demo backend unavailable; nothing has been confirmed. Try again later.' }, 503, cors);
  }
});
