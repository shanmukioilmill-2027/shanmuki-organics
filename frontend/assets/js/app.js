/* ==========================================================================
   app.js — shared engine: shell, cart, wishlist, search, carousels, overlays.
   Depends on data.js (window.SITE). Exposes window.App.
   ========================================================================== */
(function () {
  'use strict';

  /* Lazy-load Supabase library + client on demand, so any page using app.js
     has window.Supabase available without per-page script tags. */
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('Failed to load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function ensureSupabase() {
    if (window.Supabase) return Promise.resolve();
    if (window.__soSupabaseLoading) return window.__soSupabaseLoading;
    window.__soSupabaseLoading = (function () {
      var lib = window.supabase ? Promise.resolve() : loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
      return lib
        .then(function () { return loadScript('plugins/supabase/supabase-client.js'); })
        .then(function () { return new Promise(function (r) { setTimeout(r, 0); }); });
    })();
    return window.__soSupabaseLoading;
  }
  window.__soEnsureSupabase = ensureSupabase;

  const SITE = window.SITE;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  const money = function (n) { return '₹' + Number(n).toLocaleString('en-IN'); };
  const clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };

  /* --------------------------------------------------------------- icons --- */
  const S = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
  const F = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">';
  const ICONS = {
    search: S + '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    pin: S + '<path d="M12 22s7-6.1 7-11a7 7 0 10-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="11" r="2.6"/></svg>',
    heart: S + '<path d="M12 20.5l-1.4-1.3C5.6 14.9 3 12.5 3 9.4A5.2 5.2 0 0112 6.6a5.2 5.2 0 019 2.8c0 3.1-2.6 5.5-7.6 9.8z"/></svg>',
    cart: S + '<circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2.5 3h2.6l2.4 11.2h11L21 7H7"/></svg>',
    truck: S + '<path d="M2 6h11v10H2z"/><path d="M13 9h4.5l3.5 3.5V16H13z"/><circle cx="6.5" cy="18.5" r="1.7"/><circle cx="17" cy="18.5" r="1.7"/></svg>',
    leaf: S + '<path d="M4 20c0-8 5-13 16-14 1 11-4 16-12 16H4z"/><path d="M4 20c3-5 7-8 12-9.5"/></svg>',
    sprout: S + '<path d="M12 21v-8"/><path d="M12 13C12 8 8 5 3 5c0 5 4 8 9 8z"/><path d="M12 13c0-4 3.5-7 8-7 0 4-3.5 7-8 7z"/></svg>',
    shield: S + '<path d="M12 3l7 3v6c0 4.6-3 8-7 9-4-1-7-4.4-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    check: S + '<path d="M4 12.5l5 5L20 6.5"/></svg>',
    checkCircle: S + '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.6 2.6L16 9.5"/></svg>',
    box: S + '<path d="M12 3l8 4.2v9.6L12 21l-8-4.2V7.2z"/><path d="M4 7.2l8 4.2 8-4.2M12 11.4V21"/></svg>',
    store: S + '<path d="M3 9.5L5 4h14l2 5.5"/><path d="M4 9.5h16V20H4z"/><path d="M9 20v-5.5h6V20"/></svg>',
    chevL: S + '<path d="M14.5 5l-7 7 7 7"/></svg>',
    chevR: S + '<path d="M9.5 5l7 7-7 7"/></svg>',
    chevD: S + '<path d="M5 9l7 7 7-7"/></svg>',
    x: S + '<path d="M6 6l12 12M18 6L6 18"/></svg>',
    plus: S + '<path d="M12 5v14M5 12h14"/></svg>',
    star: F + '<path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z"/></svg>',
    fb: F + '<path d="M13.5 21v-7h2.4l.4-2.9h-2.8V9.3c0-.8.2-1.4 1.5-1.4h1.4V5.3c-.3 0-1.3-.1-2.4-.1-2.3 0-3.9 1.4-3.9 4v2H7.7V14h2.4v7z"/></svg>',
    ig: S + '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r="1.1" fill="currentColor" stroke="none"/></svg>',
    yt: F + '<path d="M21.4 8.1a2.5 2.5 0 00-1.7-1.8C18.2 6 12 6 12 6s-6.2 0-7.7.3A2.5 2.5 0 002.6 8.1C2.3 9.6 2.3 12 2.3 12s0 2.4.3 3.9a2.5 2.5 0 001.7 1.8c1.5.3 7.7.3 7.7.3s6.2 0 7.7-.3a2.5 2.5 0 001.7-1.8c.3-1.5.3-3.9.3-3.9s0-2.4-.3-3.9zM10.1 15V9l5.2 3z"/></svg>',
    wa: F + '<path d="M12 2.5a9.4 9.4 0 00-8 14.3L2.6 21.5l4.8-1.3A9.4 9.4 0 1012 2.5zm5.1 13c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.7-.1a10.6 10.6 0 01-4-2.5 9.7 9.7 0 01-2-2.9c-.3-.7-.3-1.4 0-2 .2-.4.5-.8.8-1 .2-.2.4-.2.6-.2h.4c.2 0 .4 0 .5.4l.8 1.8c.1.2 0 .4-.1.5l-.4.5c-.1.2-.2.3-.1.5.3.6.8 1.3 1.4 1.8.5.4 1.1.8 1.6 1 .2.1.4 0 .5-.1l.6-.7c.1-.2.3-.2.5-.1l1.7.8c.2.1.3.2.3.4 0 .2 0 .5-.1.8z"/></svg>',
    phone: S + '<path d="M4.5 3.5h3.2l1.6 4-2 1.4a11.5 11.5 0 005.8 5.8l1.4-2 4 1.6v3.2a1.5 1.5 0 01-1.7 1.5A16.5 16.5 0 013 5.2a1.5 1.5 0 011.5-1.7z"/></svg>',
    mail: S + '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.6 6.5L12 13l8.4-6.5"/></svg>',
    clock: S + '<circle cx="12" cy="12" r="9"/><path d="M12 7.2V12l3.4 2.1"/></svg>',
    user: S + '<circle cx="12" cy="8.4" r="3.9"/><path d="M4.6 20.2a7.6 7.6 0 0114.8 0"/></svg>',
    trash: S + '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.4h9.2L17.5 7"/></svg>',
    eye: S + '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    tag: S + '<path d="M20.5 12.8l-7.7 7.7-9.3-9.3V3.5h7.7l9.3 9.3z"/><circle cx="8" cy="8" r="1.5"/></svg>',
    gift: S + '<rect x="3" y="8.5" width="18" height="12" rx="2"/><path d="M3 13h18M12 8.5V20.5"/><path d="M12 8.5S10.5 4 8 4a2.2 2.2 0 000 4.5zM12 8.5S13.5 4 16 4a2.2 2.2 0 010 4.5z"/></svg>',
    bell: S + '<path d="M18 16V11a6 6 0 10-12 0v5l-1.5 2.5h15z"/><path d="M9.8 19.5a2.3 2.3 0 004.4 0"/></svg>',
    users: S + '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.8 20a6.4 6.4 0 0112.4 0"/><path d="M16.5 5.4a3.5 3.5 0 010 6.6M18 20h3.3a5.6 5.6 0 00-3.4-5"/></svg>',
    award: S + '<circle cx="12" cy="9.5" r="5.5"/><path d="M8.6 14.4L7 21.5l5-2.6 5 2.6-1.6-7.1"/></svg>',
    thumb: S + '<path d="M7 21V10l4-7 1.2.7a2.5 2.5 0 011.1 2.8L12.5 9H19a2 2 0 012 2.4l-1.5 7.2A2.5 2.5 0 0117 21z"/><path d="M7 10H3v11h4"/></svg>',
    info: S + '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.1"/></svg>',
    alert: S + '<path d="M12 3.5l9 16H3z"/><path d="M12 9v4.5M12 16.8v.1"/></svg>',
    lock: S + '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/></svg>',
    card: S + '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/></svg>',
    receipt: S + '<path d="M6 2.5h12v19l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9 8h6M9 12h6"/></svg>',
    headset: S + '<path d="M4 14v-2a8 8 0 1116 0v2"/><path d="M4 14h2.5v5H5a1 1 0 01-1-1zM20 14h-2.5v5H19a1 1 0 001-1z"/><path d="M17.5 19v.5a2.5 2.5 0 01-2.5 2.5h-2"/></svg>',
    refresh: S + '<path d="M20.5 12a8.5 8.5 0 11-2.6-6.1"/><path d="M20.5 4v5h-5"/></svg>',
    drop: S + '<path d="M12 3s6 6.5 6 10.5a6 6 0 11-12 0C6 9.5 12 3 12 3z"/></svg>',
    wheat: S + '<path d="M12 21V9"/><path d="M12 9c0-2.5 1.8-4 4-4 0 2.5-1.8 4-4 4zM12 9c0-2.5-1.8-4-4-4 0 2.5 1.8 4 4 4zM12 14c0-2.5 1.8-4 4-4 0 2.5-1.8 4-4 4zM12 14c0-2.5-1.8-4-4-4 0 2.5 1.8 4 4 4z"/></svg>',
    flame: S + '<path d="M12 21a5.5 5.5 0 004-9.3C13.5 9 13 6 13 3c-3 2-7 5.5-7 11a5.5 5.5 0 006 7z"/></svg>',
    sun: S + '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19"/></svg>',
    mortar: S + '<path d="M4 9h16v1a8 8 0 01-16 0z"/><path d="M12 18v3M8 21h8"/><path d="M14 9L18 3"/></svg>',
    filter: S + '<path d="M3 6h18M6 12h12M10 18h4"/></svg>',
    arrowR: S + '<path d="M4 12h15M13 6l6 6-6 6"/></svg>',
    home: S + '<path d="M3.5 10.5L12 3.5l8.5 7"/><path d="M5.5 9.6V20h13V9.6"/><path d="M10 20v-5.5h4V20"/></svg>',
    pkg: S + '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M7.5 5.2l9 4.6v10.4M21 7.5l-9 4.6"/></svg>',
    scale: S + '<path d="M12 3v18M5 21h14"/><path d="M12 6l-7 2 3 5a3.5 3.5 0 01-7 0zM12 6l7 2-3 5a3.5 3.5 0 007 0z"/></svg>',
    handshake: S + '<path d="M8 12l3-3 2 2 3-3 4 4-5 5-2-2-3 3z"/><path d="M2 10l4-4 3 3M22 10l-4-4"/></svg>'
  };
  const ic = function (n, cls) {
    const raw = ICONS[n] || '';
    return cls ? raw.replace('<svg ', '<svg class="' + cls + '" ') : raw;
  };

  /* --------------------------------------------------------------- store --- */
  const K = { cart: 'so_cart_v2_signed_out', wish: 'so_wish_v1', lang: 'so_lang_v1', recent: 'so_recent_v1', orders: 'so_orders_v1', news: 'so_news_v1', coupon: 'so_coupon_v1', addr: 'so_addr_v1' };
  const read = function (k, d) {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
  };
  const write = function (k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ }
  };

  /* ---------------------------------------------------------------- cart --- */
  // Cart data belongs to a specific authenticated Supabase user, not a browser.
  // Do NOT automatically migrate so_cart_v1: the old key has no owner and may
  // contain someone else's items. It remains untouched for manual recovery.
  let cartUserId = null;
  const cartKey = function () {
    return cartUserId ? 'so_cart_v2_' + cartUserId : 'so_cart_v2_signed_out';
  };
  const Cart = {
    setUser: function (id) {
      const nextId = typeof id === 'string' && id ? id : null;
      if (cartUserId === nextId) return;
      cartUserId = nextId;
      // Keep App.keys.cart compatible with pages using App.read/App.write.
      K.cart = cartKey();
      Cart.sync();
    },
    all: function () {
      if (!cartUserId) return [];
      const items = read(cartKey(), []);
      return Array.isArray(items) ? items : [];
    },
    save: function (items) {
      // Never write another customer's cart when auth is missing/resolving.
      if (!cartUserId) return false;
      write(cartKey(), Array.isArray(items) ? items : []);
      Cart.sync();
      return true;
    },
    count: function () { return Cart.all().reduce(function (n, i) { return n + (Number(i.qty) || 0); }, 0); },
    find: function (slug, size) {
      return Cart.all().filter(function (i) { return i.slug === slug && i.size === size; })[0];
    },
    add: async function (slug, size, qty) {
      const p = SITE.byslug(slug);
      if (!p) return false;
      if (!p.stock) { Toast.show(p.name + ' is sold out', 'We press to order — usually back within a week.', 'err'); return false; }

      /* Require a verified user ID (not just an old localStorage cart). */
      try { await ensureSupabase(); } catch (e) { /* fail closed below */ }
      let cartUser = null;
      try {
        if (window.Supabase && typeof window.Supabase.getCurrentUser === 'function') {
          cartUser = await window.Supabase.getCurrentUser();
        }
      } catch (e) { /* signed out or unavailable */ }
      if (!cartUser || !cartUser.id) {
        Cart.setUser(null);
        const ret = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.href = 'signin.html?redirect=' + ret + '&message=signin';
        return false;
      }
      Cart.setUser(cartUser.id);

      size = size || p.sizes[0][0];
      qty = Math.max(1, qty || 1);
      const items = Cart.all();
      const hit = items.filter(function (i) { return i.slug === slug && i.size === size; })[0];
      if (hit) hit.qty = clamp(hit.qty + qty, 1, 99);
      else items.push({ slug: slug, size: size, qty: qty });
      Cart.save(items);
      Toast.show(p.name + ' added to cart', size + ' × ' + qty, 'ok');
      return true;
    },
    setQty: function (slug, size, qty) {
      const items = Cart.all();
      for (let i = 0; i < items.length; i++) {
        if (items[i].slug === slug && items[i].size === size) {
          if (qty <= 0) { items.splice(i, 1); } else { items[i].qty = clamp(qty, 1, 99); }
          break;
        }
      }
      Cart.save(items);
    },
    remove: function (slug, size) { Cart.setQty(slug, size, 0); },
    clear: function () { Cart.save([]); },
    /* Resolve stored rows into priced lines. */
    lines: function () {
      return Cart.all().map(function (i) {
        const p = SITE.byslug(i.slug);
        if (!p) return null;
        const sz = p.sizes.filter(function (s) { return s[0] === i.size; })[0] || p.sizes[0];
        const unitMrp = Math.round(sz[1] * (p.mrp / p.price));
        return {
          slug: p.slug, name: p.name, ta: p.ta, img: p.img, cat: p.cat, sku: p.sku,
          size: sz[0], price: sz[1], mrp: unitMrp, qty: i.qty,
          total: sz[1] * i.qty, saved: (unitMrp - sz[1]) * i.qty
        };
      }).filter(Boolean);
    },
    totals: function (opts) {
      opts = opts || {};
      const lines = Cart.lines();
      const sub = lines.reduce(function (n, l) { return n + l.total; }, 0);
      const mrp = lines.reduce(function (n, l) { return n + l.mrp * l.qty; }, 0);
      let discount = 0, freeShip = false;
      const code = opts.coupon !== undefined ? opts.coupon : read(K.coupon, '');
      const c = code ? SITE.coupons[code] : null;
      if (c && sub >= c.min) {
        if (c.type === 'pct') {
          const base = c.cat ? lines.filter(function (l) { return l.cat === c.cat; }).reduce(function (n, l) { return n + l.total; }, 0) : sub;
          discount = Math.round(base * c.value / 100);
        } else if (c.type === 'flat') { discount = Math.min(c.value, sub); }
        else if (c.type === 'ship') { freeShip = true; }
      }
      const after = sub - discount;
      let ship = 0;
      if (lines.length && !freeShip && after < SITE.shop.freeShipOver) {
        ship = opts.outsideTN ? SITE.shop.shipFlatIN : SITE.shop.shipFlatTN;
      }
      const cod = opts.cod ? SITE.shop.codFee : 0;
      return {
        lines: lines, count: lines.reduce(function (n, l) { return n + l.qty; }, 0),
        sub: sub, mrp: mrp, mrpSaved: mrp - sub, discount: discount, coupon: discount || freeShip ? code : '',
        ship: ship, cod: cod, freeShip: freeShip,
        total: Math.max(0, after + ship + cod),
        toFreeShip: Math.max(0, SITE.shop.freeShipOver - after)
      };
    },
    sync: function () {
      const n = Cart.count();
      $$('[data-cart-count]').forEach(function (el) { el.textContent = n; el.setAttribute('data-count', n); });
      if ($('[data-drawer-body]')) Drawer.render();
      document.dispatchEvent(new CustomEvent('cart:change'));
    }
  };

  /* ------------------------------------------------------------ wishlist --- */
  // The catalog is local/demo data (numeric product IDs), so keep wishlist
  // slugs in this browser, but never share them between Supabase accounts.
  let wishUserId = null;
  const wishKey = function () { return 'so_wish_v2_' + wishUserId; };
  const Wish = {
    all: function () {
      if (!wishUserId) return [];
      const items = read(wishKey(), []);
      return Array.isArray(items) ? items : [];
    },
    has: function (s) { return Wish.all().indexOf(s) > -1; },
    setUser: function (id) {
      if (wishUserId === (id || null)) return;
      wishUserId = id || null;
      Wish.sync();
      document.dispatchEvent(new CustomEvent('wish:change'));
    },
    toggle: async function (s) {
      const p = SITE.byslug(s);
      if (!p) return false;

      /* Fail closed if auth is unavailable or the current user cannot be verified. */
      try { await ensureSupabase(); } catch (e) { /* ignore load errors, fall through */ }
      let user = null;
      try {
        if (window.Supabase && typeof window.Supabase.getCurrentUser === 'function') {
          user = await window.Supabase.getCurrentUser();
        }
      } catch (e) { /* not authenticated */ }
      if (!user || !user.id) {
        Wish.setUser(null);
        const ret = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.href = 'signin.html?redirect=' + ret + '&message=signin';
        return false;
      }
      Wish.setUser(user.id);

      const a = Wish.all(), i = a.indexOf(s);
      if (i > -1) { a.splice(i, 1); Toast.show('Removed from wishlist', p ? p.name : '', 'warn'); }
      else { a.push(s); Toast.show('Saved to wishlist', p ? p.name : '', 'ok'); }
      write(wishKey(), a); Wish.sync();
      document.dispatchEvent(new CustomEvent('wish:change'));
      return i === -1;
    },
    remove: function (s) {
      const a = Wish.all(), i = a.indexOf(s);
      if (i > -1) { a.splice(i, 1); write(wishKey(), a); Wish.sync(); document.dispatchEvent(new CustomEvent('wish:change')); }
    },
    clear: function () {
      if (!wishUserId) return;
      write(wishKey(), []);
      Wish.sync();
      document.dispatchEvent(new CustomEvent('wish:change'));
    },
    sync: function () {
      const a = Wish.all();
      $$('[data-wish-count]').forEach(function (el) { el.textContent = a.length; el.setAttribute('data-count', a.length); });
      $$('[data-wish]').forEach(function (b) { b.classList.toggle('is-on', a.indexOf(b.getAttribute('data-wish')) > -1); });
    }
  };

  /* -------------------------------------------------------------- recent --- */
  const Recent = {
    push: function (slug) {
      const a = read(K.recent, []).filter(function (s) { return s !== slug; });
      a.unshift(slug); write(K.recent, a.slice(0, 12));
    },
    all: function () { return read(K.recent, []).map(SITE.byslug).filter(Boolean); }
  };

  /* -------------------------------------------------------------- orders --- */
  const Orders = {
    all: function () { return read(K.orders, []); },
    create: function (payload) {
      const list = Orders.all();
      const seq = 10480 + list.length + 1;
      const order = Object.assign({
        id: 'SO' + seq,
        placed: new Date().toISOString(),
        status: 'confirmed',
        steps: ['confirmed']
      }, payload);
      list.unshift(order); write(K.orders, list);
      return order;
    },
    find: function (id) {
      id = String(id || '').trim().toUpperCase();
      return Orders.all().filter(function (o) { return o.id.toUpperCase() === id; })[0] || null;
    }
  };

  /* --------------------------------------------------------------- toast --- */
  const Toast = {
    host: null,
    mount: function () {
      if (Toast.host) return;
      Toast.host = document.createElement('div');
      Toast.host.className = 'toasts';
      document.body.appendChild(Toast.host);
    },
    show: function (title, sub, kind) {
      Toast.mount();
      const icon = kind === 'err' ? 'alert' : kind === 'warn' ? 'info' : 'checkCircle';
      const el = document.createElement('div');
      el.className = 'toast' + (kind === 'warn' ? ' toast--warn' : kind === 'err' ? ' toast--err' : '');
      el.innerHTML = '<span class="toast__ic">' + ic(icon) + '</span><span><b>' + esc(title) + '</b>' +
        (sub ? '<span>' + esc(sub) + '</span>' : '') + '</span>';
      Toast.host.appendChild(el);
      setTimeout(function () {
        el.classList.add('is-out');
        setTimeout(function () { el.remove(); }, 240);
      }, 2900);
    }
  };

  /* --------------------------------------------------------------- scrim --- */
  const Scrim = {
    el: null,
    get: function () {
      if (!Scrim.el) {
        Scrim.el = document.createElement('div');
        Scrim.el.className = 'scrim';
        Scrim.el.addEventListener('click', function () { Drawer.close(); Modal.close(); });
        document.body.appendChild(Scrim.el);
      }
      return Scrim.el;
    },
    open: function () { Scrim.get().classList.add('is-open'); },
    close: function () { Scrim.get().classList.remove('is-open'); }
  };

  /* -------------------------------------------------------------- drawer --- */
  const Drawer = {
    el: null,
    mount: function () {
      if (Drawer.el) return;
      const d = document.createElement('aside');
      d.className = 'drawer';
      d.setAttribute('aria-label', 'Shopping cart');
      d.innerHTML =
        '<div class="drawer__head"><h4>Your Cart</h4><span class="count" data-drawer-count></span>' +
        '<button class="drawer__close" data-drawer-close aria-label="Close cart">' + ic('x') + '</button></div>' +
        '<div class="drawer__body" data-drawer-body></div>' +
        '<div class="drawer__foot" data-drawer-foot></div>';
      document.body.appendChild(d);
      Drawer.el = d;
      $('[data-drawer-close]', d).addEventListener('click', Drawer.close);
      d.addEventListener('click', function (e) {
        const rm = e.target.closest('[data-mini-rm]');
        if (rm) { const p = rm.getAttribute('data-mini-rm').split('|'); Cart.remove(p[0], p[1]); return; }
        const q = e.target.closest('[data-mini-q]');
        if (q) {
          const p = q.getAttribute('data-mini-q').split('|');
          Cart.setQty(p[0], p[1], parseInt(p[2], 10));
        }
      });
    },
    render: function () {
      Drawer.mount();
      const t = Cart.totals();
      const body = $('[data-drawer-body]'), foot = $('[data-drawer-foot]'), cnt = $('[data-drawer-count]');
      cnt.textContent = t.count ? t.count + (t.count === 1 ? ' item' : ' items') : '';
      if (!t.lines.length) {
        body.innerHTML = '<div class="empty"><div class="empty__ic">' + ic('cart') + '</div>' +
          '<h4>Your cart is empty</h4><p>Add a few honest, natural things to get started.</p>' +
          '<a class="btn btn--primary" href="products.html">Browse Products</a></div>';
        foot.innerHTML = '';
        return;
      }
      body.innerHTML = t.lines.map(function (l) {
        return '<div class="mini"><img src="' + l.img + '" alt="' + esc(l.name) + '">' +
          '<div class="mini__b"><a class="mini__nm" href="product.html?p=' + l.slug + '">' + esc(l.name) + '</a>' +
          '<span class="mini__ta ta">' + esc(l.ta) + '</span>' +
          '<div class="mini__ctl"><span class="qty">' +
          '<button data-mini-q="' + l.slug + '|' + l.size + '|' + (l.qty - 1) + '" aria-label="Decrease">−</button>' +
          '<input value="' + l.qty + '" readonly aria-label="Quantity">' +
          '<button data-mini-q="' + l.slug + '|' + l.size + '|' + (l.qty + 1) + '" aria-label="Increase">+</button></span>' +
          '<span class="mini__pr">' + money(l.total) + '</span>' +
          '<button class="mini__rm" data-mini-rm="' + l.slug + '|' + l.size + '" aria-label="Remove">' + ic('trash') + '</button>' +
          '</div><small class="muted small">' + esc(l.size) + '</small></div></div>';
      }).join('');
      foot.innerHTML =
        '<div class="drawer__row"><span>Subtotal</span><b>' + money(t.sub) + '</b></div>' +
        (t.mrpSaved ? '<div class="drawer__row"><span>You save</span><b style="color:var(--green-700)">− ' + money(t.mrpSaved) + '</b></div>' : '') +
        '<div class="drawer__row"><span>Delivery</span><b>' + (t.ship ? money(t.ship) : 'Free') + '</b></div>' +
        '<div class="drawer__row drawer__row--total"><span>Total</span><b>' + money(t.total) + '</b></div>' +
        (t.toFreeShip > 0 ? '<p class="drawer__note">Add ' + money(t.toFreeShip) + ' more for free delivery</p>' : '') +
        '<div class="row mt-14" style="gap:8px"><a class="btn btn--ghost" style="flex:1" href="cart.html">View Cart</a>' +
        '<a class="btn btn--primary" style="flex:1" href="checkout.html">Checkout</a></div>';
    },
    open: function () { Drawer.render(); Scrim.open(); Drawer.el.classList.add('is-open'); },
    close: function () { if (Drawer.el) Drawer.el.classList.remove('is-open'); Scrim.close(); }
  };

  /* --------------------------------------------------------------- modal --- */
  const Modal = {
    el: null,
    mount: function () {
      if (Modal.el) return;
      const m = document.createElement('div');
      m.className = 'modal';
      m.setAttribute('role', 'dialog');
      m.innerHTML = '<button class="modal__close" data-modal-close aria-label="Close">' + ic('x') + '</button><div data-modal-in></div>';
      document.body.appendChild(m);
      Modal.el = m;
      $('[data-modal-close]', m).addEventListener('click', Modal.close);
    },
    quick: function (slug) {
      const p = SITE.byslug(slug);
      if (!p) return;
      const mrpOf = function (sz, pr) {
        var row = p.sizes.filter(function (z) { return z[0] === sz; })[0];
        if (row && row[2] && row[2] > row[1]) return row[2];
        return Math.round(pr * p.mrp / p.price);
      };

      // V23: use the per-size gallery saved by the V21/V22 admin form.
      // Do not show a 500 ml product photo for a 1 L / 5 L variant when a
      // different size already has its own gallery.
      const picturesFor = function (selectedSize) {
        const bySize = p.variant_images && typeof p.variant_images === 'object'
          ? p.variant_images : {};
        const own = Array.isArray(bySize[selectedSize]) ? bySize[selectedSize] : [];
        const hasAnySized = Object.keys(bySize).some(function (key) {
          return Array.isArray(bySize[key]) && bySize[key].length > 0;
        });
        const source = own.length ? own : hasAnySized ? [] :
          (Array.isArray(p.images) && p.images.length ? p.images : (p.img ? [p.img] : []));
        const result = [];
        source.forEach(function (url) {
          if (typeof url === 'string' && url.trim() && result.indexOf(url.trim()) < 0) {
            result.push(url.trim());
          }
        });
        return result;
      };

      Modal.mount();
      let size = p.sizes[0][0], price = p.sizes[0][1], selectedPhotoIndex = 0;
      const imageStyle = function (variant, index) {
        return SITE.productPhotoStyle(p, variant, index);
      };
      const render = function () {
        const mrp = mrpOf(size, price);
        const offPct = mrp > price ? Math.round((mrp - price) / mrp * 100) : 0;
        const photos = picturesFor(size);
        if (selectedPhotoIndex >= photos.length) selectedPhotoIndex = 0;
        const activePhoto = photos[selectedPhotoIndex] || '';
        // No product image for this size: show a clear message instead of
        // silently displaying a photo belonging to another size.
        const mainPhotoMarkup = activePhoto
          ? '<img class="so-product-photo" data-qv-main-image src="' + esc(activePhoto) + '" alt="' + esc(p.name + ' ' + size) + '" style="' + imageStyle(size, selectedPhotoIndex) + '">'
          : '<div class="so-qv-empty" role="status">' + ic('info') +
            '<span>No product photos uploaded for ' + esc(size) + ' yet.</span></div>';
        const thumbnailMarkup = photos.length > 1
          ? '<div class="gallery__thumbs so-qv-thumbs" aria-label="Photos for ' + esc(size) + '">' +
            photos.map(function (src, idx) {
              return '<button type="button" data-qv-thumb="' + idx + '" class="' +
                (idx === selectedPhotoIndex ? 'is-on' : '') +
                '" aria-label="Show ' + esc(size) + ' photo ' + (idx + 1) + '">' +
                '<img class="so-product-photo" src="' + esc(src) + '" alt="" style="' + imageStyle(size, idx) + '"></button>';
            }).join('') + '</div>' : '';
        $('[data-modal-in]', Modal.el).innerHTML =
          '<div class="modal__in"><div class="so-qv-gallery">' +
          '<div class="gallery__main so-qv-gallery__main">' + mainPhotoMarkup + '</div>' +
          thumbnailMarkup + '</div>' +
          '<div><span class="pcard__cat">' + esc(p.catName) + '</span>' +
          '<h2 class="pdp__title" style="font-size:23px">' + esc(p.name) + '</h2>' +
          '<div class="pdp__ta ta">' + esc(p.ta) + '</div>' +
          '<div class="pdp__meta">' + stars(p.rating) + '<span>' + (p.reviews ? p.rating.toFixed(1) : '—') +
          ' · ' + p.reviews + ' reviews</span><span>SKU ' + esc(p.sku) + '</span></div>' +
          '<div class="pdp__price"><b>' + money(price) + '</b>' +
          (mrp > price ? '<s>' + money(mrp) + '</s>' : '') +
          (offPct > 0 ? '<span class="chip chip--red">' + offPct + '% OFF</span>' : '') + '</div>' +
          '<p class="pdp__desc">' + esc(String(p.desc || '').split('. ').slice(0, 2).join('. ') + '.') + '</p>' +
          '<div class="pdp__opts">' + p.sizes.map(function (row) {
            return '<button type="button" class="optbtn' + (row[0] === size ? ' is-on' : '') +
              '" data-qv-size="' + esc(row[0]) + '">' + esc(row[0]) +
              '<small>' + money(row[1]) + '</small></button>';
          }).join('') + '</div>' +
          '<div class="pdp__buy"><span class="qty qty--lg"><button data-qv-minus>−</button>' +
          '<input data-qv-qty value="1" readonly><button data-qv-plus>+</button></span>' +
          (p.stock
            ? '<button class="btn btn--primary btn--lg" data-qv-add>' + ic('cart') + ' Add to Cart</button>'
            : '<button class="btn btn--ghost btn--lg" disabled>' + ic('bell') + ' Notify Me</button>') +
          '<button class="btn btn--ghost btn--lg" data-wish="' + esc(p.slug) +
          '" aria-label="Wishlist">' + ic('heart') + '</button></div>' +
          (p.stock ? '' : '<p class="small muted mt-8">Sold out for now — we press to order.</p>') +
          '<div class="pdp__ticks">' + (p.highlights || []).slice(0, 3).map(function (h) {
            return '<span class="tick">' + ic('check') + esc(h) + '</span>';
          }).join('') + '</div>' +
          '<a class="linkish" href="product.html?p=' + encodeURIComponent(p.slug) +
          '">View full details →</a></div></div>';
        // Only on narrow mobile screens, square/near-square source photos need
        // their empty side margins trimmed to make the pack itself larger.
        // Leave portrait/wide photos fully visible; never change admin zoom/position.
        const qvMainImg = $('[data-qv-main-image]', Modal.el);
        if (qvMainImg) {
          const syncQVPhotoShape = function () {
            const ratio = qvMainImg.naturalHeight > 0
              ? qvMainImg.naturalWidth / qvMainImg.naturalHeight : 0;
            qvMainImg.classList.toggle('so-qv-photo--square', ratio >= 0.76 && ratio <= 1.15);
          };
          qvMainImg.addEventListener('load', syncQVPhotoShape);
          if (qvMainImg.complete) syncQVPhotoShape();
        }
        Wish.sync();
      };
      render();
      const inEl = $('[data-modal-in]', Modal.el);
      inEl.onclick = function (e) {
        const s = e.target.closest('[data-qv-size]');
        if (s) {
          size = s.getAttribute('data-qv-size');
          const selected = p.sizes.filter(function (z) { return z[0] === size; })[0];
          if (!selected) return;
          price = selected[1];
          selectedPhotoIndex = 0;
          render();
          const newSize = Array.prototype.slice.call(inEl.querySelectorAll('[data-qv-size]'))
            .filter(function (b) { return b.getAttribute('data-qv-size') === size; })[0];
          if (newSize) newSize.focus();
          return;
        }
        const t = e.target.closest('[data-qv-thumb]');
        if (t) {
          const idx = Number(t.getAttribute('data-qv-thumb'));
          const images = picturesFor(size);
          if (!Number.isInteger(idx) || idx < 0 || idx >= images.length) return;
          selectedPhotoIndex = idx;
          const image = inEl.querySelector('[data-qv-main-image]');
          if (image) {
            image.src = images[idx];
            image.style.transform = transformForPhoto(size, idx);
          }
          inEl.querySelectorAll('[data-qv-thumb]').forEach(function (button) {
            button.classList.toggle('is-on', button === t);
          });
          return;
        }
        const q = $('[data-qv-qty]', inEl);
        if (e.target.closest('[data-qv-minus]')) { q.value = Math.max(1, +q.value - 1); return; }
        if (e.target.closest('[data-qv-plus]')) { q.value = Math.min(99, +q.value + 1); return; }
        if (e.target.closest('[data-qv-add]')) {
          Cart.add(p.slug, size, +q.value).then(function (ok) {
            if (ok) { Modal.close(); Drawer.open(); }
          });
          return;
        }
        const w = e.target.closest('[data-wish]');
        if (w) {
          e.stopPropagation();
          Wish.toggle(w.getAttribute('data-wish')).then(function () { render(); });
        }
      };
      Scrim.open(); Modal.el.classList.add('is-open');
    },
    close: function () { if (Modal.el) Modal.el.classList.remove('is-open'); Scrim.close(); }
  };


  /* V39: the owner's custom rupee font uses the grave (`) glyph.
     The old underscore mapping was blank. Load it before replacing symbols;
     keep readable Unicode ₹ fallback if the owner font is unavailable. */
  if (typeof FontFace === 'function' && document.fonts) {
    const rupeeFontPath = new URL('assets/fonts/IndianRupeeFont-3w4Z.ttf', document.baseURI).href;
    const rupeeFace = new FontFace('Shanmuki Rupee Local', 'url("' + rupeeFontPath + '")', { style: 'normal', weight: '400' });
    rupeeFace.load().then(function (loaded) {
      document.fonts.add(loaded);
      document.documentElement.classList.add('shanmuki-rupee-ready');
      startSitewideRupeeReplacement();
    }).catch(function () { /* ₹ remains visible when local font has not been installed */ });
  }

  // Apply the exact same rupee font to all visible storefront prices (PDP,
  // Quick View, cart, order totals, catalog and future AJAX-rendered sections).
  // Only visible TEXT nodes are changed: never edit prices/data, input values,
  // attributes, scripts, or the fallback/currency spans already in a card.
  function startSitewideRupeeReplacement() {
    if (window.__shanmukiRupeeObserverStarted) return;
    window.__shanmukiRupeeObserverStarted = true;
    const excluded = 'script,style,noscript,textarea,select,option,svg,math,code,pre,[contenteditable],.shanmuki-rupee-symbol,.so-ref-utility-bar__rupee,.so-market-card__currency,.so-market-card__currency-local';
    const upgradeText = function (node) {
      if (!node || node.nodeType !== 3 || !node.nodeValue || node.nodeValue.indexOf('₹') < 0) return;
      const parent = node.parentElement;
      if (!parent || parent.closest(excluded)) return;
      const pieces = node.nodeValue.split('₹');
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < pieces.length; i++) {
        if (pieces[i]) fragment.appendChild(document.createTextNode(pieces[i]));
        if (i < pieces.length - 1) {
          const glyph = document.createElement('span');
          glyph.className = 'shanmuki-rupee-symbol';
          glyph.setAttribute('role', 'img');
          glyph.setAttribute('aria-label', '₹');
          glyph.textContent = '`';
          fragment.appendChild(glyph);
        }
      }
      parent.replaceChild(fragment, node);
    };
    const upgradeTree = function (root) {
      if (!root) return;
      if (root.nodeType === 3) { upgradeText(root); return; }
      if (root.nodeType !== 1 || root.matches(excluded)) return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const matching = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.nodeValue && node.nodeValue.indexOf('₹') !== -1) matching.push(node);
      }
      matching.forEach(upgradeText);
    };
    const begin = function () {
      if (!document.body) return;
      upgradeTree(document.body);
      const observer = new MutationObserver(function (records) {
        for (const change of records) {
          if (change.type === 'characterData') upgradeText(change.target);
          else for (const added of change.addedNodes) upgradeTree(added);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin, { once: true });
    else begin();
  }

  /* --------------------------------------------------------------- stars --- */
  function stars(v, cls) {
    let h = '<span class="stars ' + (cls || '') + '" aria-label="' + v + ' out of 5">';
    for (let i = 1; i <= 5; i++) h += ICONS.star.replace('<svg ', '<svg class="' + (i <= Math.round(v) ? '' : 'off') + '" ');
    return h + '</span>';
  }

  /* -------------------------------------------------------- product card --- */
  function card(p, opts) {
    opts = opts || {};
    // V34: all storefront product rails use the same reference-style card.
    // Existing product data, photo order, variant-specific image adjustments,
    // wishlist, Quick View, and Cart actions remain the source of truth.
    const slug = esc(p.slug || '');
    const url = 'product.html?p=' + encodeURIComponent(p.slug || '');
    const name = String(p.name || 'Product');
    const altName = String(p.ta || name);
    const details = String(p.desc || '').trim();
    const photo = String(p.img || '').trim();
    const sale = Number(p.price);
    const mrp = Number(p.mrp);
    const discounted = Number.isFinite(mrp) && Number.isFinite(sale) && mrp > sale && sale > 0;
    const discount = discounted ? Math.round((mrp - sale) * 100 / mrp) : Number(p.off || 0);
    const saleLabel = !p.stock ? 'Out of Stock' : discount > 0 ? discount + '% OFF' : String(p.badge || '').trim();
    const rate = Number(p.rating);
    const totalReviews = Number(p.reviews) || 0;
    const rated = totalReviews > 0 && Number.isFinite(rate) && rate > 0;

    // Only choose the next image from the currently selected pack size.
    const groupedPhotos = p.variant_images && typeof p.variant_images === 'object' ? p.variant_images : {};
    const sizedPhotos = Array.isArray(groupedPhotos[p.unit]) ? groupedPhotos[p.unit] : [];
    const hasVariantPhotos = Object.keys(groupedPhotos).some(function (key) {
      return Array.isArray(groupedPhotos[key]) && groupedPhotos[key].length > 0;
    });
    const cardPhotos = hasVariantPhotos ? sizedPhotos : (Array.isArray(p.images) ? p.images : []);
    const nextIndex = cardPhotos.findIndex(function (src) {
      return typeof src === 'string' && src.trim() !== '' && src.trim() !== photo;
    });
    const hoverPhoto = nextIndex >= 0 ? cardPhotos[nextIndex].trim() : '';
    const imageStyle = SITE.productPhotoStyle(p, p.unit, 0);
    const hoverStyle = hoverPhoto ? SITE.productPhotoStyle(p, p.unit, nextIndex) : '';
    const placeholder = '<span class="so-market-card__fallback-logo" aria-hidden="true">' +
      '<svg viewBox="0 0 39.16 22.527" fill="none" overflow="visible">' +
      '<path class="so-market-card__leaf-base" d="M16.879,17.225c-1.119-.821-2.325-1.188-3.737-1.111,2.458-2.579,5.772-3.354,9.16-2.396l2.684.759c-.381-.406-.773-.743-1.269-1.011-2.497-1.349-5.403-1.642-8.126-.857l-2.12.878c1.02-1.743,2.51-3.099,4.319-3.886,2.454-1.068,4.718-.514,7.076.551,1.581.714,3.033,1.563,4.505,2.477l2.283,1.384c.715.433,1.466.67,2.34.824-.722.824-1.529,1.479-2.438,2.074-3.144,2.056-6.98,3.279-10.699,2.336-1.486-.377-2.737-1.11-3.977-2.02Z"/>' +
      '<path class="so-market-card__leaf-trace so-market-card__leaf-trace--one" pathLength="1" d="M16.879,17.225c-1.119-.821-2.325-1.188-3.737-1.111,2.458-2.579,5.772-3.354,9.16-2.396l2.684.759c-.381-.406-.773-.743-1.269-1.011-2.497-1.349-5.403-1.642-8.126-.857l-2.12.878c1.02-1.743,2.51-3.099,4.319-3.886,2.454-1.068,4.718-.514,7.076.551,1.581.714,3.033,1.563,4.505,2.477l2.283,1.384c.715.433,1.466.67,2.34.824-.722.824-1.529,1.479-2.438,2.074-3.144,2.056-6.98,3.279-10.699,2.336-1.486-.377-2.737-1.11-3.977-2.02Z"/>' +
      '<path class="so-market-card__leaf-base" d="M8.387,10.982c.54-.952,1.182-1.656,1.592-2.523-1.01.632-1.77,1.445-2.386,2.396-.889,1.371-1.16,2.874-1.009,4.584-1.544-1.731-2.042-3.974-.934-5.973,1.492-2.692,4.878-4.102,6.94-6.405.836,1.914,1.598,3.81,1.42,5.862-.171,1.959-1.308,3.281-2.764,4.504-1.091.916-2.399,1.809-2.767,3.192-.936-1.873-1.163-3.749-.092-5.638Z"/>' +
      '<path class="so-market-card__leaf-trace so-market-card__leaf-trace--two" pathLength="1" d="M8.387,10.982c.54-.952,1.182-1.656,1.592-2.523-1.01.632-1.77,1.445-2.386,2.396-.889,1.371-1.16,2.874-1.009,4.584-1.544-1.731-2.042-3.974-.934-5.973,1.492-2.692,4.878-4.102,6.94-6.405.836,1.914,1.598,3.81,1.42,5.862-.171,1.959-1.308,3.281-2.764,4.504-1.091.916-2.399,1.809-2.767,3.192-.936-1.873-1.163-3.749-.092-5.638Z"/>' +
      '</svg></span>';
    const wishlistHeart = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"/></svg>';
    const basketIcon = '<img class="so-market-card__bag-icon so-market-card__bag-icon--base" src="assets/img/icons/shop-icon-default.svg" alt="" aria-hidden="true" decoding="async">' +
      '<img class="so-market-card__bag-icon so-market-card__bag-icon--hover" src="assets/img/icons/shop-icon-hover.svg" alt="" aria-hidden="true" decoding="async">';
    const filledPercent = Math.max(0, Math.min(100, rate / 5 * 100));
    const stars = rated ?
      '<div class="so-market-card__review" aria-label="' + rate.toFixed(1) + ' out of 5 stars from ' + totalReviews + ' approved reviews">' +
      '<span class="so-market-card__stars" aria-hidden="true"><span>★★★★★</span><span class="so-market-card__stars-fill" style="width:' + filledPercent + '%">★★★★★</span></span>' +
      '<span class="so-market-card__review-text">' + totalReviews + ' Review' + (totalReviews === 1 ? '' : 's') + '</span></div>' : '';
    const addLabel = '<span class="so-market-card__add-label"><span>ADD TO</span><span>CART</span></span>';
    const outOfStockLabel = '<span class="so-market-card__add-label"><span>OUT OF</span><span>STOCK</span></span>';

    return '<article class="so-market-card" data-slug="' + slug + '" aria-label="' + esc(name) + '">' +
      '<div class="so-market-card__media">' +
      '<a class="so-market-card__photo-link' + (photo ? '' : ' is-broken') + '" href="' + url + '" aria-label="View ' + esc(name) + '">' +
      (photo ? '<img class="so-product-photo" data-so-card-image src="' + esc(photo) + '" alt="' + esc(name) + '" loading="lazy" style="' + imageStyle + '">' : '') +
      (hoverPhoto ? '<img class="so-product-photo so-market-card__hover-image" data-so-card-hover-image src="' + esc(hoverPhoto) + '" alt="" aria-hidden="true" loading="lazy" style="' + hoverStyle + '">' : '') +
      '<span class="so-market-card__fallback">' + placeholder + '<span class="so-market-card__fallback-text">Product photo coming soon</span></span></a>' +
      (saleLabel ? '<span class="so-market-card__discount' + (!p.stock ? ' so-market-card__discount--out' : '') + '">' + esc(saleLabel) + '</span>' : '') +
      '<button type="button" class="so-market-card__wish" data-wish="' + slug + '" aria-label="Add ' + esc(name) + ' to wishlist">' + wishlistHeart + '</button>' +
      '<button type="button" class="so-market-card__quick" data-quick="' + slug + '" aria-label="Quick view ' + esc(name) + '">' + ic('eye') + '<span>Quick View</span></button>' +
      '</div>' +
      '<div class="so-market-card__content">' +
      '<h3 class="so-market-card__title"><a class="so-market-card__name so-market-card__en" href="' + url + '">' + esc(name) + '</a>' +
      '<a class="so-market-card__name so-market-card__ta" href="' + url + '">' + esc(altName) + '</a>' +
      '<span class="so-market-card__unit"> ' + esc(p.unit || '') + '</span></h3>' +
      '<p class="so-market-card__description" title="' + esc(details) + '">' + esc(details) + '</p>' +
      '<div class="so-market-card__meta">' +
      '<div class="so-market-card__prices">' +
      (discounted ? '<s class="so-market-card__mrp" aria-label="Original MRP ' + money(mrp) + '"><span class="so-market-card__currency">₹</span><span class="so-market-card__currency-local" aria-hidden="true">&#96;</span>' + Number(mrp).toLocaleString('en-IN') + '</s>' : '') +
      '<strong class="so-market-card__price"><span class="so-market-card__currency">₹</span><span class="so-market-card__currency-local" aria-hidden="true">&#96;</span>' + Number(p.price).toLocaleString('en-IN') + '</strong></div>' +
      stars +
      '</div>' +
      '<div class="so-market-card__bottom">' +
      '<div class="so-market-card__qty" role="group" aria-label="Quantity for ' + esc(name) + '">' +
      '<button type="button" data-card-step="-1" aria-label="Decrease ' + esc(name) + ' quantity">−</button>' +
      '<output data-card-qty-value aria-live="polite">1</output>' +
      '<button type="button" data-card-step="1" aria-label="Increase ' + esc(name) + ' quantity">+</button></div>' +
      (p.stock ? '<button class="so-market-card__add" type="button" data-add="' + slug + '" data-size="' + esc(p.unit || '') + '" data-qty="1">' + addLabel + '<span class="so-market-card__bag">' + basketIcon + '</span></button>' :
        '<button class="so-market-card__add" type="button" disabled>' + outOfStockLabel + '</button>') +
      '</div></div></article>';
  }

  // Wait until the second card photo has loaded successfully to fade it in;
  // a missing image must leave the original visible, without a broken icon.
  document.addEventListener('load', function (event) {
    const img = event.target;
    if (img && img.matches && img.matches('img[data-so-card-hover-image]')) {
      img.classList.add('is-ready');
    }
  }, true);

  // Broken private/removed image URLs should not expose broken-image glyphs.
  document.addEventListener('error', function (event) {
    const img = event.target;
    if (img && img.matches && img.matches('img[data-so-card-hover-image]')) {
      img.hidden = true; // keep the first uploaded photo on display
      return;
    }
    if (!img || !img.matches || !img.matches('img[data-so-card-image]')) return;
    const link = img.closest('.so-market-card__photo-link');
    if (link) link.classList.add('is-broken');
    img.hidden = true;
  }, true);

  // V135: mobile-only touch preview; a normal single tap always follows the link.
  const mobileCardTap = window.matchMedia('(max-width:700px)');
  let previewPhoto = null;
  function cardPhotoLink(target) {
    return target && target.closest && target.closest('.so-market-card__photo-link');
  }
  function showCardPreview(link, active) {
    if (previewPhoto && previewPhoto !== link) previewPhoto.classList.remove('so-v123-preview');
    const alternate = link && link.querySelector('[data-so-card-hover-image]');
    if (!alternate || alternate.hidden || !active) {
      if (link) link.classList.remove('so-v123-preview');
      previewPhoto = null; return;
    }
    if (alternate.complete && alternate.naturalWidth > 0) alternate.classList.add('is-ready');
    link.classList.add('so-v123-preview');
    previewPhoto = link;
  }
  document.addEventListener('touchstart', function(e) {
    if (!mobileCardTap.matches || e.touches.length !== 1) return;
    const link = cardPhotoLink(e.target);
    if (link) showCardPreview(link, !link.classList.contains('so-v123-preview'));
    else if (previewPhoto) showCardPreview(previewPhoto, false);
    // Deliberately no preventDefault: scrolling remains native, and a tap navigates.
  }, {passive:true});
  document.addEventListener('pointerover', function(e) {
    if (!mobileCardTap.matches || e.pointerType !== 'mouse') return;
    const link = cardPhotoLink(e.target);
    if (link && !link.contains(e.relatedTarget)) showCardPreview(link, true);
  });
  document.addEventListener('pointerout', function(e) {
    if (!mobileCardTap.matches || e.pointerType !== 'mouse') return;
    const link = cardPhotoLink(e.target);
    if (link && !link.contains(e.relatedTarget)) showCardPreview(link, false);
  });
  mobileCardTap.addEventListener('change', function() {
    if (previewPhoto) showCardPreview(previewPhoto, false);
  });

  /* ------------------------------------------------------------ carousel --- */
  function carousel(root) {
    const track = $('[data-car-track]', root);
    const prev = $('[data-car-prev]', root);
    const next = $('[data-car-next]', root);
    if (!track) return;
    const desktopPer = parseInt(root.getAttribute('data-per') || '8', 10);
    const perPage = function () {
      return window.innerWidth <= 540 ? 2 : window.innerWidth <= 1180 ? Math.min(3, desktopPer) : desktopPer;
    };
    let page = 0;
    const pages = function () { return Math.max(1, Math.ceil(track.children.length / perPage())); };
    const apply = function () {
      page = clamp(page, 0, pages() - 1);
      track.style.transform = 'translateX(' + (-page * 100) + '%)';
      if (prev) prev.disabled = page === 0;
      if (next) next.disabled = page >= pages() - 1;
    };
    if (prev) prev.addEventListener('click', function () { page--; apply(); });
    if (next) next.addEventListener('click', function () { page++; apply(); });
    window.addEventListener('resize', apply);
    apply();
    return { apply: apply };
  }

  /* -------------------------------------------------------------- search --- */
  function searchIndex(q) {
    q = String(q || '').trim().toLowerCase();
    if (!q) return [];
    const terms = q.split(/\s+/);
    return SITE.products.map(function (p) {
      const hay = (p.name + ' ' + p.ta + ' ' + p.catName + ' ' + p.catTa + ' ' + p.tags.join(' ') + ' ' + p.desc).toLowerCase();
      let score = 0;
      terms.forEach(function (t) {
        if (p.name.toLowerCase().indexOf(t) === 0) score += 6;
        else if (p.name.toLowerCase().indexOf(t) > -1) score += 4;
        if (p.ta.indexOf(t) > -1) score += 4;
        if (p.catName.toLowerCase().indexOf(t) > -1) score += 2;
        if (hay.indexOf(t) > -1) score += 1;
      });
      return { p: p, score: score };
    }).filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score || b.p.rating - a.p.rating; })
      .map(function (r) { return r.p; });
  }

  function wireSearch(form) {
    const input = $('input[type="search"], input[name="q"]', form);
    const box = $('[data-suggest]', form);
    if (!input || !box) return;
    let cursor = -1, items = [];
    const close = function () { box.classList.remove('is-open'); cursor = -1; };
    const draw = function () {
      const q = input.value.trim();
      if (q.length < 2) { items = []; close(); return; }
      items = searchIndex(q).slice(0, 7);
      if (!items.length) {
        box.innerHTML = '<div class="suggest__empty">No products match “' + esc(q) + '”.<br><a class="linkish" href="products.html">Browse all products</a></div>';
      } else {
        box.innerHTML = items.map(function (p, i) {
          return '<a class="suggest__item' + (i === cursor ? ' is-active' : '') + '" href="product.html?p=' + p.slug + '">' +
            '<img src="' + p.img + '" alt=""><span><span class="suggest__nm">' + esc(p.name) + '</span>' +
            '<span class="suggest__ta ta">' + esc(p.ta) + '</span></span>' +
            '<span class="suggest__pr">' + money(p.price) + '</span></a>';
        }).join('') + '<a class="suggest__item" href="products.html?q=' + encodeURIComponent(q) + '" style="justify-content:center;font-weight:600;color:var(--green-700)">See all results for “' + esc(q) + '”</a>';
      }
      box.classList.add('is-open');
    };
    input.addEventListener('input', draw);
    input.addEventListener('focus', function () { if (input.value.trim().length >= 2) draw(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); cursor = clamp(cursor + 1, 0, items.length - 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); cursor = clamp(cursor - 1, -1, items.length - 1); draw(); }
      else if (e.key === 'Enter' && input.value.trim() && cursor > -1 && items[cursor]) { e.preventDefault(); location.href = 'product.html?p=' + items[cursor].slug; }
      else if (e.key === 'Escape') close();
    });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) { close(); Toast.show('Type a category or product name', 'Please enter a search term.', 'warn'); input.focus(); return; }
      location.href = 'products.html?q=' + encodeURIComponent(q);
    });
  }

  /* ----------------------------------------------------------- shell nav --- */
  const NAV = [
    { key: 'home', label: 'Home', ta: 'முகப்பு', href: 'index.html' },
    { key: 'about', label: 'About Us', ta: 'எங்களை பற்றி', href: 'about.html' },
    { key: 'products', label: 'Products', ta: 'பொருட்கள்', href: 'products.html', drop: 'products' },
    { key: 'contact', label: 'Contact Us', ta: 'தொடர்பு கொள்ள', href: 'contact.html' }
  ];

  /* Products navigation mirrors Admin > Categories using parent_slug.
     Show main categories first and expand their live subcategories on click.
     Missing/legacy parents are displayed as roots rather than hidden. */
  function navCategoryTree() {
    var all = Array.isArray(SITE.categories) ? SITE.categories.filter(function (c) {
      return c && c.slug && c.name;
    }) : [];
    var bySlug = new Map();
    all.forEach(function (c) { if (!bySlug.has(String(c.slug))) bySlug.set(String(c.slug), c); });
    var children = new Map();
    var roots = [];
    bySlug.forEach(function (c) {
      var parent = c.parent_slug && String(c.parent_slug);
      if (parent && parent !== String(c.slug) && bySlug.has(parent)) {
        if (!children.has(parent)) children.set(parent, []);
        children.get(parent).push(c);
      } else roots.push(c);
    });
    // Guard against malformed legacy cycles so every category stays reachable.
    if (!roots.length && bySlug.size) roots = Array.from(bySlug.values());
    return { roots: roots, children: children, all: Array.from(bySlug.values()) };
  }

  function navCategoryName(c) {
    return '<span class="so-nav-category-label"><b>' + esc(c.name) + '</b>' +
      (c.ta ? '<span class="ta">' + esc(c.ta) + '</span>' : '') + '</span>';
  }

  function navCategoryNodes(tree, mobile) {
    var rendered = new Set(), serial = 0;
    function node(c, depth) {
      if (rendered.has(String(c.slug))) return '';
      rendered.add(String(c.slug));
      var kids = (tree.children.get(String(c.slug)) || []).filter(function (child) {
        return !rendered.has(String(child.slug));
      });
      var url = 'products.html?cat=' + encodeURIComponent(String(c.slug));
      var cls = mobile ? 'so-drawer__cat' : 'mega__category-link';
      if (!kids.length) {
        return '<a class="' + cls + (mobile && depth ? ' so-drawer__cat--child' : '') +
          '" href="' + url + '">' + navCategoryName(c) + '</a>';
      }
      var id = (mobile ? 'so-mobile-cat-' : 'so-desktop-cat-') + (++serial);
      var toggleCls = mobile ? 'so-drawer__cat-toggle' : 'mega__category-toggle';
      var groupCls = mobile ? 'so-drawer__cat-group' : 'mega__category-group';
      var panelCls = mobile ? 'so-drawer__cat-children' : 'mega__category-children';
      return '<div class="' + groupCls + '" data-nav-cat-node>' +
        '<button type="button" class="' + toggleCls + '" data-nav-cat-toggle aria-expanded="false"' +
        ' aria-controls="' + id + '" aria-label="Show subcategories of ' + esc(c.name) + '">' +
        navCategoryName(c) + '<span class="so-nav-category-chevron" aria-hidden="true">' + ic('chevD') + '</span></button>' +
        '<div class="' + panelCls + '" data-nav-cat-panel id="' + id + '" hidden>' +
        '<a class="' + (mobile ? 'so-drawer__cat so-drawer__cat--child' : 'mega__subcategory-link') +
        ' so-nav-category-view-all" href="' + url + '">View all ' + esc(c.name) + '</a>' +
        kids.map(function (child) { return node(child, depth + 1); }).join('') +
        '</div></div>';
    }
    var markup = tree.roots.map(function (c) { return node(c, 0); }).join('');
    // Orphaned/cyclic legacy records remain accessible without infinite loops.
    tree.all.forEach(function (c) { if (!rendered.has(String(c.slug))) markup += node(c, 0); });
    return markup;
  }

  function megaProducts() {
    var tree = navCategoryTree();
    var links = navCategoryNodes(tree, false);
    return '<div class="mega mega--categories" id="products-category-dropdown" aria-label="Shop by Category">' +
      '<div class="mega__categories-heading"><h5>Shop by Category <span class="ta">வகைகளின் தேர்வு</span></h5>' +
      '<a class="mega__view-all" href="products.html">View All Products ' + ic('arrowR') + '</a></div>' +
      '<div class="mega__categories-list">' +
      (links || '<p class="mega__categories-empty">No categories available</p>') +
      '</div></div>';
  }

  function megaCats() {
    const cols = [SITE.categories.slice(0, 4), SITE.categories.slice(4, 7), SITE.categories.slice(7)];
    return '<div class="mega">' + cols.map(function (col, i) {
      return '<div class="mega__col">' + (i === 0 ? '<h5>Food & Grains</h5>' : i === 1 ? '<h5>Mixes & Flours</h5>' : '<h5>Home & Body</h5>') +
        col.map(function (c) {
          return '<a href="products.html?cat=' + c.slug + '"><b>' + esc(c.name) + '</b><span class="ta">' + esc(c.ta) + '</span></a>';
        }).join('') + '</div>';
    }).join('') + '</div>';
  }

  /* Mobile drawer also presents main categories before nested subcategories. */
  function mobileCategoryLinks() {
    var links = navCategoryNodes(navCategoryTree(), true);
    return '<a class="so-drawer__cat-all" href="products.html"><b>All Products</b><span>அனைத்து பொருட்கள்</span>' + ic('chevR') + '</a>' +
      (links || '<p class="so-drawer__categories-empty">No categories available</p>');
  }

  function headerHTML(active) {
    const sh = SITE.shop;
    const mobileWishlistFilled = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="#ed111c"><path d="M12 21.2l-1.45-1.32C5.4 15.2 2 12.1 2 8.28 2 5.2 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.2 22 8.28c0 3.82-3.4 6.92-8.55 11.6L12 21.2z"/></svg>';
    return '' +
      // V59 — preserve owner-supplied SVG colors and icons in TWO mobile rows.
      // Only the MAROON text tracks roll; the two colored bars stay fixed.
      // Location, enquiry, language and social links reuse their existing actions.
      '<div class="topbar so-ref-utility-bar" aria-label="Store information">' +
      // V61: a single, synchronized maroon marquee. Duplicate the COMPLETE
      // shipping+phone unit exactly once so the wrap is seamless. The second
      // phone link is skipped by keyboard focus and hidden from screen readers.
      '<div class="so-ref-utility-bar__maroon" aria-label="Free Shipping on Orders Above ₹' + sh.freeShipOver + '. Call ' + esc(sh.phone) + '">' +
      '<div class="so-ref-utility-bar__maroon-window"><div class="so-ref-utility-bar__maroon-rail">' +
      '<div class="so-ref-utility-bar__maroon-group">' +
      '<span class="so-ref-utility-bar__maroon-shipping">Free Shipping on Orders Above <span class="so-ref-utility-bar__rupee">₹</span>' + sh.freeShipOver + '</span>' +
      '<a class="so-ref-utility-bar__maroon-phone" data-store-link="phone" href="tel:' + esc(sh.phoneHref) + '" aria-label="Call ' + esc(sh.phone) + '"><img src="assets/img/reference-icons/top-utility-phone-owner.svg" alt=""><span data-store-field="phone">' + esc(sh.phone) + '</span></a>' +
      '</div>' +
      '<div class="so-ref-utility-bar__maroon-group" aria-hidden="true">' +
      '<span class="so-ref-utility-bar__maroon-shipping">Free Shipping on Orders Above <span class="so-ref-utility-bar__rupee">₹</span>' + sh.freeShipOver + '</span>' +
      '<a class="so-ref-utility-bar__maroon-phone" data-store-link="phone" tabindex="-1" href="tel:' + esc(sh.phoneHref) + '"><img src="assets/img/reference-icons/top-utility-phone-owner.svg" alt=""><span data-store-field="phone">' + esc(sh.phone) + '</span></a>' +
      '</div></div></div></div>' +
      '<div class="so-ref-utility-bar__in">' +
      '<a class="so-ref-utility-bar__cell so-ref-utility-bar__location" href="store-locator.html"><img src="assets/img/reference-icons/top-utility-location-owner.svg" alt=""><span>Store Locator</span></a>' +
      '<a class="so-ref-utility-bar__cell so-ref-utility-bar__wholesale" href="bulk-enquiry.html"><img src="assets/img/reference-icons/top-utility-wholesale-owner.svg" alt=""><span>Bulk / Wholesale Enquiry</span></a>' +
      '<nav class="so-v84-desktop-nav" hidden style="display:none" aria-label="Desktop navigation">' +
      '<a href="index.html" class="so-v84-home"><img src="assets/img/desktop-v84/home-filled-v87.svg" alt="">Home</a>' +
      '<a href="products.html" class="so-v85-categories" aria-haspopup="true" aria-expanded="false" aria-controls="so-v85-category-menu"><img src="assets/img/desktop-v84/categories-filled-v87.svg" alt="">All Categories</a>' +
      '<a href="products.html?tag=bestseller" class="so-v84-best"><img src="assets/img/desktop-v84/best-filled-v87.svg" alt="">Best Selling<img class="so-v84-hot" src="assets/img/desktop-v84/hot.svg" alt="Hot"></a>' +
      '<a href="about.html" class="so-v84-organic" aria-label="Shanmuki Organic"><img class="so-v88-organic-text" src="assets/img/desktop-v84/organic-text-v88.svg" alt="Shanmuki Organic"><img class="so-v87-best-badge" src="assets/img/desktop-v84/organic-best-v87.svg" alt="Best"></a>' +
      '<a href="track-order.html" aria-label="Track Order"><img src="assets/img/desktop-v84/track-filled-v87.svg" alt="">Track Order</a></nav>' +
      '<div class="so-ref-utility-bar__language"><button type="button" class="lang-toggle" data-lang-toggle>தமிழ்</button></div>' +
      '<div class="so-ref-utility-bar__social">' +
      '<a href="https://facebook.com" aria-label="Facebook" target="_blank" rel="noopener"><img src="assets/img/reference-icons/top-utility-facebook-owner.svg" alt=""></a>' +
      '<a href="https://instagram.com" aria-label="Instagram" target="_blank" rel="noopener"><img src="assets/img/reference-icons/top-utility-instagram-owner.svg" alt=""></a>' +
      '<a data-store-link="whatsapp" href="https://wa.me/' + sh.phoneHref.replace(/\D/g, '') + '" aria-label="WhatsApp" target="_blank" rel="noopener"><img src="assets/img/reference-icons/top-utility-whatsapp-owner.svg" alt=""></a>' +
      '</div></div></div>' +

      '<header class="masthead"><div class="container masthead__in">' +
      '<a class="brand" href="index.html">' +
      '<img class="brand__logo" src="assets/img/logo.png" alt="Shanmuga Organics"></a>' +
      '<button class="mobile-menu-toggle" type="button" data-mobile-menu aria-controls="so-mobile-nav" aria-expanded="false" aria-label="Open navigation menu">' +
      '<span aria-hidden="true">☰</span><span class="sr-only">Menu</span></button>' +

      // V51 — user supplied icon paths (2-column/1-column reference SVGs and Mobile Menu.svg).
      // Buttons retain original data attributes, so old menu/search/cart events work.
      '<div class="so-mini-header" role="navigation" aria-label="Mobile header">' +
      '<button type="button" class="so-mini-header__menu" data-mobile-menu aria-controls="so-mobile-nav" aria-expanded="false" aria-label="Open navigation menu"><img src="assets/img/reference-icons/header-menu.svg" alt=""></button>' +
      '<a href="index.html" class="so-mini-header__logo" aria-label="Shanmuki Organics home"><img src="assets/img/logo.png" alt="Shanmuki Organics"></a>' +
      '<div class="so-mini-header__actions">' +
      '<a class="so-mini-header__wish" href="wishlist.html" aria-label="Wishlist">' + mobileWishlistFilled + '<span class="sr-only">Wishlist</span><span class="so-mini-header__badge" data-wish-count data-count="0">0</span></a>' +
      '<button type="button" class="so-mini-header__cart" data-open-cart aria-label="Open shopping cart"><img src="assets/img/reference-icons/header-bag.svg" alt=""><span class="sr-only">Cart</span><span class="so-mini-header__badge" data-cart-count data-count="0">0</span></button>' +
      '</div></div>' +
      // Collapsed search uses the owner's original MINI SVG below the mobile header.
      // It opens the existing functional search form, which uses owner BIG bar styling.
      '<div class="so-owner-search-launcher"><button type="button" data-mobile-search-toggle aria-expanded="false" aria-controls="so-mobile-search" aria-label="Expand product search"><img src="assets/img/reference-icons/search-mini-owner.svg" alt=""></button></div>' +

      '<div class="so-mobile-svg-nav" role="navigation" aria-label="Mobile navigation">' +
      '<button type="button" class="so-mobile-svg-nav__hit so-mobile-svg-nav__hit--cart" data-open-cart aria-label="Open cart"><span class="so-mobile-svg-nav__icon-slot"><img src="assets/img/reference-icons/bottom-cart.svg" alt=""><span class="so-mobile-svg-nav__cart-count" data-cart-count data-count="0">0</span></span><span>Cart</span></button>' +
      '<a class="so-mobile-svg-nav__hit so-mobile-svg-nav__hit--shop" href="products.html" aria-label="Shop all products"><img src="assets/img/reference-icons/bottom-shop.svg" alt=""><span>Shop</span></a>' +
      '<button type="button" class="so-mobile-svg-nav__hit so-mobile-svg-nav__hit--menu" data-mobile-menu aria-controls="so-mobile-nav" aria-expanded="false" aria-label="Open navigation menu"><img src="assets/img/reference-icons/bottom-menu.svg" alt=""><span>Menu</span></button>' +
      '<a class="so-mobile-svg-nav__hit so-mobile-svg-nav__hit--account" data-mobile-auth-link href="signin.html" aria-label="Log in"><span class="so-mobile-svg-nav__icon-slot"><img class="so-mobile-svg-nav__login-icon" src="assets/img/reference-icons/bottom-login.svg" alt=""><img class="so-mobile-svg-nav__avatar" data-mobile-avatar alt="" hidden></span><span class="so-mobile-svg-nav__auth-label" data-mobile-auth-label>Log in</span></a>' +
      '<button type="button" class="so-mobile-svg-nav__hit so-mobile-svg-nav__hit--search" data-mobile-search-toggle aria-expanded="false" aria-controls="so-mobile-search" aria-label="Open product search"><img src="assets/img/reference-icons/bottom-search.svg" alt=""><span>Search</span></button>' +
      '</div>' +

      '<nav class="mainnav" id="so-mobile-nav" aria-label="Main navigation">' +
      '<div class="so-drawer__head"><div class="so-drawer__identity"><img src="assets/img/logo.png" alt="Shanmuga Organics"><span class="so-drawer__head-title"><b>Menu</b><span>மெனு</span></span></div>' +
      '<button type="button" class="so-drawer__close" data-mobile-menu-close aria-label="Close menu">' + ic('x') + '</button></div>' +
      '<div class="mainnav__in">' +
      NAV.map(function (n) {
        return '<div class="navitem' + (n.key === active ? ' is-active' : '') + (n.drop ? ' navitem--drop' : '') + '">' +
          '<a class="navlink" href="' + n.href + '"' + (n.key === 'products' ? ' data-mobile-products-link aria-haspopup="true" aria-expanded="false" aria-controls="so-drawer-categories products-category-dropdown"' : '') + '><b>' + n.label + '</b><span>' + n.ta + '</span></a>' +
          (n.key === 'products' ? '<button type="button" class="so-drawer__expand" data-mobile-products-toggle aria-controls="so-drawer-categories" aria-expanded="false" aria-label="Show product categories">' + ic('chevD') + '</button>' +
           '<div class="so-drawer__categories" id="so-drawer-categories" hidden>' + mobileCategoryLinks() + '</div>' : '') +
          (n.drop === 'products' ? megaProducts() : n.drop === 'cats' ? megaCats() : '') + '</div>';
      }).join('') +
      '</div>' +
      '<div class="so-mobile-drawer-extras" aria-label="Additional links">' +
      '<a href="wishlist.html" data-mobile-wishlist>Wishlist</a>' +
      '<a href="store-locator.html">Store Locator</a>' +
      '<button type="button" data-lang-toggle>தமிழ் / English</button>' +
      '</div></nav>' +

      '<form class="searchbar" id="so-mobile-search" role="search" data-search>' +
      '<span class="searchbar__field"><img class="searchbar__owner-icon" src="assets/img/reference-icons/search-large-owner-icon.svg" alt="">' +
      '<input type="search" name="q" placeholder="Type to Search" autocomplete="off" aria-label="Search products"></span>' +
      '<button type="button" class="so-v62-search-collapse" data-mobile-search-toggle aria-expanded="true" aria-controls="so-mobile-search" aria-label="Close search without reloading"><img src="assets/img/reference-icons/search-large-owner-icon.svg" alt=""></button>' +
      '<button type="button" hidden style="display:none" class="so-v88-desktop-collapse" aria-label="Close product search"><img src="assets/img/reference-icons/search-large-owner-icon.svg" alt=""></button>' +
      '<button class="searchbar__btn" type="submit">Search</button>' +
      '<div class="suggest" data-suggest></div></form>' +

      '<button class="so-v84-desktop-search" hidden type="button" aria-label="Open product search" aria-expanded="false" aria-controls="so-mobile-search"><img src="assets/img/desktop-v84/search.svg" alt=""></button>' +
      '<div class="utilities">' +
      '<a class="util" href="store-locator.html"><span class="util__ic">' + ic('pin') + '</span>' +
      '<span class="util__tx"><b>Store Locator</b><span class="ta">அங்காடி உள்ளது</span></span></a>' +
      '<div class="auth-items">' +
      '<a class="util" href="wishlist.html" id="wishlistBtn"><span class="util__ic">' + ic('heart') +
      '<span class="util__badge" data-wish-count data-count="0">0</span></span>' +
      '<span class="util__tx"><b>Wishlist</b><span class="ta">விஷ்லிஸ்ட்</span></span></a>' +
      '<button class="util" data-open-cart id="cartBtn"><span class="util__ic">' + ic('cart') +
      '<span class="util__badge" data-cart-count data-count="0">0</span></span>' +
      '<span class="util__tx"><b>My Cart</b><span class="ta">என் வண்டி</span></span></button>' +
      '<a class="util" href="account.html" id="userAccountBtn">' +
        '<span class="util__ic">' +
          ic('user') +
          '<span class="util__avatar" data-user-avatar hidden><img alt="" data-user-avatar-img></span>' +
        '</span>' +
      '<span class="util__tx"><b data-user-name>My Account</b><span class="ta">என் கணக்கு</span></span></a>' +
      '<a class="util" href="signin.html" id="signInBtn"><span class="util__ic">' + ic('user') + '</span>' +
      '<span class="util__tx"><b>Sign In</b><span class="ta">உள்நுழை</span></span></a>' +
      '</div>' +
      '</div></div></header>';
  }

  function footerHTML() {
    const sh = SITE.shop;
    const col = function (title, links) {
      return '<div><h5>' + title + '</h5><ul class="footer__list">' + links.map(function (l) {
        return '<li><a href="' + l[1] + '">' + esc(l[0]) + '</a></li>';
      }).join('') + '</ul></div>';
    };
    return '' +
      '<footer class="footer"><div class="container footer__in">' +
      '<div class="footer__brand">' +
      '<a href="index.html" aria-label="Home"><img class="brand__logo" src="assets/img/logo.png" alt="' + esc(sh.name) + '"></a>' +
      '<p class="small muted mt-8" style="max-width:230px">Traditional, chemical-free food and body care from Erode — pressed, ground and packed the way it has always been done.</p>' +
      '<div class="footer__social">' +
      '<a href="https://facebook.com" aria-label="Facebook" target="_blank" rel="noopener">' + ic('fb') + '</a>' +
      '<a href="https://instagram.com" aria-label="Instagram" target="_blank" rel="noopener">' + ic('ig') + '</a>' +
      '<a href="https://youtube.com" aria-label="YouTube" target="_blank" rel="noopener">' + ic('yt') + '</a>' +
      '<a data-store-link="whatsapp" href="https://wa.me/' + sh.phoneHref.replace(/\D/g, '') + '" aria-label="WhatsApp" target="_blank" rel="noopener">' + ic('wa') + '</a>' +
      '</div></div>' +

      col('Shop', [['All Products', 'products.html'], ['Oils', 'products.html?cat=cold-pressed-oils'],
        ['Rice & Millets', 'products.html?cat=traditional-rice'], ['Flours', 'products.html?cat=flour-varieties'],
        ['Health Mix', 'products.html?cat=health-mix'], ['Bath & Body Care', 'products.html?cat=bath-body-care'],
        ['Pickles & Powders', 'products.html?cat=pickles-powders']]) +

      col('Customer Service', [['My Account', 'account.html'], ['Track Order', 'track-order.html'],
        ['Shipping & Delivery', 'shipping.html'], ['Returns & Refunds', 'returns.html'],
        ['FAQs', 'faqs.html'], ['Bulk Enquiry', 'bulk-enquiry.html']]) +

      col('Information', [['About Us & Our Story', 'about.html'],
        ['Terms & Conditions', 'terms.html'],
        ['Privacy Policy', 'privacy.html'], ['Store Locator', 'store-locator.html']]) +

      '<div><h5>Contact Us</h5><ul class="footer__contact">' +
      '<li>' + ic('pin') + '<span><b data-store-field="name">' + esc(sh.name) + '</b><br><span data-store-field="addr1">' + esc(sh.addr1) + '</span><br><span data-store-field="addr2">' + esc(sh.addr2) + '</span></span></li>' +
      '<li>' + ic('phone') + '<a data-store-link="phone" href="tel:' + esc(sh.phoneHref) + '" data-store-field="phone">' + esc(sh.phone) + '</a></li>' +
      '<li>' + ic('mail') + '<a data-store-link="email" data-store-field="email" href="mailto:' + esc(sh.email) + '">' + esc(sh.email) + '</a></li>' +
      '<li>' + ic('clock') + '<span>' + sh.hours + '</span></li>' +
      '</ul></div>' +

      '<div class="paycard"><h6>Secure Payments</h6><p>100% Secure Payments</p>' +
      '<div class="paycard__row">' +
      ['visa', 'mastercard', 'rupay', 'upi'].map(function (n) {
        return '<img src="assets/img/pay/' + n + '.svg" alt="' + n + '">';
      }).join('') + '</div>' +
      '<div class="paycard__ship"><span class="ic">' + ic('truck') + '</span>' +
      '<span><b>We Deliver All Over India</b><span>Fast &amp; Safe Delivery</span></span></div>' +
      '<p class="small muted mt-8">FSSAI Lic. ' + sh.fssai + '</p></div>' +

      '</div>' +
      '<div class="footbar"><div class="container footbar__in">' +
      '<span>© 2025 <b>' + esc(sh.name) + '</b>. All Rights Reserved.</span>' +
      '<span>Crafted with <span class="heart">♥</span> for Healthy Living</span>' +
      '</div></div></footer>';
  }

  /* ----------------------------------------------------------- language --- */
  function applyLang() {
    const lang = read(K.lang, 'en'); /* default = English */
    const isTa = lang === 'ta';
    document.documentElement.classList.toggle('lang-ta', isTa);
    document.documentElement.classList.toggle('lang-en', !isTa);
    /* Button label = the OTHER language (what clicking will switch to) */
    $$('[data-lang-toggle]').forEach(function (b) {
      b.textContent = isTa ? 'English' : 'தமிழ்';
    });
  }

  /* ------------------------------------------------------- form helpers --- */
  function validate(form) {
    let ok = true;
    $$('[data-req]', form).forEach(function (el) {
      const field = el.closest('.field') || el.parentElement;
      const v = (el.value || '').trim();
      let bad = !v;
      const type = el.getAttribute('data-req');
      if (!bad && type === 'email') bad = !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v);
      if (!bad && type === 'phone') bad = !/^(\+?91[\-\s]?)?[6-9]\d{9}$/.test(v.replace(/[\s\-]/g, ''));
      if (!bad && type === 'pin') bad = !/^\d{6}$/.test(v);
      if (!bad && el.type === 'checkbox') bad = !el.checked;
      field.classList.toggle('is-bad', bad);
      if (bad && ok) { el.focus(); }
      if (bad) ok = false;
    });
    return ok;
  }

  /* -------------------------------------------------------- delegation --- */
  function wireGlobal() {
    document.addEventListener('click', function (e) {
      const step = e.target.closest('[data-card-step]');
      if (step) {
        e.preventDefault();
        const cardEl = step.closest('.so-market-card');
        if (!cardEl) return;
        const qtyValue = cardEl.querySelector('[data-card-qty-value]');
        const cartButton = cardEl.querySelector('[data-add]');
        if (!qtyValue || !cartButton) return;
        const change = Number(step.getAttribute('data-card-step')) || 0;
        const next = Math.max(1, Math.min(99, Number(qtyValue.textContent) + change));
        qtyValue.textContent = String(next);
        cartButton.setAttribute('data-qty', String(next));
        return;
      }
      const add = e.target.closest('[data-add]');
      if (add) {
        const slug = add.getAttribute('data-add');
        Cart.add(slug, add.getAttribute('data-size') || null, parseInt(add.getAttribute('data-qty') || '1', 10));
        return;
      }
      const w = e.target.closest('[data-wish]');
      if (w) { e.preventDefault(); Wish.toggle(w.getAttribute('data-wish')); return; }
      const q = e.target.closest('[data-quick]');
      if (q) { e.preventDefault(); Modal.quick(q.getAttribute('data-quick')); return; }
      if (e.target.closest('[data-open-cart]')) { e.preventDefault(); if (window.matchMedia('(max-width:700px)').matches && e.target.closest('.so-mobile-svg-nav__hit--cart')) { if (document.body.dataset.page !== 'cart') location.href = 'cart.html'; } else Drawer.open(); return; }
      const lt = e.target.closest('[data-lang-toggle]');
      if (lt) {
        const current = read(K.lang, 'en');
        const next = current === 'ta' ? 'en' : 'ta';
        write(K.lang, next);
        applyLang();
        Toast.show(
          next === 'ta' ? 'தமிழ் மட்டும்' : 'English Only',
          next === 'ta' ? 'Showing Tamil only' : 'Showing English only',
          'ok'
        );
        return;
      }
      const acc = e.target.closest('[data-acc-q]');
      if (acc) {
        const item = acc.closest('.acc__item');
        const open = item.classList.contains('is-open');
        if (!acc.hasAttribute('data-acc-multi')) {
          $$('.acc__item', item.parentElement).forEach(function (i) { i.classList.remove('is-open'); });
        }
        item.classList.toggle('is-open', !open);
        return;
      }
      const tab = e.target.closest('[data-tab]');
      if (tab) {
        const wrap = tab.closest('.tabs');
        $$('[data-tab]', wrap).forEach(function (b) { b.classList.toggle('is-on', b === tab); });
        $$('.tabs__panel', wrap).forEach(function (p) {
          p.classList.toggle('is-on', p.getAttribute('data-panel') === tab.getAttribute('data-tab'));
        });
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { Drawer.close(); Modal.close(); }
    });

    /* newsletter — every page has one in the footer area or a section */
    document.addEventListener('submit', function (e) {
      const f = e.target.closest('[data-newsletter]');
      if (!f) return;
      e.preventDefault();
      const input = $('input', f), v = (input.value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) {
        Toast.show('Check that email', 'That address does not look right.', 'err');
        input.focus();
        return;
      }
      const list = read(K.news, []);
      if (list.indexOf(v) > -1) { Toast.show('Already subscribed', v, 'warn'); }
      else { list.push(v); write(K.news, list); Toast.show('You are on the list', 'Offers and recipes will reach ' + v, 'ok'); }
      f.reset();
    });
  }

  /* ------------------------------------------------------- hero slider --- */
  function heroSlider() {
    var root = document.getElementById('heroSlider');
    if (!root) return;

    // Real banner state lives in Supabase, not in this browser's localStorage.
    // Hide bundled fallback slides until the source of truth has been read;
    // a paused banner must never flash in the live carousel.
    root.style.visibility = 'hidden';
    var templates = [].slice.call(root.querySelectorAll('.hero__slide')).map(function (node) {
      return node.cloneNode(true);
    });
    var promoGrid = document.querySelector('.container.promos');
    var promoSection = promoGrid && promoGrid.closest('section');
    if (promoSection) promoSection.style.visibility = 'hidden';
    // The Sidebar placement is retained in Supabase for backward compatibility.
    // Visually it is now the full-width carousel below Featured Products.
    var sidebarZone = document.getElementById('adminBannerSidebar');
    var belowTrack = sidebarZone && sidebarZone.querySelector('[data-below-track]');
    var belowDots = sidebarZone && sidebarZone.querySelector('[data-below-dots]');
    var belowPrevious = sidebarZone && sidebarZone.querySelector('[data-below-prev]');
    var belowNext = sidebarZone && sidebarZone.querySelector('[data-below-next]');
    var belowIndex = 0;
    var belowCount = 0;
    var belowTimer = null;
    var belowSignature = null;
    var belowHover = false;
    var belowDelay = 5500;

    function stopBelowAutoplay() { if (belowTimer !== null) { clearInterval(belowTimer); belowTimer = null; } }
    function startBelowAutoplay() {
      stopBelowAutoplay();
      if (belowCount > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        belowTimer = setInterval(function () {
          if (!document.hidden) moveBelow(1);
        }, belowDelay);
      }
    }
    function moveBelow(delta, absolute) {
      if (!belowCount || !belowTrack) return;
      belowIndex = ((absolute ? delta : belowIndex + delta) % belowCount + belowCount) % belowCount;
      belowTrack.style.transform = 'translateX(-' + belowIndex * 100 + '%)';
      if (belowDots) Array.prototype.forEach.call(belowDots.children, function (dot, index) {
        dot.classList.toggle('is-active', index === belowIndex);
        dot.setAttribute('aria-current', index === belowIndex ? 'true' : 'false');
      });
    }
    function bannerDisplayView(banner, device) {
      var settings = banner && banner.image_settings;
      var raw = settings && typeof settings === 'object' && settings[device] || {};
      function bound(v, fallback, min, max) {
        var n = typeof v === 'number' ? v : NaN;
        return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
      }
      return { fit: 'cover',
        zoom: bound(raw.zoom, 1, banner.position === 'hero' && device === 'desktop' ? .1 : 1, 2),
        x: bound(raw.x, 0, -50, 50), y: bound(raw.y, 0, -50, 50) };
    }
    function bannerImageStyle(b) {
      var d = bannerDisplayView(b, 'desktop'), m = bannerDisplayView(b, 'mobile');
      return '--banner-zoom-desktop:' + d.zoom + ';--banner-y-desktop:' + d.y + '%;' +
        '--banner-pan-x-desktop:' + (d.x * (b.position === 'hero' ? Math.abs(d.zoom - 1) : d.zoom - 1)) + '%;' +
        '--banner-pan-y-desktop:' + (b.position === 'hero' ? d.y : 0) + '%;' +
        '--banner-zoom-mobile:' + m.zoom + ';--banner-y-mobile:' + m.y + '%;' +
        '--banner-pan-x-mobile:' + (m.x * (m.zoom - 1)) + '%;';
    }
    function bindBannerImage(img, b) {
      window.ShBannerGeometry.bind(img, b.position, bannerDisplayView(b, 'desktop'), bannerDisplayView(b, 'mobile'));
    }
    function renderBelowFeatured(banners) {
      if (!sidebarZone || !belowTrack || !belowDots) return;
      var signature = banners.map(function (b) {
        return [b.slug, b.title, b.link, b.image, b.order, JSON.stringify(b.image_settings || {})].join('~');
      }).join('|');
      if (signature === belowSignature) return; // preserve selected slide on live refresh
      belowSignature = signature;
      stopBelowAutoplay();
      belowIndex = 0;
      belowCount = banners.length;
      sidebarZone.hidden = !belowCount;
      // A deleted or moved image must not linger from a previous refresh.
      if (!belowCount) { belowTrack.replaceChildren(); belowDots.replaceChildren(); return; }
      belowTrack.innerHTML = banners.map(function (b, index) {
        return '<a class="below-featured-slider__slide" href="' + esc(bannerHref(b.link)) +
          '" aria-label="' + esc(b.title || 'View collection') + '">' +
          '<img src="' + esc(b.image) + '" alt="' + esc(b.title || '') +
          '" style="' + bannerImageStyle(b) + '" loading="eager"></a>';
      }).join('');
      Array.prototype.forEach.call(belowTrack.querySelectorAll('img'), function (img, index) { bindBannerImage(img, banners[index]); });
      belowDots.innerHTML = banners.map(function (b, index) {
        return '<button type="button" class="below-featured-slider__dot' + (index === 0 ? ' is-active' : '') +
          '" data-below-dot="' + index + '" aria-label="Show banner ' + (index + 1) +
          ': ' + esc(b.title || 'Collection') + '" aria-current="' + (index === 0 ? 'true' : 'false') + '"></button>';
      }).join('');
      belowTrack.style.transform = 'translateX(0%)';
      if (belowPrevious) belowPrevious.hidden = belowCount < 2;
      if (belowNext) belowNext.hidden = belowCount < 2;
      belowDots.hidden = belowCount < 2;
      startBelowAutoplay();
    }
    if (sidebarZone) {
      if (belowPrevious) belowPrevious.addEventListener('click', function () { moveBelow(-1); startBelowAutoplay(); });
      if (belowNext) belowNext.addEventListener('click', function () { moveBelow(1); startBelowAutoplay(); });
      if (belowDots) belowDots.addEventListener('click', function (event) {
        var dot = event.target.closest('[data-below-dot]');
        if (dot) { moveBelow(Number(dot.getAttribute('data-below-dot')), true); startBelowAutoplay(); }
      });
      sidebarZone.addEventListener('mouseenter', function () { belowHover = true; });
      sidebarZone.addEventListener('mouseleave', function () { belowHover = false; });
      sidebarZone.addEventListener('focusin', function () { belowHover = true; });
      sidebarZone.addEventListener('focusout', function (event) {
        if (!event.relatedTarget || !sidebarZone.contains(event.relatedTarget)) belowHover = false;
      });
      var belowTouchX = null;
      sidebarZone.addEventListener('touchstart', function (event) {
        belowTouchX = event.touches[0].clientX;
      }, { passive: true });
      sidebarZone.addEventListener('touchend', function (event) {
        if (belowTouchX === null) return;
        var distance = event.changedTouches[0].clientX - belowTouchX;
        belowTouchX = null;
        if (Math.abs(distance) > 45) { moveBelow(distance < 0 ? 1 : -1); startBelowAutoplay(); }
      }, { passive: true });
    }

    function bannerHref(value) {
      var link = String(value || 'products.html');
      return /^(?:[a-z0-9_-]+\.html(?:\?[a-z0-9_=&%-]+)?|https:\/\/[^\s"'<>]+)$/i.test(link) ? link : 'products.html';
    }

    var heroSignature = null;
    var desktopHeroMedia = window.matchMedia('(min-width:701px)');
    function renderBanners(rows) {
      var active = rows.filter(function (b) { return b && b.active === true; });
      active.sort(function (a, b) { return Number(a.order || 0) - Number(b.order || 0); });
      var hero = active.filter(function (b) { return b.position === 'hero'; });
      var track = root.querySelector('.hero__track');
      var dotsWrap = root.querySelector('[data-hero-dots]');
      var signature = JSON.stringify(hero.map(function(b){return [b.slug,b.title,b.link,b.image,b.order,b.image_settings];}));
      var rebuildHero = signature !== heroSignature;
      if (track && dotsWrap && rebuildHero) {
        heroSignature = signature;
        track.innerHTML = '';
        hero.forEach(function (b, index) {
          var templateNo = /^b0?[1-5]$/i.test(b.slug) ? Number(b.slug.slice(1)) - 1 : -1;
          var slide = templateNo >= 0 && templates[templateNo] ? templates[templateNo].cloneNode(true) : null;
          if (!slide) {
            slide = document.createElement('div');
            slide.innerHTML = '<img class="hero__bg" loading="lazy" alt="">' +
              '<div class="hero__overlay"></div><div class="container hero__in"><div class="hero__copy">' +
              '<span class="hero__badge">🌿 Shanmuki Organics</span><h2 class="hero__title"></h2>' +
              '<div class="hero__cta"><a class="btn btn--primary btn--lg" href="products.html">Shop Now</a></div>' +
              '</div></div>';
          }
          slide.className = 'hero__slide' + (index === 0 ? ' is-active' : '');
          slide.setAttribute('data-slide', String(index));
          var bg = slide.querySelector('.hero__bg');
          if (bg) {
            bg.src = b.image; bg.alt = b.title || ''; bg.loading = index === 0 ? 'eager' : 'lazy';
            bg.setAttribute('style', bannerImageStyle(b));
            bindBannerImage(bg, b);
            // Keep the SVG mask fixed while Admin's image zoom and offsets
            // operate on the photo inside. Desktop layout is unchanged.
            if (!bg.parentElement.classList.contains('hero__artwork')) {
              var artwork = document.createElement('div');
              artwork.className = 'hero__artwork';
              bg.parentNode.insertBefore(artwork, bg);
              artwork.appendChild(bg);
            }
            // V91: independently saved PNG masks, never raw uploaded SVG markup.
            var artworkNode = bg.parentElement;
            ['desktop','mobile'].forEach(function(device){
              var view=b.image_settings && b.image_settings[device];
              var shape=view && view.shape;
              if(typeof shape==='string' && shape.length<=1600 && /^https:\/\/[^\s"'()\\<>]+\.png$/i.test(shape)) {
                artworkNode.style.setProperty('--so-v91-shape-'+device, 'url("'+shape+'")');
                artworkNode.classList.add('so-v91-shape-'+device);
              }
            });
          }
          var title = slide.querySelector('.hero__title');
          if (title) {
            // Keep original Tamil subheading and original hero styling.
            var label = [].slice.call(title.childNodes).find(function (n) { return n.nodeType === 3; });
            if (label) label.nodeValue = String(b.title || '');
            else title.insertBefore(document.createTextNode(String(b.title || '')), title.firstChild);
          }
          var cta = slide.querySelector('.hero__cta a');
          if (cta) cta.href = bannerHref(b.link);
          track.appendChild(slide);
        });
        dotsWrap.innerHTML = hero.map(function (_b, index) {
          return '<button class="hero__dot' + (index === 0 ? ' is-active' : '') +
            '" aria-label="Slide ' + (index + 1) + '" data-dot="' + index + '"></button>';
        }).join('');
        // A refresh may reduce five active banners to just one. The old track
        // transform (e.g. translateX(-400%)) would otherwise leave an empty hero.
        track.style.transform = 'translateX(0%)';
        var slideControls = root.querySelectorAll('[data-hero-prev], [data-hero-next]');
        Array.prototype.forEach.call(slideControls, function (control) {
          control.style.display = hero.length > 1 ? '' : 'none';
        });
        dotsWrap.style.display = hero.length ? '' : 'none';
        root.classList.toggle('v124-single-hero', hero.length === 1);
      }
      root.style.display = hero.length ? '' : 'none';
      root.style.visibility = 'visible';

      if (promoGrid) {
        var promos = active.filter(function (b) { return b.position === 'promo'; });
        promoGrid.classList.add('v94-live-promos');
        promoGrid.style.setProperty('--promo-columns', String(Math.max(1, Math.min(3, promos.length))));
        promoGrid.innerHTML = promos.map(function (b, index) {
          var colors = ['promo--dark', 'promo--cream', 'promo--light'];
          return '<a class="promo admin-banner-promo ' + colors[index % colors.length] +
            '" href="' + esc(bannerHref(b.link)) + '">' +
            '<img class="admin-banner-promo__image" src="' + esc(b.image) + '" alt="' + esc(b.title) + '" style="' + bannerImageStyle(b) + '" loading="lazy">' +
            '<span class="admin-banner-promo__shade"></span><span class="admin-banner-promo__title">' + esc(b.title) + '</span></a>';
        }).join('');
        Array.prototype.forEach.call(promoGrid.querySelectorAll('.admin-banner-promo__image'), function (img, index) { bindBannerImage(img, promos[index]); });
        if (promoSection) { promoSection.style.display = promos.length ? '' : 'none'; promoSection.style.visibility = 'visible'; }
      }
      renderBelowFeatured(active.filter(function (b) { return b.position === 'sidebar'; }));
      // If all hero slides were paused, stop the timer and remove stale visuals.
      if (rebuildHero) {
        cur = 0; total = hero.length;
        if (hero.length > 1) startAuto();
        else { stopAuto(); if (bar) bar.style.width = '0%'; }
      } else if (hero.length > 1 && timer === null) { startAuto(); }
    }

    function fetchLiveBanners() {
      return ensureSupabase().then(function () {
        if (!window.SupabaseClient) throw new Error('Supabase client unavailable');
        return window.SupabaseClient.from('banners')
          .select('slug,title,link,image,position,"order",active,image_settings').eq('active', true)
          .order('order', { ascending: true }).then(function (result) {
            if (!result.error || !/image_settings/i.test(result.error.message || '')) return result;
            // Existing banners stay visible even if the new SQL has not yet run.
            return window.SupabaseClient.from('banners')
              .select('slug,title,link,image,position,"order",active').eq('active', true)
              .order('order', { ascending: true });
          });
      }).then(function (result) {
        if (result.error) throw result.error;
        renderBanners(result.data || []);
      }).catch(function (error) {
        // Fail closed: do NOT show hard-coded banners that may be paused.
        console.warn('[banners] Could not load public banner state:', error && error.message);
        root.style.display = 'none';
        root.style.visibility = 'visible';
        heroSignature = null;
        stopAuto();
        if (promoSection) { promoSection.style.display = 'none'; promoSection.style.visibility = 'visible'; }
        if (sidebarZone) { sidebarZone.hidden = true; stopBelowAutoplay(); belowSignature = null; }
      });
    }

    var slides = root.querySelectorAll('.hero__slide');
    var dots   = root.querySelectorAll('.hero__dot');
    var bar    = root.querySelector('[data-hero-bar]');
    var total  = slides.length;
    var cur    = 0;
    var AUTO   = 5500;        // ms per slide
    var timer  = null;
    var paused = false;

    function go(idx) {
      /* Live re-query: safe even if the DOM was rebuilt after init */
      slides = root.querySelectorAll('.hero__slide');
      dots = root.querySelectorAll('.hero__dot');
      var track = root.querySelector('.hero__track');
      total = slides.length;
      if (!total) return;
      if (idx < 0) idx = total - 1;
      if (idx >= total) idx = 0;
      if (slides[cur]) slides[cur].classList.remove('is-active');
      if (dots[cur]) dots[cur].classList.remove('is-active');
      cur = idx;
      slides[cur].classList.add('is-active');
      if (dots[cur]) dots[cur].classList.add('is-active');
      dots.forEach(function(dot,i){dot.setAttribute('aria-current', i === cur ? 'true' : 'false');});
      /* Bootstrap-style horizontal slide: translate the flex track */
      if (track) track.style.transform = 'translateX(' + (-cur * 100) + '%)';
      restartBar();
    }

    function next() { go(cur + 1); }
    function prev() { go(cur - 1); }

    // progress bar
    function restartBar() {
      if (!bar) return;
      bar.style.transition = 'none';
      bar.style.width = '0%';
      // force reflow
      void bar.offsetWidth;
      bar.style.transition = 'width ' + AUTO + 'ms linear';
      bar.style.width = '100%';
    }

    // auto-play
    function startAuto() {
      stopAuto();
      if (total < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      timer = setInterval(function () {
        if (desktopHeroMedia.matches ? !document.hidden : !paused) next();
      }, AUTO);
      restartBar();
    }
    function stopAuto() { clearInterval(timer); timer = null; }

    /* Start the timer FIRST so the slideshow always runs, then attach
       the interactive controls — any error there can't stop playback. */
    // The live Supabase fetch decides which slides are active before auto-play.
    fetchLiveBanners();
    // Recheck while the home page is open; no reload required after an admin save.
    setInterval(function () { if (!document.hidden) fetchLiveBanners(); }, 60000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) fetchLiveBanners();
    });
    window.addEventListener('pageshow', function (event) {
      if (event.persisted) fetchLiveBanners();
    });

    try {
      // pause on hover
      root.addEventListener('mouseenter', function () { if (!desktopHeroMedia.matches) { paused = true; if (bar) bar.style.animationPlayState = 'paused'; } });
      root.addEventListener('mouseleave', function () { paused = false; if (!desktopHeroMedia.matches) startAuto(); });
      desktopHeroMedia.addEventListener('change', function () { paused=false; if(total>1) startAuto(); });

      // arrows
      var prevBtn = root.querySelector('[data-hero-prev]');
      var nextBtn = root.querySelector('[data-hero-next]');
      if (prevBtn) prevBtn.addEventListener('click', function () { prev(); if (total > 1) startAuto(); });
      if (nextBtn) nextBtn.addEventListener('click', function () { next(); if (total > 1) startAuto(); });

      // dots
      root.addEventListener('click', function (event) {
        var d = event.target && event.target.closest('[data-dot]');
        if (!d || !root.contains(d)) return;
        go(parseInt(d.getAttribute('data-dot'), 10));
        startAuto();
      });

      // keyboard
      document.addEventListener('keydown', function (e) {
        var rect = root.getBoundingClientRect();
        if (rect.top > window.innerHeight || rect.bottom < 0) return;
        if (e.key === 'ArrowLeft')  { prev(); startAuto(); }
        if (e.key === 'ArrowRight') { next(); startAuto(); }
      });

      // touch swipe
      var tx = 0;
      root.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
      root.addEventListener('touchend', function (e) {
        var dx = e.changedTouches[0].clientX - tx;
        if (Math.abs(dx) > 50) { dx < 0 ? next() : prev(); startAuto(); }
      }, { passive: true });
    } catch (e) {
      console.error('[hero] control wiring failed (slideshow continues):', e);
    }
  }

  /* ----------------------------------------------------------- bootstrap --- */

  /* V111: mobile-only sidebar, portalled outside the header stacking context. */
  function createMobileSidebarV111(header, onClose, onSearch) {
    var media = window.matchMedia('(max-width:700px)');
    var style = document.getElementById('so-v111-sidebar-css');
    if (!style) { style = document.createElement('link'); style.id='so-v111-sidebar-css'; style.rel='stylesheet'; style.media='(max-width:700px)'; style.href='assets/css/mobile-sidebar-v111.css?v=129-sidebar-sticky-profile-131'; document.head.appendChild(style); }
    var root=document.createElement('div'); root.className='so-v111-sidebar'; root.hidden=true;
    function icon(name,cls){ return '<img class="so-v111-icon '+(cls||'')+'" src="assets/img/sidebar-v111/'+name+'.svg" alt="">'; }
    function chevron(){return '<span class="so-v111-chevron" aria-hidden="true"></span>';}
    function link(name,label,href){return '<a class="so-v111-menu-row" href="'+href+'"><span class="so-v111-menu-icon">'+icon(name)+'</span><span>'+label+'</span>'+chevron()+'</a>';}
    root.innerHTML='<div class="so-v111-shade" data-v111-close></div><aside class="so-v111-panel" role="dialog" aria-modal="true" aria-label="Mobile navigation" tabindex="-1">'+
      '<div class="so-v111-fixed-header"><div class="so-v111-brand"><a href="index.html"><img src="assets/img/logo.png" alt="Shanmuki Organics"></a><button class="so-v111-close" type="button" data-v111-close aria-label="Close menu">'+icon('close')+'</button></div>'+
      '<div class="so-v111-tabs" role="tablist"><button type="button" role="tab" data-v111-tab="categories" aria-controls="so-v111-categories">'+icon('categories')+'<span>All Categories</span></button><button type="button" role="tab" data-v111-tab="menu" aria-controls="so-v111-menu"><span class="so-v111-menu-glyph" aria-hidden="true"></span><span>Menu</span></button></div>'+
      '<div class="so-v111-find-wrap" hidden><label class="so-v111-find">'+icon('search')+'<input type="search" data-v111-find placeholder="Find a Category...." aria-label="Find a category" autocomplete="off"></label></div></div>'+
      '<div class="so-v111-scroll">'+
      '<div class="so-v111-content so-v111-categories" id="so-v111-categories" role="tabpanel" hidden>'+
        '<a class="so-v111-banner so-v111-best" href="products.html?tag=bestseller">'+icon('best')+'<span>Best Selling</span>'+icon('hot','so-v111-hot')+chevron()+'</a>'+
        '<a class="so-v111-banner so-v111-organic" href="about.html"><img class="so-v111-organic-art" src="assets/img/sidebar-v111/organic-reference.png" alt="Shanmuki Organic — Best">'+chevron()+'</a>'+
        '<button class="so-v111-section-head" type="button" data-v111-cat-toggle aria-expanded="true"><span>Product Categories</span><span data-v111-count>0 Categories</span></button><div class="so-v111-cat-list" data-v111-cat-list></div></div>'+
      '<div class="so-v111-content so-v111-menu" id="so-v111-menu" role="tabpanel">'+
        '<a class="so-v111-account" href="signin.html" data-v111-account><span class="so-v111-account-icon">'+icon('login','so-v111-account-generic')+'<img class="so-v111-account-photo" data-v111-account-avatar alt="" hidden></span><span class="so-v111-account-text"><strong data-v111-account-name>My Account</strong><small data-v111-account-sub>Login / Register</small></span>'+chevron()+'</a>'+
        '<div class="so-v111-group"><p>Shopping &amp; Orders</p><button type="button" class="so-v111-menu-row" data-v111-search><span class="so-v111-menu-icon">'+icon('search')+'</span><span>Search</span>'+chevron()+'</button>'+link('track','Track Order','track-order.html')+'</div>'+
        '<div class="so-v111-group"><p>Help &amp; Information</p>'+link('about','About Us','about.html')+link('contact','Contact Us','contact.html')+'</div></div>'+
      '<footer class="so-v111-footer"><div><span>Language</span><div class="so-v111-language"><button type="button" data-v111-lang="en">English</button><button type="button" data-v111-lang="ta">தமிழ்</button></div></div><p>Traditional · Natural · Organic</p></footer></div></aside>';
    document.body.appendChild(root);
    var panel=root.querySelector('.so-v111-panel'), list=root.querySelector('[data-v111-cat-list]'), catToggle=root.querySelector('[data-v111-cat-toggle]'), find=root.querySelector('[data-v111-find]');
    var expanded=new Set();
    function tab(name){root.querySelectorAll('[data-v111-tab]').forEach(function(b){var active=b.dataset.v111Tab===name;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;});['categories','menu'].forEach(function(t){root.querySelector('#so-v111-'+t).hidden=t!==name;});root.querySelector('.so-v111-find-wrap').hidden=name!=='categories';root.querySelector('.so-v111-scroll').scrollTop=0;}
    function isTamil(){return document.documentElement.classList.contains('lang-ta');}
    function langPills(){root.querySelectorAll('[data-v111-lang]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.v111Lang===(isTamil()?'ta':'en')));});}
    function render(){
      var tree=navCategoryTree(),seen=new Set(),serial=0,q=find.value.trim().toLocaleLowerCase(),count=0;
      function item(c,depth,ancestorMatch){
        var key=String(c.slug);if(seen.has(key))return '';seen.add(key);
        var kids=(tree.children.get(key)||[]).filter(function(k){return !seen.has(String(k.slug));});
        var label=isTamil()&&c.ta?c.ta:c.name;
        var ownMatch=!q||ancestorMatch||[c.name,c.ta,c.slug].some(function(v){return String(v||'').toLocaleLowerCase().includes(q);});
        var children=kids.map(function(k){return item(k,depth+1,ownMatch);}).join('');
        if(!ownMatch&&!children)return '';
        if(!depth)count++;
        var url='products.html?cat='+encodeURIComponent(key);
        // Admin sanitizes uploaded SVGs and saves them as PNG data URLs. Keep the same safe allowlist.
        var img=typeof c.icon==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(c.icon)?'<img src="'+esc(c.icon)+'" alt="">':'';
        var name=(!depth||img?'<span class="so-v111-cat-icon'+(img?'':' so-v111-cat-icon--empty')+'">'+img+'</span>':'')+'<span class="so-v111-cat-label">'+esc(label)+'</span>';
        if(!kids.length)return '<a class="so-v111-category" href="'+url+'">'+name+chevron()+'</a>';
        var id='so-v111-child-'+(++serial),open=!!q||expanded.has(key);
        return '<div class="so-v111-category-node"><button class="so-v111-category" type="button" data-v111-expand data-category-key="'+esc(key)+'" aria-expanded="'+open+'" aria-controls="'+id+'">'+name+chevron()+'</button><div class="so-v111-children" id="'+id+'"'+(open?'':' hidden')+'><a class="so-v111-category so-v111-view-all" href="'+url+'"><span class="so-v111-cat-label">'+(isTamil()?'அனைத்தும் பார்க்க':'View all')+' '+esc(label)+'</span>'+chevron()+'</a>'+children+'</div></div>';
      }
      var html=tree.roots.map(function(c){return item(c,0,false);}).join('');tree.all.forEach(function(c){if(!seen.has(String(c.slug)))html+=item(c,0,false);});
      list.innerHTML=html||'<p class="so-v111-empty">'+(q?'No matching categories':'No categories available')+'</p>';
      root.querySelector('[data-v111-count]').textContent=count+' '+(count===1?'Category':'Categories');
    }
    root.addEventListener('click',function(e){
      var t=e.target.closest('[data-v111-tab]');if(t){tab(t.dataset.v111Tab);if(t.dataset.v111Tab==='categories')render();return;}
      if(e.target.closest('[data-v111-close]')){onClose();return;}
      if(e.target.closest('[data-v111-search]')){onSearch();return;}
      if(e.target.closest('[data-v111-cat-toggle]')){list.hidden=!list.hidden;catToggle.setAttribute('aria-expanded',String(!list.hidden));return;}
      var toggle=e.target.closest('[data-v111-expand]');if(toggle){var child=document.getElementById(toggle.getAttribute('aria-controls'));if(child){child.hidden=!child.hidden;toggle.setAttribute('aria-expanded',String(!child.hidden));if(child.hidden)expanded.delete(toggle.dataset.categoryKey);else expanded.add(toggle.dataset.categoryKey);}return;}
      var lang=e.target.closest('[data-v111-lang]');if(lang){var next=lang.dataset.v111Lang;if(next!==read(K.lang,'en')){write(K.lang,next);applyLang();Toast.show(next==='ta'?'தமிழ் மட்டும்':'English Only',next==='ta'?'Showing Tamil only':'Showing English only','ok');}langPills();render();return;}
      if(e.target.closest('a[href]'))onClose();
    });
    root.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){var t=e.target.closest('[data-v111-tab]');if(t){e.preventDefault();var next=t.dataset.v111Tab==='menu'?'categories':'menu';tab(next);root.querySelector('[data-v111-tab="'+next+'"]').focus();}}});
    find.addEventListener('input',function(){list.hidden=false;catToggle.setAttribute('aria-expanded','true');render();});
    if(typeof SITE.loadCatalog==='function')SITE.loadCatalog().then(render).catch(function(){});
    return {root:root,panel:panel,media:media,open:function(){find.value='';expanded.clear();list.hidden=false;catToggle.setAttribute('aria-expanded','true');render();langPills();tab('menu');root.hidden=false;panel.focus({preventScroll:true});},close:function(){root.hidden=true;}};
  }

  function wireMobileMenu() {
    const buttons = $$('[data-mobile-menu]');
    const button = buttons[0];
    const header = button && button.closest('.masthead');
    const nav = header && header.querySelector('.mainnav');
    if (!button || !header || !nav) return;
    const closeButton = nav.querySelector('[data-mobile-menu-close]');
    const productLink = nav.querySelector('[data-mobile-products-link]');
    const productToggle = nav.querySelector('[data-mobile-products-toggle]');
    const categoryArea = nav.querySelector('#so-drawer-categories');
    const productItem = productLink && productLink.closest('.navitem');
    const scrim = document.createElement('div');
    scrim.className = 'so-drawer__scrim';
    scrim.setAttribute('aria-hidden', 'true');
    document.body.appendChild(scrim);
    const isMobile = function () { return window.matchMedia('(max-width: 1180px)').matches; };
    let previousFocus = null;
    const v111 = createMobileSidebarV111(header, function(){setOpen(false);}, function(){setOpen(false);setMobileSearch(true,true);});

    function setCategories(open) {
      if (!categoryArea) return;
      categoryArea.hidden = !open;
      const item = productLink && productLink.closest('.navitem');
      if (item) item.classList.toggle('so-drawer__expanded', !!open);
      if (productLink) productLink.setAttribute('aria-expanded', String(!!open));
      if (productToggle) {
        productToggle.setAttribute('aria-expanded', String(!!open));
        productToggle.setAttribute('aria-label', open ? 'Hide product categories' : 'Show product categories');
      }
    }

    function setOpen(open) {
      open = !!open && isMobile();
      if (open) {
        previousFocus = document.activeElement;
        setMobileSearch(false);
      }
      header.classList.toggle('menu-open', open);
      document.body.classList.toggle('so-drawer--locked', open);
      scrim.classList.toggle('is-open', open && !v111.media.matches);
      if (open && v111.media.matches) v111.open(); else v111.close();
      buttons.forEach(function (trigger) {
        trigger.setAttribute('aria-expanded', String(open));
        trigger.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
        const iconText = trigger.querySelector('[aria-hidden]');
        if (iconText && !iconText.classList.contains('so-mini-lines')) iconText.textContent = open ? '✕' : '☰';
        trigger.classList.toggle('is-expanded', open);
      });
      if (isMobile()) {
        nav.setAttribute('aria-hidden', String(!open || v111.media.matches));
        nav.inert = !open || v111.media.matches;
      } else {
        nav.removeAttribute('aria-hidden');
        nav.inert = false;
      }
      if (open && closeButton && !v111.media.matches) closeButton.focus();
      if (!open) {
        setCategories(false);
        if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus({preventScroll:true});
        previousFocus = null;
      }
    }

    // Product row opens the category accordion on touchscreens. The first
    // submenu item (All Products) remains the direct catalogue link.
    function setDesktopCategories(open) {
      if (!productItem || !productLink) return;
      productItem.classList.toggle('is-open', !!open);
      if (!isMobile()) productLink.setAttribute('aria-expanded', String(!!open));
    }
    function toggleCategories(e) {
      if (!categoryArea) return;
      e.preventDefault();
      if (isMobile()) setCategories(categoryArea.hidden);
      else setDesktopCategories(!productItem.classList.contains('is-open'));
    }
    // Nested category accordion (desktop mega + mobile drawer). Delegation
    // keeps working after the public Supabase catalog refresh replaces markup.
    nav.addEventListener('click', function (event) {
      var toggle = event.target.closest('[data-nav-cat-toggle]');
      if (!toggle || !nav.contains(toggle)) return;
      event.preventDefault();
      event.stopPropagation();
      var node = toggle.closest('[data-nav-cat-node]');
      if (!node) return;
      var panel = Array.prototype.find.call(node.children, function (child) {
        return child.hasAttribute('data-nav-cat-panel');
      });
      if (!panel) return;
      var open = panel.hidden;
      // Keep one sibling submenu open at a time; leave other levels intact.
      Array.prototype.forEach.call(node.parentElement.children, function (sibling) {
        if (sibling === node || !sibling.hasAttribute('data-nav-cat-node')) return;
        Array.prototype.forEach.call(sibling.querySelectorAll('[data-nav-cat-panel]'), function (other) { other.hidden = true; });
        Array.prototype.forEach.call(sibling.querySelectorAll('[data-nav-cat-toggle]'), function (button) {
          button.setAttribute('aria-expanded', 'false');
          button.closest('[data-nav-cat-node]').classList.remove('is-expanded');
        });
      });
      panel.hidden = !open;
      node.classList.toggle('is-expanded', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', (open ? 'Hide' : 'Show') + ' subcategories of ' +
        (toggle.querySelector('b') ? toggle.querySelector('b').textContent : 'category'));
    });
    if (productLink) productLink.addEventListener('click', toggleCategories);
    if (productToggle) productToggle.addEventListener('click', toggleCategories);
    document.addEventListener('click', function (event) {
      if (!isMobile() && productItem && !productItem.contains(event.target)) setDesktopCategories(false);
    });
    // Escape closes the desktop dropdown but keeps the main navigation usable.
    document.addEventListener('keydown', function (event) {
      if (!isMobile() && event.key === 'Escape' && productItem && productItem.classList.contains('is-open')) {
        setDesktopCategories(false);
        if (productLink) productLink.focus();
      }
    });
    // SVG Search opens the existing searchbar (same autocomplete and submit).
    const searchToggles = Array.prototype.slice.call(header.querySelectorAll('[data-mobile-search-toggle]'));
    const searchInput = header.querySelector('.searchbar input[type="search"]');
    function setMobileSearch(open, fromBottom) {
      if (open && header.classList.contains('menu-open')) setOpen(false);
      header.classList.toggle('so-mobile-search-open', open);
      header.classList.toggle('so-v71-bottom-search', !!open && !!fromBottom);
      if (!open && searchInput) { searchInput.blur(); const suggestions = header.querySelector('[data-suggest]'); if (suggestions) suggestions.classList.remove('is-open'); }
      searchToggles.forEach(function (trigger) {
        trigger.setAttribute('aria-expanded', String(open));
        trigger.setAttribute('aria-label', open ? 'Close product search' : 'Open product search');
      });
      // V62: no focus-induced scroll jump. Input receives focus only on user tap.
      // The expanded left search icon uses the same toggle and never submits the form.
    }
    searchToggles.forEach(function (trigger) {
      trigger.addEventListener('click', function (event) {
        // V66: open / close without form submission or page navigation.
        event.preventDefault();
        const fromBottom = !!trigger.closest('.so-mobile-svg-nav') && isMobile();
        const alreadyOpen = header.classList.contains('so-mobile-search-open');
        const open = !alreadyOpen || (fromBottom && !header.classList.contains('so-v71-bottom-search'));
        setMobileSearch(open, fromBottom);
      });
    });
    // V124: the common search submit guard handles empty input on both devices.
    const mobileSearchMedia = window.matchMedia('(max-width: 700px)');
    if (mobileSearchMedia.addEventListener) mobileSearchMedia.addEventListener('change', function (event) { if (!event.matches) setMobileSearch(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('so-mobile-search-open')) {
        const searchToggle = header.classList.contains('so-v71-bottom-search') ? header.querySelector('.so-mobile-svg-nav__hit--search') : searchToggles[0];
        setMobileSearch(false);
        if (searchToggle) searchToggle.focus({preventScroll:true});
      }
    });
    if (closeButton) closeButton.addEventListener('click', function () { setOpen(false); });
    scrim.addEventListener('click', function () { setOpen(false); });
    buttons.forEach(function (trigger) {
      trigger.addEventListener('click', function () { setOpen(!header.classList.contains('menu-open')); });
    });
    document.addEventListener('keydown', function (e) {
      if (!header.classList.contains('menu-open')) return;
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'Tab') {
        const focusables = Array.prototype.slice.call((v111.media.matches?v111.panel:nav).querySelectorAll('a[href], button:not([disabled])'))
          .filter(function (element) { return !element.closest('[hidden]') && element.getClientRects().length; });
        if (!focusables.length) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a') && !e.target.closest('[data-mobile-products-link]')) setOpen(false);
    });
    window.addEventListener('resize', function () {
      if (!isMobile() || (header.classList.contains('menu-open') && !v111.media.matches && !v111.root.hidden)) setOpen(false);
      else setDesktopCategories(false);
    });
    if (isMobile()) {
      nav.inert = true;
      nav.setAttribute('aria-hidden', 'true');
    }

    // Refresh the category links when the live Supabase catalog finishes
    // loading; never need admin permissions to display public categories.
    if (typeof SITE.loadCatalog === 'function' && categoryArea) {
      SITE.loadCatalog().then(function () {
        // Refresh BOTH menus from the same authoritative live category list.
        categoryArea.innerHTML = mobileCategoryLinks();
        if (productItem) {
          var dropdown = productItem.querySelector('#products-category-dropdown');
          if (dropdown) dropdown.outerHTML = megaProducts();
        }
      }).catch(function () { /* Keep bundled categories as offline fallback. */ });
    }
  }

  // V85: desktop-only header; reuse the public catalog, not admin data or credentials.
  function setupDesktopV85() {
    const nav = document.querySelector('.so-v84-desktop-nav');
    if (!nav || nav.dataset.v85Bound) return;
    nav.dataset.v85Bound = '1';
    const desktop = window.matchMedia('(min-width:701px)');
    const bar = nav.closest('.topbar');
    const trigger = nav.querySelector('.so-v85-categories');
    const panel = document.createElement('div');
    panel.id = 'so-v85-category-menu'; panel.className = 'so-v85-mega'; panel.hidden = true;
    panel.setAttribute('aria-label', 'Shop by Category');
    bar.appendChild(panel);
    function renderCategories() {
      const tree = navCategoryTree(), seen = new Set();
      const cols = [];
      function entry(c, depth) {
        const slug = String(c.slug);
        if (seen.has(slug)) return '';
        seen.add(slug);
        const kids = tree.children.get(slug) || [];
        const url = 'products.html?cat=' + encodeURIComponent(slug);
        const label = navCategoryName(c);
        if (!kids.length) return '<div class="so-v85-cat-entry"><a href="'+url+'">'+label+'</a></div>';
        return '<div class="so-v85-cat-entry so-v85-cat-parent"><button type="button" class="so-v124-cat-toggle" aria-expanded="false" data-v124-cat-toggle aria-controls="so-v124-cat-'+esc(slug)+'">'+label+'<span aria-hidden="true">'+ic('chevD')+'</span></button>'+
          '<div class="so-v85-cat-children" id="so-v124-cat-'+esc(slug)+'" hidden><a class="so-v124-cat-all" href="'+url+'">View all '+esc(c.name)+'</a>'+kids.map(function(k){return entry(k,depth+1);}).join('')+'</div></div>';

      }
      const groups = tree.roots.concat(tree.all), orderedEntries = [];
      groups.forEach(function(c) {
        if (seen.has(String(c.slug))) return;
        const item = entry(c,0);
        if (item) orderedEntries.push(item);
      });
      // Three main categories in each column, in Admin order; no huge empty columns.
      for(let i=0;i<orderedEntries.length;i+=3) cols.push(orderedEntries.slice(i,i+3));
      panel.innerHTML = '<div class="so-v85-mega-top"><strong>Shop by Category</strong><a href="products.html">View All Products →</a></div>' +
        '<div class="so-v85-mega-grid">' + cols.map(function(col){return '<div class="so-v85-mega-col">'+col.join('')+'</div>';}).join('') + '</div>';
    }
    panel.addEventListener('click',function(e){
      const button=e.target.closest('[data-v124-cat-toggle]');if(!button)return;
      const children=button.nextElementSibling;if(!children)return;
      const open=button.getAttribute('aria-expanded')!=='true';
      button.setAttribute('aria-expanded',String(open));children.hidden=!open;
    });
    let closeTimer;
    function setOpen(open) {
      clearTimeout(closeTimer);
      panel.hidden = !open; trigger.setAttribute('aria-expanded', String(open));
    }
    function scheduleClose(){clearTimeout(closeTimer);closeTimer=setTimeout(function(){if (!panel.contains(document.activeElement) && document.activeElement !== trigger) setOpen(false);},180);}
    trigger.addEventListener('mouseenter',function(){if(desktop.matches)setOpen(true);});
    trigger.addEventListener('mouseleave',scheduleClose);
    trigger.addEventListener('focus',function(){if(desktop.matches)setOpen(true);});
    trigger.addEventListener('blur',scheduleClose);
    trigger.addEventListener('keydown',function(e){if(desktop.matches && e.key==='ArrowDown'){e.preventDefault();setOpen(true);const link=panel.querySelector('a');if(link)link.focus();}});
    panel.addEventListener('mouseenter',function(){clearTimeout(closeTimer);});
    panel.addEventListener('mouseleave',scheduleClose);
    panel.addEventListener('focusout',scheduleClose);
    document.addEventListener('pointerdown',function(e){if(!panel.hidden && !panel.contains(e.target) && !trigger.contains(e.target))setOpen(false);});
    document.addEventListener('keydown',function(e){if(e.key==='Escape' && !panel.hidden){setOpen(false);trigger.focus();setOpen(false);}});
    const page=document.body.dataset.page || '';
    const tag=new URLSearchParams(location.search).get('tag');
    const active=page==='home'?'.so-v84-home':page==='about'?'.so-v84-organic':page==='track'?'a[href="track-order.html"]':page==='products'&&tag==='bestseller'?'.so-v84-best':/^(products|categories|product)$/.test(page)?'.so-v85-categories':null;
    if(active){const link=nav.querySelector(active);if(link){link.classList.add('so-v85-current');link.setAttribute('aria-current','page');}}
    // A separate repeating rail means mobile markup, spacing and animation remain unchanged.
    const win=bar.querySelector('.so-ref-utility-bar__maroon-window');
    const original=win && win.querySelector('.so-ref-utility-bar__maroon-rail');
    let rail;
    function ticker(){
      if(!desktop.matches){setOpen(false);return;}
      if(!original)return;
      if(!rail){rail=document.createElement('div');rail.className='so-v85-ticker';rail.hidden=true;win.appendChild(rail);}
      const source=original.querySelector('.so-ref-utility-bar__maroon-group');
      if(!source)return;
      const group=document.createElement('div');group.className='so-v85-ticker-sequence';
      function copy(){const item=source.cloneNode(true);item.classList.add('so-v85-ticker-item');return item;}
      group.appendChild(copy());rail.replaceChildren(group);
      const width=group.getBoundingClientRect().width;
      if(!width)return;
      const count=Math.max(2,Math.ceil(win.clientWidth/width)+1);
      for(let i=1;i<count;i++){const item=copy();item.setAttribute('aria-hidden','true');item.querySelectorAll('a').forEach(function(a){a.tabIndex=-1;});group.appendChild(item);}
      const repeat=group.cloneNode(true);repeat.setAttribute('aria-hidden','true');repeat.querySelectorAll('a').forEach(function(a){a.tabIndex=-1;});rail.appendChild(repeat);
      rail.style.setProperty('--so-v85-duration',Math.max(1,group.getBoundingClientRect().width/65)+'s');
      win.classList.add('so-v85-ticker-ready');
    }
    function positionBadges(){
      if(!desktop.matches)return;
      const green=bar.querySelector('.so-ref-utility-bar__in');if(!green)return;
      const y=green.getBoundingClientRect().top;
      nav.querySelectorAll('.so-v84-hot,.so-v87-best-badge').forEach(function(img){
        const a=img.closest('a');if(a)img.style.setProperty('--v124-badge-top',(y+10-a.getBoundingClientRect().top-a.clientTop)+'px');
      });
    }
    positionBadges();
    if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(positionBadges);ro.observe(bar);ro.observe(nav);}
    window.addEventListener('resize',positionBadges);
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(positionBadges);
    renderCategories();
    if(desktop.matches){ticker();if(typeof SITE.loadCatalog==='function')SITE.loadCatalog().then(renderCategories).catch(function(){});}
    let resizeTimer;window.addEventListener('resize',function(){clearTimeout(resizeTimer);resizeTimer=setTimeout(ticker,100);});
    desktop.addEventListener('change',function(e){if(e.matches && typeof SITE.loadCatalog==='function')SITE.loadCatalog().then(renderCategories).catch(function(){});ticker();});
    if(document.fonts && document.fonts.ready)document.fonts.ready.then(function(){if(desktop.matches)ticker();});
  }

  function mount(active) {
    /* Each step is isolated so one failing feature (e.g. search, cart,
       auth) can never kill the rest of the page — most importantly the
       hero slider, which must always start its animation timer. */
    const safe = function (label, fn) {
      try { fn(); } catch (e) { console.error('[shell] ' + label + ' failed:', e); }
    };
    safe('header', function () {
      const h = $('[data-shell="header"]');
      if (h) h.innerHTML = headerHTML(active);
    });
    safe('footer', function () {
      const f = $('[data-shell="footer"]');
      if (f) f.innerHTML = footerHTML();
    });
    safe('desktop V85', setupDesktopV85);
    safe('mobile menu', wireMobileMenu);
    safe('search', function () { $$('[data-search]').forEach(wireSearch); });
    safe('desktop search V84', function () {
      const button = document.querySelector('.so-v84-desktop-search');
      const form = document.querySelector('.masthead__in > .searchbar');
      if (!button || !form) return;
      const header = button.closest('.masthead');
      const input = form.querySelector('input');
      function toggle(open, options) {
        options = options || {};
        header.classList.toggle('so-v84-search-open', open);
        button.setAttribute('aria-expanded', String(open));
        if (open) {
          if (input) input.focus({preventScroll:true});
        } else {
          const suggestion = form.querySelector('[data-suggest]');
          if (suggestion) suggestion.classList.remove('is-open');
          if (input) input.blur();
          if (options.returnFocus !== false) button.focus({preventScroll:true});
        }
      }
      button.addEventListener('click', function (event) {
        if (!window.matchMedia('(min-width:701px)').matches) return;
        event.preventDefault();
        event.stopPropagation();
        toggle(!header.classList.contains('so-v84-search-open'));
      });
      const closeDesktop = form.querySelector('.so-v88-desktop-collapse');
      if (closeDesktop) closeDesktop.addEventListener('click', function (event) {
        if (!window.matchMedia('(min-width:701px)').matches) return;
        event.preventDefault();
        event.stopPropagation();
        toggle(false);
      });
      form.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && window.matchMedia('(min-width:701px)').matches) {
          event.preventDefault();
          toggle(false);
        }
      });
      document.addEventListener('pointerdown', function (event) {
        if (!window.matchMedia('(min-width:701px)').matches) return;
        if (!header.classList.contains('so-v84-search-open')) return;
        if (form.contains(event.target) || button.contains(event.target)) return;
        toggle(false, { returnFocus: false });
      });
      document.addEventListener('focusin', function (event) {
        if (!window.matchMedia('(min-width:701px)').matches) return;
        if (!header.classList.contains('so-v84-search-open')) return;
        if (form.contains(event.target) || button.contains(event.target)) return;
        toggle(false, { returnFocus: false });
      });
      document.addEventListener('click', function (event) {
        if (!window.matchMedia('(min-width:701px)').matches) return;
        if (!header.classList.contains('so-v84-search-open')) return;
        if (form.contains(event.target) || button.contains(event.target)) return;
        toggle(false, { returnFocus: false });
      });
      window.addEventListener('resize', function () {
        if (!window.matchMedia('(min-width:701px)').matches && header.classList.contains('so-v84-search-open')) {
          toggle(false, { returnFocus: false });
        }
      });
    });

    safe('lang', applyLang);
    safe('cart', function () { Cart.sync(); });
    safe('wish', function () { Wish.sync(); });
    safe('hero', heroSlider);
    safe('auth', function () { updateAuthUI(); });
  }

  /* Public helper: refresh the avatar in the top header (e.g. after
     the user uploads a new photo on the account page). Broadcasts a
     'so:avatar-changed' event so other tabs (and other JS on this page)
     can react. Safe to call when signed out — it's a no-op. */
  function refreshHeaderAvatar() {
    try { updateAuthUI(); } catch (e) { /* non-fatal */ }
    try { window.dispatchEvent(new CustomEvent('so:avatar-changed')); } catch (e) { /* ignore */ }
    try {
      // Cross-tab sync. sessionStorage fires 'storage' on OTHER tabs.
      sessionStorage.setItem('so_avatar_changed', String(Date.now()));
    } catch (e) { /* ignore */ }
  }

  // Listen for cross-tab avatar updates and re-run updateAuthUI.
  try {
    window.addEventListener('storage', function (e) {
      if (e.key === 'so_avatar_changed') refreshHeaderAvatar();
    });
  } catch (e) { /* ignore */ }

  // Only the mobile drawer's new account card consumes this profile state.
  function syncMobileSidebarAccount(isAuth, name, avatarUrl) {
    if (!window.matchMedia('(max-width:700px)').matches) return;
    const card = document.querySelector('.so-v111-sidebar [data-v111-account]');
    if (!card) return;
    const title = card.querySelector('[data-v111-account-name]');
    const photo = card.querySelector('[data-v111-account-avatar]');
    const generic = card.querySelector('.so-v111-account-generic');
    const sub = card.querySelector('[data-v111-account-sub]');
    if (!title || !photo || !generic || !sub) return;
    title.textContent = isAuth && String(name || '').trim() ? String(name).trim() : 'My Account';
    sub.textContent = isAuth ? 'Open Profile' : 'Login / Register';
    card.href = isAuth ? 'account.html' : 'signin.html';
    const src = isAuth ? String(avatarUrl || '').trim() : '';
    // Do not retain a previous user's photo on sign-out or an image failure.
    if (!src) {
      photo.onload = photo.onerror = null;
      photo.hidden = true; generic.hidden = false; photo.removeAttribute('src');
      return;
    }
    if (photo.getAttribute('src') === src && !photo.hidden) return;
    photo.hidden = true; generic.hidden = false;
    photo.onload = function () { photo.hidden = false; generic.hidden = true; };
    photo.onerror = function () {
      photo.hidden = true; generic.hidden = false; photo.removeAttribute('src');
    };
    photo.setAttribute('src', src);
    if (photo.complete && photo.naturalWidth > 0) photo.onload();
  }

  let authUiRequest = 0;
  async function updateAuthUI() {
    const request = ++authUiRequest;
    const accountBtn = document.getElementById('userAccountBtn');
    const signInBtn = document.getElementById('signInBtn');
    const wishlistBtn = document.getElementById('wishlistBtn');
    const cartBtn = document.getElementById('cartBtn');
    let isAuth = false;
    let userName = '';
    let userId = null;
    let avatarUrl = '';
    let sidebarProfileName = '';
    let sidebarProfileAvatar;
    try {
      await ensureSupabase();
      if (window.Supabase && typeof window.Supabase.isAuthenticated === 'function') {
        isAuth = await window.Supabase.isAuthenticated();
        if (isAuth && typeof window.Supabase.getCurrentUser === 'function') {
          const user = await window.Supabase.getCurrentUser();
          if (user) {
            userId = user.id;
            // Get full name from user metadata (set during sign-up)
            const meta = user.user_metadata || {};
            userName = meta.full_name || meta.name || (user.email ? user.email.split('@')[0] : 'User');
            avatarUrl = meta.avatar_url || meta.picture || meta.photo_url || '';
          }
        }
      }
    } catch (e) {
      isAuth = false;
    }

    if (request !== authUiRequest) return;

    // Only show account-specific cart and hearts once its user ID is resolved.
    Cart.setUser(isAuth && userId ? userId : null);
    Wish.setUser(isAuth && userId ? userId : null);

    if (accountBtn) {
      accountBtn.style.display = isAuth ? 'flex' : 'none';
      // Update the user name in the account button
      const nameEl = accountBtn.querySelector('[data-user-name]');
      if (nameEl && isAuth && userName) {
        nameEl.textContent = userName;
      }
      // Update the avatar (round profile photo in the icon slot).
      const avSlot = accountBtn.querySelector('[data-user-avatar]');
      const avImg  = accountBtn.querySelector('[data-user-avatar-img]');
      const avIcs  = accountBtn.querySelectorAll('.util__ic > svg');
      if (avSlot && avImg) {
        if (isAuth) {
          // Fetch the profile so we can show the user's photo. If the
          // fetch fails or there is no avatar_url, fall back to the
          // generic user icon.
          try {
            if (window.Supabase && typeof window.Supabase.getProfile === 'function' && userId) {
              const { data } = await window.Supabase.getProfile(userId);
              if (data && data.avatar_url) avatarUrl = data.avatar_url;
              if (data) {
                sidebarProfileName = data.full_name || '';
                if (Object.prototype.hasOwnProperty.call(data, 'avatar_url')) sidebarProfileAvatar = data.avatar_url;
              }
            }
          } catch (e) { /* ignore - keep generic icon */ }
          if (avatarUrl) {
            avImg.src = avatarUrl;
            avSlot.hidden = false;
            avIcs.forEach(function (s) { s.style.display = 'none'; });
          } else {
            avSlot.hidden = true;
            avImg.removeAttribute('src');
            avIcs.forEach(function (s) { s.style.display = ''; });
          }
        } else {
          avSlot.hidden = true;
          avImg.removeAttribute('src');
          avIcs.forEach(function (s) { s.style.display = ''; });
        }
      }
    }
    if (request !== authUiRequest) return;
    const mobileAuthLink = document.querySelector('[data-mobile-auth-link]');
    if (mobileAuthLink) {
      mobileAuthLink.href = isAuth ? 'account.html' : 'signin.html';
      mobileAuthLink.setAttribute('aria-label', isAuth ? 'My account' : 'Log in');
      const label = mobileAuthLink.querySelector('[data-mobile-auth-label]');
      if (label) label.textContent = isAuth ? 'Profile' : 'Log in';
      const mobileAvatar = mobileAuthLink.querySelector('[data-mobile-avatar]');
      const mobileGeneric = mobileAuthLink.querySelector('.so-mobile-svg-nav__login-icon');
      const hasAvatar = !!(isAuth && avatarUrl && String(avatarUrl).trim());
      if (mobileAvatar) {
        if (hasAvatar) {
          mobileAvatar.src = avatarUrl;
          mobileAvatar.hidden = false;
          mobileAvatar.onerror = function () {
            mobileAvatar.hidden = true;
            mobileAvatar.removeAttribute('src');
            if (mobileGeneric) mobileGeneric.hidden = false;
          };
        } else {
          mobileAvatar.hidden = true;
          mobileAvatar.removeAttribute('src');
        }
      }
      if (mobileGeneric) mobileGeneric.hidden = hasAvatar;
    }
    syncMobileSidebarAccount(isAuth, sidebarProfileName || userName, sidebarProfileAvatar === undefined ? avatarUrl : sidebarProfileAvatar);
    if (signInBtn) signInBtn.style.display = isAuth ? 'none' : 'flex';
    if (wishlistBtn) wishlistBtn.style.display = isAuth ? 'flex' : 'none';
    const mobileWishlist = document.querySelector('[data-mobile-wishlist]');
    if (mobileWishlist) mobileWishlist.hidden = !isAuth;
    if (cartBtn) cartBtn.style.display = isAuth ? 'flex' : 'none';

    // Re-sync cart and wishlist counts after auth state change
    Cart.sync();
    Wish.sync();
  }

  // Auth can change without navigating (and in another tab). Re-resolve the
  // account so a previous user's hearts disappear immediately after sign-out.
  let wishAuthListener = false;
  function listenForWishAuth() {
    if (wishAuthListener) return;
    wishAuthListener = true;
    ensureSupabase().then(function () {
      const auth = window.SupabaseClient && window.SupabaseClient.auth;
      if (auth && typeof auth.onAuthStateChange === 'function') {
        auth.onAuthStateChange(function (event) {
          if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'INITIAL_SESSION' || event === 'USER_UPDATED') {
            if (event === 'SIGNED_OUT') {
              authUiRequest++;
              syncMobileSidebarAccount(false, '', '');
              Cart.setUser(null); // Clear old user's cart badge immediately.
              Wish.setUser(null);
            }
            // Supabase auth callbacks must not await other auth calls directly.
            setTimeout(updateAuthUI, 0);
          }
        });
      }
    }).catch(function () { Cart.setUser(null); Wish.setUser(null); });
  }

  // localStorage changes in other tabs: re-render only the active user's cart.
  window.addEventListener('storage', function (event) {
    if (cartUserId && (event.key === cartKey() || event.key === null)) Cart.sync();
  });

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  /* V62: mobile-home enhancements. Existing catalog, CMS, auth and product
     handlers are untouched; these controls only modify home rail presentation. */
  function mountMobileV62Styles() {
    if (document.getElementById('so-mobile-v62-styles')) return;
    const css = document.createElement('link');
    css.id = 'so-mobile-v62-styles';
    css.rel = 'stylesheet';
    css.media = '(max-width: 700px)';
    css.href = 'assets/css/mobile-v62.css?v=86';
    document.head.appendChild(css);
  }

  // V75: decorative mobile navigation selection; existing actions remain intact.
  function setupMobileNavV75() {
    const nav = document.querySelector('.so-mobile-svg-nav');
    if (!nav || nav.dataset.v75Bound) return;
    nav.dataset.v75Bound = 'true';
    const hits = Array.from(nav.querySelectorAll('.so-mobile-svg-nav__hit'));
    const mobile = window.matchMedia('(max-width:700px)');
    // V83: animate the shared circle and notch from the current painted position.
    let bubbleX = 10, bubbleTarget = null, bubbleFrame = 0;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function moveBubble(target) {
      if (bubbleTarget === target) return;
      bubbleTarget = target;
      if (bubbleFrame) cancelAnimationFrame(bubbleFrame);
      if (nav.classList.contains('so-v80-initial') || reduceMotion.matches) {
        bubbleX = target;
        nav.style.setProperty('--so-v75-x', target + '%');
        bubbleFrame = 0;
        return;
      }
      const from = bubbleX;
      let start;
      function tick(now) {
        if (start === undefined) start = now;
        const t = Math.min(1, (now - start) / 380);
        const eased = t * t * (3 - 2 * t);
        bubbleX = from + (target - from) * eased;
        nav.style.setProperty('--so-v75-x', bubbleX + '%');
        bubbleFrame = t < 1 ? requestAnimationFrame(tick) : 0;
      }
      bubbleFrame = requestAnimationFrame(tick);
    }
    function select(hit) {
      if (!hit || !mobile.matches) return;
      const i = hits.indexOf(hit);
      if (i < 0) return;
      moveBubble(10 + i * 20);
      hits.forEach(function (item) { item.classList.toggle('so-v75-selected', item === hit); });
      nav.classList.add('so-v75-active');
    }
    const page = document.body.dataset.page || '';
    const route = /^(products|product|categories)$/.test(page) ? 'shop' : /^(account|account-settings|signin|signup)$/.test(page) ? 'account' : page === 'cart' ? 'cart' : 'menu';
    let committed = nav.querySelector('.so-mobile-svg-nav__hit--' + route);
    nav.classList.add('so-v80-initial');
    select(committed);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { nav.classList.remove('so-v80-initial'); });
    });
    nav.addEventListener('pointerover', function (event) {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      const hit = event.target.closest('.so-mobile-svg-nav__hit');
      if (hit) select(hit);
    });
    nav.addEventListener('pointerleave', function () { select(committed); });
    // V82: keep one physical navigation element mounted while storefront documents change.
    let contentFrame = null;
    let pendingAction = null;
    let frameObserver = null;
    const embedded = (() => { try { return !!(window.frameElement && window.frameElement.dataset.soV82Content === '1'); } catch (_) { return false; } })();
    if (embedded) document.documentElement.classList.add('so-v82-embedded');
    const allowed = /^(?:index|products|product|categories|cart|account|account-settings|wishlist|track-order|about|our-story|contact|store-locator|bulk-enquiry|wholesale|recipes|shipping|returns|privacy|terms|faqs)\.html$/;
    function safeStoreUrl(value) {
      try { const u = new URL(value, location.href); return u.origin === location.origin && (allowed.test(u.pathname.split('/').pop()) || u.pathname === '/') ? u : null; } catch (_) { return null; }
    }
    function syncFrame() {
      if (!contentFrame) return;
      let doc, url;
      try { doc = contentFrame.contentDocument; url = new URL(contentFrame.contentWindow.location.href); } catch (_) { return; }
      if (!doc || url.href === 'about:blank') return;
      if (!safeStoreUrl(url.href)) { window.location.assign(url.href); return; }
      const childPage = doc.body && doc.body.dataset.page || '';
      const childRoute = /^(products|product|categories)$/.test(childPage) ? 'shop' : /^(account|account-settings)$/.test(childPage) ? 'account' : childPage === 'cart' ? 'cart' : 'menu';
      committed = nav.querySelector('.so-mobile-svg-nav__hit--' + childRoute) || committed;
      select(committed);
      doc.documentElement.classList.add('so-v82-embedded');
      contentFrame.classList.add('so-v82-ready');
      try { history.replaceState(history.state, '', url.pathname + url.search + url.hash); if (doc.title) document.title = doc.title; } catch (_) {}
      // Route checkout, authentication and other non-storefront links through the top document.
      doc.addEventListener('click', function (e) {
        const link = e.target.closest('a[href]');
        if (!link || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || link.hasAttribute('download') || link.target === '_blank') return;
        const u = new URL(link.href, url.href);
        if (u.origin === location.origin && !safeStoreUrl(u.href)) { e.preventDefault(); window.location.assign(u.href); }
      }, true);
      if (frameObserver) frameObserver.disconnect();
      function mirrorNav() {
        const childNav = doc.querySelector('.so-mobile-svg-nav');
        if (!childNav) return;
        const childAuth = childNav.querySelector('[data-mobile-auth-link]');
        const parentAuth = nav.querySelector('[data-mobile-auth-link]');
        if (childAuth && parentAuth) {
          parentAuth.href = childAuth.href;
          const label = childAuth.querySelector('[data-mobile-auth-label]');
          const target = parentAuth.querySelector('[data-mobile-auth-label]');
          if (label && target && target.textContent !== label.textContent) target.textContent = label.textContent;
          const source = childAuth.querySelector('[data-mobile-avatar]');
          const avatar = parentAuth.querySelector('[data-mobile-avatar]');
          const generic = parentAuth.querySelector('.so-mobile-svg-nav__login-icon');
          if (source && avatar) { if (!source.hidden && source.getAttribute('src')) { if (avatar.src !== source.src) avatar.src = source.src; avatar.hidden = false; if (generic) generic.hidden = true; } else { avatar.hidden = true; if (generic) generic.hidden = false; } }
        }
        const count = childNav.querySelector('[data-cart-count]');
        const parentCount = nav.querySelector('[data-cart-count]');
        if (count && parentCount) { parentCount.textContent = count.textContent; parentCount.dataset.count = count.dataset.count || '0'; }
        if (pendingAction) { const button = childNav.querySelector('.so-mobile-svg-nav__hit--' + pendingAction); if (button) { pendingAction = null; button.click(); } }
      }
      if (typeof MutationObserver === 'function') { frameObserver = new MutationObserver(mirrorNav); frameObserver.observe(doc.body || doc.documentElement, { subtree:true, childList:true, attributes:true, attributeFilter:['src','hidden','href','data-count'] }); }
      mirrorNav();
    }
    function loadContent(url) {
      if (!contentFrame) {
        contentFrame = document.createElement('iframe');
        contentFrame.dataset.soV82Content = '1';
        contentFrame.className = 'so-v82-content';
        contentFrame.title = 'Storefront page content';
        contentFrame.addEventListener('load', syncFrame);
        contentFrame.src = url.href;
        document.body.appendChild(contentFrame);
        document.body.appendChild(nav);
        document.documentElement.classList.add('so-v82-shell');
      } else {
        try { if (contentFrame.contentWindow.location.href === url.href) return; } catch (_) {}
        contentFrame.src = url.href;
      }
    }
    nav.addEventListener('click', function (event) {
      const hit = event.target.closest('.so-mobile-svg-nav__hit');
      if (!hit || !mobile.matches) return;
      committed = hit; select(hit);
      if (embedded || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const action = hit.matches('.so-mobile-svg-nav__hit--menu') ? 'menu' : hit.matches('.so-mobile-svg-nav__hit--search') ? 'search' : '';
      if (action && contentFrame) {
        event.preventDefault(); event.stopImmediatePropagation();
        pendingAction = action;
        try { const target = contentFrame.contentDocument.querySelector('.so-mobile-svg-nav__hit--' + action); if (target) { pendingAction = null; target.click(); } } catch (_) {}
        return;
      }
      const destination = hit.matches('a[href]') ? hit.href : hit.matches('.so-mobile-svg-nav__hit--cart') ? 'cart.html' : '';
      if (!destination) return;
      const url = safeStoreUrl(destination);
      if (!url) return; // preserve native auth/payment navigation
      event.preventDefault(); event.stopImmediatePropagation();
      if (!contentFrame && url.href === location.href) return;
      loadContent(url);
    }, true);
    if (mobile.addEventListener) mobile.addEventListener('change', function (e) { if (!e.matches && contentFrame) window.location.reload(); });
    window.addEventListener('resize', function () { select(committed); });
    window.addEventListener('pageshow', function () { select(committed); });
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(function () {
        select(nav.querySelector('.so-v75-selected') || committed);
      });
      observer.observe(nav);
    }
  }

  function setupMobileCatalogGrid() {
    const grid = document.querySelector('body[data-page="products"] [data-plist]');
    const group = document.querySelector('.so-mobile-grid-switch');
    if (!grid || !group || group.dataset.v69Bound) return;
    group.dataset.v69Bound = 'true';
    const apply = function (columns) {
      grid.classList.toggle('so-grid--one', columns === '1');
      group.querySelectorAll('[data-mobile-grid]').forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.dataset.mobileGrid === columns));
      });
      try { sessionStorage.setItem('so-v69-catalog-columns', columns); } catch (error) {}
    };
    let saved = '2';
    try { if (sessionStorage.getItem('so-v69-catalog-columns') === '1') saved = '1'; } catch (error) {}
    apply(saved);
    group.addEventListener('click', function (event) {
      const button = event.target.closest('[data-mobile-grid]');
      if (button && window.matchMedia('(max-width: 700px)').matches) apply(button.dataset.mobileGrid);
    });
  }

  function setupMobileV62Home() {
    if (!document.body || document.body.getAttribute('data-page') !== 'home') return;
    const catZone = document.querySelector('.catrail-wrap');
    const catSection = catZone && catZone.closest('section');
    if (catSection) {
      catSection.classList.add('so-v62-home-category');
      const oldLink = catSection.querySelector('.tc.mt-14 > a[href="products.html"]');
      if (oldLink) {
        oldLink.classList.add('so-v62-category-cta');
        // The former "View All Products" link becomes an animated category CTA.
        // Keep original label in HTML; the MOBILE stylesheet supplies the animated CTA label.
        // Desktop markup and link copy are unchanged on wide screens.
      }
    }

    const buildHomeSwitch = function (railName, sectionClass) {
      const rail = document.querySelector('[data-rail="' + railName + '"]');
      const section = rail && rail.closest('section');
      if (!rail || !section) return;
      section.classList.add(sectionClass, 'so-v62-home-grid-section');
      if (section.querySelector('[data-v62-home-grid-switch]')) return;
      const group = document.createElement('div');
      group.className = 'so-v62-home-grid-tools';
      group.style.display = 'none'; // hide entirely on desktop; mobile CSS takes over
      group.setAttribute('role','group');
      group.setAttribute('aria-label', railName === 'featured' ? 'Featured product columns' : 'Best-selling product columns');
      group.setAttribute('data-v62-home-grid-switch',railName);
      ['1','2'].forEach(function (columns) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('data-v62-home-columns',columns);
        button.setAttribute('aria-label',columns === '1' ? 'Show one product per row' : 'Show two products per row');
        const name = columns === '1' ? 'catalog-one' : 'catalog-two';
        button.innerHTML = '<img class="so-v62-grid-icon-idle" src="assets/img/reference-icons/' + name + '-idle.svg?v=127" alt="">' +
          '<img class="so-v62-grid-icon-selected" src="assets/img/reference-icons/' + name + '-selected.svg?v=127" alt="">';
        group.appendChild(button);
      });
      const header = section.querySelector('.sec-head');
      if (header) header.appendChild(group);
      else rail.insertAdjacentElement('beforebegin',group);
      const apply = function (n) {
        rail.classList.toggle('so-v62-home-columns-1',n === '1');
        rail.classList.toggle('so-v62-home-columns-2',n !== '1');
        group.querySelectorAll('button').forEach(function (button) {
          button.setAttribute('aria-pressed',String(button.getAttribute('data-v62-home-columns') === n));
        });
        try { sessionStorage.setItem('so-v62-home-' + railName + '-columns',n); } catch (error) {}
      };
      let saved='2';
      try { saved=sessionStorage.getItem('so-v62-home-' + railName + '-columns') === '1' ? '1' : '2'; } catch (error) {}
      apply(saved);
      group.addEventListener('click',function (event) {
        const button=event.target.closest('[data-v62-home-columns]');
        if (button) apply(button.getAttribute('data-v62-home-columns'));
      });
    };
    buildHomeSwitch('featured','so-v62-home-featured');
    buildHomeSwitch('bestseller','so-v62-home-bestseller');

    /* The existing carousel owns autoplay, arrows and transforms. Reuse its
       mouseenter pause handler, then let touch users swipe the same arrows.
       Never replace or duplicate the carousel timer. */
    if (catZone && !catZone.hasAttribute('data-v62-mobile-manual')) {
      let startX=null, startY=null;
      const pause = function () {
        if (window.innerWidth > 700) return;
        catZone.setAttribute('data-v62-mobile-manual','true');
        catZone.dispatchEvent(new Event('mouseenter'));
      };
      catZone.addEventListener('pointerdown',pause,true);
      catZone.addEventListener('focusin',pause,true);
      catZone.addEventListener('mouseleave',function (event) {
        if (catZone.hasAttribute('data-v62-mobile-manual') && window.innerWidth <= 700) event.stopImmediatePropagation();
      },true);
      catZone.addEventListener('touchstart',function (event) {
        if (!event.touches.length) return;
        startX=event.touches[0].clientX; startY=event.touches[0].clientY;
        pause();
      },{passive:true});
      catZone.addEventListener('touchend',function (event) {
        if (startX === null || !event.changedTouches.length) return;
        const dx=event.changedTouches[0].clientX-startX;
        const dy=event.changedTouches[0].clientY-startY;
        startX=null;startY=null;
        if (Math.abs(dx)>34 && Math.abs(dx)>Math.abs(dy)*1.3) {
          const arrow=catZone.querySelector(dx<0 ? '.catnav__btn--right' : '.catnav__btn--left') ||
            (catZone.parentElement && catZone.parentElement.querySelector(dx<0 ? '.catnav__btn--right' : '.catnav__btn--left'));
          if (arrow && !arrow.classList.contains('is-off')) arrow.click();
        }
      },{passive:true});
    }
  }

  window.App = {
    $: $, $$: $$, esc: esc, money: money, clamp: clamp, ic: ic, stars: stars, card: card,
    carousel: carousel, searchIndex: searchIndex, validate: validate, ready: ready,
    Cart: Cart, Wish: Wish, Recent: Recent, Orders: Orders, Toast: Toast, Drawer: Drawer, Modal: Modal,
    keys: K, read: read, write: write,
    init: function (active) {
      ready(function () {
        // Shared public store details load before rendering the footer / cart.
        // If the database is unreachable the storefront renders safe defaults.
        var storeReady = window.StorefrontSettings ? window.StorefrontSettings.ready : Promise.resolve();
        Promise.resolve(storeReady).catch(function () {}).then(function () {
          mountMobileV62Styles();
          mount(active);
          setupMobileV62Home();
          setupMobileCatalogGrid();
          setupMobileNavV75();
          wireGlobal();
          listenForWishAuth();
          $$('[data-carousel]').forEach(carousel);
          if (window.StorefrontSettings) window.StorefrontSettings.sync();
        });
      });
    },
    refreshHeaderAvatar: refreshHeaderAvatar
  };
})();
