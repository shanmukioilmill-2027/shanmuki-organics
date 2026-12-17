/* ==========================================================================
   admin.js — Shanmuga Organics Admin Dashboard
   Fully functional SPA with dashboard, products, orders, customers,
   coupons, banners, reviews, reports, and settings management.
   ========================================================================== */
(function () {
  'use strict';

  var SITE = window.SITE;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return '₹' + Number(n).toLocaleString('en-IN'); };

  /* ---------------------------------------------------------------- storage */
  var AK = {
    orders: 'so_admin_orders_v1',
    customers: 'so_admin_customers_v1',
    coupons: 'so_admin_coupons_v1',
    banners: 'so_admin_banners_v1',
    reviews: 'so_admin_reviews_v1',
    settings: 'so_admin_settings_v1',
    products: 'so_admin_products_v1',
    categories: 'so_admin_categories_v1',
    deletedCategories: 'so_admin_deleted_categories_v1'
  };
  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('⚠️ Storage full! Try using a smaller image or clear data in Settings.', 'error'); return false; } }

  /* --------------------------------------------------------- seed demo data */
  function seedOrders() {
    var existing = read(AK.orders, null);
    /* Force re-seed if orders don't have productItems yet */
    if (existing && existing.length && existing[0].productItems) return existing;
    /* Clear old cache */
    localStorage.removeItem(AK.orders);

    var names = ['Karthik S.', 'Meena R.', 'Suresh Kumar', 'Lavanya V.', 'Arun Prakash', 'Divya M.', 'Rajan K.', 'Priya S.', 'Ganesh R.', 'Nithya L.', 'Senthil P.', 'Uma D.'];
    var emails = ['karthiks', 'meenar', 'sureshkumar', 'lavanyav', 'arunprakash', 'divyam', 'rajank', 'priyas', 'ganeshr', 'nithyal', 'senthilp', 'umad'];
    var statuses = ['Delivered', 'Shipped', 'Processing', 'Delivered', 'Shipped', 'Processing', 'Cancelled', 'Delivered', 'Delivered', 'Shipped', 'Returned', 'Processing'];

    /* Use SITE products if available, else fall back to a built-in list */
    var catalog = (SITE && SITE.products && SITE.products.length)
      ? SITE.products.map(function (p) {
        return { name: p.name, price: p.price || p.mrp || Math.round(300 + Math.random() * 800) };
      })
      : [
        { name: 'Groundnut Oil 1L', price: 320 },
        { name: 'Sesame Oil 500ml', price: 280 },
        { name: 'Coconut Oil 1L', price: 350 },
        { name: 'Cold-pressed Mustard Oil', price: 299 },
        { name: 'Mappillai Samba Rice 1kg', price: 180 },
        { name: 'Health Mix Powder', price: 250 },
        { name: 'Herbal Bath Soap', price: 120 },
        { name: 'Turmeric Powder 100g', price: 95 },
        { name: 'Ragi Flour 1kg', price: 160 },
        { name: 'Mango Pickle 300g', price: 145 }
      ];

    var orders = [];
    for (var i = 0; i < 40; i++) {
      var d = new Date(); d.setDate(d.getDate() - Math.floor(Math.random() * 30));
      var numItems = Math.floor(1 + Math.random() * 4);
      /* Pick unique products for this order */
      var shuffled = catalog.slice().sort(function () { return Math.random() - 0.5; });
      var productItems = shuffled.slice(0, numItems).map(function (p) {
        var qty = Math.floor(1 + Math.random() * 3);
        return { name: p.name, qty: qty, price: p.price, total: p.price * qty };
      });
      var amount = productItems.reduce(function (s, pi) { return s + pi.total; }, 0);
      var ei = i % emails.length;
      orders.push({
        id: '#ORD' + (1250 - i),
        customer: names[i % names.length],
        email: emails[ei] + '@gmail.com',
        date: d.toISOString().slice(0, 10),
        amount: amount,
        status: statuses[i % statuses.length],
        items: numItems,
        productItems: productItems,
        phone: '+91 ' + (6380040000 + i)
      });
    }
    write(AK.orders, orders);
    return orders;
  }

  function seedCustomers() {
    var existing = read(AK.customers, null);
    /* Re-seed if no address field yet */
    if (existing && existing.length && existing[0].address) return existing;
    localStorage.removeItem(AK.customers);
    var custs = [
      {
        id: 'C001', name: 'Karthik Subramanian', email: 'karthik.s@gmail.com', phone: '+91 9876543210', city: 'Erode', orders: 12, total: 14520, joined: '2024-08-15',
        address: { door: '12/3', street: 'Gandhi Nagar 2nd Cross', area: 'Perundurai Road', city: 'Erode', state: 'Tamil Nadu', pin: '638002' }
      },
      {
        id: 'C002', name: 'Meena Rajagopal', email: 'meena.r@gmail.com', phone: '+91 9876543211', city: 'Chennai', orders: 8, total: 9850, joined: '2024-09-20',
        address: { door: '45', street: 'Anna Salai', area: 'Teynampet', city: 'Chennai', state: 'Tamil Nadu', pin: '600018' }
      },
      {
        id: 'C003', name: 'Suresh Kumar', email: 'suresh.k@gmail.com', phone: '+91 9876543212', city: 'Coimbatore', orders: 15, total: 22340, joined: '2024-07-10',
        address: { door: '7B', street: 'Avinashi Road', area: 'Peelamedu', city: 'Coimbatore', state: 'Tamil Nadu', pin: '641004' }
      },
      {
        id: 'C004', name: 'Lavanya Venkatesh', email: 'lavanya.v@gmail.com', phone: '+91 9876543213', city: 'Madurai', orders: 6, total: 5670, joined: '2024-11-05',
        address: { door: '21', street: 'KK Nagar Main Road', area: 'KK Nagar', city: 'Madurai', state: 'Tamil Nadu', pin: '625020' }
      },
      {
        id: 'C005', name: 'Arun Prakash', email: 'arun.p@gmail.com', phone: '+91 9876543214', city: 'Salem', orders: 10, total: 12890, joined: '2024-10-18',
        address: { door: '9/2', street: 'Omalur Road', area: 'Ammapet', city: 'Salem', state: 'Tamil Nadu', pin: '636005' }
      },
      {
        id: 'C006', name: 'Divya Moorthy', email: 'divya.m@gmail.com', phone: '+91 9876543215', city: 'Tirupur', orders: 4, total: 3450, joined: '2025-01-12',
        address: { door: '34', street: 'Kumaran Road', area: 'Palladam Road', city: 'Tirupur', state: 'Tamil Nadu', pin: '641604' }
      },
      {
        id: 'C007', name: 'Rajan Krishnan', email: 'rajan.k@gmail.com', phone: '+91 9876543216', city: 'Thanjavur', orders: 7, total: 8920, joined: '2024-12-01',
        address: { door: '6', street: 'Srinivasa Nagar', area: 'Medical College Road', city: 'Thanjavur', state: 'Tamil Nadu', pin: '613005' }
      },
      {
        id: 'C008', name: 'Priya Shankar', email: 'priya.s@gmail.com', phone: '+91 9876543217', city: 'Trichy', orders: 9, total: 11230, joined: '2024-06-22',
        address: { door: '88', street: 'Bharathi Nagar', area: 'Thillai Nagar', city: 'Trichy', state: 'Tamil Nadu', pin: '620018' }
      },
      {
        id: 'C009', name: 'Ganesh Ramamurthy', email: 'ganesh.r@gmail.com', phone: '+91 9876543218', city: 'Erode', orders: 20, total: 34560, joined: '2024-05-10',
        address: { door: '3/5', street: 'Raja Street', area: 'Chithode', city: 'Erode', state: 'Tamil Nadu', pin: '638101' }
      },
      {
        id: 'C010', name: 'Nithya Lakshmi', email: 'nithya.l@gmail.com', phone: '+91 9876543219', city: 'Bangalore', orders: 3, total: 2890, joined: '2025-02-14',
        address: { door: '201', street: '2nd Main', area: 'Indiranagar', city: 'Bengaluru', state: 'Karnataka', pin: '560038' }
      },
      {
        id: 'C011', name: 'Senthil Pandian', email: 'senthil.p@gmail.com', phone: '+91 9876543220', city: 'Namakkal', orders: 11, total: 16780, joined: '2024-09-08',
        address: { door: '15', street: 'Mohanur Road', area: 'Tholipatti', city: 'Namakkal', state: 'Tamil Nadu', pin: '637001' }
      },
      {
        id: 'C012', name: 'Uma Devi', email: 'uma.d@gmail.com', phone: '+91 9876543221', city: 'Karur', orders: 5, total: 4560, joined: '2025-03-20',
        address: { door: '4/1', street: 'Kovai Road', area: 'Jawahar Nagar', city: 'Karur', state: 'Tamil Nadu', pin: '639002' }
      }
    ];
    write(AK.customers, custs);
    return custs;
  }

  function seedCoupons() {
    var existing = read(AK.coupons, null);
    if (existing) return existing;
    var coupons = [
      { id: 'CP01', code: 'WELCOME10', type: 'percent', value: 10, minOrder: 500, maxDiscount: 200, uses: 145, maxUses: 500, active: true, expiry: '2025-12-31' },
      { id: 'CP02', code: 'FLAT50', type: 'flat', value: 50, minOrder: 300, maxDiscount: 50, uses: 89, maxUses: 200, active: true, expiry: '2025-09-30' },
      { id: 'CP03', code: 'OIL15', type: 'percent', value: 15, minOrder: 800, maxDiscount: 300, uses: 67, maxUses: 150, active: true, expiry: '2025-08-31' },
      { id: 'CP04', code: 'DIWALI20', type: 'percent', value: 20, minOrder: 1000, maxDiscount: 500, uses: 212, maxUses: 300, active: false, expiry: '2024-11-15' },
      { id: 'CP05', code: 'FIRST100', type: 'flat', value: 100, minOrder: 600, maxDiscount: 100, uses: 56, maxUses: 100, active: true, expiry: '2025-06-30' }
    ];
    write(AK.coupons, coupons);
    return coupons;
  }

  function seedBanners() {
    var existing = read(AK.banners, null);
    if (existing) return existing;
    var banners = [
      { id: 'B01', title: 'Cold Pressed Oils', link: 'products.html?cat=cold-pressed-oils', image: 'assets/img/scenes/hero-slide-1.jpg', position: 'hero', active: true, order: 1 },
      { id: 'B02', title: 'Heritage Rice', link: 'products.html?cat=traditional-rice', image: 'assets/img/scenes/hero-slide-2.jpg', position: 'hero', active: true, order: 2 },
      { id: 'B03', title: 'Bath & Body Care', link: 'products.html?cat=bath-body-care', image: 'assets/img/scenes/hero-slide-3.jpg', position: 'hero', active: true, order: 3 },
      { id: 'B04', title: 'Pickles & Powders', link: 'products.html?cat=pickles-powders', image: 'assets/img/scenes/hero-slide-4.jpg', position: 'hero', active: true, order: 4 },
      { id: 'B05', title: 'Health Mix', link: 'products.html?cat=health-mix', image: 'assets/img/scenes/hero-slide-5.jpg', position: 'hero', active: true, order: 5 }
    ];
    write(AK.banners, banners);
    return banners;
  }

  /* ------------------------------------------------------------ data access */
  var data = {
    orders: seedOrders,
    customers: seedCustomers,
    coupons: seedCoupons,
    reviews: function () { return []; }, // Live reviews remain in Supabase, never browser-local demo data.
    banners: seedBanners,
    products: function () {
      var custom = read(AK.products, []);
      var base = SITE ? SITE.products : [];
      // Custom products first (newest on top), then catalog
      // Deduplicate: if a custom product overrides a catalog one (same slug), keep only custom
      var customSlugs = {};
      custom.forEach(function (p) { customSlugs[p.slug] = true; });
      var filtered = base.filter(function (p) { return !customSlugs[p.slug]; });
      // Reverse custom so newest additions appear first
      return custom.slice().reverse().concat(filtered);
    }
  };

  /* ============================================================ NAVIGATION */
  var sidebar = $('#sidebar');
  var overlay = $('#sidebarOverlay');
  var toggle = $('#toggleSidebar');
  var pageTitle = $('#pageTitle');
  var content = $('#pageContent');
  var dateText = $('#dateText');

  /* ========================================================= DATE PICKER */
  function fmtDate(d) {
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function fmtDateISO(d) {
    return d.toISOString().slice(0, 10);
  }

  var datePicker = (function () {
    var rangeStart = null, rangeEnd = null;
    var _ready = false;  /* prevents re-render during init */
    var panel = $('#datePickPanel');
    var btn = $('#dateRange');
    var wrap = $('#datePickWrap');
    var custRow = $('#dateCustomRow');
    var fromIn = $('#dateFrom');
    var toIn = $('#dateTo');

    function setRange(from, to) {
      rangeStart = from; rangeEnd = to;
      if (dateText) dateText.textContent = fmtDate(from) + ' – ' + fmtDate(to);
      /* Update the page currently showing this date range. */
      if (_ready && pageTitle) {
        if (pageTitle.textContent === 'Dashboard') renderDashboard();
        else if (pageTitle.textContent === 'Orders') renderOrders();
        else if (pageTitle.textContent === 'Reports') renderReports();
      }
    }

    function applyPreset(p) {
      var t = new Date(); t.setHours(23, 59, 59, 999);
      var f = new Date(); f.setHours(0, 0, 0, 0);
      if (p === '0') { /* today */ }
      else if (p === 'month') { f = new Date(f.getFullYear(), f.getMonth(), 1); }
      else { f.setDate(f.getDate() - parseInt(p, 10)); }
      setRange(f, t);
      $$('.tr-preset').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-preset') === p);
      });
    }

    /* Init with last 7 days — _ready stays false so no premature re-render */
    applyPreset('7');
    _ready = true;   /* from here, setRange will trigger renderDashboard */

    /* Toggle panel */
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = panel.classList.toggle('is-open');
      btn.classList.toggle('is-open', open);
    });

    /* Preset clicks */
    $$('.tr-preset').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-preset');
        if (p === 'custom') {
          $$('.tr-preset').forEach(function (x) { x.classList.remove('is-active'); });
          b.classList.add('is-active');
          custRow.style.display = 'flex';
          fromIn.value = rangeStart ? fmtDateISO(rangeStart) : '';
          toIn.value = rangeEnd ? fmtDateISO(rangeEnd) : '';
        } else {
          custRow.style.display = 'none';
          applyPreset(p);
          panel.classList.remove('is-open');
          btn.classList.remove('is-open');
        }
      });
    });

    /* Apply custom date */
    var applyBtn = $('#applyCustomDate');
    if (applyBtn) applyBtn.addEventListener('click', function () {
      var f = fromIn.value, t2 = toIn.value;
      if (!f || !t2) { toast('Please select both dates', 'warn'); return; }
      var fd = new Date(f), td = new Date(t2);
      if (fd > td) { toast('Start date must be before end date', 'warn'); return; }
      setRange(fd, td);
      panel.classList.remove('is-open');
      btn.classList.remove('is-open');
    });

    /* Close on outside click */
    document.addEventListener('click', function (e) {
      if (wrap && !wrap.contains(e.target)) {
        panel.classList.remove('is-open');
        btn.classList.remove('is-open');
      }
    });

    return { getRange: function () { return { start: rangeStart, end: rangeEnd }; } };
  })();

  /* ======================================================== NOTIFICATIONS */
  var Notif = (function () {
    var NKEY = 'so_admin_notif_v2'; /* v2: drops old fake demo notifications */
    var panel = $('#notifPanel');
    var notifBtn = $('#notifBtn');
    var wrap = $('#notifWrap');
    var badge = $('#notifBadge');
    var list = $('#notifList');

    function load() {
      try {
        var saved = JSON.parse(localStorage.getItem(NKEY));
        return Array.isArray(saved) ? saved : defaultNotifs();
      } catch (e) { return defaultNotifs(); }
    }
    function save(items) { localStorage.setItem(NKEY, JSON.stringify(items)); }

    function defaultNotifs() {
      /* No fake seed data — the bell only shows REAL orders, pushed live by
         pollNewOrders() when an order actually arrives from Supabase. */
      return [];
    }

    var items = load();

    function timeAgo(ts) {
      var diff = Math.floor((Date.now() - ts) / 1000);
      if (diff < 60) return 'Just now';
      if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
      if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
      return Math.floor(diff / 86400) + 'd ago';
    }

    function icon(type) {
      var icons = {
        order: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2.5h12v19l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9 8h6M9 12h6"/></svg>',
        review: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z"/></svg>',
        stock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>',
        system: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>'
      };
      return icons[type] || icons.system;
    }

    function render() {
      var unread = items.filter(function (n) { return n.unread; }).length;
      if (badge) {
        badge.textContent = unread;
        badge.style.display = unread > 0 ? 'grid' : 'none';
      }
      if (!list) return;
      if (items.length === 0) { list.innerHTML = ''; return; }
      list.innerHTML = items.map(function (n) {
        return '<div class="notif-item' + (n.unread ? ' is-unread' : '') + '" data-notif-id="' + n.id + '">' +
          '<div class="notif-item__icon notif-item__icon--' + n.type + '">' + icon(n.type) + '</div>' +
          '<div class="notif-item__body">' +
          '<div class="notif-item__text">' + n.text + '</div>' +
          '<div class="notif-item__time">' + timeAgo(n.time) + '</div>' +
          '</div></div>';
      }).join('');
    }

    /* Toggle panel */
    if (notifBtn) notifBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      panel.classList.toggle('is-open');
      render();
    });

    /* Close on outside click */
    document.addEventListener('click', function (e) {
      if (wrap && !wrap.contains(e.target)) {
        panel.classList.remove('is-open');
      }
    });

    /* Click notif item → mark as read */
    if (list) list.addEventListener('click', function (e) {
      var item = e.target.closest('.notif-item');
      if (!item) return;
      var id = item.getAttribute('data-notif-id');
      items = items.map(function (n) { return n.id === id ? Object.assign({}, n, { unread: false }) : n; });
      save(items); render();
    });

    /* Mark all read */
    var markAll = $('#markAllRead');
    if (markAll) markAll.addEventListener('click', function () {
      items = items.map(function (n) { return Object.assign({}, n, { unread: false }); });
      save(items); render();
    });

    /* Clear all */
    var clearAll = $('#clearAllNotif');
    if (clearAll) clearAll.addEventListener('click', function () {
      items = []; save(items); render();
    });

    /* View all orders link */
    var viewAll = $('#viewAllOrders');
    if (viewAll) viewAll.addEventListener('click', function () {
      panel.classList.remove('is-open');
      navigate('orders');
      $$('.nav-link[data-page]', sidebar).forEach(function (n) {
        n.classList.toggle('is-active', n.getAttribute('data-page') === 'orders');
      });
    });

    /* Public: push a new notification */
    function push(type, text) {
      var n = { id: 'n' + Date.now(), type: type, text: text, time: Date.now(), unread: true };
      items.unshift(n);
      if (items.length > 20) items = items.slice(0, 20);
      save(items); render();
      /* Flash bell */
      if (notifBtn) { notifBtn.classList.add('notif-ring'); setTimeout(function () { notifBtn.classList.remove('notif-ring'); }, 600); }
    }

    render();
    return { push: push };
  })();

  // Sidebar toggle
  if (toggle) toggle.addEventListener('click', function () {
    sidebar.classList.toggle('is-open');
    overlay.classList.toggle('is-open');
  });
  if (overlay) overlay.addEventListener('click', function () {
    sidebar.classList.remove('is-open');
    overlay.classList.remove('is-open');
  });

  // Nav click
  var navLinks = $$('.nav-link[data-page]', sidebar);
  navLinks.forEach(function (a) {
    a.addEventListener('click', function () {
      navLinks.forEach(function (n) { n.classList.remove('is-active'); });
      a.classList.add('is-active');
      navigate(a.getAttribute('data-page'));
      sidebar.classList.remove('is-open');
      overlay.classList.remove('is-open');
    });
  });

  function navigate(page) {
    if (page !== 'payments' && typeof paymentLoadId === 'number') paymentLoadId++;
    var titles = {
      dashboard: 'Dashboard', products: 'Products', categories: 'Categories',
      orders: 'Orders', payments: 'Payment Gateway', customers: 'Customers', reviews: 'Reviews',
      coupons: 'Coupons', banners: 'Banners', content: 'Homepage Editor', reports: 'Reports', settings: 'Settings',
      'home-featured': 'Featured Products', 'home-bestseller': 'Best Selling This Month'
    };
    pageTitle.textContent = titles[page] || 'Dashboard';
    var renderers = {
      dashboard: renderDashboard, products: renderProducts, categories: renderCategories,
      orders: renderOrders, payments: renderPayments, customers: renderCustomers, reviews: renderReviews,
      coupons: renderCoupons, banners: renderBanners, content: function () {
        if (window.AdminContent) window.AdminContent.render();
        else pageContent.innerHTML = '<p>Homepage editor resources are missing; redeploy plugins/cms/ and reload.</p>';
      }, reports: renderReports, settings: renderSettings,
      'home-featured': function () { renderHomeProductSection('featured'); },
      'home-bestseller': function () { renderHomeProductSection('bestseller'); }
    };
    (renderers[page] || renderDashboard)();
    window.scrollTo(0, 0);
  }

  function demoAdminRequest(action, payload) {
    var client = window.SupabaseClient;
    if (!client) return Promise.reject(new Error('Supabase unavailable'));
    return client.auth.getSession().then(function (result) {
      var token = result.data && result.data.session && result.data.session.access_token;
      if (!token) throw new Error('Sign in as an approved admin.');
      var local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(location.origin);
      var config = local ? window.__soSupabaseConfig : { url: client.supabaseUrl, publicKey: client.supabaseKey };
      if (!config || !config.publicKey || local && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(config.url) ||
          !local && !/^https:\/\/[^/]+\.supabase\.co$/.test(config.url))
        throw new Error(local ? 'Local Supabase is not configured. Start Docker Supabase and the local preview server.' : 'Supabase is not configured.');
      return fetch(config.url + '/functions/v1/demo-payment-kit/' + action, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token,
          apikey: config.publicKey }, body: JSON.stringify(payload || {})
      }).catch(function () {
        if (action === 'admin-image-upload') {
          throw new Error('Upload endpoint could not be reached (network/CORS). Deploy the V22 demo-payment-kit Edge Function in Supabase; GitHub/Netlify deploy alone is not enough. Then reload and try again.');
        }
        throw new Error('Cannot reach the admin backend. Check your connection and browser Network tab; if the DEMO function is not deployed, validate it on staging first.');
      });
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        if (res.status === 404) throw new Error(action === 'admin-image-upload' ?
          'Image upload endpoint is not deployed. Deploy the updated demo-payment-kit Edge Function in Supabase.' :
          'Admin backend not deployed. Validate the DEMO migration and function on staging before enabling admin access.');
        if (!res.ok) {
          var code = typeof body.code === 'string' && /^[A-Z0-9]{3,12}$/.test(body.code) ? ' [' + body.code + ']' : '';
          throw new Error((body.error || 'Admin backend unavailable (HTTP ' + res.status + ').') + code);
        }
        return body;
      });
    });
  }

  /* ============================================================ TOAST */
  function toast(msg, type) {
    var old = $('.toast'); if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'toast' + (type === 'error' ? ' error' : type === 'warn' ? ' warn' : '');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('is-show'); }, 10);
    setTimeout(function () { t.classList.remove('is-show'); setTimeout(function () { t.remove(); }, 300); }, 3000);
  }

  /* ============================================================ MODAL */
  /* Product form safety guard (2026-11-18 v2).
     Some deployments or other page scripts may still have a document-level
     outside-click handler. Capture those clicks at WINDOW before they reach
     document/overlay handlers. Never discard an unfinished product form.
     Explicit Cancel/X buttons and a successful Supabase Save remain available. */
  window.__shanmugaModalGuardVersion = '20261118-v2';
  function blockProductModalBackdropEvent(event) {
    var activeOverlay = document.querySelector('.modal-overlay.is-open');
    if (!activeOverlay || !activeOverlay.querySelector('#pName')) return;
    // Nested product editors are intentionally outside the original .modal.
    // The main-form backdrop guard must not swallow their pointer/click events.
    // Only these owned editors are exempt; all other outside clicks remain blocked.
    if (event.target.closest && event.target.closest(
      '[data-variant-alignment-editor], [data-variant-photo-order-editor]'
    )) return;
    var dialog = activeOverlay.querySelector('.modal');
    if (dialog && !dialog.contains(event.target)) {
      if (event.cancelable) event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
  ['pointerdown', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend'].forEach(function (eventName) {
    window.addEventListener(eventName, blockProductModalBackdropEvent, true);
  });
  window.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    // Let nested photo editors handle Escape and return to the product form.
    if (document.querySelector('[data-variant-alignment-editor], [data-variant-photo-order-editor]')) return;
    var activeOverlay = document.querySelector('.modal-overlay.is-open');
    if (!activeOverlay || !activeOverlay.querySelector('#pName')) return;
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  function openModal(title, bodyHTML, onSave, saveLabel) {
    var old = $('.modal-overlay'); if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.className = 'modal-overlay is-open';
    var btnLabel = saveLabel || 'Save';
    var btnClass = (btnLabel === 'Delete') ? 'btn-sm btn-sm--danger' : 'btn-sm btn-sm--primary';
    wrap.innerHTML =
      '<div class="modal">' +
      '<div class="modal__head"><h3>' + title + '</h3>' +
      '<button class="modal__close" data-close>&times;</button></div>' +
      '<div class="modal__body">' + bodyHTML + '</div>' +
      (onSave ? '<div class="modal__foot">' +
        '<button class="btn-sm" data-close>Cancel</button>' +
        '<button class="' + btnClass + '" data-save>' + btnLabel + '</button>' +
        '</div>' : '') +
      '</div>';
    document.body.appendChild(wrap);
    // The grey/blurred backdrop must be inert. Stop delegated outside-click handlers.
    wrap.addEventListener('click', function (event) {
      if (event.target === wrap) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    });
    wrap.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () { wrap.remove(); });
    });
    // Backdrop clicks must not close the modal or discard product form edits.
    // Only explicit Cancel/X actions or a successful Save may close it.
    if (onSave) {
      wrap.querySelector('[data-save]').addEventListener('click', function () {
        var result = onSave(wrap);
        if (result !== false) wrap.remove();
      });
    }
    return wrap;
  }


  /* ============================================================ DASHBOARD */
  var dashboardRequestId = 0;
  function fetchCustomerCount() {
    return demoAdminRequest('admin-customers').then(function (res) {
        return Array.isArray(res.customers) ? res.customers.length : null;
      })
      .catch(function () { return null; });
  }

  function renderDashboard() {
    /* Only backend-authorized orders and customer counts; never seeded demo revenue. */
    var dashboardLoadId = ++dashboardRequestId;
    content.innerHTML = '<p role="status">Loading dashboard from the admin backend…</p>';
    Promise.all([fetchSupabaseOrders(), fetchCustomerCount()]).then(function (results) {
      if (pageTitle.textContent !== 'Dashboard' || dashboardLoadId !== dashboardRequestId || document.getElementById('adminGate')?.style.display !== 'none') return;
      var result = results[0];
      var customerCount = results[1];
      var banner = '';
      var allOrders;

      if (result && !result.failed) {
        allOrders = result.orders || [];
        if (!allOrders.length) {
          banner =
            '<div style="background:#eef6fb;border:1px solid #bcd9ec;color:#1c5d8c;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13px">' +
             'ℹ️ Connected to Supabase — no real orders were returned. Demo attempts are shown only under Payment Gateway — DEMO.' +
            '</div>';
        }
      } else {
        allOrders = [];
        banner =
          '<div style="background:#fff7e6;border:1px solid #f5c66b;color:#8a6100;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13px">' +
          '⚠️ <b>Admin backend unavailable</b> — no orders are displayed. Reason: ' + escHtml((result && result.message) || 'unknown') +
          '</div>';
      }
      if (customerCount == null) banner += '<p class="small muted">Customer count unavailable (admin customer API did not respond).</p>';
      renderDashboardWithData(allOrders, banner, customerCount);
    });
  }

  function renderDashboardWithData(allOrders, bannerHtml, customerCount) {
    var products = data.products();

    /* ── filter by selected date range ──────────────────── */
    var range = datePicker.getRange();
    var rs = range.start, re = range.end;
    var orders = rs && re
      ? allOrders.filter(function (o) {
        var d = new Date(o.date);
        return d >= rs && d <= re;
      })
      : allOrders;

    /* ── previous period (same span) for % change ────────── */
    var prevOrders = [];
    if (rs && re) {
      var span = re.getTime() - rs.getTime();
      var prevEnd = new Date(rs.getTime() - 1);
      var prevStart = new Date(prevEnd.getTime() - span);
      prevOrders = allOrders.filter(function (o) {
        var d = new Date(o.date);
        return d >= prevStart && d <= prevEnd;
      });
    }

    function pct(curr, prev) {
      if (!prev) return curr > 0 ? '+100%' : '+0.0%';
      var ch = ((curr - prev) / prev * 100).toFixed(1);
      return (ch >= 0 ? '+' : '') + ch + '%';
    }
    function dir(curr, prev) { return curr >= prev ? 'up' : 'down'; }

    var totalSales = orders.reduce(function (s, o) { return s + o.amount; }, 0);
    var prevSales = prevOrders.reduce(function (s, o) { return s + o.amount; }, 0);
    var delivered = orders.filter(function (o) { return o.status === 'Delivered'; }).length;
    var shipped = orders.filter(function (o) { return o.status === 'Shipped'; }).length;
    var processing = orders.filter(function (o) { return o.status === 'Processing'; }).length;
    var cancelled = orders.filter(function (o) { return o.status === 'Cancelled'; }).length;
    var returned = orders.filter(function (o) { return o.status === 'Returned'; }).length;

    content.innerHTML =
      (bannerHtml || '') +
      '<div class="welcome"><h2>Vanakkam! Welcome back, Admin. 🌿</h2>' +
      '<p>Here\'s what\'s happening with your store today.</p></div>' +

      '<div class="stats-grid">' +
      statCard('Recent real orders (max 200)', orders.length, pct(orders.length, prevOrders.length), dir(orders.length, prevOrders.length), 'orders') +
      statCard('Customers (first 200)', customerCount != null ? customerCount : '—', null, 'up', 'customers') +
      statCard('Products (local catalog)', products.length, null, 'up', 'products') +
      statCard('Recent order value (not revenue)', money(totalSales), pct(totalSales, prevSales), dir(totalSales, prevSales), 'sales') +
      '</div>' +

      '<div class="charts-row">' +
      '<div class="card">' +
      '<div class="card__head"><h3>Recent real order value (not verified revenue)</h3><div class="card__head-actions">' +
      '<button class="btn-sm" data-export>📊 Export</button></div></div>' +
      '<div class="card__body"><div class="chart-wrap"><canvas id="salesChart"></canvas></div></div>' +
      '</div>' +
      '<div class="card">' +
      '<div class="card__head"><h3>Top Selling Products</h3></div>' +
      '<div class="card__body" id="topProducts"></div>' +
      '<a class="view-all-link" data-page="products" style="cursor:pointer">View All Products →</a>' +
      '</div>' +
      '</div>' +

      '<div class="bottom-row">' +
      '<div class="card">' +
      '<div class="card__head"><h3>Recent Orders' +
      (rs ? ' <span style="font-size:11px;font-weight:400;color:#92a096">(' + orders.length + ' in range)</span>' : '') +
      '</h3>' +
      '<button class="btn-sm" data-page="orders" style="cursor:pointer">View All Orders</button></div>' +
      '<div class="card__body" style="padding:0;overflow-x:auto">' +
      '<table class="admin-table"><thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead>' +
      '<tbody>' + (orders.length ? orders.slice(0, 6).map(function (o) {
        return '<tr><td><b>' + o.id + '</b></td><td>' + o.customer + '</td><td>' + formatDate(o.date) + '</td><td>' + money(o.amount) + '</td><td><span class="status status--' + o.status.toLowerCase() + '">' + o.status + '</span></td></tr>';
      }).join('') : '<tr><td colspan="5" style="text-align:center;color:#92a096;padding:24px">No orders in this date range</td></tr>') +
      '</tbody></table></div>' +
      '</div>' +
      '<div class="card">' +
      '<div class="card__head"><h3>Orders by Status</h3></div>' +
      '<div class="card__body">' +
      '<div class="donut-wrap">' +
      '<div class="donut-canvas"><canvas id="donutChart"></canvas></div>' +
      '<div class="donut-legend">' +
      donutLegend('Delivered', '#16a34a', delivered) +
      donutLegend('Processing', '#f59e0b', processing) +
      donutLegend('Shipped', '#3b82f6', shipped) +
      donutLegend('Cancelled', '#ef4444', cancelled) +
      donutLegend('Returned', '#8b5cf6', returned) +
      '</div>' +
      '</div>' +
      '</div>' +
      '<a class="view-all-link" data-page="reports" style="cursor:pointer">View Full Report →</a>' +
      '</div>' +
      '</div>';

    /* bind nav links inside content */
    $$('[data-page]', content).forEach(function (a) {
      a.addEventListener('click', function () {
        var pg = a.getAttribute('data-page');
        navLinks.forEach(function (n) { n.classList.remove('is-active'); });
        var target = $$('.nav-link[data-page="' + pg + '"]', sidebar)[0];
        if (target) target.classList.add('is-active');
        navigate(pg);
      });
    });

    var exportBtn = $('[data-export]', content);
    if (exportBtn) exportBtn.addEventListener('click', function () {
      /* Build CSV from currently filtered orders */
      var rows = [['Order ID', 'Customer', 'Date', 'Amount (INR)', 'Status']];
      orders.forEach(function (o) {
        rows.push([o.id, o.customer, o.date, o.amount, o.status]);
      });
      var csv = rows.map(function (r) {
        return r.map(function (cell) {
          var s = String(cell == null ? '' : cell).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
          if (/^[\s\u0000-\u001f]*[=+@\-]/.test(s)) s = "'" + s;
          /* Quote cells that contain commas, quotes, or newlines */
          if (/[",\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
          return s;
        }).join(',');
      }).join('\n');

      /* Add BOM for Excel UTF-8 compatibility */
      var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var fromStr = rs ? rs.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ /g, '-') : 'all';
      var toStr = re ? re.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ /g, '-') : 'all';
      a.href = url;
      a.download = 'shanmugi_report_' + fromStr + '_to_' + toStr + '.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast('Report downloaded — ' + orders.length + ' orders exported ✓');
    });


    renderTopProducts(orders);
    drawSalesChart(orders, rs, re);
    drawDonutChart(delivered, processing, shipped, cancelled, returned);
  }

  function statCard(label, val, trend, dir, type) {
    var icons = {
      orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.5h12v19l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9 8h6M9 12h6"/></svg>',
      customers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8.5" r="3.5"/><path d="M2.8 20a6.4 6.4 0 0112.4 0"/><path d="M16.5 5.4a3.5 3.5 0 010 6.6"/></svg>',
      products: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M12 12V21M3 7.5l9 4.5 9-4.5"/></svg>',
      sales: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>'
    };
    return '<div class="stat-card">' +
      '<div class="stat-card__head"><div class="stat-card__icon stat-card__icon--' + type + '">' + icons[type] + '</div>' +
      '<span class="stat-card__label">' + label + '</span></div>' +
      '<div class="stat-card__val">' + val + '</div>' +
      (trend == null ? '' : '<div class="stat-card__trend ' + dir + '">' +
      (dir === 'up' ? '↑' : '↓') + ' ' + trend +
      '<span class="stat-card__sub"> vs last period</span>' +
      '</div>') + '</div>';
  }

  function donutLegend(label, color, count) {
    return '<div class="donut-legend__item"><span class="donut-legend__dot" style="background:' + color + '"></span>' +
      '<span>' + label + '</span><span class="donut-legend__count">' + count + '</span></div>';
  }

  function renderTopProducts(orders) {
    var container = $('#topProducts');
    if (!container || !SITE) return;

    /* Aggregate REAL sales from the order items in the selected range */
    var totals = {};   // product name → { qty }
    (orders || []).forEach(function (o) {
      (o.productItems || []).forEach(function (pi) {
        var name = pi.name || 'Product';
        if (!totals[name]) totals[name] = { qty: 0 };
        totals[name].qty += Number(pi.qty) || 0;
      });
    });
    var names = Object.keys(totals).sort(function (a, b) {
      return totals[b].qty - totals[a].qty;
    }).slice(0, 5);

    if (!names.length) {
      container.innerHTML = '<p class="small muted" style="padding:14px">No product sales in this period yet. Your best sellers will appear here as orders come in.</p>';
      return;
    }

    var maxQty = totals[names[0]].qty || 1;
    container.innerHTML = names.map(function (name) {
      var t = totals[name];
      var p = SITE.products.filter(function (pp) { return pp.name === name; })[0];
      var img = (p && p.img) || '';
      var unit = (p && p.unit) || '';
      var share = Math.round(t.qty / maxQty * 100);
      return '<div class="top-product">' +
        '<div class="top-product__img">' + (img ? '<img src="' + img + '" alt="' + escHtml(name) + '" onerror="this.style.display=\'none\'">' : '') + '</div>' +
        '<div class="top-product__info"><div class="top-product__name">' + escHtml(name) + '</div>' +
        '<div class="top-product__sub">' + escHtml(unit) + '</div></div>' +
        '<div><div class="top-product__count">' + t.qty.toLocaleString() + ' sold</div>' +
        '<div class="top-product__growth">' + share + '% of top seller</div></div></div>';
    }).join('');
  }

  /* ============================================================ CHARTS */
  function drawSalesChart(filteredOrders, rangeStart, rangeEnd) {
    var canvas = $('#salesChart');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.parentElement.offsetWidth;
    var H = 280;
    canvas.width = W * 2; canvas.height = H * 2;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.scale(2, 2);

    var vals = [], labels = [];

    if (rangeStart && rangeEnd) {
      /* Build day-by-day totals across the range */
      var orders = filteredOrders || [];
      var cur = new Date(rangeStart); cur.setHours(0, 0, 0, 0);
      var end = new Date(rangeEnd); end.setHours(23, 59, 59, 999);
      var maxDays = 60, dayCount = 0;
      while (cur <= end && dayCount < maxDays) {
        var dayStr = cur.toISOString().slice(0, 10);
        labels.push(cur.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
        var dayTotal = orders.reduce(function (s, o) {
          return (o.date && o.date.slice(0, 10) === dayStr) ? s + o.amount : s;
        }, 0);
        /* REAL totals — zero days stay zero (no fake baseline) */
        vals.push(dayTotal);
        cur.setDate(cur.getDate() + 1);
        dayCount++;
      }
      /* Collapse to ≤12 points for wide ranges */
      if (vals.length > 12) {
        var step = Math.ceil(vals.length / 12);
        var nv = [], nl = [];
        for (var k = 0; k < vals.length; k += step) {
          nv.push(vals.slice(k, k + step).reduce(function (a, b) { return a + b; }, 0));
          nl.push(labels[k]);
        }
        vals = nv; labels = nl;
      }
    } else {
      /* Default: last 7 days demo */
      vals = [28400, 35200, 42100, 58700, 67300, 85420, 72800];
      for (var i = 6; i >= 0; i--) {
        var d = new Date(); d.setDate(d.getDate() - i);
        labels.push(d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
      }
    }

    /* A single-day range still draws a line (duplicated point) */
    if (vals.length === 1) { vals.push(vals[0]); labels.push(labels[0]); }
    if (vals.length < 2) {
      ctx.fillStyle = '#92a096'; ctx.font = '13px Inter'; ctx.textAlign = 'center';
      ctx.fillText('No data for this period', W / 2, H / 2);
      return;
    }

    var max = Math.max.apply(null, vals) * 1.2;
    if (max <= 0) max = 1000;   /* all-zero period still renders axes */
    var padL = 65, padR = 20, padT = 20, padB = 40;
    var cW = W - padL - padR, cH = H - padT - padB;

    // Grid
    ctx.strokeStyle = '#f0f2ee'; ctx.lineWidth = 0.5;
    for (var g = 0; g <= 4; g++) {
      var gy = padT + cH * (1 - g / 4);
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(W - padR, gy); ctx.stroke();
      ctx.fillStyle = '#92a096'; ctx.font = '11px Inter'; ctx.textAlign = 'right';
      ctx.fillText(money(Math.round(max * g / 4)), padL - 10, gy + 4);
    }

    // X labels
    ctx.fillStyle = '#92a096'; ctx.font = '11px Inter'; ctx.textAlign = 'center';
    labels.forEach(function (l, i) {
      ctx.fillText(l, padL + cW * i / (labels.length - 1), H - 10);
    });

    // Line
    ctx.beginPath(); ctx.strokeStyle = '#2f8f43'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    var pts = vals.map(function (v, i) {
      return { x: padL + cW * i / (vals.length - 1), y: padT + cH * (1 - v / max) };
    });
    pts.forEach(function (p, i) { i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); });
    ctx.stroke();

    // Gradient fill
    var grad = ctx.createLinearGradient(0, padT, 0, H - padB);
    grad.addColorStop(0, 'rgba(47,143,67,.15)'); grad.addColorStop(1, 'rgba(47,143,67,0)');
    ctx.lineTo(pts[pts.length - 1].x, H - padB); ctx.lineTo(pts[0].x, H - padB);
    ctx.fillStyle = grad; ctx.fill();

    // Dots
    pts.forEach(function (p) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.strokeStyle = '#2f8f43'; ctx.lineWidth = 2.5; ctx.stroke();
    });

    // Tooltip on last point
    var last = pts[pts.length - 1];
    ctx.fillStyle = '#1a3d23'; ctx.font = 'bold 12px Inter';
    var tip = labels[labels.length - 1] + '  ' + money(vals[vals.length - 1]);
    var tw = ctx.measureText(tip).width + 20;
    drawRoundRect(ctx, last.x - tw / 2, last.y - 38, tw, 26, 6);
    ctx.fillStyle = '#1a3d23'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(tip, last.x, last.y - 22);
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawDonutChart(del, proc, ship, canc, ret) {
    var canvas = $('#donutChart');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var S = 160;
    canvas.width = S * 2; canvas.height = S * 2;
    canvas.style.width = S + 'px'; canvas.style.height = S + 'px';
    ctx.scale(2, 2);

    var total = del + proc + ship + canc + ret;
    if (total === 0) return;
    var slices = [
      { val: del, color: '#16a34a' },
      { val: proc, color: '#f59e0b' },
      { val: ship, color: '#3b82f6' },
      { val: canc, color: '#ef4444' },
      { val: ret, color: '#8b5cf6' }
    ];
    var cx = S / 2, cy = S / 2, r = 60, inner = 40;
    var start = -Math.PI / 2;
    slices.forEach(function (s) {
      var angle = (s.val / total) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + angle);
      ctx.fillStyle = s.color; ctx.fill();
      start += angle;
    });
    // Inner circle
    ctx.beginPath(); ctx.arc(cx, cy, inner, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    // Center text
    ctx.fillStyle = '#22302a'; ctx.font = 'bold 18px Inter'; ctx.textAlign = 'center';
    ctx.fillText(total, cx, cy + 2);
    ctx.fillStyle = '#92a096'; ctx.font = '10px Inter';
    ctx.fillText('Total', cx, cy + 14);
  }

  /* One image slot — used by getProductFormHTML and by "+ Add Image" */
  function pImageSlotHTML(v) {
    v = escHtml(v || '');
    return '<div class="p-img-slot">' +
      '<div class="p-img-label" style="font-size:11px;font-weight:600;color:#6f7d72;margin-bottom:4px">Image</div>' +
      '<input type="hidden" class="p-img-value" value="' + v + '">' +
      '<input type="file" class="p-img-file" accept="image/*" style="display:none">' +
      '<div class="p-img-dropzone" style="border:2px dashed #ccd5cc;border-radius:10px;padding:18px 8px;text-align:center;cursor:pointer;transition:border-color .2s,background .2s;' + (v ? 'display:none' : '') + '">' +
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#92a096" stroke-width="1.5" style="margin:0 auto 6px;display:block"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15l5-4 4 3 4-5 5 6"/><circle cx="8.5" cy="9.5" r="1.5"/></svg>' +
      '<div style="font-size:12px;font-weight:600;color:#3f5045">Click / drag &amp; drop</div>' +
      '<div style="font-size:10px;color:#92a096;margin-top:2px">PNG / JPG / WebP up to 5MB<br><b>Best: 1200×1200 px</b> on white</div>' +
      '</div>' +
      '<div class="p-img-preview" style="display:' + (v ? 'block' : 'none') + ';position:relative;border-radius:10px;overflow:hidden;border:1px solid #e2e8e0">' +
      /* white canvas behind the preview — a transparent PNG must never show a page/dark colour */
      '<img class="p-img-thumb" src="' + v + '" style="width:100%;height:110px;object-fit:contain;background:#f2fbed;display:block;transform-origin:center center" alt="Preview">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;background:#f8f9f6">' +
      '<span class="p-img-info" style="flex:1;min-width:0;font-size:10px;color:#6f7d72;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Image loaded</span>' +
      '<span style="display:flex;align-items:center;gap:4px;flex:none">' +
      '<button type="button" class="p-img-white" style="font-size:10.5px;font-weight:600;color:#2f8f43;background:#eef7ea;border:1px solid #cfe6c4;border-radius:6px;cursor:pointer;padding:3px 7px;white-space:nowrap" title="Replace a black background with white">White BG</button>' +
      '<button type="button" class="p-img-remove" style="font-size:11px;font-weight:600;color:#dc3545;background:none;border:none;cursor:pointer;padding:2px 4px" title="Remove image">✕</button>' +
      '</span>' +
      '</div>' +
      '<div class="p-img-sizing" style="padding:7px 8px 9px;background:#fff;border-top:1px solid #e2e8e0">' +
      '<label style="display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:600;color:#176b37">Photo size <span class="p-img-size-value">100%</span></label>' +
      '<input type="range" class="p-img-size" min="55" max="100" step="5" value="100" style="width:100%;accent-color:#176b37" aria-label="Adjust photo size">' +
      '<button type="button" class="p-img-apply-size" style="display:block;width:100%;padding:5px 7px;background:#176b37;color:white;border:0;border-radius:5px;cursor:pointer;font-size:11px;font-weight:600">Apply Size</button>' +
      '<small style="display:block;font-size:9px;color:#6f7d72;margin-top:4px">Press Save Product after applying</small>' +
      '</div></div></div>';
  }

  /* Each size has its own independent image gallery, kept as Storage URLs.
     Legacy global Product Images stay available as a fallback until replaced. */
  function productSizeBlockHTML(s) {
    s = Array.isArray(s) ? s : ['', '', ''];
    return '<div class="size-block" style="padding:12px;margin-bottom:12px;border:1px solid #e0e8db;border-radius:12px;background:#fbfdf8">' +
      '<div class="size-row" style="display:flex;gap:8px;align-items:center;margin-bottom:9px">' +
      '<input class="form-control pSizeUnit" aria-label="Size label" placeholder="e.g. 500 ml" value="' + escHtml(s[0] || '') + '" style="flex:1;min-width:0">' +
      '<input class="form-control pSizePrice" aria-label="Selling price" type="number" min="1" placeholder="Price ₹" value="' + (s[1] || '') + '" style="flex:1;min-width:0">' +
      '<input class="form-control pSizeMrp" aria-label="MRP" type="number" min="1" placeholder="MRP ₹" value="' + (s[2] || '') + '" style="flex:1;min-width:0">' +
      '<button type="button" class="size-row-remove" style="width:34px;flex-shrink:0;background:white;border:1px solid #e2e8e0;border-radius:7px;padding:7px;cursor:pointer;color:#dc3545;font-size:13px;font-weight:700" title="Remove size">✕</button></div>' +
      '<div class="variant-gallery" role="group" aria-label="Variant photo gallery: click the green area to reorder photos" style="padding:9px;background:#f2f9ee;border:1px solid #d9e8d3;border-radius:9px">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:7px;flex-wrap:wrap">' +
      '<span class="variant-gallery-caption" style="font-size:12px;font-weight:700;color:#166734">Images for this size · 0 images</span>' +
      '<div style="display:flex;gap:7px;flex-wrap:wrap"><button type="button" class="variant-gallery-reorder" title="Open large gallery and arrange photo order">↕ Reorder Photos</button>' +
      '<button type="button" class="variant-gallery-add" style="font-size:12px;border:1px solid #176b37;background:#fff;color:#176b37;border-radius:7px;padding:7px 10px;cursor:pointer">+ Add Images</button></div>' +
      '</div><input type="file" class="variant-gallery-file" accept="image/png,image/jpeg,image/webp" multiple hidden>' +
      '<div class="variant-gallery-items" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(142px,1fr));gap:9px;margin-top:9px"></div>' +
      '<p class="variant-gallery-status" role="status" style="margin:6px 0 0;color:#627565;font-size:11px">PNG, JPG or WebP • up to 5 MB per image. First photo is the main photo. Requires the V22 admin image upload backend.</p>' +
      '</div></div>';
  }

  /* ============================================================ PRODUCTS */
  function getProductFormHTML(p) {
    var cats = SITE ? SITE.categories : [];
    var orderedCats = orderedCategoryTree(cats);
    var isEdit = !!p;
    p = p || {};
    /* Image slots — dynamic (like size variants): saved images pre-filled,
       "+ Add Image" appends more, ✕ on a slot removes it */
    var existingImgs = (p.images && p.images.length) ? p.images.filter(Boolean).slice(0, 5) : [];
    if (!existingImgs.length && p.img) existingImgs = [p.img];
    if (!existingImgs.length) existingImgs = [''];
    var imageSlotsHTML = existingImgs.map(function (v) { return pImageSlotHTML(v); }).join('');

    /* Build existing sizes rows for Edit, or one blank row for Add */
    var existingSizes = (p.sizes && p.sizes.length) ? p.sizes : [['', '', '']];
    var sizeRowsHTML =
      '<div style="display:flex;gap:8px;margin-bottom:4px">' +
      '<div style="flex:1;font-size:11px;font-weight:600;color:#6f7d72;text-transform:uppercase">Label</div>' +
      '<div style="flex:1;font-size:11px;font-weight:600;color:#6f7d72;text-transform:uppercase">Price (₹)</div>' +
      '<div style="flex:1;font-size:11px;font-weight:600;color:#6f7d72;text-transform:uppercase">MRP (₹)</div>' +
      '<div style="width:40px"></div>' +
      '</div>' +
      existingSizes.map(productSizeBlockHTML).join('');

    return '<div class="form-group"><label>Product Name *</label><input class="form-control" id="pName" placeholder="e.g. Groundnut Oil" value="' + escHtml(p.name || '') + '"></div>' +
      '<div class="form-group"><label>Tamil Name</label><input class="form-control" id="pTa" placeholder="e.g. கடலை எண்ணெய்" value="' + escHtml(p.ta || '') + '"></div>' +
      '<div class="form-row">' +
      '<div class="form-group"><label>Category *</label><select class="form-control" id="pCat">' +
      '<option value="">Select category</option>' +
      orderedCats.map(function (entry) {
        var c = entry.category;
        return '<option value="' + escHtml(c.slug) + '"' + (p.cat === c.slug ? ' selected' : '') + '>' +
          escHtml(Array(Math.min(entry.depth, 12) + 1).join('— ') + c.name) + '</option>';
      }).join('') +
      '</select></div>' +
      '<div class="form-group"><label>Rating (1-5)</label><input class="form-control" id="pRating" type="number" min="1" max="5" step="0.1" placeholder="4.5" value="' + (p.rating || '') + '"></div>' +
      '</div>' +
      '<div class="form-row">' +
      '<div class="form-group"><label>Badge Label</label><input class="form-control" id="pBadge" placeholder="e.g. Bestseller, New" value="' + escHtml(p.badge || '') + '"></div>' +
      '</div>' +
      /* Size Variants */
      '<div class="form-group">' +
      '<label style="display:flex;align-items:center;justify-content:space-between">' +
      '<span>Size Variants * <span style="font-weight:400;font-size:11px;color:#92a096">(label, price &amp; MRP per size)</span></span>' +
      '<button type="button" id="pAddSize" style="font-size:12px;font-weight:600;color:#2f8f43;background:none;border:1px solid #2f8f43;border-radius:6px;padding:3px 10px;cursor:pointer">+ Add Size</button>' +
      '</label>' +
      '<div id="pSizesContainer" style="margin-top:8px">' + sizeRowsHTML + '</div>' +
      '<div style="font-size:11px;color:#92a096;margin-top:4px">e.g. &nbsp;<b>500g</b> ₹55 / MRP ₹63 &nbsp;|&nbsp; <b>1kg</b> ₹100 / MRP ₹115</div>' +
      '</div>' +
      /* Existing shared photos are retained for older products, but hidden by
         default. Never delete stored images merely because the admin switches
         to per-size galleries. The original IDs remain accessible to JS. */
      '<details class="form-group p-shared-images" style="padding:10px 12px;border:1px solid #e0e8db;border-radius:9px;background:#fbfdf9">' +
      '<summary style="font-size:12px;font-weight:600;color:#46634d;cursor:pointer">Older shared photos (optional) — tap only if needed</summary>' +
      '<p style="color:#6f7d72;font-size:11px;line-height:1.5;margin:9px 0">Old products may use these pictures until you add photos for each pack size. Existing shared photos are kept safely.</p>' +
      '<div style="display:flex;justify-content:flex-end;margin-bottom:8px">' +
      '<button type="button" id="pAddImage" style="font-size:12px;font-weight:600;color:#2f8f43;background:none;border:1px solid #2f8f43;border-radius:6px;padding:3px 10px;cursor:pointer">+ Add shared photo</button>' +
      '</div>' +
      '<div id="pImagesContainer" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px">' + imageSlotsHTML + '</div>' +
      '</details>' +
      '<div class="form-group"><label for="pDesc">Description (English)</label><textarea class="form-control" id="pDesc" maxlength="10000" placeholder="Product description in English...">' + escHtml(p.desc || '') + '</textarea></div>' +
      '<div class="form-group"><label for="pDescTa">தமிழ் விளக்கம் (Tamil Description)</label><textarea class="form-control" id="pDescTa" lang="ta" maxlength="10000" rows="4" placeholder="தயாரிப்பின் விவரத்தைத் தமிழில் எழுதுங்கள்...">' + escHtml(p.desc_ta || '') + '</textarea></div>' +
      /* Key Highlights */
      '<div class="form-group"><label style="display:flex;align-items:center;gap:6px"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#2f8f43" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>Key Highlights <span style="font-weight:400;font-size:11px;color:#92a096">(shown as tick bullets on product page)</span></label>' +
      '<div style="display:flex;flex-direction:column;gap:6px">' +
      '<input class="form-control" id="pH1" maxlength="200" placeholder="e.g. Cold-pressed, no refining" value="' + escHtml((p.highlights && p.highlights[0]) || '') + '">' +
      '<input class="form-control" id="pH2" maxlength="200" placeholder="e.g. Rich in nutrients" value="' + escHtml((p.highlights && p.highlights[1]) || '') + '">' +
      '<input class="form-control" id="pH3" maxlength="200" placeholder="e.g. No additives or preservatives" value="' + escHtml((p.highlights && p.highlights[2]) || '') + '">' +
      '</div></div>' +
      '<div class="form-group"><label>முக்கிய சிறப்பம்சங்கள் (Tamil Key Highlights)</label>' +
      '<div style="display:flex;flex-direction:column;gap:6px">' +
      '<input class="form-control" id="pH1Ta" lang="ta" maxlength="200" placeholder="1. 100% தூய்மையான கடலை எண்ணெய்" value="' + escHtml((p.highlights_ta && p.highlights_ta[0]) || '') + '">' +
      '<input class="form-control" id="pH2Ta" lang="ta" maxlength="200" placeholder="2. இயற்கையான மணமும் சுவையும்" value="' + escHtml((p.highlights_ta && p.highlights_ta[1]) || '') + '">' +
      '<input class="form-control" id="pH3Ta" lang="ta" maxlength="200" placeholder="3. பாரம்பரிய செக்கு முறையில் தயாரிப்பு" value="' + escHtml((p.highlights_ta && p.highlights_ta[2]) || '') + '">' +
      '</div></div>' +
      '<div class="form-group"><div class="switch"><input type="checkbox" id="pStock"' + (p.stock !== false ? ' checked' : '') + '><label class="switch__track" for="pStock"></label><span class="switch__label">In Stock</span></div></div>';
  }

  /* ------------------------------------------------ shared image encoding --
     Every upload path (product / category / banner) ends with the same job:
     turn a canvas into the smallest data URL that still looks sharp.

     The old code hard-coded JPEG 0.7 with a 300x300 cap, so even a big crisp
     upload came out soft on the storefront — the product gallery draws the
     main image 420px tall (about 840px on a retina screen), so a 300px file
     is stretched ~3x. Now the canvas keeps up to 1200px and, instead of
     throwing away resolution, quality is stepped down only until the encoded
     string fits a byte budget. WebP is used when the browser can encode it
     (smaller file, cleaner edges), JPEG otherwise. */
  var IMG_KB = { product: 300, category: 200, banner: 300 };

  /* Some browsers silently return PNG when asked for an unknown codec. */
  function canEncode(type) {
    var probe = document.createElement('canvas');
    probe.width = probe.height = 1;
    return probe.toDataURL(type).indexOf('data:' + type + ';') === 0;
  }

  function encodeImage(canvas, maxKB, preserveAlpha) {
    var plan;
    if (preserveAlpha) {
      /* Never use JPEG as an automatic fallback for transparent uploads. */
      plan = canEncode('image/webp')
        ? [['image/webp', 0.92], ['image/webp', 0.85], ['image/webp', 0.78],
           ['image/webp', 0.70], ['image/webp', 0.58], ['image/webp', 0.45]]
        : [['image/png', 1]];
    } else {
      plan = canEncode('image/webp')
        ? [['image/webp', 0.92], ['image/webp', 0.85], ['image/webp', 0.78], ['image/webp', 0.7],
           ['image/jpeg', 0.9], ['image/jpeg', 0.82], ['image/jpeg', 0.74]]
        : [['image/jpeg', 0.94], ['image/jpeg', 0.88], ['image/jpeg', 0.82], ['image/jpeg', 0.74]];
    }
    var out = '';
    for (var i = 0; i < plan.length; i++) {
      var url = canvas.toDataURL(plan[i][0], plan[i][1]);
      if (url.indexOf('data:' + plan[i][0] + ';') !== 0) continue;
      out = url;
      if (url.length <= maxKB * 1024) break;
    }
    return out || canvas.toDataURL(preserveAlpha ? 'image/png' : 'image/jpeg', .7);
  }

  function initImageUpload(modal) {
    var container = modal.querySelector('#pImagesContainer');
    var addBtn = modal.querySelector('#pAddImage');
    if (!container) return;

    /* Source of truth: array of image data-URLs ('' = empty slot).
       EVERY change re-renders all slots from this array — labels,
       previews and the + Add Image button can never go out of sync. */
    var imgState = [];
    container.querySelectorAll('.p-img-value').forEach(function (el) {
      imgState.push(el.value || '');
    });
    if (!imgState.length) imgState.push('');

    function compressImage(file, maxW, maxH, maxKB, callback) {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height;
        if (w > maxW || h > maxH) {
          var ratio = Math.min(maxW / w, maxH / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext('2d');
        /* Preserve PNG/WebP alpha for the pale-green storefront product frame.
           JPEG has no alpha; opaque JPG uploads stay opaque automatically. */
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        var keepAlpha = /image\/(png|webp)/i.test(file.type);
        /* WebP retains transparency; PNG is used if WebP unsupported. */
        callback(encodeImage(canvas, maxKB, keepAlpha), { w: img.width, h: img.height });
      };
      img.onerror = function () { toast('Failed to load image', 'error'); };
      img.src = URL.createObjectURL(file);
    }

    /* ---- black backdrop → white -------------------------------------------
       Older uploads were converted to JPEG while the canvas was still clear,
       so every transparent pixel came back BLACK (JPEG has no alpha).
       This walks in from the image border and paints only the *connected*
       black area white, so dark details inside the pack (text, shadows) are
       never touched, and images that already have a light border are returned
       unchanged. Nothing is stored until "Save Product" is pressed. */
    var BLACK_LEVEL = 48;                       /* 0-255 luminance seen as black */

    function whiteBackdrop(src, callback) {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height;
        if (!w || !h) { callback(src); return; }
        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        var frame;
        try { frame = ctx.getImageData(0, 0, w, h); } catch (err) { callback(src); return; }
        var px = frame.data;
        var lum = function (i) { return 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]; };

        /* Every pixel along the four edges */
        var edge = [], i;
        for (i = 0; i < w; i++) { edge.push(i * 4); edge.push(((h - 1) * w + i) * 4); }
        for (i = 0; i < h; i++) { edge.push(i * w * 4); edge.push((i * w + w - 1) * 4); }

        var black = 0;
        edge.forEach(function (p) { if (lum(p) < BLACK_LEVEL) black++; });
        /* Only images framed entirely in black are "flattened transparency" */
        if (black / edge.length < 0.6) { callback(src); return; }

        var queue = edge.filter(function (p) { return lum(p) < BLACK_LEVEL; });
        var seen = new Uint8Array(w * h);
        while (queue.length) {
          var p = queue.pop(), cell = p >> 2;
          if (seen[cell]) continue;
          seen[cell] = 1;
          if (lum(p) >= BLACK_LEVEL) continue;       /* edge of the product body */
          px[p] = 255; px[p + 1] = 255; px[p + 2] = 255; px[p + 3] = 255;
          var x = cell % w, y = (cell - x) / w;
          if (x > 0) queue.push(p - 4);
          if (x < w - 1) queue.push(p + 4);
          if (y > 0) queue.push(p - w * 4);
          if (y < h - 1) queue.push(p + w * 4);
        }
        ctx.putImageData(frame, 0, 0);
        callback(encodeImage(canvas, IMG_KB.product, true));
      };
      img.onerror = function () { callback(src); };
      img.src = src;
    }

    /* Repair saved images that still carry a black backdrop. Preview only —
       the product keeps the old bytes until the form is saved. */
    function repairBlackBackdrops() {
      var pending = 0, repaired = 0;
      imgState.forEach(function (src, i) {
        if (!src) return;
        pending++;
        whiteBackdrop(src, function (out) {
          pending--;
          if (out !== src) { imgState[i] = out; repaired++; render(); }
          if (!pending && repaired) {
            toast('Black background changed to white — press Save Product to keep it');
          }
        });
      });
    }

    function render() {
      container.innerHTML = imgState.map(function (v) { return pImageSlotHTML(v); }).join('');
      var slots = container.querySelectorAll('.p-img-slot');
      slots.forEach(function (slot, i) {
        var lbl = slot.querySelector('.p-img-label');
        if (lbl) lbl.textContent = i === 0 ? 'Main image' : 'Image ' + (i + 1);
      });
    }

    function handleFile(idx, file) {
      if (!file || !file.type.startsWith('image/')) {
        toast('Please select a valid image file', 'error');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast('Image must be under 5MB', 'error');
        return;
      }
      /* Keep up to 1200px and let the encoder trade quality (never resolution)
         for the byte budget — the storefront draws this image 420px tall. */
      compressImage(file, 1200, 1200, IMG_KB.product, function (dataUrl, meta) {
        imgState[idx] = dataUrl;
        render();
        if (meta && Math.max(meta.w, meta.h) < 900) {
          toast('⚠️ That file is only ' + meta.w + '×' + meta.h + 'px — upload 1200×1200 or larger for a sharp product photo', 'warn');
        }
      });
    }

    function slotIndex(node) {
      var slot = node.closest ? node.closest('.p-img-slot') : null;
      if (!slot) return -1;
      var slots = Array.prototype.slice.call(container.querySelectorAll('.p-img-slot'));
      return slots.indexOf(slot);
    }

    // "+ Add Image" — add as many images as you want (no limit)
    addBtn.addEventListener('click', function () {
      if (imgState.length >= 5) { toast('Maximum 5 product images supported.', 'warn'); return; }
      imgState.push('');
      render();
      var slots = container.querySelectorAll('.p-img-slot');
      var last = slots[slots.length - 1];
      if (last && last.scrollIntoView) last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    // Adjust preview before applying: visual zoom affects this product only.
    container.addEventListener('input', function (e) {
      if (!e.target.classList.contains('p-img-size')) return;
      var idx = slotIndex(e.target);
      if (idx < 0) return;
      var slot = e.target.closest('.p-img-slot');
      var size = Math.max(55, Math.min(100, Number(e.target.value) || 100));
      var value = slot.querySelector('.p-img-size-value');
      if (value) value.textContent = size + '%';
      var preview = slot.querySelector('.p-img-thumb');
      if (preview) preview.style.transform = 'scale(' + (size / 100) + ')';
    });

    // Delegated clicks — remove ✕ / open file picker / image-size adjustment
    container.addEventListener('click', function (e) {
      var idx = slotIndex(e.target);
      if (idx < 0) return;
      if (e.target.closest('.p-img-apply-size')) {
        if (!imgState[idx]) return;
        var slot = e.target.closest('.p-img-slot');
        var slider = slot.querySelector('.p-img-size');
        var pct = Math.max(55, Math.min(100, Number(slider.value) || 100));
        var btn = e.target.closest('.p-img-apply-size');
        btn.disabled = true; btn.textContent = 'Applying…';
        var image = new Image();
        image.onload = function () {
          var canvas = document.createElement('canvas');
          canvas.width = 1200; canvas.height = 1200;
          var ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, 1200, 1200);
          /* Trim only truly transparent margins. Never cut into the product. */
          var sample = document.createElement('canvas');
          sample.width = image.width; sample.height = image.height;
          var sampleCtx = sample.getContext('2d', { willReadFrequently: true });
          sampleCtx.drawImage(image, 0, 0);
          var px = sampleCtx.getImageData(0, 0, image.width, image.height).data;
          var minX = image.width, minY = image.height, maxX = -1, maxY = -1;
          for (var y = 0; y < image.height; y++) {
            for (var x = 0; x < image.width; x++) {
              if (px[(y * image.width + x) * 4 + 3] > 15) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxX < minX || maxY < minY) {
            minX = 0; minY = 0; maxX = image.width - 1; maxY = image.height - 1;
          }
          var srcW = maxX - minX + 1, srcH = maxY - minY + 1;
          /* Product always fits inside 1200px square without cropping. */
          var fit = Math.min(1200 / srcW, 1200 / srcH) * pct / 100;
          var w = srcW * fit, h = srcH * fit;
          ctx.drawImage(image, minX, minY, srcW, srcH,
            (1200 - w) / 2, (1200 - h) / 2, w, h);
          /* Image pixels encode the size; no new Supabase column required. */
          imgState[idx] = encodeImage(canvas, IMG_KB.product, true);
          render();
          toast('Photo size updated. Click Save Product to keep the change.');
        };
        image.onerror = function () {
          btn.disabled = false; btn.textContent = 'Apply Size';
          toast('Could not adjust image. Re-upload the original PNG.', 'error');
        };
        image.src = imgState[idx];
        return;
      }
      if (e.target.closest('.p-img-remove')) {
        imgState.splice(idx, 1);
        if (!imgState.length) imgState.push('');
        render();
        return;
      }
      if (e.target.closest('.p-img-white')) {
        if (!imgState[idx]) return;
        var wBtn = e.target.closest('.p-img-white');
        wBtn.textContent = '…';
        whiteBackdrop(imgState[idx], function (out) {
          if (out === imgState[idx]) {
            render();
            toast('This image already has a light background — nothing to change');
            return;
          }
          imgState[idx] = out;
          render();
          toast('Background changed to white — press Save Product to keep it');
        });
        return;
      }
      if (e.target.closest('.p-img-dropzone')) {
        var fileInput = container.querySelectorAll('.p-img-file')[idx];
        if (fileInput) fileInput.click();
      }
    });

    container.addEventListener('change', function (e) {
      if (!e.target.classList.contains('p-img-file')) return;
      var idx = slotIndex(e.target);
      if (idx < 0) return;
      if (e.target.files && e.target.files[0]) {
        handleFile(idx, e.target.files[0]);
        e.target.value = '';
      }
    });

    // Drag & drop
    container.addEventListener('dragover', function (e) {
      var idx = slotIndex(e.target);
      if (idx < 0) return;
      e.preventDefault(); e.stopPropagation();
      var dz = container.querySelectorAll('.p-img-dropzone')[idx];
      if (dz) { dz.style.borderColor = '#2f8f43'; dz.style.background = '#f1f7ec'; }
    });
    container.addEventListener('dragleave', function (e) {
      var idx = slotIndex(e.target);
      if (idx < 0) return;
      e.preventDefault(); e.stopPropagation();
      var dz = container.querySelectorAll('.p-img-dropzone')[idx];
      if (dz) { dz.style.borderColor = '#ccd5cc'; dz.style.background = ''; }
    });
    container.addEventListener('drop', function (e) {
      var idx = slotIndex(e.target);
      if (idx < 0) return;
      e.preventDefault(); e.stopPropagation();
      var dz = container.querySelectorAll('.p-img-dropzone')[idx];
      if (dz) { dz.style.borderColor = '#ccd5cc'; dz.style.background = ''; }
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(idx, e.dataTransfer.files[0]);
    });

    render();
    repairBlackBackdrops();
  }

  function initSizeVariants(modal, product) {
    var container = modal.querySelector('#pSizesContainer');
    var addBtn = modal.querySelector('#pAddSize');
    var saved = product && product.variant_images && typeof product.variant_images === 'object'
      ? product.variant_images : {};
    // Per-image visual scale, aligned by index with variant_images[size].
    // Existing products have no scale data and render at 100%.
    var savedScales = product && product.variant_image_scales && typeof product.variant_image_scales === 'object'
      ? product.variant_image_scales : {};
    function safeVariantScale(value) {
      var n = Number(value);
      return Number.isFinite(n) ? Math.min(300, Math.max(50, Math.round(n))) : 100;
    }
    var savedMobileScales = product && product.variant_image_mobile_scales && typeof product.variant_image_mobile_scales === 'object'
      ? product.variant_image_mobile_scales : {};
    var savedMobilePositions = product && product.variant_image_mobile_positions && typeof product.variant_image_mobile_positions === 'object'
      ? product.variant_image_mobile_positions : {};
    var savedPositions = product && product.variant_image_positions && typeof product.variant_image_positions === 'object'
      ? product.variant_image_positions : {};
    function safePhotoPosition(value) {
      var x = value && Number(value.x), y = value && Number(value.y);
      return {
        x: Number.isFinite(x) ? Math.max(-50, Math.min(50, Math.round(x))) : 0,
        y: Number.isFinite(y) ? Math.max(-50, Math.min(50, Math.round(y))) : 0,
        ...(value && ['white', 'transparent'].includes(value.background) ? { background: value.background } : {})
      };
    }
    function imageTransform(scale, pos) {
      pos = safePhotoPosition(pos);
      return 'translate(' + pos.x + '%, ' + pos.y + '%) scale(' + (safeVariantScale(scale) / 100) + ')';
    }
    modal._variantPendingUploads = 0;
    modal._variantUploadFailed = false;

    function initBlock(block) {
      var label = block.querySelector('.pSizeUnit').value.trim();
      // Preserve URL/scale index pairing, even when a stored URL is invalid.
      var urls = Array.isArray(saved[label]) ? saved[label] : [];
      var scales = Array.isArray(savedScales[label]) ? savedScales[label] : [];
      var positions = Array.isArray(savedPositions[label]) ? savedPositions[label] : [];
      var mobileScales = Array.isArray(savedMobileScales[label]) ? savedMobileScales[label] : [];
      var mobilePositions = Array.isArray(savedMobilePositions[label]) ? savedMobilePositions[label] : [];
      block._variantPhotos = [];
      block._variantScales = [];
      block._variantPositions = [];
      block._variantMobileScales = [];
      block._variantMobilePositions = [];
      urls.forEach(function (url, index) {
        if (typeof url === 'string' && url.indexOf('https://') === 0) {
          block._variantPhotos.push(url);
          var desktopScale = safeVariantScale(scales[index] == null ? 100 : scales[index]);
          var desktopPosition = safePhotoPosition(positions[index]);
          block._variantScales.push(desktopScale);
          block._variantPositions.push(desktopPosition);
          block._variantMobileScales.push(safeVariantScale(mobileScales[index] == null ? desktopScale : mobileScales[index]));
          block._variantMobilePositions.push(safePhotoPosition(mobilePositions[index] == null ? desktopPosition : mobilePositions[index]));
        }
      });
      drawBlock(block);
    }
    function drawBlock(block) {
      var pics = block._variantPhotos || [];
      var label = block.querySelector('.pSizeUnit').value.trim() || 'This size';
      block.querySelector('.variant-gallery-caption').textContent = label + ' · ' + pics.length + ' image' + (pics.length === 1 ? '' : 's');
      block.querySelector('.variant-gallery-items').innerHTML = pics.map(function (url, index) {
        var scale = safeVariantScale((block._variantScales || [])[index] == null ? 100 : block._variantScales[index]);
        var position = safePhotoPosition((block._variantPositions || [])[index]);
        return '<div style="background:#fff;border:1px solid #dce7d7;border-radius:7px;padding:7px;min-width:0" data-variant-index="' + index + '">' +
          '<div style="height:104px;background:' + (position.background === 'white' ? '#fff' : position.background === 'transparent' ? 'transparent' : '#f2f9ee') + ';border-radius:6px;display:flex;align-items:center;justify-content:center;overflow:hidden">' +
          '<img class="variant-scale-preview" src="' + escHtml(url) + '" loading="lazy" alt="' + escHtml(label + ' image ' + (index + 1)) + '" title="Double-click to adjust size and position" style="max-width:100%;width:100%;height:94px;object-fit:contain;display:block;cursor:zoom-in;transform:' + imageTransform(scale, position) + ';transform-origin:center center">' +
          '</div>' +
          '<label style="display:flex;align-items:center;justify-content:space-between;gap:4px;margin-top:7px;font-size:11px;color:#176b37;font-weight:600">Desktop Image Size <span class="variant-scale-value">' + scale + '%</span></label>' +
          '<input type="range" class="variant-image-scale" min="50" max="300" step="1" value="' + scale + '" aria-label="Desktop image size percentage for ' + escHtml(label) + ' photo ' + (index + 1) + '" style="width:100%;accent-color:#176b37">' +
          '<button type="button" class="variant-open-align" style="width:100%;margin-top:5px;border:1px solid #a0bdaa;background:#f5fbf5;padding:5px;border-radius:5px;color:#176b37;cursor:pointer;font-size:11px" title="Open large product alignment preview">↗ Adjust position / Double-click image</button>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:3px;gap:2px">' +
          (index === 0 ? '<strong style="font-size:10px;color:#176b37">Main</strong>' : '<button type="button" class="variant-make-main" style="font-size:10px;color:#176b37;border:0;background:none;cursor:pointer;padding:2px" title="Set as main photo">Make main</button>') +
          '<button type="button" class="variant-reset-scale" style="font-size:10px;color:#176b37;border:0;background:none;cursor:pointer;padding:2px" title="Reset image size">Reset</button>' +
          '<button type="button" class="variant-remove-image" style="color:#b91c1c;border:0;background:none;cursor:pointer;padding:2px 4px" title="Remove photo">✕</button>' +
          '</div></div>';
      }).join('');
      if (modal._studioRefresh) modal._studioRefresh();
    }

    // A whole-variant gallery reorder modal. All five arrays are moved as a
    // unit so per-photo Desktop/Mobile alignment stays with the correct URL.
    function openVariantOrderEditor(block) {
      if (modal._variantPendingUploads) { toast('Finish photo uploads before arranging the gallery.', 'warn'); return; }
      var photos = (block._variantPhotos || []).slice();
      if (!photos.length) { toast('Upload photos for this size first.', 'warn'); return; }
      var label = block.querySelector('.pSizeUnit').value.trim() || 'Product size';
      var sequence = photos.map(function (_, i) { return i; });
      var layer = document.createElement('div');
      layer.className = 'variant-order-overlay';
      layer.setAttribute('data-variant-photo-order-editor', '');
      layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true');
      layer.setAttribute('aria-label', 'Arrange ' + label + ' product photos');
      layer.innerHTML = '<section class="variant-order-dialog">' +
        '<header class="variant-order-head"><div><h2>Arrange ' + escHtml(label) + ' Photos</h2>' +
        '<p>Drag photos to reorder. Position 1 becomes the Main Photo for the card and product gallery.</p></div>' +
        '<button type="button" data-order-cancel class="variant-order-close" aria-label="Close gallery">✕</button></header>' +
        '<div class="variant-order-list" data-order-list></div>' +
        '<footer class="variant-order-footer"><span>Order is published only after Save Product.</span>' +
        '<button type="button" data-order-cancel class="btn-sm">Cancel</button>' +
        '<button type="button" data-order-apply class="btn-sm btn-sm--primary">Apply Photo Order</button></footer></section>';
      document.body.appendChild(layer);
      var list = layer.querySelector('[data-order-list]');
      function renderOrder() {
        list.innerHTML = sequence.map(function (originalIndex, position) {
          return '<div class="variant-order-item" draggable="true" tabindex="0" data-order-index="' + position + '">' +
            '<span class="variant-order-handle" aria-hidden="true">☰</span>' +
            '<img src="' + escHtml(photos[originalIndex]) + '" alt="Photo ' + (originalIndex + 1) + '">' +
            '<div><strong>Position ' + (position + 1) + (position === 0 ? ' · Main Photo' : '') + '</strong>' +
            '<small>Photo ' + (originalIndex + 1) + ' — drag or use arrows</small></div>' +
            '<div class="variant-order-buttons">' +
            '<button type="button" data-order-up="' + position + '" aria-label="Move photo ' + (position + 1) + ' earlier"' + (!position ? ' disabled' : '') + '>↑</button>' +
            '<button type="button" data-order-down="' + position + '" aria-label="Move photo ' + (position + 1) + ' later"' + (position === sequence.length - 1 ? ' disabled' : '') + '>↓</button></div></div>';
        }).join('');
      }
      function move(from, to) {
        if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= sequence.length || to >= sequence.length || from === to) return;
        var entry = sequence.splice(from, 1)[0];
        sequence.splice(to, 0, entry); renderOrder();
      }
      function close() { document.removeEventListener('keydown', keydown); layer.remove(); }
      function keydown(e) { if (e.key === 'Escape') close(); }
      document.addEventListener('keydown', keydown);
      layer.addEventListener('click', function (e) {
        if (e.target === layer || e.target.closest('[data-order-cancel]')) { close(); return; }
        var up = e.target.closest('[data-order-up]');
        var down = e.target.closest('[data-order-down]');
        if (up) { var a = Number(up.dataset.orderUp); move(a, a - 1); return; }
        if (down) { var b = Number(down.dataset.orderDown); move(b, b + 1); return; }
        if (e.target.closest('[data-order-apply]')) {
          if (photos.length !== block._variantPhotos.length || photos.some(function (url, index) { return url !== block._variantPhotos[index]; })) {
            toast('Gallery changed while arranging. Open it again.', 'warn'); close(); return;
          }
          ['_variantPhotos', '_variantScales', '_variantPositions', '_variantMobileScales', '_variantMobilePositions'].forEach(function (name) {
            var before = block[name].slice();
            block[name] = sequence.map(function (oldIndex) { return before[oldIndex]; });
          });
          drawBlock(block); close(); toast('Photo order updated. Click Save Product to publish.');
        }
      });
      var dragged = -1;
      list.addEventListener('dragstart', function (e) {
        var item = e.target.closest('[data-order-index]');
        if (!item) return;
        dragged = Number(item.dataset.orderIndex);
        e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragged));
        item.classList.add('is-dragging');
      });
      list.addEventListener('dragover', function (e) { if (e.target.closest('[data-order-index]')) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; } });
      list.addEventListener('drop', function (e) {
        var item = e.target.closest('[data-order-index]');
        if (!item) return;
        e.preventDefault(); move(dragged, Number(item.dataset.orderIndex)); dragged = -1;
      });
      list.addEventListener('dragend', function () { dragged = -1; list.querySelectorAll('.is-dragging').forEach(function (el) { el.classList.remove('is-dragging'); }); });
      // Touch devices use the same drag destination, with accessible up/down
      // buttons always available as a precise alternative.
      var touchDrag = null;
      list.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' || e.target.closest('button')) return;
        var item = e.target.closest('[data-order-index]');
        if (item) touchDrag = { index: Number(item.dataset.orderIndex), x: e.clientX, y: e.clientY };
      });
      list.addEventListener('pointerup', function (e) {
        if (!touchDrag) return;
        var start = touchDrag; touchDrag = null;
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 15) return;
        var target = document.elementFromPoint(e.clientX, e.clientY);
        var row = target && target.closest('[data-order-index]');
        if (row && list.contains(row)) move(start.index, Number(row.dataset.orderIndex));
      });
      renderOrder();
      layer.querySelector('[data-order-cancel]').focus();
    }

    container.querySelectorAll('.size-block').forEach(initBlock);
    addBtn.addEventListener('click', function () {
      var block = document.createElement('div');
      block.innerHTML = productSizeBlockHTML(['', '', '']);
      block = block.firstElementChild;
      container.appendChild(block);
      initBlock(block);
      block.querySelector('.pSizeUnit').focus();
    });

    container.addEventListener('click', function (event) {
      var block = event.target.closest('.size-block');
      if (!block) return;
      if (event.target.closest('.size-row-remove')) {
        if (container.querySelectorAll('.size-block').length === 1) {
          toast('At least one size variant is required', 'warn'); return;
        }
        if (modal._variantPendingUploads) { toast('Wait for image uploads to finish', 'warn'); return; }
        block.remove(); return;
      }
      if (event.target.closest('.variant-gallery-add')) {
        block.querySelector('.variant-gallery-file').click(); return;
      }
      if (event.target.closest('.variant-gallery-reorder')) {
        openVariantOrderEditor(block); return;
      }
      // Clicking the open/blank area of the green gallery opens the full
      // reorder view; existing photo controls still have their own actions.
      if (event.target.closest('.variant-gallery') &&
          !event.target.closest('[data-variant-index], button, input, label, a')) {
        openVariantOrderEditor(block); return;
      }
      var photo = event.target.closest('[data-variant-index]');
      if (!photo) return;
      var index = Number(photo.getAttribute('data-variant-index'));
      if (!Number.isInteger(index) || index < 0 || index >= block._variantPhotos.length) return;
      if (event.target.closest('.variant-open-align')) {
        openVariantAlignmentEditor(block, index); return;
      }
      if (event.target.closest('.variant-remove-image')) {
        block._variantPhotos.splice(index, 1);
        block._variantScales.splice(index, 1);
        block._variantPositions.splice(index, 1);
        block._variantMobileScales.splice(index, 1);
        block._variantMobilePositions.splice(index, 1);
        drawBlock(block); return;
      }
      if (event.target.closest('.variant-reset-scale')) {
        block._variantScales[index] = 100;
        block._variantPositions[index] = { x: 0, y: 0 };
        block._variantMobileScales[index] = 100;
        block._variantMobilePositions[index] = { x: 0, y: 0 };
        drawBlock(block); return;
      }
      if (event.target.closest('.variant-make-main')) {
        var selected = block._variantPhotos.splice(index, 1)[0];
        var selectedScale = block._variantScales.splice(index, 1)[0];
        var selectedPosition = block._variantPositions.splice(index, 1)[0];
        var selectedMobileScale = block._variantMobileScales.splice(index, 1)[0];
        var selectedMobilePosition = block._variantMobilePositions.splice(index, 1)[0];
        block._variantPhotos.unshift(selected);
        block._variantScales.unshift(selectedScale);
        block._variantPositions.unshift(selectedPosition);
        block._variantMobileScales.unshift(selectedMobileScale);
        block._variantMobilePositions.unshift(selectedMobilePosition);
        drawBlock(block);
      }
    });
    container.addEventListener('input', function (event) {
      if (event.target.matches('.pSizeUnit')) {
        var block = event.target.closest('.size-block');
        if (block) drawBlock(block);
      }
      if (event.target.matches('.variant-image-scale')) {
        var photo = event.target.closest('[data-variant-index]');
        var block = event.target.closest('.size-block');
        if (!photo || !block) return;
        var index = Number(photo.getAttribute('data-variant-index'));
        if (!Number.isInteger(index) || index < 0 || index >= block._variantPhotos.length) return;
        var scale = safeVariantScale(event.target.value);
        block._variantScales[index] = scale;
        var preview = photo.querySelector('.variant-scale-preview');
        var value = photo.querySelector('.variant-scale-value');
        if (preview) preview.style.transform = imageTransform(scale, block._variantPositions[index]);
        if (value) value.textContent = scale + '%';
      }
    });

    // Double-click a thumbnail to adjust its position on a full-size product
    // canvas. This changes the draft only; Save Product persists metadata.
    function openVariantAlignmentEditor(block, index) {
      if (!block || !block._variantPhotos || !block._variantPhotos[index]) return;
      if (document.querySelector('[data-variant-alignment-editor]')) return;
      if (modal._variantPendingUploads) { toast('Finish photo uploads before editing alignment.', 'warn'); return; }
      var photos = block._variantPhotos.slice();
      var drafts = photos.map(function (_, i) { return {
        desktop: { scale: safeVariantScale(block._variantScales[i]), position: safePhotoPosition(block._variantPositions[i]) },
        mobile: { scale: safeVariantScale(block._variantMobileScales[i]), position: safePhotoPosition(block._variantMobilePositions[i]) }
      }; });
      var variants = drafts[index];
      var url = photos[index];
      var device = 'desktop';
      var sizeLabel = block.querySelector('.pSizeUnit').value.trim() || 'Pack';
      var layer = document.createElement('div');
      layer.setAttribute('data-variant-alignment-editor', '');
      layer.setAttribute('role', 'dialog');
      layer.setAttribute('aria-modal', 'true');
      layer.setAttribute('aria-label', 'Adjust product image alignment');
      layer.className = 'product-photo-editor-layer';
      // Layout follows the supplied Adjust Position SVG. Existing alignment data stays authoritative.
      function fineControl(label, icon, attr, min, max, val, unit) {
        return '<label class="pa-control"><span class="pa-control-head"><span><i aria-hidden="true">'+icon+'</i>'+label+'</span><span class="pa-value"><input type="number" data-pa-number="'+attr+'" min="'+min+'" max="'+max+'" step="1" value="'+val+'" aria-label="'+label+' value"><span>'+unit+'</span></span></span><input data-align-'+attr+' type="range" min="'+min+'" max="'+max+'" step="1" value="'+val+'" aria-label="'+label+'"></label>';
      }
      layer.classList.add('pa-reference');
      function sizeAlignmentReference(){layer.style.setProperty('--pa-reference-zoom',String(Math.min(1,Math.max(.60,(window.innerHeight-36)/1419),(window.innerWidth-36)/1144)));}
      sizeAlignmentReference();
      window.addEventListener('resize',sizeAlignmentReference);
      layer.innerHTML =
        '<div class="product-photo-editor-panel">'+
        '<div class="product-photo-editor-head"><div><h3>'+escHtml(sizeLabel)+' — Product image alignment</h3><p>Choose a photo, fine-tune its appearance and apply the changes to your product.</p></div><button type="button" data-align-cancel aria-label="Close">×</button></div>'+
        '<div class="pa-body"><div class="pa-left"><div><p class="pa-kicker">Image In This Size</p><div class="v119-photo-list" aria-label="All photos for this size">'+photos.map(function(src,i){return '<button type="button" data-align-photo="'+i+'" aria-pressed="'+(i===index)+'"><img src="'+escHtml(src)+'" alt="" draggable="false"><span>Image '+String(i+1).padStart(2,'0')+'</span></button>';}).join('')+'</div></div>'+
        '<section class="pa-preview"><div class="pa-preview-head"><strong>Image Preview</strong><output data-align-frame-size aria-live="polite"></output></div><div class="pa-stage-wrap"><div data-align-stage class="product-photo-editor-stage" data-device="desktop" aria-label="Drag image to move it" tabindex="0"><img data-align-image src="'+escHtml(url)+'" alt="'+escHtml(sizeLabel)+' product alignment preview" draggable="false"></div><p>Drag the photo to reposition it inside the frame.</p></div></section></div>'+
        '<div class="pa-right"><div class="product-photo-editor-tabs" role="tablist" aria-label="Product image preview device"><button type="button" class="is-active" data-photo-device="desktop" aria-selected="true" role="tab">Desktop Preview</button><button type="button" data-photo-device="mobile" aria-selected="false" role="tab">Mobile Preview</button></div>'+
        '<section class="pa-finetune"><div class="pa-ft-head"><div><h4>Fine-Tune Image</h4><p>Adjust the selected photo and its frame.</p></div><span aria-hidden="true">☷</span></div>'+
        '<div class="pa-group"><h5><b>01</b> IMAGE TRANSFORM</h5>'+fineControl('Image Zoom','⊕','scale',50,300,100,'%')+'<div class="pa-axis">'+fineControl('Left / Right','↔','x',-50,50,0,'%')+fineControl('Up / Down','↕','y',-50,50,0,'%')+'</div></div>'+
        '<div class="pa-group"><h5><b>02</b> CARD APPEARANCE</h5>'+fineControl('Corner radius','◜','radius',0,48,8,'px')+fineControl('Card size','□','card',50,120,100,'%')+'<div class="pa-dim"><span>Frame dimensions</span><strong data-pa-dims></strong></div></div>'+
        '<div class="pa-group"><h5><b>02</b> Background</h5><div class="v119-bg-options" aria-label="Photo background"><button type="button" data-align-bg="white"><span class="pa-swatch"></span>White</button><button type="button" data-align-bg="transparent"><span class="pa-swatch pa-checker"></span>PNG /<br>Transparent</button><button type="button" data-align-bg="default"><span class="pa-swatch"></span>Default</button></div><div class="pa-info">ⓘ Desktop &amp; mobile settings are saved separately for every photo.</div></div></section></div></div>'+
        '<div class="pa-footer"><p>Apply updates this product form. Save changes to keep the edits.</p><div class="product-photo-editor-actions"><button type="button" data-align-reset>Reset this Device</button><button type="button" data-align-cancel>Cancel</button><button type="button" data-align-apply>Apply Alignment</button></div></div></div>';
      var frameDrafts = photos.map(function(){return {desktop:{radius:16,card:100},mobile:{radius:16,card:100}};});
      document.body.appendChild(layer);
      var stage = layer.querySelector('[data-align-stage]');
      var preview = layer.querySelector('[data-align-image]');
      var scaleInput = layer.querySelector('[data-align-scale]');
      var scaleNumber = layer.querySelector('[data-pa-number="scale"]');
      var xInput = layer.querySelector('[data-align-x]');
      var yInput = layer.querySelector('[data-align-y]');
      function current() { return variants[device]; }
      function paint() {
        var v = current();
        stage.setAttribute('data-device', device);
        var frameStyle = window.getComputedStyle(stage);
        var frameWidth = parseFloat(frameStyle.getPropertyValue('--photo-frame-width'));
        var frameHeight = parseFloat(frameStyle.getPropertyValue('--photo-frame-height'));
        layer.querySelector('[data-align-frame-size]').textContent =
          frameWidth > 0 && frameHeight > 0 ? frameWidth + ' × ' + frameHeight + ' px' : 'Unavailable';
        stage.setAttribute('data-background', v.position.background || 'default');
        if (preview.getAttribute('src') !== photos[index]) preview.src = photos[index];
        layer.querySelectorAll('[data-align-photo]').forEach(function (btn) { btn.setAttribute('aria-pressed', String(Number(btn.dataset.alignPhoto) === index)); });
        layer.querySelectorAll('[data-align-bg]').forEach(function (btn) { btn.setAttribute('aria-pressed', String(btn.dataset.alignBg === (v.position.background || 'default'))); });
        preview.style.transform = imageTransform(v.scale, v.position);
        scaleInput.value = String(v.scale);
        scaleNumber.value = String(v.scale);
        xInput.value = String(v.position.x);
        yInput.value = String(v.position.y);
        var frame = frameDrafts[index][device];
        ['x','y','radius','card'].forEach(function(k){
          var value = k==='x'||k==='y' ? v.position[k] : frame[k];
          layer.querySelector('[data-pa-number="'+k+'"]').value = value;
          layer.querySelector('[data-align-'+k+']').value = value;
        });
        stage.style.borderRadius=frame.radius+'px';
        stage.style.width='min(100%, '+(frameWidth*frame.card/100*484/460)+'px)';
        layer.querySelector('[data-pa-number=radius]').title='Preview only — backend not configured';layer.querySelector('[data-pa-number=card]').title='Preview only — backend not configured';
        layer.querySelector('[data-pa-dims]').textContent=Math.round(frameWidth*frame.card/100)+' × '+Math.round(frameHeight*frame.card/100)+' px';
        layer.querySelectorAll('[data-photo-device]').forEach(function (tab) {
          var active = tab.getAttribute('data-photo-device') === device;
          tab.classList.toggle('is-active', active);
          tab.setAttribute('aria-selected', active ? 'true' : 'false');
        });
      }
      function close() {
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize',sizeAlignmentReference);
        if (layer.parentNode) layer.remove();
      }
      function onKey(event) { if (event.key === 'Escape') close(); }
      document.addEventListener('keydown', onKey);
      layer.addEventListener('click', function (event) {
        var photoButton = event.target.closest('[data-align-photo]');
        if (photoButton) { index = Number(photoButton.dataset.alignPhoto); variants = drafts[index]; drag = null; paint(); return; }
        var bgButton = event.target.closest('[data-align-bg]');
        if (bgButton) { if (bgButton.dataset.alignBg === 'default') delete current().position.background; else current().position.background = bgButton.dataset.alignBg; paint(); return; }
        var tab = event.target.closest('[data-photo-device]');
        if (tab) { device = tab.getAttribute('data-photo-device'); paint(); return; }
        var step = event.target.closest('[data-align-step]');
        if (step) { current().scale = safeVariantScale(current().scale + Number(step.getAttribute('data-align-step'))); paint(); return; }
        if (event.target.closest('[data-align-reset]')) {
          variants[device] = { scale: 100, position: { x: 0, y: 0 } }; frameDrafts[index][device]={radius:16,card:100}; paint(); return;
        }
        if (event.target.closest('[data-align-apply]')) {
          if (photos.length !== block._variantPhotos.length || photos.some(function (src, i) { return src !== block._variantPhotos[i]; })) { toast('Gallery changed. Open alignment again.', 'warn'); close(); return; }
          drafts.forEach(function (draft, i) {
            block._variantScales[i] = draft.desktop.scale;
            block._variantPositions[i] = safePhotoPosition(draft.desktop.position);
            block._variantMobileScales[i] = draft.mobile.scale;
            block._variantMobilePositions[i] = safePhotoPosition(draft.mobile.position);
          });
          drawBlock(block);
          close(); return;
        }
        if (event.target === layer || event.target.closest('[data-align-cancel]')) close();
      });
      scaleInput.addEventListener('input', function () { current().scale = safeVariantScale(scaleInput.value); paint(); });
      scaleNumber.addEventListener('change', function () { current().scale = safeVariantScale(scaleNumber.value); paint(); });
      xInput.addEventListener('input', function () { current().position.x = safePhotoPosition({ x: xInput.value, y: current().position.y }).x; paint(); });
      yInput.addEventListener('input', function () { current().position.y = safePhotoPosition({ x: current().position.x, y: yInput.value }).y; paint(); });
      ['x','y','radius','card'].forEach(function(k){
        var num=layer.querySelector('[data-pa-number="'+k+'"]'), rng=layer.querySelector('[data-align-'+k+']');
        function change(value){var n=Number(value);if(!Number.isFinite(n))return; n=Math.max(Number(rng.min),Math.min(Number(rng.max),Math.round(n)));if(k==='x'||k==='y')current().position[k]=n;else frameDrafts[index][device][k]=n;paint();}
        num.addEventListener('change',function(){change(num.value);});
        if(k==='radius'||k==='card')rng.addEventListener('input',function(){change(rng.value);});
      });
      var drag = null;
      stage.addEventListener('pointerdown', function (event) {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY,
          x: current().position.x, y: current().position.y, device: device };
        stage.setPointerCapture(event.pointerId);
        stage.classList.add('is-dragging');
      });
      stage.addEventListener('pointermove', function (event) {
        if (!drag || drag.id !== event.pointerId) return;
        var bounds = stage.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        variants[drag.device].position = safePhotoPosition({
          x: drag.x + (event.clientX - drag.startX) * 100 / bounds.width,
          y: drag.y + (event.clientY - drag.startY) * 100 / bounds.height,
          background: variants[drag.device].position.background
        });
        paint();
      });
      function endDrag(event) {
        if (!drag || drag.id !== event.pointerId) return;
        drag = null; stage.classList.remove('is-dragging');
        if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
      }
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);
      paint();
      layer.querySelector('[data-photo-device="desktop"]').focus();
    }
    container.addEventListener('dblclick', function (event) {
      var photo = event.target.closest('[data-variant-index]');
      var block = event.target.closest('.size-block');
      if (!photo || !block || !event.target.closest('.variant-scale-preview')) return;
      var index = Number(photo.getAttribute('data-variant-index'));
      if (Number.isInteger(index) && index >= 0) openVariantAlignmentEditor(block, index);
    });

    // V22: A size-specific photo can be up to 5 MiB. Keep original PNG bytes
    // to preserve the alpha channel; never paint on a white background.
    // Storage upload is authorized by the Edge Function, not a public client key.
    var VARIANT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
    function prepareUpload(file) {
      return new Promise(function (resolve, reject) {
        if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
          reject(new Error('Choose a PNG, JPG or WebP photo.')); return;
        }
        if (file.size < 20 || file.size > VARIANT_IMAGE_MAX_BYTES) {
          reject(new Error('Each photo must be no larger than 5 MB. This file is ' +
            (file.size / (1024 * 1024)).toFixed(2) + ' MB.')); return;
        }
        var reader = new FileReader();
        reader.onload = function () {
          if (typeof reader.result !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(reader.result)) {
            reject(new Error('Could not read image file.')); return;
          }
          resolve(reader.result);
        };
        reader.onerror = function () { reject(new Error('Cannot read this photo. Please retry.')); };
        reader.readAsDataURL(file);
      });
    }

    container.addEventListener('change', function (event) {
      if (!event.target.matches('.variant-gallery-file')) return;
      var input = event.target;
      var block = input.closest('.size-block');
      if (!block) return;
      var files = Array.from(input.files || []);
      input.value = '';
      if (!files.length) return;
      var invalid = files.find(function (file) {
        return !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size < 20 || file.size > VARIANT_IMAGE_MAX_BYTES;
      });
      if (invalid) {
        var message = 'Use PNG/JPG/WebP files no larger than 5 MB each. ' + invalid.name + ' (' +
          (invalid.size / (1024 * 1024)).toFixed(2) + ' MB) was not uploaded.';
        block.querySelector('.variant-gallery-status').textContent = message;
        toast(message, 'error');
        return;
      }
      modal._variantPendingUploads++;
      var status = block.querySelector('.variant-gallery-status');
      var button = block.querySelector('.variant-gallery-add');
      button.disabled = true;
      status.textContent = 'Uploading ' + files.length + ' photo(s) securely…';
      (async function () {
        var savedCount = 0;
        try {
          for (var i = 0; i < files.length; i++) {
            status.textContent = 'Uploading ' + (i + 1) + '/' + files.length + ' — ' + files[i].name;
            var dataUrl = await prepareUpload(files[i]);
            var result = await demoAdminRequest('admin-image-upload', { image: dataUrl });
            if (!result || typeof result.url !== 'string' || result.url.indexOf('https://') !== 0) {
              throw new Error('Upload succeeded without a valid image URL');
            }
            block._variantPhotos.push(result.url);
            block._variantScales.push(100);
            block._variantPositions.push({ x: 0, y: 0 });
            block._variantMobileScales.push(100);
            block._variantMobilePositions.push({ x: 0, y: 0 });
            savedCount++;
            drawBlock(block);
          }
          status.textContent = savedCount + ' uploaded. Click Save Product to link photos to the selected size.';
        } catch (err) {
          modal._variantUploadFailed = true;
          status.textContent = 'Upload stopped: ' + (err.message || err);
          toast('Image upload failed: ' + (err.message || err), 'error');
        } finally {
          modal._variantPendingUploads--;
          button.disabled = false;
        }
      })();
    });
  }

  // Product Studio UI: use existing admin form fields and authorized upload/save paths.
  function initProductStudio(modal, product) {
    var q = function(s){return modal.querySelector(s);};
    var body=q('.modal__body'), head=q('.modal__head'), sizeContainer=q('#pSizesContainer');
    var el=function(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
    function button(label,fn,cls){var b=el('button',cls||'ps-btn',label);b.type='button';if(fn)b.addEventListener('click',fn);return b;}
    function group(id){return q(id).closest('.form-group');}
    var detailFields=['#pName','#pTa','#pCat','#pRating','#pBadge','#pStock'].map(group);
    var sizeGroup=sizeContainer.closest('.form-group'), legacy=q('.p-shared-images');
    var descs=[group('#pDesc'),group('#pDescTa')], highlights=[group('#pH1'),group('#pH1Ta')];
    var title=head.querySelector('h3'), close=head.querySelector('[data-close]');
    modal.classList.add('product-studio-overlay');
    function sizeStudioReference(){modal.style.setProperty('--ps-reference-zoom',String(Math.min(1,Math.max(.60,(window.innerHeight-48)/1480),(window.innerWidth-48)/1200)));}
    sizeStudioReference();window.addEventListener('resize',sizeStudioReference);
    head.classList.add('ps-head');
    var crumb=el('div','ps-crumb','Products / '+(product?'Edit product':'Add product'));head.prepend(crumb);
    var subtitle=el('p','ps-subtitle','Manage product information, pricing, photos');head.append(subtitle);
    close.setAttribute('aria-label','Close product editor');
    var nav=el('nav','ps-tabs'), layout=el('div','ps-layout'), panel=el('section','ps-panel ps-main'), preview=el('aside','ps-panel ps-preview');
    var details=el('section','ps-section'), variants=el('section','ps-section'), gallery=el('section','ps-section'), content=el('section','ps-section');
    var sections={details:details,variants:variants,gallery:gallery,content:content}, tab='details', lang=0, device='desktop', chosen=null, photo=0;
    function sectionHead(parent,label,hint,action){var h=el('div','ps-section-head'), t=el('div');t.append(el('h2','',label),el('p','ps-hint',hint));h.append(t);if(action)h.append(action);parent.append(h);}
    var newList=button('+ Add New list',function(){if(confirm('Discard this draft and open a new product form?')){modal.remove();var add=document.getElementById('addProductBtn');if(add)add.click();}},'ps-btn ps-primary');
    sectionHead(details,'Product Details*','Basic information shown on your storefront.',product?newList:null);
    var grid=el('div','ps-fields');detailFields.slice(0,5).forEach(function(g){grid.append(g);});
    detailFields[0].querySelector('label').replaceChildren(document.createTextNode('Product name * '),el('small','ps-field-language','English'));detailFields[1].querySelector('label').replaceChildren(document.createTextNode('Product name * '),el('small','ps-field-language','Tamil'));details.append(grid);
    var addSize=q('#pAddSize');addSize.textContent='＋ Add Size';addSize.className='ps-btn ps-primary';addSize.removeAttribute('style');
    sectionHead(variants,'Variants & Pricing','Set the price, MRP and size label for each product variant.',addSize);
    var columns=el('div','ps-variant-columns');['Size* Variants','Price* (₹)','MRP* (₹)','Photos',''].forEach(function(t){columns.append(el('span','',t));});variants.append(columns,sizeContainer,el('p','ps-hint','Select a photo count to open that variant’s gallery directly.'));
    // Original size blocks remain under #pSizesContainer for the existing reader and delegated listeners.
    var addImages=button('＋ Add Images',function(){invoke('.variant-gallery-add');},'ps-btn ps-primary');
    sectionHead(gallery,'Image gallery','Manage separate product photos for each size variant.',addImages);
    var sizeTabs=el('div','ps-size-tabs'), bar=el('div','ps-gallery-bar'), galleryLabel=el('div'), galleryName=el('strong'), galleryCount=el('small','ps-hint');galleryLabel.append(galleryName,galleryCount);
    bar.append(galleryLabel,button('↕ Reorder Images',function(){invoke('.variant-gallery-reorder');}));
    var tiles=el('div','ps-photos'), adjust=el('div','ps-adjust');gallery.append(sizeTabs,bar,tiles,adjust);
    sectionHead(content,'Product content','Manage descriptions and key highlights in both languages.');
    var langs=el('div','ps-lang'), langPanes=[el('div'),el('div')];
    ['English','Tamil'].forEach(function(t,i){langs.append(button(t,function(){lang=i;renderLanguage();}));});content.append(langs);
    function makeHighlights(i){var p=langPanes[i], h=el('div','ps-gallery-bar');h.append(el('strong','',i?'முக்கிய சிறப்பம்சங்கள்':'Key highlights'));
      var list=el('div','ps-highlight-list');list.dataset.studioHighlights=i?'ta':'en';
      function add(value){if(list.children.length>=10){toast('Maximum 10 highlights per language','warn');return;}var row=el('div','ps-highlight-row'), input=el('input','form-control');input.maxLength=200;input.value=value||'';input.placeholder=i?'முக்கிய சிறப்பம்சம்':'Desktop Image Size';input.setAttribute('aria-label',(i?'Tamil':'English')+' highlight');if(i)input.lang='ta';row.append(input,button('×',function(){row.remove();},'ps-btn ps-remove'));list.append(row);}
      h.append(button('＋ Add Highlight',function(){add('');if(list.lastElementChild)list.lastElementChild.querySelector('input').focus();}));
      var old=product&&(i?product.highlights_ta:product.highlights)||[];for(var j=0;j<Math.max(3,Math.min(10,old.length));j++)add(old[j]);
      p.append(descs[i],h,list);descs[i].querySelector('label').textContent=i?'தமிழ் விளக்கம்':'Description';
    }
    makeHighlights(0);makeHighlights(1);content.append(...langPanes);
    function renderLanguage(){Array.from(langs.children).forEach(function(b,i){b.classList.toggle('is-active',i===lang);b.setAttribute('aria-pressed',String(i===lang));langPanes[i].hidden=i!==lang;});}
    var prevHead=el('div','ps-gallery-bar');prevHead.append(el('h2','','Live Preview'),el('small','ps-hint','Store Front'));
    var switcher=el('div','ps-device'), card=el('div','ps-store-card'), hero=el('div','ps-hero'), img=el('img'), discount=el('span','ps-discount'), empty=el('span','ps-empty','No image uploaded'), dots=el('div','ps-dots'), info=el('div','ps-store-info'), name=el('h3'), price=el('div','ps-price'), rating=el('div','ps-rating'), chips=el('div','ps-size-chips');img.alt='Product image preview';img.draggable=false;img.addEventListener('error',function(){img.hidden=true;empty.textContent='Image unavailable';empty.hidden=false;});img.addEventListener('load',function(){img.hidden=false;empty.hidden=true;});hero.append(img,empty,discount);info.append(name,price,rating,chips);card.append(hero,dots,info);
    ['desktop','mobile'].forEach(function(d){switcher.append(button((d==='desktop'?'▣  ':'▯  ')+d[0].toUpperCase()+d.slice(1),function(){device=d;refresh();}));});preview.append(prevHead,switcher,card,el('p','ps-preview-note','Preview follows the selected photo. Drag the image to adjust its position. Desktop size changes do not affect mobile scale.'));
    var previewInfo=el('span','ps-info-icon','ⓘ');previewInfo.title='Desktop and mobile alignment settings are independent';preview.querySelector('.ps-preview-note').append(previewInfo);
    panel.append(details,variants,gallery,content);layout.append(panel,preview);
    Object.keys(sections).forEach(function(k,i){nav.append(button(['▤  Details','▦  Variants & Pricing','▧  Image Gallery','≡  Content'][i],function(){setTab(k);},'ps-tab'));});
    var extra=el('details','ps-extra');extra.append(el('summary','','Additional existing product settings'),detailFields[5],legacy);body.replaceChildren(nav,layout,extra);q('[data-save]').textContent='Save changes';
    function blocks(){return Array.from(sizeContainer.querySelectorAll('.size-block'));}
    function photos(){return chosen&&chosen._variantPhotos||[];}
    function label(b){return b.querySelector('.pSizeUnit').value.trim()||'New size';}
    function pick(b,i){chosen=b;photo=i||0;refresh();}
    function invoke(sel){var control=chosen&&chosen.querySelector(sel);if(control&&!control.disabled)control.click();}
    function nativePhoto(){return chosen&&chosen.querySelector('[data-variant-index="'+photo+'"]');}
    function photoAction(sel){var n=nativePhoto(), b=n&&n.querySelector(sel);if(b)b.click();}
    function setTab(k){tab=k;Object.keys(sections).forEach(function(key,i){sections[key].hidden=key!==k;nav.children[i].classList.toggle('is-active',key===k);nav.children[i].setAttribute('aria-pressed',String(key===k));});refresh();}
    function refresh(){var bs=blocks();if(!bs.includes(chosen)){chosen=bs[0]||null;photo=0;}photo=Math.max(0,Math.min(photo,photos().length-1));
      bs.forEach(function(b){var row=b.querySelector('.size-row');var count=row.querySelector('.ps-photo-count');if(!count){count=button('',function(){chosen=b;photo=0;setTab('gallery');});count.classList.add('ps-photo-count');row.insertBefore(count,row.querySelector('.size-row-remove'));}var total=String((b._variantPhotos||[]).length);if(count.textContent!==total)count.textContent=total;count.setAttribute('aria-label','Open '+label(b)+' photos');});
      if(tab==='gallery')renderGallery(bs);renderPreview(bs);
    }
    function renderGallery(bs,keepTiles){sizeTabs.replaceChildren();bs.forEach(function(b){var x=button(label(b),function(){pick(b,0);});x.append(el('small','','No. '+((b._variantPhotos||[]).length)+' Image'));x.classList.toggle('is-active',b===chosen);sizeTabs.append(x);});
      galleryName.textContent=chosen?label(chosen):'No variants';galleryCount.textContent='No. '+photos().length+' Image';if(!keepTiles)tiles.replaceChildren();adjust.replaceChildren();
      if(!keepTiles)photos().forEach(function(src,i){var tile=el('div','ps-photo'+(i===photo?' is-active':'')), thumb=button('',function(){photo=i;renderGallery(blocks(),true);renderPreview(blocks());},'ps-thumb'), im=el('img');im.src=src;im.alt='Photo '+(i+1);thumb.append(im);thumb.addEventListener('dblclick',function(){photo=i;photoAction('.variant-open-align');});if(i===0)thumb.append(el('span','ps-main-tag','Main'));else {var mark=el('span','ps-main-tag','Make Main');thumb.append(mark);mark.addEventListener('click',function(e){e.stopPropagation();photo=i;photoAction('.variant-make-main');photo=0;refresh();});}var foot=el('div','ps-photo-foot');foot.append(el('span','','Image '+String(i+1).padStart(2,'0')),button('×',function(){photo=i;photoAction('.variant-remove-image');refresh();},'ps-btn ps-remove'));tile.append(thumb,foot);tiles.append(tile);});
      var upload=tiles.querySelector('.ps-upload');if(!upload){upload=button('＋',function(){invoke('.variant-gallery-add');},'ps-upload');upload.append(el('strong','','Add Images'),el('small','','PNG, JPG, WebP · 5 MB'));tiles.append(upload);}Array.from(tiles.querySelectorAll('.ps-photo')).forEach(function(tile,i){tile.classList.toggle('is-active',i===photo);});var actual=chosen&&chosen.querySelector('.variant-gallery-add');addImages.disabled=upload.disabled=!actual||actual.disabled;var status=chosen&&chosen.querySelector('.variant-gallery-status');if(status&&!status.textContent.startsWith('PNG,'))galleryCount.textContent=photos().length+' images · '+status.textContent;
      adjust.hidden=!photos().length;if(adjust.hidden)return;var top=el('div','ps-gallery-bar');top.append(el('strong','','Selected photo · '+String(photo+1).padStart(2,'0')),button('↺ Reset',function(){photoAction('.variant-reset-scale');refresh();}));var rlabel=el('div','ps-gallery-bar'), out=el('strong'), range=el('input');range.type='range';range.min=50;range.max=300;range.step=1;range.value=chosen._variantScales[photo]||100;out.textContent=range.value+'%';rlabel.append(el('span','','Desktop Image Size'),out);range.setAttribute('aria-label','Desktop image size');range.addEventListener('input',function(){var n=nativePhoto(), r=n&&n.querySelector('.variant-image-scale');if(r){r.value=range.value;r.dispatchEvent(new Event('input',{bubbles:true}));}out.textContent=range.value+'%';renderPreview(blocks());});var actions=el('div','ps-adjust-actions');var main=button(photo===0?'✓ Main Image':'Make Main',function(){photoAction('.variant-make-main');photo=0;refresh();});main.disabled=photo===0;actions.append(main,button('⤢ Adjust Position',function(){photoAction('.variant-open-align');}),el('small','ps-hint','Double-click a photo to align'));adjust.append(top,rlabel,range,actions);
    }
    function renderPreview(bs){var b=chosen, p=b&&Number(b.querySelector('.pSizePrice').value)||0, m=b&&Number(b.querySelector('.pSizeMrp').value)||p;
      var src=photos()[photo], shared=Array.from(modal.querySelectorAll('.p-img-value')).map(function(n){return n.value;}).filter(Boolean);if(!src&&!bs.some(function(x){return (x._variantPhotos||[]).length;}))src=shared[0];
      if(src){if(img.getAttribute('src')!==src){empty.textContent='Loading image…';img.hidden=true;empty.hidden=false;img.src=src;}else if(img.complete&&img.naturalWidth){img.hidden=false;empty.hidden=true;}}else{img.removeAttribute('src');img.hidden=true;empty.textContent='No image uploaded';empty.hidden=false;}
      var pos=b&&(device==='mobile'?b._variantMobilePositions:b._variantPositions)||[], scales=b&&(device==='mobile'?b._variantMobileScales:b._variantScales)||[];var a=pos[photo]||{x:0,y:0};img.style.transform='translate('+(a.x||0)+'%, '+(a.y||0)+'%) scale('+((scales[photo]||100)/100)+')';hero.dataset.background=a.background||'default';hero.classList.toggle('ps-draggable',!!photos().length);card.classList.toggle('is-mobile',device==='mobile');Array.from(switcher.children).forEach(function(x,i){x.classList.toggle('is-active',i===(device==='mobile'?1:0));});
      discount.hidden=!(m>p&&p>0);discount.textContent=m>p&&p>0?Math.round((m-p)/m*100)+'% OFF':'';
      name.replaceChildren(document.createTextNode(q('#pName').value.trim()||'Product name'),el('span','',b?' '+label(b):''));price.replaceChildren();if(m>p)price.append(el('del','','₹ '+m));price.append(el('strong','','₹ '+p));rating.replaceChildren(el('span','ps-stars','★★★★★'),el('span','ps-review-count',(product&&product.reviews||0)+' Reviews'));dots.replaceChildren();photos().forEach(function(_,i){var d=button('',function(){pick(chosen,i);},'ps-dot'+(i===photo?' is-active':''));d.setAttribute('aria-label','Preview photo '+(i+1));dots.append(d);});chips.replaceChildren();bs.forEach(function(x){var c=button(label(x),function(){pick(x,0);});c.classList.toggle('is-active',x===b);chips.append(c);});
      title.textContent=(product?'Edit Product — ':'Add New Product')+(product?(q('#pName').value.trim()||product.name):'');
      var cat=q('#pCat');crumb.textContent='Products / '+(cat.value?cat.options[cat.selectedIndex].text+' / ':'')+(product?'Edit product':'Add product');
    }
    var drag=null;hero.addEventListener('pointerdown',function(e){if(!photos().length)return;var a=(device==='mobile'?chosen._variantMobilePositions:chosen._variantPositions)[photo]||{x:0,y:0};drag={b:chosen,i:photo,d:device,x:e.clientX,y:e.clientY,ox:a.x||0,oy:a.y||0};hero.setPointerCapture(e.pointerId);});hero.addEventListener('pointermove',function(e){if(!drag)return;var arr=drag.d==='mobile'?drag.b._variantMobilePositions:drag.b._variantPositions;var a=arr[drag.i];if(!a||!drag.b.isConnected)return;arr[drag.i]=Object.assign({},a,{x:Math.max(-50,Math.min(50,Math.round(drag.ox+(e.clientX-drag.x)/hero.clientWidth*100))),y:Math.max(-50,Math.min(50,Math.round(drag.oy+(e.clientY-drag.y)/hero.clientHeight*100)))});renderPreview(blocks());});['pointerup','pointercancel','lostpointercapture'].forEach(function(t){hero.addEventListener(t,function(){drag=null;});});
    modal.addEventListener('input',function(e){if(e.target.matches('#pName,#pTa,#pCat,#pRating,#pBadge,.pSizeUnit,.pSizePrice,.pSizeMrp')){if(tab==='gallery')refresh();else renderPreview(blocks());}});
    modal.addEventListener('change',function(e){if(e.target.matches('#pCat'))renderPreview(blocks());});
    var pending=false;modal._studioRefresh=function(){if(pending)return;pending=true;queueMicrotask(function(){pending=false;if(modal.isConnected)refresh();});};
    var observer=new MutationObserver(modal._studioRefresh);observer.observe(sizeContainer,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});observer.observe(legacy,{childList:true,subtree:true});
    var cleanup=new MutationObserver(function(){if(!modal.isConnected){observer.disconnect();cleanup.disconnect();window.removeEventListener('resize',sizeStudioReference);}});cleanup.observe(document.body,{childList:true});
    modal._studioTab=setTab;renderLanguage();setTab('details');
  }

  function safeProductPhotoPositionForSave(entry) {
    entry = entry || { x: 0, y: 0 };
    var x = Number(entry.x), y = Number(entry.y);
    return { x: Number.isFinite(x) ? Math.max(-50, Math.min(50, Math.round(x))) : 0,
      y: Number.isFinite(y) ? Math.max(-50, Math.min(50, Math.round(y))) : 0,
      ...(['white', 'transparent'].includes(entry.background) ? { background: entry.background } : {}) };
  }

  function readProductForm(modal) {
    if (modal._variantPendingUploads > 0) { toast('Please wait until all size photos finish uploading', 'warn'); return null; }
    var name = modal.querySelector('#pName').value.trim();
    var cat = modal.querySelector('#pCat').value;
    if (!name) { if(modal._studioTab)modal._studioTab('details'); toast('Product name is required', 'error'); return null; }
    if (!cat) { if(modal._studioTab)modal._studioTab('details'); toast('Please select a category', 'error'); return null; }

    /* Read all size variant rows — each has label, price, MRP */
    var sizeRows = modal.querySelectorAll('#pSizesContainer .size-row');
    var sizes = [];
    var valid = true;
    sizeRows.forEach(function (row) {
      var unit = row.querySelector('.pSizeUnit').value.trim();
      var pr = parseFloat(row.querySelector('.pSizePrice').value);
      var mrpV = parseFloat(row.querySelector('.pSizeMrp').value);
      if (!unit || !pr || pr <= 0) { valid = false; return; }
      /* MRP defaults to price if not entered */
      sizes.push([unit, pr, mrpV > 0 ? mrpV : pr]);
    });
    if (!valid || sizes.length === 0) { if(modal._studioTab)modal._studioTab('variants'); toast('Each size needs a label and a valid price', 'error'); return null; }
    var keys = sizes.map(function (row) { return row[0].toLowerCase(); });
    if (new Set(keys).size !== keys.length) { if(modal._studioTab)modal._studioTab('variants'); toast('Every size label must be unique', 'error'); return null; }
    var variantImages = {};
    var variantImageScales = {};
    var variantImagePositions = {};
    var variantImageMobileScales = {};
    var variantImageMobilePositions = {};
    sizeRows.forEach(function (row) {
      var block = row.closest('.size-block');
      if (!block) return;
      var key = row.querySelector('.pSizeUnit').value.trim();
      var urls = (block._variantPhotos || []).filter(Boolean);
      if (urls.length) {
        variantImages[key] = urls.slice();
        variantImageScales[key] = urls.map(function (_, index) {
          return Math.max(50, Math.min(300, Math.round(Number((block._variantScales || [])[index]) || 100)));
        });
        variantImagePositions[key] = urls.map(function (_, index) {
          return safeProductPhotoPositionForSave((block._variantPositions || [])[index]);
        });
        variantImageMobileScales[key] = urls.map(function (_, index) {
          return Math.max(50, Math.min(300, Math.round(Number((block._variantMobileScales || [])[index]) || 100)));
        });
        variantImageMobilePositions[key] = urls.map(function (_, index) {
          return safeProductPhotoPositionForSave((block._variantMobilePositions || [])[index]);
        });
      }
    });

    var firstPrice = sizes[0][1];
    var firstMrp = sizes[0][2];
    var firstUnit = sizes[0][0];

    /* Product Studio: preserve all existing highlights up to the backend limit. */
    var highlights = Array.from(modal.querySelectorAll('[data-studio-highlights="en"] input')).map(function(input){return input.value.trim();}).filter(Boolean);
    var highlightsTa = Array.from(modal.querySelectorAll('[data-studio-highlights="ta"] input')).map(function(input){return input.value.trim();}).filter(Boolean);

    /* Gallery — read all image slots in order */
    var imgs = [];
    modal.querySelectorAll('.p-img-value').forEach(function (el) {
      if (el.value) imgs.push(el.value);
    });

    return {
      name: name,
      ta: modal.querySelector('#pTa').value.trim() || '',
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, ''),
      cat: cat,
      price: firstPrice,
      mrp: firstMrp,
      unit: firstUnit,
      rating: parseFloat(modal.querySelector('#pRating').value) || 4.5,
      reviews: 0,
      badge: modal.querySelector('#pBadge').value.trim() || '',
      img: (variantImages[firstUnit] && variantImages[firstUnit][0]) || imgs[0] || '',
      images: imgs,
      variant_images: variantImages,
      variant_image_scales: variantImageScales,
      variant_image_positions: variantImagePositions,
      variant_image_mobile_scales: variantImageMobileScales,
      variant_image_mobile_positions: variantImageMobilePositions,
      desc: modal.querySelector('#pDesc').value.trim() || '',
      desc_ta: modal.querySelector('#pDescTa').value.trim() || '',
      stock: modal.querySelector('#pStock').checked,
      sizes: sizes,
      highlights: highlights,
      highlights_ta: highlightsTa,
      custom: true
    };
  }

  /* Product writes are server-only, checked by the approved-admin allowlist.
     IMPORTANT: a successfully answered POST is not proof that older Edge Function
     versions stored the newly introduced Tamil fields. Confirm the returned DB row. */
  function upsertProductToSupabase(p, originalSlug) {
    return demoAdminRequest('admin-product-upsert', {
      product: p,
      originalSlug: originalSlug || null
    }).then(function (response) {
      var details = response && response.product && response.product.admin_details;
      var expectedDesc = (p.desc_ta || '').trim();
      var actualDesc = details && typeof details.desc_ta === 'string'
        ? details.desc_ta.trim() : '';
      var expectedHighlights = Array.isArray(p.highlights_ta) ? p.highlights_ta : [];
      var actualHighlights = details && Array.isArray(details.highlights_ta)
        ? details.highlights_ta : [];
      var mismatch = expectedDesc !== actualDesc;
      for (var i = 0; i < Math.max(expectedHighlights.length, actualHighlights.length); i++) {
        if (String(expectedHighlights[i] || '').trim() !== String(actualHighlights[i] || '').trim()) {
          mismatch = true;
          break;
        }
      }
      if (mismatch) {
        throw new Error('Tamil fields NOT saved in Supabase. The deployed demo-payment-kit Edge Function may be an old version. Open Supabase > Edge Functions > demo-payment-kit > Code, apply the Tamil patch and click Deploy updates. Then reload and save again.');
      }
      var expectedScales = p.variant_image_scales || {};
      var actualScales = details && details.variant_image_scales;
      if (Object.keys(expectedScales).some(function (key) {
        var exp = expectedScales[key];
        var got = actualScales && actualScales[key];
        return !Array.isArray(got) || got.length !== exp.length || exp.some(function (n, i) {
          return Number(n) !== Number(got[i]);
        });
      })) {
        throw new Error('Image size settings were NOT saved. Deploy the updated demo-payment-kit Edge Function before saving size adjustments.');
      }
      var expectedPositions = p.variant_image_positions || {};
      var actualPositions = details && details.variant_image_positions;
      if (Object.keys(expectedPositions).some(function (key) {
        var exp = expectedPositions[key];
        var got = actualPositions && actualPositions[key];
        return !Array.isArray(got) || got.length !== exp.length || exp.some(function (pos, i) {
          return !got[i] || Number(got[i].x) !== pos.x || Number(got[i].y) !== pos.y || (got[i].background || '') !== (pos.background || '');
        });
      })) {
        throw new Error('Image position settings were NOT saved. Deploy the updated demo-payment-kit Edge Function before saving alignments.');
      }
      var expectedMobileScales = p.variant_image_mobile_scales || {};
      var actualMobileScales = details && details.variant_image_mobile_scales;
      if (Object.keys(expectedMobileScales).some(function (key) {
        var exp = expectedMobileScales[key], got = actualMobileScales && actualMobileScales[key];
        return !Array.isArray(got) || got.length !== exp.length || exp.some(function (n, i) { return Number(n) !== Number(got[i]); });
      })) {
        throw new Error('Mobile image zoom was NOT saved. Deploy the updated demo-payment-kit Edge Function and try again.');
      }
      var expectedMobilePositions = p.variant_image_mobile_positions || {};
      var actualMobilePositions = details && details.variant_image_mobile_positions;
      if (Object.keys(expectedMobilePositions).some(function (key) {
        var exp = expectedMobilePositions[key], got = actualMobilePositions && actualMobilePositions[key];
        return !Array.isArray(got) || got.length !== exp.length || exp.some(function (pos, i) {
          return !got[i] || Number(got[i].x) !== pos.x || Number(got[i].y) !== pos.y || (got[i].background || '') !== (pos.background || '');
        });
      })) {
        throw new Error('Mobile image position was NOT saved. Deploy the updated demo-payment-kit Edge Function and try again.');
      }
      return response;
    });
  }
  function deleteProductFromSupabase(p) {
    return demoAdminRequest('admin-product-delete', { slug: p.slug });
  }
  function fetchProductsFromSupabase() {
    return demoAdminRequest('admin-products', {}).then(function (res) {
      if (!Array.isArray(res.products)) throw new Error('Invalid products response from admin backend.');
      return res.products.map(function (r) {
        var meta = r.admin_details && typeof r.admin_details === 'object' ? r.admin_details : {};
        var sizes = Array.isArray(meta.sizes) && meta.sizes.length ? meta.sizes :
          [[r.unit || '1 pack', Number(r.price) || 0, Number(r.mrp) || Number(r.price) || 0]];
        var images = Array.isArray(meta.images) ? meta.images.filter(Boolean) : [];
        var img = r.image_url || meta.img || '';
        if (!images.length && img) images.push(img);
        return {
          id: r.id, slug: r.slug, name: r.name || '', ta: meta.ta || '',
          cat: r.category_slug || '', price: Number(r.price) || 0,
          mrp: Number(r.mrp) || Number(r.price) || 0,
          unit: r.unit || '', stock: r.in_stock !== false,
          rating: Number(meta.rating) || 4.5, reviews: Number(meta.reviews) || 0,
          badge: meta.badge || '', desc: r.description || '',
          desc_ta: typeof meta.desc_ta === 'string' ? meta.desc_ta : '',
          img: img, images: images, sizes: sizes,
          variant_images: meta.variant_images && typeof meta.variant_images === 'object' ? meta.variant_images : {},
          variant_image_scales: meta.variant_image_scales && typeof meta.variant_image_scales === 'object' ? meta.variant_image_scales : {},
          variant_image_positions: meta.variant_image_positions && typeof meta.variant_image_positions === 'object' ? meta.variant_image_positions : {},
          variant_image_mobile_scales: meta.variant_image_mobile_scales && typeof meta.variant_image_mobile_scales === 'object' ? meta.variant_image_mobile_scales : {},
          variant_image_mobile_positions: meta.variant_image_mobile_positions && typeof meta.variant_image_mobile_positions === 'object' ? meta.variant_image_mobile_positions : {},
          highlights: Array.isArray(meta.highlights) ? meta.highlights : [],
          highlights_ta: Array.isArray(meta.highlights_ta) ? meta.highlights_ta : [],
          custom: !!meta.custom
        };
      });
    });
  }
  /* openModal is synchronous. Keep dialog open while awaiting the backend. */
  function productSaveInModal(modal, request, successMessage) {
    var button = modal.querySelector('[data-save]');
    if (!button || button.disabled) return false;
    button.disabled = true;
    var oldLabel = button.textContent;
    button.textContent = 'Saving…';
    request.then(function () {
      if (modal.parentNode) modal.remove();
      toast(successMessage);
      if (pageTitle.textContent === 'Products') renderProducts();
    }).catch(function (error) {
      var message = error.message || String(error);
      toast('Supabase product operation failed: ' + message, 'error');
      // Keep a persistent, readable error above the Save buttons.
      var inlineError = modal.querySelector('[data-product-save-error]');
      if (!inlineError) {
        inlineError = document.createElement('div');
        inlineError.setAttribute('data-product-save-error', '');
        inlineError.setAttribute('role', 'alert');
        inlineError.style.cssText = 'margin:8px 16px;padding:10px 12px;border:1px solid #f1aeaa;background:#fff4f3;color:#a62920;border-radius:8px;font-size:13px;line-height:1.6;';
        var footer = modal.querySelector('.modal__foot');
        if (footer && footer.parentNode) footer.parentNode.insertBefore(inlineError, footer);
        else modal.appendChild(inlineError);
      }
      inlineError.textContent = message;
      button.disabled = false;
      button.textContent = oldLabel;
    });
    return false;
  }

  /* ---- Supabase error → human hint (RLS / missing table etc.) ---- */
  function syncErrorHint(err) {
    var msg = (err && (err.message || err.msg)) || String(err);
    var code = String((err && (err.code || err.status)) || '');
    if (code === '42501' || /row-level security|permission denied|unauthorized/i.test(msg)) {
      /* Never recommend restoring public write policies. */
      openRlsFixModal();
      return msg + ' — Catalog writes require a server-side approved-admin endpoint. Do not restore public write policies.';
    }
    if (code === 'PGRST205' || /schema cache|does not exist|Could not find the table/i.test(msg)) {
      return msg + ' — Ask an administrator to review the backend schema; do not run legacy public-write schema scripts.';
    }
    return msg;
  }

  /* Category writes are backend-only. Browser localStorage is never proof of a save. */
  function upsertCategoryToSupabase(c, originalSlug) {
    return demoAdminRequest('admin-category-upsert', {
      category: { slug: c.slug, name: c.name, ta: c.ta, blurb: c.blurb, img: c.img, mobile_icon: c.mobile_icon, parent_slug: c.parent_slug || null, image_alignment: safeCategoryAlignment(c.image_alignment) },
      originalSlug: originalSlug || null
    });
  }
  function deleteCategoryFromSupabase(slug) {
    return demoAdminRequest('admin-category-delete', { slug: slug });
  }
  function fetchCategoriesFromSupabase(adminListOrder) {
    return demoAdminRequest('admin-categories', adminListOrder ? { adminListOrder: true } : {}).then(function (res) {
      if (!Array.isArray(res.categories)) throw new Error('Invalid categories response from backend');
      return res.categories.map(function (r) {
        return {
          id: r.id, slug: r.slug, name: r.name || '', ta: r.name_tamil || '',
          blurb: r.description || '', img: r.image_url || '', icon: r.icon || '',
          parent_slug: r.parent_slug || null,
          image_alignment: safeCategoryAlignment(r.image_alignment),
          order_index: r.order_index || 0
        };
      });
    });
  }
  /* Legacy RLS fix SQL is deliberately not offered to admins. */
  var _rlsFixShown = false;

  function openRlsFixModal() {
    // The legacy popup offered public-write SQL; do not expose that path.
    if (_rlsFixShown || document.querySelector('.modal-overlay')) return;
    _rlsFixShown = true;
    openModal('Catalog sync unavailable',
      '<p>Public catalog writes must remain disabled. Do not restore legacy write policies.</p>' +
      '<p>Product sync needs a server-side approved-admin endpoint, tested on staging first.</p>', null);
  }

  /* Never bulk-upload browser-only data to a production catalog. */
  function syncCatalogToSupabase() { renderProducts(); }
  var productsRequestId = 0;
  function renderProducts() {
    var requestId = ++productsRequestId;
    content.innerHTML = '<p role="status">Loading products from Supabase…</p>';
    Promise.all([fetchProductsFromSupabase(), fetchCategoriesFromSupabase(true)]).then(function (result) {
      if (requestId !== productsRequestId || pageTitle.textContent !== 'Products') return;
      var products = result[0], cats = result[1];
      if (SITE) { SITE.products = products; SITE.categories = cats; }
      renderProductsWithData(products, cats);
    }).catch(function (error) {
      if (requestId !== productsRequestId || pageTitle.textContent !== 'Products') return;
      content.innerHTML = '<div role="alert" style="padding:18px;background:#fff4f0;border:1px solid #f6b6a9;border-radius:9px">' +
        '<h3>Could not load products from Supabase</h3><p>' + escHtml(error.message || String(error)) + '</p>' +
        '<p>Product changes are disabled until the approved-admin backend is available. No data was modified.</p>' +
        '<button id="retryProductsBtn" class="btn-sm">Retry</button></div>';
      $('#retryProductsBtn').addEventListener('click', renderProducts);
    });
  }
  function renderProductsWithData(allProducts, cats) {
    var catCounts = {};
    allProducts.forEach(function (p) { catCounts[p.cat] = (catCounts[p.cat] || 0) + 1; });
    var catPills = '<button class="cat-pill is-active" data-cat-filter="all">All <span class="cat-pill__count">' + allProducts.length + '</span></button>';
    var orderedCats = orderedCategoryTree(cats);
    orderedCats.forEach(function (entry) {
      var c = entry.category;
      var descendants = descendantsOfCategory(cats, c.slug);
      var count = Object.keys(descendants).reduce(function (total, slug) { return total + (catCounts[slug] || 0); }, 0);
      catPills += '<button type="button" class="cat-pill" data-cat-filter="' + escHtml(c.slug) + '">' +
        escHtml(Array(Math.min(entry.depth, 12) + 1).join('↳ ') + c.name) + ' <span class="cat-pill__count">' + count + '</span></button>';
    });
   

    content.innerHTML =
      '<div class="page-toolbar">' +
      '<div class="search-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      '<input type="text" id="prodSearch" placeholder="Search products..."></div>' +
      '<button class="btn-sm" id="syncSupabaseBtn">↻ Refresh</button>' +
      '<button class="btn-sm btn-sm--primary" id="addProductBtn">+ Add Product</button>' +
      '</div>' +
      '<p role="status" class="small muted">Products loaded from Supabase. Add, Edit and Delete save to the approved-admin backend. Older browser-only edits are not uploaded automatically.</p>' +
      '<p class="small muted">In All (with search cleared), hold and drag a card to the left or right of another card to rearrange products. Drop on a category name above to change category. The order is saved to Supabase.</p><div class="cat-pills-bar" id="catPillsBar">' + catPills + '</div>' +
      '<div class="product-grid" id="productGrid"></div>';

    var activeCat = 'all', activeQ = '';
    function applyFilters() {
      var list = allProducts;
      if (activeCat !== 'all') list = list.filter(function (p) {
        if (activeCat === '__custom__') return p.custom;
        if (p.cat === activeCat) return true;
        return !!descendantsOfCategory(cats, activeCat)[p.cat];
      });
      if (activeQ) list = list.filter(function (p) {
        return p.name.toLowerCase().indexOf(activeQ) > -1 || p.cat.toLowerCase().indexOf(activeQ) > -1;
      });
      var selectedCategory = cats.find(function (c) { return c.slug === activeCat; });
      renderProductGrid(list, selectedCategory ? selectedCategory.name : '');
    }
    renderProductGrid(allProducts);
    var movingProduct = false;
    var pills = $('#catPillsBar'), productGrid = $('#productGrid');
    function productDragClear() {
      pills.querySelectorAll('[data-cat-filter]').forEach(function(b){b.classList.remove('v123-drop-target');});
      productGrid.querySelectorAll('.v126-before,.v126-after,.v126-dragging').forEach(function(c){c.classList.remove('v126-before','v126-after','v126-dragging');});
    }
    var draggedSlug = null;
    function canReorder() { return activeCat === 'all' && !activeQ && !movingProduct; }
    function clearInsert() { productGrid.querySelectorAll('.v126-before,.v126-after').forEach(function(c){c.classList.remove('v126-before','v126-after');}); }
    function insertion(e) {
      var card = e.target.closest('.product-admin-card');
      if (!card) {
        var cards=productGrid.querySelectorAll('.product-admin-card');
        if(e.target===productGrid && cards.length) return {slug:cards[cards.length-1].dataset.slug,after:true,card:cards[cards.length-1]};
        return null;
      }
      if(card.dataset.slug===draggedSlug) return null;
      var rect=card.getBoundingClientRect();
      return {slug:card.dataset.slug,after:e.clientX>=rect.left+rect.width/2,card:card};
    }
    productGrid.addEventListener('dragover',function(e){
      if(!canReorder() || !draggedSlug || !Array.from(e.dataTransfer.types).includes('application/x-so-product')) return;
      clearInsert(); var target=insertion(e); if(!target)return;
      e.preventDefault();e.dataTransfer.dropEffect='move';target.card.classList.add(target.after?'v126-after':'v126-before');
    });
    productGrid.addEventListener('dragleave',function(e){if(!productGrid.contains(e.relatedTarget))clearInsert();});
    productGrid.addEventListener('drop',function(e){
      if(!canReorder() || !draggedSlug)return;
      var from=e.dataTransfer.getData('application/x-so-product'), target=insertion(e);
      if(from!==draggedSlug || !target)return;
      e.preventDefault();productDragClear();
      var expected=allProducts.map(function(x){return x.slug;});
      var order=expected.filter(function(x){return x!==from;});
      var at=order.indexOf(target.slug);if(at<0)return;
      order.splice(at+(target.after?1:0),0,from);
      if(order.join('\n')===expected.join('\n'))return;
      movingProduct=true;productGrid.setAttribute('aria-busy','true');
      demoAdminRequest('admin-product-reorder',{expected:expected,order:order}).then(function(){
        var bySlug=new Map(allProducts.map(function(x){return [x.slug,x];}));
        allProducts.splice.apply(allProducts,[0,allProducts.length].concat(order.map(function(slug){return bySlug.get(slug);}))); 
        toast('Product order saved in Supabase!');
        if(productGrid.isConnected)applyFilters();
      }).catch(function(err){toast('Product order not saved: '+err.message,'error');})
        .finally(function(){movingProduct=false;productGrid.removeAttribute('aria-busy');});
    });
    productGrid.addEventListener('dragstart', function(e) {
      var card = e.target.closest('.product-admin-card');
      if (!card || movingProduct || e.target.closest('button,a,input')) {e.preventDefault();return;}
      draggedSlug=card.dataset.slug; card.classList.add('v126-dragging'); e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('application/x-so-product',card.dataset.slug); e.dataTransfer.setData('text/plain',card.dataset.slug);
    });
    productGrid.addEventListener('dragend', function(){draggedSlug=null;productDragClear();});
    pills.addEventListener('dragover', function(e) {
      var b=e.target.closest('[data-cat-filter]');
      if (!b || b.dataset.catFilter==='all' || movingProduct || !Array.from(e.dataTransfer.types).includes('application/x-so-product')) return;
      e.preventDefault();e.dataTransfer.dropEffect='move';productDragClear();b.classList.add('v123-drop-target');
    });
    pills.addEventListener('dragleave',function(e){if(!pills.contains(e.relatedTarget))productDragClear();});
    pills.addEventListener('drop',function(e){
      var b=e.target.closest('[data-cat-filter]');productDragClear();
      if(!b||b.dataset.catFilter==='all'||movingProduct)return;
      var slug=e.dataTransfer.getData('application/x-so-product'), p=allProducts.find(function(x){return x.slug===slug;});
      if(!p||p.cat===b.dataset.catFilter)return;
      e.preventDefault();movingProduct=true;
      var target=b.dataset.catFilter;
      demoAdminRequest('admin-product-move',{slug:slug,expectedCategory:p.cat||null,categorySlug:target}).then(function(){
        toast('Product moved to category in Supabase!');if(pageTitle.textContent==='Products')renderProducts();
      }).catch(function(err){toast('Product not moved: '+err.message,'error');}).finally(function(){movingProduct=false;});
    });
    $('#syncSupabaseBtn').addEventListener('click', renderProducts);
    $('#prodSearch').addEventListener('input', function () {
      activeQ = this.value.toLowerCase();
      applyFilters();
    });
    $$('[data-cat-filter]', content).forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('[data-cat-filter]', content).forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        activeCat = btn.getAttribute('data-cat-filter');
        applyFilters();
      });
    });
    $('#addProductBtn').addEventListener('click', function () {
      var modal = openModal('Add New Product', getProductFormHTML(), function (m) {
        var p = readProductForm(m);
        if (!p) return false;
        if (!p.slug) { toast('Use an English product name to create a slug.', 'error'); return false; }
        if (allProducts.some(function (item) { return item.slug === p.slug; })) {
          toast('A product with this name already exists.', 'error'); return false;
        }
        return productSaveInModal(m, upsertProductToSupabase(p), 'Product added to Supabase successfully!');
      });
      initImageUpload(modal);
      initSizeVariants(modal);
      initProductStudio(modal);
    });
  }

  function renderProductGrid(products, selectedCategoryName) {
    var grid = $('#productGrid');
    if (!grid) return;
    if (products.length === 0) {
      var emptyHint = selectedCategoryName
        ? 'No products in ' + escHtml(selectedCategoryName) + ' yet (or none match your search). Click + Add Product and choose this category.'
        : 'Try a different search term or add a new product.';
      grid.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/></svg><h4>No products found</h4><p>' + emptyHint + '</p></div>';
      return;
    }
    grid.innerHTML = products.map(function (p, idx) {
      var imgSrc = escHtml(p.img || 'assets/img/products/' + p.slug + '.jpg');
      var isCustom = p.custom === true;
      var uid = p.slug + '__' + idx;
      return '<div class="product-admin-card" draggable="true" data-slug="' + escHtml(p.slug) + '" data-uid="' + uid + '" data-custom="' + (isCustom ? '1' : '0') + '">' +
        '<div class="product-admin-card__img">' +
        '<img draggable="false" src="' + imgSrc + '" alt="' + escHtml(p.name) + '" onerror="this.parentElement.style.background=\'#e6f0e0\';this.style.display=\'none\'">' +
        (p.badge ? '<span class="product-admin-card__badge">' + escHtml(p.badge) + '</span>' : '') +
        (isCustom ? '<span class="product-admin-card__badge" style="background:#3b82f6;right:8px;left:auto">Custom</span>' : '') +
        '</div>' +
        '<div class="product-admin-card__body">' +
        '<div class="product-admin-card__name">' + escHtml(p.name) + '</div>' +
        '<div class="product-admin-card__cat">' + escHtml(p.cat) + '</div>' +
        '<div class="product-admin-card__price"><b>' + money(p.price) + '</b>' +
        (p.mrp > p.price ? '<s>' + money(p.mrp) + '</s>' : '') +
        '</div>' +
        '<div class="product-admin-card__meta">' +
        '<span class="product-admin-card__rating">★ ' + p.rating + ' (' + (p.reviews || 0) + ')</span>' +
        '<span class="product-admin-card__stock ' + (p.stock !== false ? 'in' : 'out') + '">' +
        (p.stock !== false ? '● In Stock' : '● Out of Stock') + '</span>' +
        '</div>' +
        '<div class="product-admin-card__actions">' +
        '<button class="btn-sm" data-edit-uid="' + uid + '">✏️ Edit</button>' +
        '<button class="btn-sm btn-sm--danger" data-del-uid="' + uid + '">🗑️ Delete</button>' +
        '</div>' +
        '</div></div>';
    }).join('');

    // Build a lookup from uid to product
    var productsByUid = {};
    products.forEach(function (p, idx) {
      productsByUid[p.slug + '__' + idx] = p;
    });

  // Edit: preserve the original slug and save to Supabase before closing.
  $$('[data-edit-uid]', grid).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var product = productsByUid[btn.getAttribute('data-edit-uid')];
      if (!product) return;
      var slug = product.slug;
      var modal = openModal('Edit Product — ' + escHtml(product.name), getProductFormHTML(product), function (m) {
        var updated = readProductForm(m);
        if (!updated) return false;
        updated.slug = slug;
        updated.reviews = product.reviews || 0;
        updated.custom = product.custom;
        return productSaveInModal(m, upsertProductToSupabase(updated, slug), 'Product updated in Supabase!');
      });
      initImageUpload(modal);
      initSizeVariants(modal, product);
      initProductStudio(modal, product);
    });
  });

  // Delete: server blocks deletion if product is referenced by orders.
  $$('[data-del-uid]', grid).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var product = productsByUid[btn.getAttribute('data-del-uid')];
      if (!product) return;
      openModal('Delete Product',
        '<p>Delete <b>' + escHtml(product.name) + '</b> from Supabase? This cannot be undone.</p>',
        function (modal) {
          return productSaveInModal(modal, deleteProductFromSupabase(product), 'Product deleted from Supabase!');
        }, 'Delete');
    });
  });
}


  /* ============================================================ CATEGORIES */

  // Keep category edits as visual metadata; never destructively crop the uploaded file.
  function safeCategoryAlignment(value) {
    value = value && typeof value === 'object' ? value : {};
    function bound(n, min, max, fallback) {
      n = Number(n);
      return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
    }
    return { scale: bound(value.scale, 1, 160, 100), x: bound(value.x, -50, 50, 0), y: bound(value.y, -50, 50, 0) };
  }
  function categoryImageTransform(value) {
    var a = safeCategoryAlignment(value);
    return 'translate(' + a.x + '%, ' + a.y + '%) scale(' + (a.scale / 100) + ')';
  }
  function categoryAlignmentFromForm(modal) {
    return safeCategoryAlignment({
      scale: modal.querySelector('#catAlignScale').value,
      x: modal.querySelector('#catAlignX').value,
      y: modal.querySelector('#catAlignY').value
    });
  }

  // Any category may have nested subcategories. Only the image/content of a
  // category is edited by its own form; a parent is never modified implicitly.
  // Avoid showing descendants as possible parents, preventing cycles in the UI.
  function orderedCategoryTree(cats) {
    var out = [], seen = Object.create(null);
    function visit(parentSlug, depth) {
      cats.filter(function (c) { return (c.parent_slug || '') === parentSlug; }).forEach(function (cat) {
        if (seen[cat.slug]) return;
        seen[cat.slug] = true;
        out.push({ category: cat, depth: depth });
        visit(cat.slug, depth + 1);
      });
    }
    visit('', 0);
    cats.forEach(function (c) { if (!seen[c.slug]) { seen[c.slug] = true; out.push({ category: c, depth: 0 }); visit(c.slug, 1); } });
    return out;
  }
  function descendantsOfCategory(cats, slug) {
    var seen = Object.create(null), queue = [slug];
    seen[slug] = true;
    for (var i = 0; i < queue.length; i++) {
      cats.forEach(function (c) {
        if (c.parent_slug === queue[i] && !seen[c.slug]) {
          seen[c.slug] = true; queue.push(c.slug);
        }
      });
    }
    return seen;
  }
  // Parent choices come from approved-admin Supabase data, not demo seeds.
  function getCategoryFormHTML(c, cats, defaultParentSlug) {
    c = c || {};
    cats = cats || [];
    var parentSlug = c.parent_slug || defaultParentSlug || '';
    var excluded = c.slug ? descendantsOfCategory(cats, c.slug) : Object.create(null);
    var parentOptions = orderedCategoryTree(cats).filter(function (entry) { return !excluded[entry.category.slug]; }).map(function (entry) {
      var row = entry.category;
      return '<option value="' + escHtml(row.slug) + '"' + (parentSlug === row.slug ? ' selected' : '') + '>' +
        escHtml(Array(Math.min(entry.depth, 12) + 1).join('— ') + row.name) + '</option>';
    }).join('');
    var hasImg = !!c.img;
    var categoryAlign = safeCategoryAlignment(c.image_alignment);
    var imgStyle = hasImg ? 'display:none;' : '';
    var previewStyle = hasImg ? 'display:block;' : 'display:none;';
    return '<div class="form-group"><label for="catType">Category Type *</label>' +
      '<select class="form-control" id="catType"><option value="main"' + (!parentSlug ? ' selected' : '') + '>Main Category</option><option value="sub"' + (parentSlug ? ' selected' : '') + '>Subcategory</option></select></div>' +
      '<div class="form-group" id="catParentWrap" style="' + (parentSlug ? '' : 'display:none;') + '"><label for="catParentSlug">Parent Category *</label>' +
      '<select class="form-control" id="catParentSlug"><option value="">Select Parent Category</option>' + parentOptions + '</select>' +
      '<small style="display:block;margin-top:5px;color:#6a7c6f">This subcategory appears under the selected Parent Category (any level).</small></div>' +
      '<div class="form-group"><label>Category Name *</label><input class="form-control" id="catName" maxlength="120" placeholder="e.g. Spices" value="' + escHtml(c.name || '') + '"></div>' +
      '<div class="form-group"><label>Tamil Name</label><input class="form-control" id="catTa" maxlength="150" placeholder="e.g. மசாலா பொருட்கள்" value="' + escHtml(c.ta || '') + '"></div>' +
      '<div class="form-group"><label>Description</label><textarea class="form-control" id="catDesc" maxlength="2000" placeholder="Brief description...">' + escHtml(c.blurb || '') + '</textarea></div>' +
      '<div class="form-group"><label>Category Image</label>' +
      '<input type="hidden" id="catImg" value="' + escHtml(c.img || '') + '">' +
      '<input type="hidden" id="catAlignScale" value="' + categoryAlign.scale + '">' +
      '<input type="hidden" id="catAlignX" value="' + categoryAlign.x + '">' +
      '<input type="hidden" id="catAlignY" value="' + categoryAlign.y + '">' +
      '<input type="file" id="catImgFile" accept="image/*" style="display:none">' +
      '<div id="catImgDropzone" style="' + imgStyle + 'border:2px dashed #ccd5cc;border-radius:10px;padding:28px 16px;text-align:center;cursor:pointer;transition:border-color .2s,background .2s">' +
      '<div style="font-size:13px;font-weight:600;color:#3f5045">Click to upload or drag &amp; drop</div>' +
      '<div style="font-size:11px;color:#92a096;margin-top:4px">PNG / JPG / WebP up to 5MB · best 800×600 px</div>' +
      '</div>' +
      '<div id="catImgPreview" style="' + previewStyle + 'position:relative;border-radius:10px;overflow:hidden;border:1px solid #e2e8e0;margin-top:6px">' +
      '<div style="position:relative;overflow:hidden;width:min(100%,260px);aspect-ratio:1;margin:12px auto;background:#fff;border-radius:50%"><img id="catImgThumb" src="' + escHtml(c.img || '') + '" role="button" tabindex="0" aria-label="Adjust category image size and position" title="Click or press Enter to adjust image" style="width:100%;height:100%;object-fit:cover;border-radius:0;display:block;cursor:zoom-in;transform-origin:center center;" alt="Category preview"></div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#f8f9f6">' +
      '<span id="catImgInfo" style="font-size:11px;color:#6f7d72">Click image to zoom/move inside the fixed circle</span>' +
      '<button type="button" id="catImgRemove" style="font-size:11px;font-weight:600;color:#dc3545;background:none;border:none;cursor:pointer;padding:2px 6px">✕ Remove</button>' +
      '</div><div style="padding:6px 12px;background:#f8f9f6;text-align:center"><button type="button" id="catImgAdjust" style="color:#176b37;border:1px solid #9abb9e;padding:7px 12px;background:white;border-radius:7px;cursor:pointer">↗ Adjust Image Size &amp; Position</button></div></div></div>' +
      '<div class="form-group"><label>Mobile menu icon (SVG)</label><input type="hidden" id="catMobileIcon" value="' + escHtml(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(c.icon || '') ? c.icon : '') + '"><input type="file" class="form-control" id="catMobileIconFile" accept=".svg,image/svg+xml"><div style="display:flex;align-items:center;gap:10px;margin-top:8px"><span style="width:38px;height:38px;border-radius:50%;background:#307323;display:grid;place-items:center;overflow:hidden"><img id="catMobileIconPreview" alt="" style="width:30px;height:30px;object-fit:contain;filter:brightness(0) invert(1)"></span><button type="button" class="btn-sm" id="catMobileIconRemove">Remove icon</button><small id="catMobileIconStatus">Separate from category photo. SVG with transparent background, max 1 MB.</small></div></div>' +
      ('<div class="form-group" id="catExtraSubWrap" style="margin-top:20px;border-top:1px solid #e1e8df;padding-top:16px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><label style="margin:0">More Subcategories (optional)</label>' +
      '<button type="button" id="catAddExtraSub" class="btn-sm" style="border:1px solid #21743c;color:#176b37;background:white">+ Add Another Subcategory</button></div>' +
      '<small style="display:block;color:#68796a;margin:6px 0 12px">Add as many subcategories as needed under this category. When creating a new subcategory, extra rows are siblings under its chosen parent. Each has its own name, Tamil name, description and optional image.</small>' +
      '<div id="catExtraSubList" aria-live="polite"></div><p id="catBatchSaveStatus" role="status" style="color:#536b56;margin-top:8px;font-size:12px"></p></div>');
  }


  function initCategoryHierarchyFields(modal) {
    var kind = modal.querySelector('#catType');
    var parent = modal.querySelector('#catParentSlug');
    var wrap = modal.querySelector('#catParentWrap');
    function update() {
      var isSub = kind.value === 'sub';
      wrap.style.display = isSub ? '' : 'none';
      parent.required = isSub;
      parent.disabled = !isSub;
      if (!isSub) parent.value = '';
    }
    kind.addEventListener('change', update);
    update();
  }

  // Repeating subcategory rows are UI-only until the approved-admin Save succeeds.
  // No child writes go through public Supabase APIs or localStorage.
  function initAdditionalSubcategoryRows(modal) {
    var add = modal.querySelector('#catAddExtraSub');
    var list = modal.querySelector('#catExtraSubList');
    if (!add || !list) return;
    var count = 0;
    function addRow() {
      count++;
      var row = document.createElement('div');
      row.setAttribute('data-extra-sub-row', '');
      row.style.cssText = 'border:1px solid #dce7db;background:#f8fbf6;border-radius:12px;padding:14px;margin-bottom:12px';
      row.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">' +
        '<strong data-sub-heading>Subcategory ' + count + '</strong>' +
        '<button type="button" data-remove-extra class="btn-sm" style="color:#b43c38">Remove</button></div>' +
        '<div class="form-group"><label>Subcategory Name *</label><input class="form-control" maxlength="120" data-extra-name placeholder="e.g. Mappillai Samba Rice"></div>' +
        '<div class="form-group"><label>Tamil Name</label><input class="form-control" maxlength="150" data-extra-ta placeholder="தமிழ் பெயர்"></div>' +
        '<div class="form-group"><label>Description</label><textarea class="form-control" maxlength="2000" data-extra-desc placeholder="Brief description..."></textarea></div>' +
        '<div class="form-group"><label>Image (optional)</label>' +
        '<input type="file" accept="image/png,image/jpeg,image/webp" data-extra-image-file class="form-control">' +
        '<small style="display:block;color:#708071;margin:5px 0">PNG/JPG/WebP up to 5 MB. The uploaded image is compressed before saving.</small>' +
        '<img data-extra-image-preview alt="Subcategory image preview" style="display:none;max-width:120px;max-height:100px;object-fit:contain;margin-top:8px;background:white;border-radius:8px;border:1px solid #e2e8e0"></div>';
      row._categoryImage = '';
      row._categoryImagePending = false;
      row.querySelector('[data-remove-extra]').addEventListener('click', function () {
        if (row.getAttribute('data-extra-saved') === 'true') return;
        row.remove();
        Array.from(list.querySelectorAll('[data-extra-sub-row]')).forEach(function (item, index) {
          item.querySelector('[data-sub-heading]').textContent = 'Subcategory ' + (index + 1);
        });
      });
      row.querySelector('[data-extra-image-file]').addEventListener('change', function (event) {
        var file = event.target.files && event.target.files[0];
        var preview = row.querySelector('[data-extra-image-preview]');
        row._categoryImage = '';
        preview.style.display = 'none';
        if (!file) return;
        if (!/^(image\/png|image\/jpeg|image\/webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
          toast('Select a PNG/JPG/WebP image under 5 MB.', 'error');
          event.target.value = '';
          return;
        }
        row._categoryImagePending = true;
        var url = URL.createObjectURL(file);
        var image = new Image();
        image.onload = function () {
          try {
            var width = image.naturalWidth, height = image.naturalHeight;
            var ratio = Math.min(1, 800 / width, 600 / height);
            var canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(width * ratio));
            canvas.height = Math.max(1, Math.round(height * ratio));
            var context = canvas.getContext('2d');
            context.fillStyle = '#fff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            row._categoryImage = encodeImage(canvas, IMG_KB.category);
            preview.src = row._categoryImage;
            preview.style.display = 'block';
          } catch (error) {
            row._categoryImage = '';
            toast('Could not process the subcategory image.', 'error');
          } finally {
            row._categoryImagePending = false;
            URL.revokeObjectURL(url);
          }
        };
        image.onerror = function () {
          row._categoryImagePending = false;
          URL.revokeObjectURL(url);
          toast('Could not read the subcategory image.', 'error');
        };
        image.src = url;
      });
      list.appendChild(row);
      row.querySelector('[data-extra-name]').focus();
    }
    add.addEventListener('click', addRow);
  }

  function collectAdditionalSubcategories(modal, primary, cats, originalSlug) {
    var rows = Array.from(modal.querySelectorAll('[data-extra-sub-row]'));
    if (!rows.length) return [];
    var parentSlug = originalSlug ? primary.slug : (primary.parent_slug || primary.slug);
    if (!parentSlug) { toast('Choose a Parent Category first.', 'error'); return null; }
    var used = Object.create(null);
    used[primary.slug] = true;
    cats.forEach(function (c) { if (c.slug !== originalSlug) used[c.slug] = true; });
    var extra = [];
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var name = row.querySelector('[data-extra-name]').value.trim();
      if (!name) { toast('Enter a name for Subcategory ' + (i + 1) + '.', 'error'); row.querySelector('[data-extra-name]').focus(); return null; }
      if (row._categoryImagePending) { toast('Please finish uploading the image for ' + name + '.', 'error'); return null; }
      var base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      var slug = parentSlug + '-' + base;
      if (!base || slug.length > 90) { toast('Use a shorter English name for ' + name + '.', 'error'); return null; }
      if (used[slug] && row.getAttribute('data-extra-saved') !== 'true') { toast('Duplicate subcategory: ' + name, 'error'); return null; }
      used[slug] = true;
      extra.push({ row: row, category: {
        slug: slug, name: name, ta: row.querySelector('[data-extra-ta]').value.trim(),
        blurb: row.querySelector('[data-extra-desc]').value.trim(), img: row._categoryImage || '',
        parent_slug: parentSlug, image_alignment: { scale: 100, x: 0, y: 0 }
      } });
    }
    return extra;
  }

  // An existing approved-admin single-item endpoint is reused sequentially.
  // A partial failure is reported truthfully; previously saved rows are not resent on Retry.
  function saveCategoryAndSubcategories(modal, primary, originalSlug, extra) {
    var button = modal.querySelector('[data-save]');
    if (button.disabled) return false;
    var status = modal.querySelector('#catBatchSaveStatus');
    var originalLabel = button.textContent;
    button.disabled = true;
    Array.from(modal.querySelectorAll('[data-close]')).forEach(function (item) { item.disabled = true; });
    var completed = 0;
    var target = extra.length + (modal.dataset.catPrimarySaved === 'true' ? 0 : 1);
    function update(text) { button.textContent = 'Saving ' + completed + '/' + target + '…'; if (status) status.textContent = text; }
    update('Saving securely to Supabase…');
    var first = modal.dataset.catPrimarySaved === 'true' ? Promise.resolve() : upsertCategoryToSupabase(primary, originalSlug).then(function () {
      modal.dataset.catPrimarySaved = 'true';
      // Primary row is now committed; keep it locked so a retry cannot silently
      // change its parent/name while other rows are still being created.
      ['#catName', '#catTa', '#catDesc', '#catType', '#catParentSlug', '#catImgFile', '#catImgAdjust', '#catImgRemove'].forEach(function (selector) {
        var field = modal.querySelector(selector);
        if (field) field.disabled = true;
      });
      var dropzone = modal.querySelector('#catImgDropzone');
      if (dropzone) dropzone.style.pointerEvents = 'none';
      completed++;
      update('Main Category / first Subcategory saved. Saving additional rows…');
    });
    extra.forEach(function (entry) {
      first = first.then(function () {
        if (entry.row.getAttribute('data-extra-saved') === 'true') return;
        return upsertCategoryToSupabase(entry.category).then(function () {
          entry.row.setAttribute('data-extra-saved', 'true');
          entry.row.style.opacity = '.7';
          entry.row.querySelectorAll('input,textarea,button').forEach(function (element) { element.disabled = true; });
          entry.row.querySelector('[data-sub-heading]').textContent += ' ✓ Saved';
          completed++;
          update('Saved ' + completed + ' of ' + target + '.');
        });
      });
    });
    first.then(function () {
      if (modal.parentNode) modal.remove();
      toast('Category and ' + extra.length + ' additional subcategories saved to Supabase!');
      if (pageTitle.textContent === 'Categories') renderCategories();
    }).catch(function (error) {
      var message = error && error.message ? error.message : String(error);
      if (status) status.textContent = completed + ' saved in this attempt; remaining records were not saved. Fix the error and press Retry Save. ' + message;
      toast('Supabase save stopped: ' + message, 'error');
      button.disabled = false;
      button.textContent = 'Retry Save';
    }).finally(function () {
      Array.from(modal.querySelectorAll('[data-close]')).forEach(function (item) { item.disabled = false; });
      if (!button.disabled && button.textContent !== 'Retry Save') button.textContent = originalLabel;
    });
    return false;
  }

  function initCategoryImageUpload(modal) {
    var mi=modal.querySelector('#catMobileIcon'), mf=modal.querySelector('#catMobileIconFile'), mp=modal.querySelector('#catMobileIconPreview'), ms=modal.querySelector('#catMobileIconStatus');
    if(mi && mf && mp && ms){
      var request=0; function show(){if(mi.value){mp.src=mi.value;mp.hidden=false;}else{mp.removeAttribute('src');mp.hidden=true;}} show();
      mf.addEventListener('change',async function(){var file=mf.files[0];if(!file)return;var id=++request;delete modal.dataset.mobileIconPending;if(!/\.svg$/i.test(file.name)||file.size>1024*1024){ms.textContent='Choose an SVG file under 1 MB.';mf.value='';return;}modal.dataset.mobileIconPending='1';ms.textContent='Processing icon…';var url;
        try {var raw=await file.text();var doc=new DOMParser().parseFromString(raw,'image/svg+xml');if(doc.documentElement.localName!=='svg'||doc.querySelector('parsererror,script,foreignObject,iframe,object,embed'))throw new Error('Invalid SVG');
          // Image-only SVG loading prevents scripts; reject external references and event handlers.
          if(/<!DOCTYPE|<!ENTITY|@import/i.test(raw))throw new Error('Unsupported SVG');
          for(var el of doc.querySelectorAll('*'))for(var a of Array.from(el.attributes)){if(/^on/i.test(a.name)||(/(?:^|:)href$/i.test(a.name)&&!/^#|^data:image\/(?:png|jpeg|webp);base64,/i.test(a.value))||/url\(\s*["']?(?!#)/i.test(a.value))throw new Error('External SVG resources are not supported');}
          url=URL.createObjectURL(new Blob([raw],{type:'image/svg+xml'}));var im=new Image();await new Promise(function(resolve,reject){im.onload=resolve;im.onerror=reject;im.src=url;});if(id!==request)return;var can=document.createElement('canvas');can.width=can.height=96;var ratio=Math.min(96/im.naturalWidth,96/im.naturalHeight);if(!Number.isFinite(ratio)||ratio<=0)throw new Error('Invalid dimensions');var w=im.naturalWidth*ratio,h=im.naturalHeight*ratio;can.getContext('2d').drawImage(im,(96-w)/2,(96-h)/2,w,h);var value=can.toDataURL('image/png');if(value.length>80000)throw new Error('Icon too large');mi.value=value;modal.dataset.mobileIconChanged='1';show();ms.textContent='Icon ready. Save to publish.';
        }catch(err){if(id===request){ms.textContent='Could not process SVG. Use a self-contained SVG.';toast(ms.textContent,'error');}}finally{if(url)URL.revokeObjectURL(url);if(id===request)delete modal.dataset.mobileIconPending;mf.value='';}
      });modal.querySelector('#catMobileIconRemove').addEventListener('click',function(){request++;delete modal.dataset.mobileIconPending;mi.value='';mf.value='';modal.dataset.mobileIconChanged='1';show();ms.textContent='Icon removed. Save to publish.';});
    }
    var fileInput = modal.querySelector('#catImgFile');
    var dropzone = modal.querySelector('#catImgDropzone');
    var preview = modal.querySelector('#catImgPreview');
    var thumb = modal.querySelector('#catImgThumb');
    var info = modal.querySelector('#catImgInfo');
    var removeBtn = modal.querySelector('#catImgRemove');
    var hiddenInput = modal.querySelector('#catImg');
    var adjustBtn = modal.querySelector('#catImgAdjust');
    function updateCategoryPreview() {
      if (SITE && typeof SITE.fitCategoryImage === 'function') {
        SITE.fitCategoryImage(thumb, categoryAlignmentFromForm(modal), true);
      }
    }
    thumb.addEventListener('load', updateCategoryPreview);
    requestAnimationFrame(updateCategoryPreview);
    function resetCategoryAlignment() {
      modal.querySelector('#catAlignScale').value = '100';
      modal.querySelector('#catAlignX').value = '0';
      modal.querySelector('#catAlignY').value = '0';
      updateCategoryPreview();
    }

    // The editor uses the same size + x/y sliders and drag gestures as Product Image Alignment.
    // Apply changes only to the form draft; the outer Save persists to Supabase.
    function openCategoryAlignmentEditor() {
      if (!hiddenInput.value || document.querySelector('[data-category-alignment-editor]')) return;
      var imgUrl = hiddenInput.value;
      var alignment = categoryAlignmentFromForm(modal);
      var layer = document.createElement('div');
      layer.setAttribute('data-category-alignment-editor', '');
      layer.setAttribute('role', 'dialog');
      layer.setAttribute('aria-modal', 'true');
      layer.setAttribute('aria-label', 'Category Image Alignment');
      layer.style.cssText = 'position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:16px;';
      layer.innerHTML =
        '<div style="background:#fff;border-radius:14px;max-width:940px;width:100%;max-height:95vh;overflow:auto;padding:20px;box-shadow:0 20px 70px #0005">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px"><h3 style="margin:0;font-size:20px">Category Image Alignment</h3><button type="button" data-cat-align-cancel aria-label="Close" style="font-size:24px;border:0;background:transparent;cursor:pointer">×</button></div>' +
          '<p style="margin:0 0 12px;color:#647468;font-size:13px">Fixed Circle Frame (v9): The border and circle never move or resize. Drag or adjust the sliders to move and zoom ONLY the photo behind the fixed circular mask. 1%–160% image size (50% fills the circle). Pick 1%, 3%, 5%, 10% or enter any number. Apply Alignment, then Save.</p>' +
          '<div style="text-align:center;font-size:12px;font-weight:600;color:#526c56;margin-bottom:8px">Fixed outer circle — only PHOTO can zoom / move (v9)</div>' +
          '<div data-cat-align-stage data-category-fixed-frame style="position:relative;isolation:isolate;contain:layout paint;background:#fff;overflow:hidden;border-radius:50%;width:min(100%,420px);aspect-ratio:1/1;margin:0 auto;cursor:grab;touch-action:none;user-select:none;box-shadow:0 0 0 1px #d7e2d4"><img data-cat-align-image src="' + escHtml(imgUrl) + '" alt="Photo moving inside fixed circular frame" draggable="false" style="position:absolute;display:block;pointer-events:none;user-select:none;max-width:none;max-height:none;border-radius:0;transform:none;object-fit:fill"><span data-cat-align-fixed-ring aria-hidden="true" style="position:absolute;inset:0;z-index:3;border-radius:50%;box-shadow:inset 0 0 0 1px #d7e2d4;pointer-events:none"></span></div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:16px 0">' +
            '<label style="display:grid;gap:6px;font-size:13px">Image Size <output data-cat-align-scale-label></output><input data-cat-align-scale type="range" min="1" max="160" step="1" aria-label="Category image size slider"></label>' +
            '<label style="display:grid;gap:6px;font-size:13px">Left / Right <output data-cat-align-x-label></output><input data-cat-align-x type="range" min="-50" max="50" step="1"></label>' +
            '<label style="display:grid;gap:6px;font-size:13px">Up / Down <output data-cat-align-y-label></output><input data-cat-align-y type="range" min="-50" max="50" step="1"></label>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:-5px 0 15px;font-size:13px">' +
            '<label for="catAlignmentSizeNumber">Size %</label><input id="catAlignmentSizeNumber" data-cat-align-size-number type="number" min="1" max="160" step="1" inputmode="numeric" style="width:74px;padding:7px;border:1px solid #b8c9b6;border-radius:6px">' +
            '<span style="color:#647468">Quick sizes:</span>' +
            [1, 3, 5, 10, 25, 50, 100].map(function (size) { return '<button type="button" data-cat-align-zoom="' + size + '" aria-label="Set image size to ' + size + ' percent" style="background:#fff;border:1px solid #b8c9b6;border-radius:6px;padding:6px 9px;cursor:pointer">' + size + '%</button>'; }).join('') +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end"><button type="button" data-cat-align-reset style="background:#fff;border:1px solid #b8c9b6;padding:9px 16px;border-radius:7px;cursor:pointer">Reset</button><button type="button" data-cat-align-cancel style="background:#fff;border:1px solid #b8c9b6;padding:9px 16px;border-radius:7px;cursor:pointer">Cancel</button><button type="button" data-cat-align-apply style="background:#176b37;color:#fff;border:1px solid #176b37;padding:9px 16px;border-radius:7px;cursor:pointer">Apply Alignment</button></div>' +
          '<p style="margin:10px 0 0;font-size:12px;color:#647468">After Apply Alignment, click the original Edit Category form’s Save button to publish.</p>' +
        '</div>';
      document.body.appendChild(layer);
      var stage = layer.querySelector('[data-cat-align-stage]');
      // Do not transform or resize stage: it is the immovable circular clipping frame.
      stage.style.transform = 'none';
      if (!SITE || SITE.categoryPhotoRendererVersion !== 'v10-zoom-1-20261130') {
        var message = document.createElement('p');
        message.style.cssText = 'color:#b42318;background:#fff2f0;padding:9px;border-radius:6px;margin:6px 0';
        message.textContent = 'Category preview version mismatch. Refresh this Admin page and verify data.js/admin.js have both been deployed (v10).';
        layer.querySelector('[data-cat-align-stage]').parentElement.insertBefore(message, layer.querySelector('[data-cat-align-stage]'));
      }
      var image = layer.querySelector('[data-cat-align-image]');
      var s = layer.querySelector('[data-cat-align-scale]');
      var sizeNumber = layer.querySelector('[data-cat-align-size-number]');
      var x = layer.querySelector('[data-cat-align-x]');
      var y = layer.querySelector('[data-cat-align-y]');
      function paint() {
        if (SITE && typeof SITE.fitCategoryImage === 'function') {
          SITE.fitCategoryImage(image, alignment, true);
        }
        s.value = alignment.scale;
        sizeNumber.value = alignment.scale;
        layer.querySelectorAll('[data-cat-align-zoom]').forEach(function (button) {
          var selected = Number(button.dataset.catAlignZoom) === alignment.scale;
          button.setAttribute('aria-pressed', String(selected));
          button.style.background = selected ? '#176b37' : '#fff';
          button.style.color = selected ? '#fff' : '#23352a';
        });
        x.value = alignment.x;
        y.value = alignment.y;
        layer.querySelector('[data-cat-align-scale-label]').textContent = alignment.scale + '%';
        layer.querySelector('[data-cat-align-x-label]').textContent = alignment.x + '%';
        layer.querySelector('[data-cat-align-y-label]').textContent = alignment.y + '%';
      }
      var categoryPreviewResizeObserver = null;
      function close() {
        if (categoryPreviewResizeObserver) categoryPreviewResizeObserver.disconnect();
        document.removeEventListener('keydown', onEscape);
        layer.remove();
      }
      function onEscape(event) { if (event.key === 'Escape') { event.stopImmediatePropagation(); close(); } }
      document.addEventListener('keydown', onEscape, true);
      layer.addEventListener('click', function (event) {
        if (event.target === layer || event.target.closest('[data-cat-align-cancel]')) { close(); return; }
        var quickSize = event.target.closest('[data-cat-align-zoom]');
        if (quickSize) { setScale(quickSize.dataset.catAlignZoom); return; }
        if (event.target.closest('[data-cat-align-reset]')) { alignment = { scale:100, x:0, y:0 }; paint(); return; }
        if (event.target.closest('[data-cat-align-apply]')) {
          if (hiddenInput.value !== imgUrl) { close(); return; } // stale image guard
          modal.querySelector('#catAlignScale').value = alignment.scale;
          modal.querySelector('#catAlignX').value = alignment.x;
          modal.querySelector('#catAlignY').value = alignment.y;
          updateCategoryPreview();
          info.textContent = 'Image alignment: ' + alignment.scale + '% · X ' + alignment.x + '% · Y ' + alignment.y + '%';
          close();
        }
      });
      image.addEventListener('load', paint);
      if (typeof ResizeObserver === 'function') {
        categoryPreviewResizeObserver = new ResizeObserver(paint);
        categoryPreviewResizeObserver.observe(stage);
      }
      function setScale(value) {
        alignment = safeCategoryAlignment({ scale:value, x:alignment.x, y:alignment.y });
        paint();
      }
      s.addEventListener('input', function () { setScale(s.value); });
      sizeNumber.addEventListener('input', function () {
        if (sizeNumber.value === '' || !Number.isFinite(Number(sizeNumber.value))) return;
        // Avoid fighting the user while typing an out-of-range intermediate value.
        if (Number(sizeNumber.value) >= 1 && Number(sizeNumber.value) <= 160) setScale(sizeNumber.value);
      });
      sizeNumber.addEventListener('change', function () { setScale(sizeNumber.value || alignment.scale); });
      x.addEventListener('input', function () { alignment = safeCategoryAlignment({scale:alignment.scale,x:x.value,y:alignment.y}); paint(); });
      y.addEventListener('input', function () { alignment = safeCategoryAlignment({scale:alignment.scale,x:alignment.x,y:y.value}); paint(); });
      var drag = null;
      stage.addEventListener('pointerdown', function (event) {
        if (event.button !== 0) return;
        drag = { id:event.pointerId, startX:event.clientX, startY:event.clientY, x:alignment.x, y:alignment.y };
        stage.setPointerCapture(event.pointerId); stage.style.cursor = 'grabbing';
      });
      stage.addEventListener('pointermove', function (event) {
        if (!drag || drag.id !== event.pointerId) return;
        var rect = stage.getBoundingClientRect();
        alignment = safeCategoryAlignment({scale:alignment.scale,x:drag.x+(event.clientX-drag.startX)*100/rect.width,y:drag.y+(event.clientY-drag.startY)*100/rect.height});
        paint();
      });
      function endDrag() { drag = null; stage.style.cursor = 'grab'; }
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);
      paint();
      s.focus();
    }
    adjustBtn.addEventListener('click', openCategoryAlignmentEditor);
    thumb.addEventListener('click', openCategoryAlignmentEditor);
    thumb.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openCategoryAlignmentEditor(); }
    });

    function compressCatImage(file, maxW, maxH, maxKB, callback) {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height;
        if (w > maxW || h > maxH) {
          var ratio = Math.min(maxW / w, maxH / h);
          w = Math.round(w * ratio); h = Math.round(h * ratio);
        }
        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        var cctx = canvas.getContext('2d');
        /* White backdrop first — transparent PNG areas would turn BLACK in JPEG */
        cctx.fillStyle = '#ffffff';
        cctx.fillRect(0, 0, w, h);
        cctx.drawImage(img, 0, 0, w, h);
        callback(encodeImage(canvas, maxKB));
      };
      img.onerror = function () { toast('Failed to load image', 'error'); };
      img.src = URL.createObjectURL(file);
    }

    function handleCatFile(file) {
      if (!file || !file.type.startsWith('image/')) { toast('Please select a valid image file', 'error'); return; }
      if (file.size > 5 * 1024 * 1024) { toast('Image must be under 5MB', 'error'); return; }
      compressCatImage(file, 800, 600, IMG_KB.category, function (dataUrl) {
        hiddenInput.value = dataUrl;
        thumb.src = dataUrl;
        resetCategoryAlignment();
        info.textContent = file.name + ' (~' + (dataUrl.length / 1024).toFixed(1) + ' KB compressed) · Click image to adjust';
        dropzone.style.display = 'none';
        preview.style.display = 'block';
      });
    }

    dropzone.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) handleCatFile(fileInput.files[0]);
    });
    dropzone.addEventListener('dragover', function (e) {
      e.preventDefault(); e.stopPropagation();
      dropzone.style.borderColor = '#2f8f43'; dropzone.style.background = '#f1f7ec';
    });
    dropzone.addEventListener('dragleave', function (e) {
      e.preventDefault(); e.stopPropagation();
      dropzone.style.borderColor = '#ccd5cc'; dropzone.style.background = '';
    });
    dropzone.addEventListener('drop', function (e) {
      e.preventDefault(); e.stopPropagation();
      dropzone.style.borderColor = '#ccd5cc'; dropzone.style.background = '';
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleCatFile(e.dataTransfer.files[0]);
    });
    removeBtn.addEventListener('click', function () {
      hiddenInput.value = ''; thumb.src = ''; fileInput.value = '';
      resetCategoryAlignment();
      preview.style.display = 'none'; dropzone.style.display = '';
    });
  }
  var categoriesRequestId = 0;
  function renderCategories() {
    var requestId = ++categoriesRequestId;
    content.innerHTML = '<p role="status">Loading categories from Supabase…</p>';
    fetchCategoriesFromSupabase(true).then(function (cats) {
      if (requestId !== categoriesRequestId || pageTitle.textContent !== 'Categories') return;
      // The database is the source of truth in this admin page. Keep existing
      // browser-only changes in localStorage for manual recovery; never auto-push them.
      if (SITE) SITE.categories = cats.slice();
      renderCategoriesWithData(cats);
    }).catch(function (error) {
      if (requestId !== categoriesRequestId || pageTitle.textContent !== 'Categories') return;
      content.innerHTML = '<div role="alert" style="padding:18px;background:#fff4f0;border:1px solid #f6b6a9;border-radius:9px">' +
        '<h3>Could not load categories from Supabase</h3><p>' + escHtml(error.message || String(error)) + '</p>' +
        '<p>Changes are disabled until the approved-admin backend is available. No data was modified.</p>' +
        '<button id="retryCatsBtn" class="btn-sm">Retry</button></div>';
      $('#retryCatsBtn').addEventListener('click', renderCategories);
    });
  }

  function categoryPayload(modal, originalSlug) {
    if(modal.dataset.mobileIconPending){toast('Please wait for the SVG icon to finish processing.','error');return null;}
    var name = modal.querySelector('#catName').value.trim();
    var ta = modal.querySelector('#catTa').value.trim();
    var desc = modal.querySelector('#catDesc').value.trim();
    var img = modal.querySelector('#catImg').value || '';
    var image_alignment = categoryAlignmentFromForm(modal);
    var isSub = modal.querySelector('#catType').value === 'sub';
    var parent_slug = isSub ? modal.querySelector('#catParentSlug').value : null;
    if (!name) { toast('Category name is required', 'error'); return null; }
    if (isSub && !parent_slug) { toast('Select a Parent Category for the subcategory.', 'error'); return null; }
    // Child slugs use the parent prefix to avoid duplicate subcategory names under different parents.
    var baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    var slug = originalSlug || (parent_slug ? parent_slug + '-' + baseSlug : baseSlug);
    if (!slug || slug.length > 90) { toast('Use a shorter English category name.', 'error'); return null; }
    if (slug === parent_slug) { toast('Category cannot be its own parent.', 'error'); return null; }
    return { name: name, ta: ta, blurb: desc, img: img, slug: slug, parent_slug: parent_slug, image_alignment: image_alignment, mobile_icon: modal.dataset.mobileIconChanged === '1' ? modal.querySelector('#catMobileIcon').value : undefined };
  }

  // openModal is synchronous: returning false keeps the dialog on screen until
  // the async backend confirms a change. Do NOT close or update UI on failure.
  function categorySaveInModal(modal, request, successText) {
    var button = modal.querySelector('[data-save]');
    if (button.disabled) return false;
    button.disabled = true;
    var label = button.textContent;
    button.textContent = 'Saving…';
    request.then(function () {
      if (modal.parentNode) modal.remove();
      toast(successText);
      if (pageTitle.textContent === 'Categories') renderCategories();
    }).catch(function (error) {
      toast('Supabase save failed: ' + (error.message || String(error)), 'error');
      button.disabled = false;
      button.textContent = label;
    });
    return false;
  }

  // V121: local disclosure state only; the persisted hierarchy and order are unchanged.
  var expandedAdminCategories = new Set();
  function renderCategoriesWithData(cats) {
    var products = (SITE && SITE.products) || [];
    var groupedCats = orderedCategoryTree(cats);
    var childCounts = new Map(), siblingCounts = new Map();
    cats.forEach(function (c) {
      if (c.parent_slug) childCounts.set(c.parent_slug, (childCounts.get(c.parent_slug) || 0) + 1);
    });
    content.innerHTML =
      '<div class="page-toolbar">' +
      '<h3 style="font-size:15px;font-weight:600">Manage ' + cats.length + ' categories (Supabase)</h3>' +
      '<button class="btn-sm" id="refreshCatsBtn">↻ Refresh</button>' +
      '<button class="btn-sm btn-sm--primary" id="addCatBtn">+ Add Category / Subcategory</button>' +
      '</div>' +
      '<p role="status" class="small muted">Connected to the approved-admin backend. Category changes are saved to Supabase, not only this browser. Unsynced older local edits are not automatically uploaded.</p>' +
      '<p id="categoryOrderStatus" role="status" aria-live="polite" class="small muted" style="margin:8px 0;height:3.2em;overflow:hidden">Hold and drag a category row. Drop in the middle of another row to nest it. Drop between main category rows, or on either Main Categories drop area, to move a subcategory out.</p>' +
      '<div id="v123RootDrop" data-v125-root-drop="first" style="border:1px dashed #b8cfb4;padding:9px 12px;margin-bottom:8px;border-radius:6px;color:#307323">Main Categories — drop here to move out of a parent</div>' +
      '<div class="card"><div class="card__body" style="padding:0;overflow-x:auto">' +
      '<table class="admin-table" id="categoryOrderTable"><thead><tr><th>#</th><th>Image</th><th>Icon</th><th>Category</th><th>Parent Category</th><th>Tamil Name</th><th>Slug</th><th>Products*</th><th>Actions</th></tr></thead>' +
      '<tbody>' + groupedCats.map(function (entry, i) {
        var c = entry.category;
        var count = products.filter(function (p) { return p.cat === c.slug; }).length;
        var imgCell = c.img
          ? '<img src="' + escHtml(c.img) + '" alt="' + escHtml(c.name) + '" style="width:40px;height:40px;object-fit:contain;background:#fff;border-radius:8px;border:1px solid #e2e8e0;display:block">'
          : '<span aria-label="No image">—</span>';
        var parent = cats.find(function (row) { return row.slug === c.parent_slug; });
        var groupKey = parent ? parent.slug : '';
        var rowNumber = (siblingCounts.get(groupKey) || 0) + 1;
        siblingCounts.set(groupKey, rowNumber);
        // Uploaded SVGs are already stored as safe raster PNGs by the existing uploader.
        var iconCell = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(c.icon || '')
          ? '<span style="width:36px;height:36px;border-radius:50%;background:#307323;display:grid;place-items:center;overflow:hidden"><img src="' + escHtml(c.icon) + '" alt="' + escHtml(c.name) + ' menu icon" style="width:26px;height:26px;object-fit:contain;filter:brightness(0) invert(1)"></span>'
          : '<span aria-label="No uploaded icon">—</span>';
        var children = childCounts.get(c.slug) || 0;
        var expanded = expandedAdminCategories.has(c.slug);
        var disclosure = children ? '<button type="button" data-cat-expand="' + escHtml(c.slug) + '" aria-expanded="' + expanded + '" aria-label="' + (expanded ? 'Collapse' : 'Expand') + ' subcategories of ' + escHtml(c.name) + '" style="display:inline-flex;align-items:center;gap:5px;border:1px solid #dce8d9;border-radius:5px;background:#f3f8ef;color:#176b37;padding:3px 7px;margin-left:8px;cursor:pointer;font:inherit;font-size:11px;white-space:nowrap"><span data-cat-chevron aria-hidden="true">' + (expanded ? '▾' : '▸') + '</span> ' + children + ' Subcategor' + (children === 1 ? 'y' : 'ies') + '</button>' : '';
        return '<tr data-order-slug="' + escHtml(c.slug) + '" data-cat-depth="' + entry.depth + '" tabindex="0" aria-label="' + escHtml(c.name) + ' — drag row to reorder" style="cursor:grab;user-select:none;-webkit-user-select:none' + (entry.depth ? ';background:#f7faf5' : '') + '"><td>' + rowNumber + '</td><td>' + imgCell + '</td><td>' + iconCell + '</td><td><span style="display:inline-block;padding-left:' + (Math.min(entry.depth, 12) * 16) + 'px">' +
          (entry.depth ? '↳ ' : '') + '<b>' + escHtml(c.name) + '</b></span>' + disclosure + '</td><td>' + (parent ? escHtml(parent.name) : '—') + '</td><td>' + escHtml(c.ta) + '</td><td><code>' + escHtml(c.slug) + '</code></td><td>' + count + '</td>' +
          '<td><button class="btn-sm" data-edit-cat="' + escHtml(c.slug) + '">✏️ Edit</button> ' +
          '<button class="btn-sm" data-add-sub="' + escHtml(c.slug) + '">+ Subcategory</button> ' +
          '<button class="btn-sm btn-sm--danger" data-delete-cat="' + escHtml(c.slug) + '">🗑️</button></td></tr>';
      }).join('') +
      '</tbody></table><div data-v125-root-drop="last" style="border:1px dashed #b8cfb4;padding:12px;margin:8px 12px;border-radius:6px;color:#307323">Main Categories — drop here to move out of a parent</div><p class="small muted" style="padding:8px 12px">* Product counts use the current browser catalog; the server also checks DB references before deletion.</p></div></div>';

    // Keep descendants in the DOM for existing edit/delete/drag bindings, but
    // only expose rows whose ancestor disclosures are all expanded.
    var categoryRows = Array.from(content.querySelectorAll('#categoryOrderTable [data-order-slug]'));
    function paintCategoryDisclosure() {
      var ancestorStack = [];
      categoryRows.forEach(function (row) {
        var depth = Number(row.dataset.catDepth) || 0;
        ancestorStack.length = depth;
        var visible = ancestorStack.every(function (slug) { return expandedAdminCategories.has(slug); });
        row.hidden = !visible;
        row.style.display = visible ? '' : 'none';
        ancestorStack.push(row.dataset.orderSlug);
        var button = row.querySelector('[data-cat-expand]');
        if (button) {
          var expanded = expandedAdminCategories.has(row.dataset.orderSlug);
          button.setAttribute('aria-expanded', String(expanded));
          button.setAttribute('aria-label', (expanded ? 'Collapse' : 'Expand') + ' subcategories of ' + (cats.find(function (c) { return c.slug === row.dataset.orderSlug; }) || {}).name);
          button.querySelector('[data-cat-chevron]').textContent = expanded ? '▾' : '▸';
        }
      });
    }
    content.querySelectorAll('[data-cat-expand]').forEach(function (button) {
      button.addEventListener('click', function () {
        var slug = button.dataset.catExpand;
        if (expandedAdminCategories.has(slug)) expandedAdminCategories.delete(slug);
        else expandedAdminCategories.add(slug);
        paintCategoryDisclosure();
      });
    });
    paintCategoryDisclosure();
    $('#refreshCatsBtn').addEventListener('click', renderCategories);
    initCategoryReorder(cats);
    function openAddCategory(parentSlug) {
      var modal = openModal(parentSlug ? 'Add Subcategory' : 'Add Category', getCategoryFormHTML(null, cats, parentSlug), function (m) {
        var category = categoryPayload(m, null);
        if (!category) return false;
        if (cats.some(function (c) { return c.slug === category.slug; })) {
          toast('A category with this slug already exists.', 'error'); return false;
        }
        var extras = collectAdditionalSubcategories(m, category, cats, null);
        if (!extras) return false;
        if (category.parent_slug) expandedAdminCategories.add(category.parent_slug);
        if (extras.length) expandedAdminCategories.add(category.parent_slug || category.slug);
        if (extras.length || m.dataset.catPrimarySaved === 'true')
          return saveCategoryAndSubcategories(m, category, null, extras);
        return categorySaveInModal(m, upsertCategoryToSupabase(category), 'Category saved to Supabase successfully!');
      });
      initCategoryHierarchyFields(modal);
      initCategoryImageUpload(modal);
      initAdditionalSubcategoryRows(modal);
    }
    $('#addCatBtn').addEventListener('click', function () { openAddCategory(null); });
    $$('[data-add-sub]', content).forEach(function (btn) {
      btn.addEventListener('click', function () { openAddCategory(btn.getAttribute('data-add-sub')); });
    });

    $$('[data-edit-cat]', content).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var slug = btn.getAttribute('data-edit-cat');
        var cat = cats.find(function (c) { return c.slug === slug; });
        if (!cat) return;
        var modal = openModal('Edit Category', getCategoryFormHTML(cat, cats), function (m) {
          var category = categoryPayload(m, slug); // Keep original slug: linked products depend on it.
          if (!category) return false;
          var extras = collectAdditionalSubcategories(m, category, cats, slug);
          if (!extras) return false;
          if (extras.length) expandedAdminCategories.add(category.parent_slug || category.slug);
          if (extras.length || m.dataset.catPrimarySaved === 'true')
            return saveCategoryAndSubcategories(m, category, slug, extras);
          return categorySaveInModal(m, upsertCategoryToSupabase(category, slug), 'Category updated in Supabase!');
        });
        initCategoryHierarchyFields(modal);
        initCategoryImageUpload(modal);
        initAdditionalSubcategoryRows(modal);
      });
    });

    $$('[data-delete-cat]', content).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var slug = btn.getAttribute('data-delete-cat');
        var cat = cats.find(function (c) { return c.slug === slug; });
        if (!cat) return;
        var count = products.filter(function (p) { return p.cat === slug; }).length;
        if (count) { toast('Cannot delete: ' + count + ' products use this category.', 'error'); return; }
        if (cats.some(function (c) { return c.parent_slug === slug; })) { toast('Move or delete its child subcategories before deleting this category.', 'error'); return; }
        openModal('Delete Category',
          '<p>Delete <b>' + escHtml(cat.name) + '</b> from Supabase? This cannot be undone.</p>',
          function (m) {
            return categorySaveInModal(m, deleteCategoryFromSupabase(slug), 'Category deleted from Supabase!');
          }, 'Delete');
      });
    });
  }

  // V116: only the Categories admin table uses this independent order.
  function categorySiblingMove(order, from, target, after) {
    if (from === target || order.indexOf(from) < 0 || order.indexOf(target) < 0) return order.slice();
    var result = order.filter(function (slug) { return slug !== from; });
    result.splice(result.indexOf(target) + (after ? 1 : 0), 0, from);
    return result;
  }
  function initCategoryReorder(cats) {
    var table = $('#categoryOrderTable'), status = $('#categoryOrderStatus');
    if (!table || !status) return;
    var rows = Array.from(table.querySelectorAll('[data-order-slug]'));
    var bySlug = new Map(cats.map(function (c) { return [c.slug, c]; }));
    var gesture = null, busy = false;
    function parentOf(slug) { return bySlug.get(slug).parent_slug || null; }
    function siblings(slug) { return cats.filter(function (c) { return (c.parent_slug || null) === parentOf(slug); }).map(function (c) { return c.slug; }); }
    function clearMarks() { rows.forEach(function (row) { row.style.boxShadow = ''; row.style.opacity = ''; row.classList.remove('v123-drop-target'); }); content.querySelectorAll('[data-v125-root-drop]').forEach(function(el){el.classList.remove('v123-drop-target');el.style.boxShadow='';}); }
    function save(from, target, after) {
      if (busy || !bySlug.has(from) || !bySlug.has(target) || parentOf(from) !== parentOf(target)) return;
      var expected = siblings(from), order = categorySiblingMove(expected, from, target, after);
      if (expected.every(function (slug, i) { return slug === order[i]; })) return;
      busy = true;
      var controls = Array.from(content.querySelectorAll('button')).filter(function (b) { return !b.disabled; });
      controls.forEach(function (b) { b.disabled = true; });
      status.textContent = 'Saving category order to Supabase…';
      table.setAttribute('aria-busy', 'true');
      var requestId = categoriesRequestId;
      demoAdminRequest('admin-category-reorder', { parentSlug: parentOf(from), expected: expected, order: order }).then(function () {
        toast('Category order saved to Supabase!');
        if (pageTitle.textContent === 'Categories' && requestId === categoriesRequestId) renderCategories();
      }).catch(function (error) {
        toast('Category order not saved: ' + (error.message || String(error)), 'error');
        if (table.isConnected) {
          status.textContent = 'Order not confirmed. Refresh before retrying. ' + (error.message || String(error));
          table.removeAttribute('aria-busy');
          controls.forEach(function (b) { b.disabled = false; });
          busy = false;
        }
      });
    }
    function saveParent(from, parent, anchor, after) {
      if (busy || parentOf(from) === parent || (parent && descendantsOfCategory(cats, from)[parent])) return;
      busy=true;table.setAttribute('aria-busy','true');status.textContent='Moving category in Supabase…';
      var controls=Array.from(content.querySelectorAll('button')).filter(function(b){return !b.disabled;});controls.forEach(function(b){b.disabled=true;});
      var requestId=categoriesRequestId;
      demoAdminRequest('admin-category-move',{slug:from,expectedParent:parentOf(from),parentSlug:parent,anchorSlug:anchor||null,after:!!after}).then(function(){
        if(parent)expandedAdminCategories.add(parent);
        toast('Category moved in Supabase!');if(pageTitle.textContent==='Categories'&&requestId===categoriesRequestId)renderCategories();
      }).catch(function(err){toast('Category not moved: '+err.message,'error');if(table.isConnected){status.textContent='Move not saved. '+err.message;table.removeAttribute('aria-busy');controls.forEach(function(b){b.disabled=false;});busy=false;}});
    }
    // V117: drag directly from the row, not a grip or arrow button.
    // Pointer capture keeps mouse movement reliable even across table cells.
    var interactive = 'button,a,input,select,textarea,label,[contenteditable="true"],[role="button"]';
    function finish(row) {
      var old = gesture;
      gesture = null;
      clearMarks();
      row.style.cursor = 'grab';
      if (old && row.hasPointerCapture(old.id)) row.releasePointerCapture(old.id);
      return old;
    }
    function updateTarget(e) {
      var g = gesture;
      if (!g) return;
      var hit = document.elementFromPoint(e.clientX, e.clientY);
      var target = hit && hit.closest('[data-order-slug]');
      if (!target) target=rows.find(function(r){if(r.hidden)return false;var b=r.getBoundingClientRect();return e.clientY>=b.top&&e.clientY<=b.bottom&&e.clientX>=b.left&&e.clientX<=b.right;});
      clearMarks();
      g.row.style.opacity = '.55';
      g.target = null; g.mode = null;status.textContent='Drag onto a category name or row center to make it a subcategory.';
      // Root drop areas are outside the table; pointer capture does not change
      // elementFromPoint, but use coordinates as a fallback for nested overlays.
      var rootDrop=hit&&hit.closest('[data-v125-root-drop]');
      if(!rootDrop) rootDrop=Array.from(content.querySelectorAll('[data-v125-root-drop]')).find(function(el){var b=el.getBoundingClientRect();return e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom;});
      g.anchor=null;g.after=false;
      if(rootDrop && parentOf(g.from)){
        g.mode='parent';g.target=null;
        if(rootDrop.dataset.v125RootDrop==='first'){g.anchor=cats.find(function(c){return !c.parent_slug;}).slug;}
        rootDrop.classList.add('v123-drop-target');rootDrop.style.boxShadow='inset 0 0 0 2px #21743c';
        status.textContent='Release to make '+bySlug.get(g.from).name+' a Main Category.';return;
      }
      if (!target || !table.contains(target)) return;
      var slug = target.dataset.orderSlug;
      if (!bySlug.has(slug) || slug===g.from || descendantsOfCategory(cats,g.from)[slug]) return;
      var hitBounds=target.getBoundingClientRect(), fraction=(e.clientY-hitBounds.top)/hitBounds.height;
      // A child dropped onto the edge of a MAIN row becomes a main category
      // at that precise position (rather than silently rejecting cross-parent reorder).
      if(parentOf(g.from) && !parentOf(slug) && (fraction<.25 || fraction>.75)){
        g.mode='parent';g.target=null;g.anchor=slug;g.after=fraction>.75;
        status.textContent='Release to make '+bySlug.get(g.from).name+' a Main Category '+(g.after?'after ':'before ')+bySlug.get(slug).name+'.';
        var rootMarker=target;
        if(g.after){var subtree=descendantsOfCategory(cats,slug);rows.forEach(function(r){if(!r.hidden&&subtree[r.dataset.orderSlug])rootMarker=r;});}
        rootMarker.style.boxShadow=g.after?'inset 0 -3px #21743c':'inset 0 3px #21743c';return;
      }
      if(fraction>=.25 && fraction<=.75){
        if(parentOf(g.from)!==slug){g.mode='parent';g.target=slug;target.classList.add('v123-drop-target');status.textContent='Release to move '+bySlug.get(g.from).name+' into '+bySlug.get(slug).name+' as a subcategory.';}
        return;
      }
      // If hovering over a sibling's descendant, drop after/before that sibling
      // as a group instead of changing parent relationships.
      var ancestor = slug;
      while (bySlug.has(ancestor) && parentOf(ancestor) !== parentOf(g.from)) {
        ancestor = parentOf(ancestor);
        if (!ancestor || !bySlug.has(ancestor)) return;
      }
      if (ancestor === g.from) return;
      var anchor = rows.find(function (r) { return r.dataset.orderSlug === ancestor; });
      if (!anchor) return;
      var bounds = anchor.getBoundingClientRect();
      g.after = ancestor !== slug || e.clientY >= bounds.top + bounds.height / 2;
      g.target = ancestor; g.mode='order';status.textContent='Release to reorder '+bySlug.get(g.from).name+'.';
      // Mark the end of the sibling's subtree when inserting after it.
      var marker = anchor;
      if (g.after) {
        var descendants = descendantsOfCategory(cats, ancestor);
        rows.forEach(function (r) { if (!r.hidden && descendants[r.dataset.orderSlug]) marker = r; });
      }
      marker.style.boxShadow = g.after ? 'inset 0 -3px #21743c' : 'inset 0 3px #21743c';
    }
    rows.forEach(function (row) {
      var slug = row.dataset.orderSlug;
      row.querySelectorAll('img').forEach(function (img) { img.draggable = false; });
      row.addEventListener('dragstart', function (e) { e.preventDefault(); });
      row.addEventListener('pointerdown', function (e) {
        if (busy || gesture || e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest(interactive)) return;
        e.preventDefault();
        row.focus({ preventScroll: true });
        gesture = { id: e.pointerId, row: row, from: slug, x: e.clientX, y: e.clientY, active: false, target: null };
        row.setPointerCapture(e.pointerId);
      });
      row.addEventListener('pointermove', function (e) {
        var g = gesture;
        if (!g || g.row !== row || g.id !== e.pointerId) return;
        if (!(e.buttons & 1)) { finish(row); return; }
        if (!g.active && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
        g.active = true;
        row.style.cursor = 'grabbing';
        e.preventDefault();
        updateTarget(e);
      });
      row.addEventListener('pointerup', function (e) {
        if (!gesture || gesture.row !== row || gesture.id !== e.pointerId) return;
        if (gesture.active) updateTarget(e);
        var old = finish(row);
        if (old.active && old.mode==='parent') saveParent(old.from,old.target,old.anchor,old.after);
        else if (old.active && old.target) save(old.from, old.target, old.after);
      });
      ['pointercancel', 'lostpointercapture'].forEach(function (eventName) {
        row.addEventListener(eventName, function (e) {
          if (gesture && gesture.row === row && gesture.id === e.pointerId) finish(row);
        });
      });
      // Preserve keyboard access without showing any arrow or grip controls.
      row.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && gesture && gesture.row === row) { finish(row); return; }
        if (e.target !== row || busy || gesture || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
        e.preventDefault();
        var order = siblings(slug), down = e.key === 'ArrowDown', target = order[order.indexOf(slug) + (down ? 1 : -1)];
        if (target) save(slug, target, down);
      });
    });
  }

  /* ============================================================ ORDERS */
  var ORD_EMBED = '*, order_items(product_name, quantity, price, subtotal)';

  function mapSupabaseStatus(s) {
    s = String(s || '').toLowerCase();
    if (s === 'pending' || s === 'confirmed' || s === 'processing') return 'Processing';
    if (s === 'shipped') return 'Shipped';
    if (s === 'delivered') return 'Delivered';
    if (s === 'cancelled') return 'Cancelled';
    if (s === 'returned') return 'Returned';
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Processing';
  }

  function mapSupabaseOrder(row) {
    var items = (row.order_items || []).map(function (oi) {
      return {
        name: escHtml(oi.product_name || 'Product'),
        qty: Number(oi.quantity) || 1,
        price: Number(oi.price) || 0,
        total: Number(oi.subtotal) || 0
      };
    });
    return {
      id: escHtml(row.order_number || ('SB-' + String(row.id || '').slice(0, 8))),
      customer: escHtml((row.customer_name || '').trim() || 'Guest'),
      email: escHtml(row.customer_email || ''),
      phone: escHtml((row.customer_phone || '').trim()),
      date: (row.created_at || '').slice(0, 10),
      createdAt: row.created_at || '',
      items: items.length,
      amount: Number(row.total) || 0,
      status: mapSupabaseStatus(row.status),
      productItems: items,
      supabaseId: row.id,
      payMethod: row.payment_method || '',
      paymentStatus: row.payment_status || '',
      address: row.shipping_address ? {
        door: escHtml(row.shipping_address),
        street: '',
        area: '',
        city: escHtml(row.shipping_city || ''),
        state: escHtml(row.shipping_state || ''),
        pin: escHtml(row.shipping_pincode || '')
      } : null
    };
  }

  function fetchSupabaseOrders() {
    return demoAdminRequest('admin-orders').then(function (result) {
        if (!Array.isArray(result.orders)) throw new Error('Invalid admin orders response');
        return { orders: result.orders.map(mapSupabaseOrder), failed: false, message: '' };
      })
      .catch(function (e) {
        return { orders: [], failed: true, message: (e && e.message) || String(e) };
      });
  }

  /* ------------------------------------------------------- orders badge --- */
  /* The sidebar "Orders" badge is a LIVE indicator: it shows how many NEW
     orders arrived since the admin last opened the Orders page. It polls
     Supabase every 60s, pops a toast when new orders land, and clears when
     the Orders page is viewed. */
  var SEEN_KEY = 'so_admin_orders_seen_v1';
  var NOTIFIED_KEY = 'so_admin_orders_notified_v1';
  var latestOrders = [];

  function readSeenTs() { return read(SEEN_KEY, null); }
  function writeSeenTs(v) { write(SEEN_KEY, v); }
  function readNotified() { return read(NOTIFIED_KEY, {}); }
  function writeNotified(map) {
    /* Hygiene: keep the notified-id map from growing forever */
    var keys = Object.keys(map);
    if (keys.length > 200) {
      keys.slice(0, keys.length - 100).forEach(function (k) { delete map[k]; });
    }
    write(NOTIFIED_KEY, map);
  }

  function countUnseenOrders(orders) {
    var seen = readSeenTs();
    if (!seen) return 0;
    var t = new Date(seen).getTime();
    return orders.filter(function (o) {
      return o.createdAt && new Date(o.createdAt).getTime() > t;
    }).length;
  }

  function updateOrdersBadge() {
    var badge = $('#ordersBadge');
    if (!badge) return;
    var n = countUnseenOrders(latestOrders);
    badge.textContent = n > 99 ? '99+' : String(n);
    badge.style.display = n > 0 ? '' : 'none';
  }

  function markOrdersSeen() {
    writeSeenTs(new Date().toISOString());
    updateOrdersBadge();
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* Admin-only demo ledger; no real gateway is connected. */
  var paymentLoadId = 0;
  function renderPayments(page) {
    page = page || 0;
    var loadId = ++paymentLoadId;
    content.innerHTML = '<div class="payments-header"><div><h2>Payment Gateway — DEMO</h2><p>Test records only. No money collected and no real order placed.</p></div>' +
      '<button class="btn-sm" id="paymentsRefresh">Refresh</button></div><div id="paymentResults" aria-live="polite">Loading payment records…</div>';
    $('#paymentsRefresh').addEventListener('click', function () { renderPayments(page); });
    demoAdminRequest('admin-payments', { page: page }).then(function (result) {
      if (loadId !== paymentLoadId || pageTitle.textContent !== 'Payment Gateway' || document.getElementById('adminGate')?.style.display !== 'none' || !$('#paymentResults')) return;
      var records = Array.isArray(result.payments) ? result.payments : [];
      var html = '<div class="payments-summary"><div><span>Demo attempts on this page</span><strong>' + records.length + '</strong></div>' +
        '<div><span>Demo payments collected</span><strong>₹0</strong></div></div>' +
        '<p class="payments-note"><b>ADMIN DEMO ONLY:</b> Showing ' + records.length + ' of ' + Number(result.total || 0) + ' demo attempts. No real payments or confirmed orders.</p>';
      if (!records.length) html += '<p class="payments-empty">No demo attempts recorded yet.</p>';
      else html += '<div class="payments-scroll"><table class="admin-table payments-table"><thead><tr><th>Created</th><th>Test contact</th><th>Demo reference</th><th>Test amount</th><th>Status</th><th>Items</th></tr></thead><tbody>' +
        records.map(function (r) {
          var customer = r.customer || {};
          var items = Array.isArray(r.items) ? r.items : [];
          return '<tr><td>' + escHtml(r.createdAt ? new Date(r.createdAt).toLocaleString('en-IN') : '—') +
            '</td><td><b>' + escHtml(customer.name || 'Unknown') + '</b><br>' + escHtml(customer.email || '') + '<br>' + escHtml(customer.phone || '') + '</td><td>' + escHtml(r.reference || '—') +
            '</td><td>' + money(r.amount) + ' ' + escHtml(r.currency || 'INR') + '</td><td><span class="payment-status payment-status--pending">DEMO — not paid' +
            '</span></td><td>' + (items.length ? items.map(function (item) {
              return '<div>' + escHtml(item.name || 'Product') + ' · ' + escHtml(item.size || '') + ' × ' + escHtml(item.qty || 0) + ' (' + money(item.total) + ')</div>';
            }).join('') : '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      html += '<div class="payments-pager">' + (page > 0 ? '<button class="btn-sm" id="paymentsPrevious">Previous</button>' : '') +
        '<span>Page ' + (page + 1) + '</span>' + ((page + 1) * 50 < Number(result.total || 0) ? '<button class="btn-sm" id="paymentsNext">Next</button>' : '') + '</div>';
      $('#paymentResults').innerHTML = html;
      if ($('#paymentsPrevious')) $('#paymentsPrevious').addEventListener('click', function () { renderPayments(page - 1); });
      if ($('#paymentsNext')) $('#paymentsNext').addEventListener('click', function () { renderPayments(page + 1); });
    }).catch(function (err) {
      if (loadId === paymentLoadId && pageTitle.textContent === 'Payment Gateway' && document.getElementById('adminGate')?.style.display === 'none' && $('#paymentResults')) $('#paymentResults').textContent = (err && err.message) || 'Payment records unavailable. Check the Edge Function, admin access, and your connection.';
    });
  }

  function pollNewOrders() {
    fetchSupabaseOrders().then(function (result) {
      if (!result || result.failed) return;   /* offline — keep current badge */
      var fresh = result.orders || [];

      /* 1. Live arrivals — orders that appeared since the previous poll */
      var prevIds = {};
      latestOrders.forEach(function (o) { prevIds[o.id] = true; });
      var arrivals = latestOrders.length
        ? fresh.filter(function (o) { return !prevIds[o.id]; })
        : [];

      /* 2. Unseen orders — arrived since the admin last OPENED the Orders
            page. Covers orders placed while this panel was CLOSED: the first
            poll after reopening still rings the bell for them. */
      var seen = readSeenTs();
      var seenT = seen ? new Date(seen).getTime() : 0;
      var notified = readNotified();
      var unseen = fresh.filter(function (o) {
        return o.createdAt &&
               new Date(o.createdAt).getTime() > seenT &&
               !notified[o.id];
      });

      latestOrders = fresh;

      /* Ring the bell once per order id (merge both lists) */
      var toNotify = {};
      arrivals.forEach(function (o) { toNotify[o.id] = o; });
      unseen.forEach(function (o) { toNotify[o.id] = o; });
      var list = Object.keys(toNotify).map(function (k) { return toNotify[k]; });

      if (list.length) {
        list.forEach(function (o) {
          Notif.push('order', 'New order <b>#' + o.id + '</b> received from ' +
            o.customer + ' — ₹' + money(o.amount));
          notified[o.id] = true;
        });
        writeNotified(notified);
        toast('🛒 ' + list.length + ' new order' + (list.length > 1 ? 's' : '') + ' received!');
      }
      updateOrdersBadge();
      /* If the Orders table is on screen, pull the new rows in right away */
      if (list.length && $('#ordersBody')) renderOrders();
    });
  }

  var ordersRequestId = 0;
  function renderOrders() {
    var orderLoadId = ++ordersRequestId;
    content.innerHTML = '<p role="status">Loading real orders from the admin backend…</p>';
    fetchSupabaseOrders().then(function (result) {
      if (pageTitle.textContent !== 'Orders' || orderLoadId !== ordersRequestId || document.getElementById('adminGate')?.style.display !== 'none') return;
      latestOrders = (result && !result.failed) ? (result.orders || []).slice() : [];
      renderOrdersWithData(result);
      markOrdersSeen();
    });
  }

  function renderOrdersWithData(result) {
    var fromSupabase = !!(result && !result.failed);
    var allOrders = fromSupabase ? (result.orders || []).slice() : [];

    /* Info / failure banner; never replace real orders with seeded records. */
    var banner = '';
    if (result && result.failed) {
      banner =
        '<div style="background:#fff7e6;border:1px solid #f5c66b;color:#8a6100;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13px">' +
        '⚠️ <b>Orders unavailable</b> — no demo orders are shown as real orders. If secure checkout was enabled, an authenticated admin orders API is required. Reason: ' + escHtml(result.message || 'unknown') +
        '</div>';
    } else if (!allOrders.length) {
      banner =
        '<div style="background:#eef6fb;border:1px solid #bcd9ec;color:#1c5d8c;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13px">' +
        'ℹ️ Connected to Supabase, but no real orders are visible. Demo attempts appear only on Payment Gateway — DEMO. Do not enable public order read policies.' +
        '</div>';
    }

    /* ── 1. Sort newest first ─────────────────────────────── */
    allOrders = allOrders.slice().sort(function (a, b) {
      return new Date(b.date) - new Date(a.date);
    });

    /* ── 2. Apply topbar date range filter ───────────────── */
    var range = datePicker.getRange();
    var rs = range.start, re = range.end;
    var orders = (rs && re)
      ? allOrders.filter(function (o) {
        var d = new Date(o.date);
        return d >= rs && d <= re;
      })
      : allOrders;

    var filterStatus = 'all';

    function applyFilters() {
      return filterStatus === 'all'
        ? orders
        : orders.filter(function (o) { return o.status === filterStatus; });
    }

    function render(filtered) {
      var tbody = $('#ordersBody');
      if (!tbody) return;

      /* update tab counts */
      ['all', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'].forEach(function (s) {
        var btn = $('.filter-btn[data-filter="' + s + '"]', content);
        if (btn) {
          var c = s === 'all' ? orders.length : orders.filter(function (o) { return o.status === s; }).length;
          var sp = btn.querySelector('.count');
          if (sp) sp.textContent = '(' + c + ')';
        }
      });

      if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:#92a096;padding:32px">No orders found for this date range</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map(function (o) {
        return '<tr class="ord-main-row" data-ord="' + o.id + '">' +
          '<td><b>' + o.id + '</b></td>' +
          '<td>' + o.customer + '</td>' +
          '<td>' + o.email + '</td>' +
          '<td style="white-space:nowrap">' + (o.phone || '\u2014') + '</td>' +
          '<td>' + formatDate(o.date) + '</td>' +
          '<td>' +
          '<button class="items-toggle" data-toggle-ord="' + o.id + '" title="View items">' +
          '<span class="items-count">' + o.items + '</span>' +
          '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-left:3px"><polyline points="6 9 12 15 18 9"/></svg>' +
          '</button>' +
          '</td>' +
          '<td>' + money(o.amount) + '</td>' +
          '<td><span class="status status--' + o.status.toLowerCase() + '">' + o.status + '</span></td>' +
          '<td>' +
          '<button class="btn-sm" data-view="' + o.id + '">👁️</button> ' +
          '<select class="form-control" style="width:120px;display:inline-block;padding:4px 8px;font-size:11px" data-status="' + o.id + '"' + (o.supabaseId ? ' disabled title="Read-only in demo mode"' : '') + '>' +
          ['Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'].map(function (s) {
            return '<option' + (s === o.status ? ' selected' : '') + '>' + s + '</option>';
          }).join('') +
          '</select>' +
          '</td>' +
          '</tr>' +
          '<tr class="ord-items-row" id="items-' + o.id.replace('#', '') + '" style="display:none">' +
          '<td colspan="9" style="padding:0 0 0 48px;background:#f8faf7">' +
          '<div class="ord-items-inner">' +
          '<table class="ord-items-table">' +
          '<thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>' +
          '<tbody>' +
          (o.productItems && o.productItems.length
            ? o.productItems.map(function (pi) {
              return '<tr>' +
                '<td>' + pi.name + '</td>' +
                '<td>' + pi.qty + '</td>' +
                '<td>' + money(pi.price) + '</td>' +
                '<td><b>' + money(pi.total) + '</b></td>' +
                '</tr>';
            }).join('')
            : '<tr><td colspan="4" style="color:#92a096">No item details available</td></tr>'
          ) +
          '</tbody>' +
          '<tfoot><tr>' +
          '<td colspan="3" style="text-align:right;font-weight:600;padding-right:12px">Total</td>' +
          '<td style="font-weight:700;color:#16a34a">' + money(o.amount) + '</td>' +
          '</tr></tfoot>' +
          '</table>' +
          '</div>' +
          '</td>' +
          '</tr>';
      }).join('');

      /* Toggle items row */
      $$('[data-toggle-ord]', tbody).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var oid = btn.getAttribute('data-toggle-ord').replace('#', '');
          var row = $('#items-' + oid);
          var chevron = btn.querySelector('svg');
          if (!row) return;
          var open = row.style.display === 'none';
          row.style.display = open ? 'table-row' : 'none';
          btn.classList.toggle('is-open', open);
          if (chevron) chevron.style.transform = open ? 'rotate(180deg)' : '';
        });
      });

      /* Status change */
      $$('[data-status]', tbody).forEach(function (sel) {
        sel.addEventListener('change', function () {
          var orderId = sel.getAttribute('data-status');
          var match = allOrders.filter(function (o) { return o.id === orderId; })[0];
          if (!match) return;
          match.status = sel.value;
          if (match.supabaseId) {
            toast('Real order changes are disabled in demo mode.', 'warn');
            return;
          } else {
            /* Demo/local order — persist to localStorage as before */
            var all = data.orders();
            all.forEach(function (o) { if (o.id === orderId) o.status = sel.value; });
            write(AK.orders, all);
            toast('Order ' + orderId + ' updated to ' + sel.value);
          }
          renderOrdersWithData({ orders: allOrders, failed: false });
        });
      });

      /* View modal */
      $$('[data-view]', tbody).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var o = allOrders.filter(function (x) { return x.id === btn.getAttribute('data-view'); })[0];
          if (!o) return;
          var itemsHtml = (o.productItems && o.productItems.length)
            ? '<table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:13px">' +
            '<thead><tr style="background:#f0f4ee">' +
            '<th style="padding:6px 10px;text-align:left">Product</th>' +
            '<th style="padding:6px 10px;text-align:center">Qty</th>' +
            '<th style="padding:6px 10px;text-align:right">Price</th>' +
            '<th style="padding:6px 10px;text-align:right">Subtotal</th>' +
            '</tr></thead><tbody>' +
            o.productItems.map(function (pi) {
              return '<tr style="border-bottom:1px solid #f0f0f0">' +
                '<td style="padding:8px 10px">' + pi.name + '</td>' +
                '<td style="padding:8px 10px;text-align:center">× ' + pi.qty + '</td>' +
                '<td style="padding:8px 10px;text-align:right">' + money(pi.price) + '</td>' +
                '<td style="padding:8px 10px;text-align:right;font-weight:600">' + money(pi.total) + '</td>' +
                '</tr>';
            }).join('') +
            '</tbody><tfoot><tr>' +
            '<td colspan="3" style="padding:10px;text-align:right;font-weight:700">Total</td>' +
            '<td style="padding:10px;text-align:right;font-weight:700;color:#16a34a">' + money(o.amount) + '</td>' +
            '</tr></tfoot></table>'
            : '<p style="color:#92a096">No item details recorded.</p>';

          openModal('Order ' + o.id,
            '<div style="display:flex;flex-direction:column;gap:6px;font-size:13px">' +
            '<p><b>Customer:</b> ' + o.customer + '</p>' +
            '<p><b>Email:</b> ' + o.email + '</p>' +
            '<p><b>Phone:</b> ' + (o.phone || 'N/A') + '</p>' +
            '<p><b>Date:</b> ' + formatDate(o.date) + '</p>' +
            '<p><b>Status:</b> <span class="status status--' + o.status.toLowerCase() + '">' + o.status + '</span></p>' +
            '<div style="margin-top:8px"><b>Items Ordered (' + o.items + '):</b>' + itemsHtml + '</div>' +
            '</div>',
            null
          );
        });
      });
    }

    /* ── Build page ──────────────────────────────────────── */
    var statCounts = {};
    ['all', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'].forEach(function (s) {
      statCounts[s] = s === 'all' ? orders.length : orders.filter(function (o) { return o.status === s; }).length;
    });

    var dateLabel = (rs && re) ? fmtDate(rs) + ' – ' + fmtDate(re) : 'All time';

    content.innerHTML =
      banner +
      /* date-range info bar */
      '<div class="ord-date-bar">' +
      '<span class="ord-date-bar__label">📅 ' + dateLabel + '</span>' +
      '<span style="display:inline-flex;gap:10px;align-items:center">' +
      '<button class="btn-sm" id="ordRefresh">🔄 Refresh</button>' +
      '<span class="ord-date-bar__count">' + orders.length + ' order' + (orders.length !== 1 ? 's' : '') + '</span>' +
      '</span>' +
      '</div>' +
      '<div class="order-filters" id="orderFilters">' +
      ['all', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'].map(function (s) {
        return '<button class="filter-btn' + (s === 'all' ? ' is-active' : '') + '" data-filter="' + s + '">' +
          (s === 'all' ? 'All' : s) + ' <span class="count">(' + statCounts[s] + ')</span></button>';
      }).join('') +
      '</div>' +
      '<div class="card"><div class="card__body" style="padding:0;overflow-x:auto">' +
      '<table class="admin-table"><thead><tr>' +
      '<th>Order ID</th><th>Customer</th><th>Email</th><th>Phone</th>' +
      '<th>Date</th><th>Items</th><th>Amount</th><th>Status</th><th>Actions</th>' +
      '</tr></thead>' +
      '<tbody id="ordersBody"></tbody></table></div></div>';

    bindOrdRefresh();
    render(applyFilters());

    $$('.filter-btn', content).forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('.filter-btn', content).forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        filterStatus = btn.getAttribute('data-filter');
        render(applyFilters());
      });
    });
  }

  function bindOrdRefresh() {
    var btn = $('#ordRefresh');
    if (btn) btn.addEventListener('click', function () {
      btn.disabled = true;
      btn.textContent = '⏳ Loading…';
      renderOrders();
    });
  }







  /* ============================================================ CUSTOMERS */
  var customersRequestId = 0;
  function mapSupabaseCustomer(row) {
    var name = escHtml((row.full_name || '').trim() || 'Customer');
    var email = escHtml((row.email || '').trim() || 'no-email');
    return {
      id: 'SB-' + row.id.slice(0, 8),
      name: name,
      email: email,
      phone: escHtml((row.phone || '').trim() || ''),
      city: escHtml((row.default_shipping_city || '').trim() || ''),
      orders: '—',
      total: null,
      joined: (row.created_at || '').slice(0, 10),
      address: row.default_shipping_address ? {
        door: escHtml(row.default_shipping_address),
        street: '',
        area: '',
        city: escHtml(row.default_shipping_city || ''),
        state: escHtml(row.default_shipping_state || ''),
        pin: escHtml(row.default_shipping_pincode || '')
      } : null,
      supabaseId: row.id
    };
  }

  function fetchSupabaseCustomers() {
    return demoAdminRequest('admin-customers').then(function (res) {
        if (!Array.isArray(res.customers)) throw new Error('Invalid admin customers response');
        return {
          customers: res.customers.map(mapSupabaseCustomer),
          failed: false,
          message: ''
        };
      })
      .catch(function (e) {
        console.warn('Supabase customers error:', e);
        return { customers: [], failed: true, message: (e && e.message) || String(e) };
      });
  }

  function loadRealCustomers() {
    return fetchSupabaseCustomers();
  }

  function renderCustomers() {
    var customers = [];
    customersRequestId++;
    content.innerHTML = '<p role="status">Loading customers from the admin backend…</p>';

    function custRows(list) {
      return list.map(function (c) {
        return '<tr>' +
          '<td>' + c.id + '</td>' +
          '<td><b>' + c.name + '</b></td>' +
          '<td>' + c.email + '</td>' +
          '<td>' + c.phone + '</td>' +
          '<td>' + c.city + '</td>' +
          '<td>' + c.orders + '</td>' +
          '<td>' + (c.total == null ? '—' : money(c.total)) + '</td>' +
          '<td>' + formatDate(c.joined) + '</td>' +
          '<td><button class="btn-sm" data-cust-view="' + c.id + '">👁️ Details</button></td>' +
          '</tr>';
      }).join('');
    }

    function bindViewBtns() {
      $$('[data-cust-view]', content).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var cid = btn.getAttribute('data-cust-view');
          var c = customers.filter(function (x) { return x.id === cid; })[0];
          if (!c) return;

          /* Customer orders with product details */
          var custOrders = [];

          /* Address block */
          var addr = c.address
            ? c.address.door + ', ' + c.address.street + ', ' + c.address.area + ',<br>' +
            c.address.city + ' - ' + c.address.pin + ', ' + c.address.state
            : c.city + ' (full address not available)';

          /* Orders table */
          var ordersHtml = custOrders.length
            ? '<table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:12.5px">' +
            '<thead><tr style="background:#f0f4ee">' +
            '<th style="padding:6px 10px;text-align:left">Order ID</th>' +
            '<th style="padding:6px 10px;text-align:left">Date</th>' +
            '<th style="padding:6px 10px;text-align:left">Products</th>' +
            '<th style="padding:6px 10px;text-align:right">Amount</th>' +
            '<th style="padding:6px 10px;text-align:left">Status</th>' +
            '</tr></thead><tbody>' +
            custOrders.map(function (o) {
              var prods = (o.productItems && o.productItems.length)
                ? o.productItems.map(function (pi) {
                  return pi.name + ' × ' + pi.qty;
                }).join(', ')
                : o.items + ' item(s)';
              return '<tr style="border-bottom:1px solid #f0f0f0">' +
                '<td style="padding:8px 10px;font-weight:600">' + o.id + '</td>' +
                '<td style="padding:8px 10px">' + formatDate(o.date) + '</td>' +
                '<td style="padding:8px 10px;color:#4b7a57">' + prods + '</td>' +
                '<td style="padding:8px 10px;text-align:right;font-weight:600">' + money(o.amount) + '</td>' +
                '<td style="padding:8px 10px"><span class="status status--' + o.status.toLowerCase() + '">' + o.status + '</span></td>' +
                '</tr>';
            }).join('') +
            '</tbody></table>'
            : '<p style="color:#92a096;margin-top:6px">Order history is unavailable in this demo.</p>';

          openModal(c.name,
            '<div style="font-size:13px">' +
            /* ─ Contact ─ */
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;margin-bottom:16px">' +
            '<div><div style="font-size:11px;text-transform:uppercase;color:#92a096;font-weight:600;letter-spacing:.5px">Customer ID</div><div>' + c.id + '</div></div>' +
            '<div><div style="font-size:11px;text-transform:uppercase;color:#92a096;font-weight:600;letter-spacing:.5px">Phone</div><div>' + c.phone + '</div></div>' +
            '<div><div style="font-size:11px;text-transform:uppercase;color:#92a096;font-weight:600;letter-spacing:.5px">Email</div><div>' + c.email + '</div></div>' +
            '<div><div style="font-size:11px;text-transform:uppercase;color:#92a096;font-weight:600;letter-spacing:.5px">Member Since</div><div>' + formatDate(c.joined) + '</div></div>' +
            '<div><div style="font-size:11px;text-transform:uppercase;color:#92a096;font-weight:600;letter-spacing:.5px">Total Orders</div><div>' + c.orders + '</div></div>' +
            '<div><div style="font-size:11px;text-transform:uppercase;color:#92a096;font-weight:600;letter-spacing:.5px">Total Spent</div><div style="color:#16a34a;font-weight:700">—</div></div>' +
            '</div>' +
            /* ─ Delivery Address ─ */
            '<div style="background:#f4faf6;border:1px solid #c6e6d0;border-radius:10px;padding:12px 16px;margin-bottom:16px">' +
            '<div style="font-size:11px;text-transform:uppercase;color:#4b7a57;font-weight:700;letter-spacing:.5px;margin-bottom:6px">📦 Delivery Address</div>' +
            '<div style="line-height:1.7">' + addr + '</div>' +
            '</div>' +
            /* ─ Order History ─ */
            '<div style="font-size:11px;text-transform:uppercase;color:#92a096;font-weight:700;letter-spacing:.5px;margin-bottom:6px">🛒 Order History</div>' +
            ordersHtml +
            '</div>',
            null
          );
        });
      });
    }

    function renderRealCustomers() {
      var loadId = ++customersRequestId;
      loadRealCustomers().then(function (result) {
        if (pageTitle.textContent !== 'Customers' || loadId !== customersRequestId || document.getElementById('adminGate')?.style.display !== 'none') return;
        var banner = '';

        /* Never substitute seeded customer data for an unavailable admin API. */
        if (result.failed) {
          customers = [];
          banner =
            '<div style="background:#fff7e6;border:1px solid #f5c66b;color:#8a6100;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13px">' +
            '⚠️ <b>Admin backend unavailable</b> — no customers are displayed. Reason: ' + escHtml(result.message || 'unknown') +
            '</div>';
          renderCustomerTable(banner);
          return;
        }

        customers = result.customers || [];

        if (!customers.length) {
          banner =
            '<div style="background:#eef6fb;border:1px solid #bcd9ec;color:#1c5d8c;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13px">' +
            'ℹ️ Connected to Supabase, but no customer profiles were returned. Do not run older public-access SQL fixes.' +
            '</div>';
        }

        // No client-side name matching: it can attribute another customer's orders.
        renderCustomerTable(banner);
      });
    }

    function renderCustomerTable(bannerHtml) {
      content.innerHTML =
        (bannerHtml || '') +
        '<div class="page-toolbar">' +
        '<div class="search-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
        '<input type="text" id="custSearch" placeholder="Search customers..."></div>' +
        '<button class="btn-sm" id="custRefresh">🔄 Refresh</button>' +
        '<span class="text-muted">' + customers.length + ' customer' + (customers.length !== 1 ? 's' : '') + '</span>' +
        '</div>' +
        '<div class="card"><div class="card__body" style="padding:0;overflow-x:auto">' +
        '<table class="admin-table"><thead><tr>' +
        '<th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>City</th>' +
        '<th>Orders*</th><th>Total Spent*</th><th>Joined</th><th>Details</th>' +
        '</tr></thead>' +
        '<tbody id="custBody">' + (customers.length
          ? custRows(customers)
          : '<tr><td colspan="9" style="text-align:center;color:#92a096;padding:24px">No customers found.</td></tr>') +
        '</tbody></table><p class="small muted" style="padding:10px">* Order count and spend are unavailable in this demo; zero is not a financial report.</p></div></div>';

      bindViewBtns();
      bindRefreshBtn();

      $('#custSearch').addEventListener('input', function () {
        var q = this.value.toLowerCase();
        var filtered = customers.filter(function (c) {
          return c.name.toLowerCase().indexOf(q) > -1 ||
            c.email.toLowerCase().indexOf(q) > -1 ||
            c.city.toLowerCase().indexOf(q) > -1 ||
            c.phone.indexOf(q) > -1;
        });
        $('#custBody').innerHTML = filtered.length
          ? custRows(filtered)
          : '<tr><td colspan="9" style="text-align:center;color:#92a096;padding:24px">No matches found.</td></tr>';
        bindViewBtns();
      });
    }

    function bindRefreshBtn() {
      var btn = $('#custRefresh');
      if (btn) btn.addEventListener('click', function () {
        btn.disabled = true;
        btn.textContent = '⏳ Loading…';
        renderRealCustomers();
      });
    }

    renderRealCustomers();
  }

  function customerRows(list) {
    return list.map(function (c) {
      return '<tr><td>' + c.id + '</td><td><b>' + c.name + '</b></td><td>' + c.email + '</td><td>' + c.phone + '</td><td>' + c.city + '</td><td>' + c.orders + '</td><td>' + money(c.total) + '</td><td>' + formatDate(c.joined) + '</td></tr>';
    }).join('');
  }

  /* ============================================================ REVIEWS */
  // The real Supabase review queue, never the localStorage demo review pool.
  // All reads/actions run via an authenticated, allowlisted-admin Edge Function.
  function v127ReviewAvatar(review) {
    var name = String(review.reviewer_name || review.account_name || 'Customer');
    var initial = (Array.from(name.trim())[0] || 'C').toUpperCase();
    var url = String(review.avatar_url || '').trim().replace(/#v=[0-9]+$/, '');
    var valid = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(url) || /^https:\/\//i.test(url);
    return '<span class="v127-review-avatar" aria-hidden="true"><span class="v127-avatar-initial">' + escHtml(initial) + '</span>' +
      (valid ? '<img src="' + escHtml(url) + '" alt="" referrerpolicy="no-referrer" style="visibility:hidden">' : '') + '</span>';
  }
  var reviewPageNonce = 0;
  function renderReviews(page) {
    page = Number.isInteger(page) && page >= 0 ? page : 0;
    var nonce = ++reviewPageNonce;
    content.innerHTML = '<div class="page-toolbar"><h3>Customer Product Reviews</h3>' +
      '<button type="button" class="btn-sm" id="reviewsRefresh">↻ Refresh Reviews</button></div>' +
      '<p class="small" style="margin:0 0 16px">Customer submissions stay private until approved. Account details below are visible to admins only.</p>' +
      '<section class="review-admin-summary" style="margin-bottom:16px;display:block"><h3>What Our Customers Say</h3><p>Select approved reviews in the table to publish them on the homepage. Unselect to remove. Only the review, public reviewer name, rating and profile photo are displayed.</p><div id="v108ReviewSelectionStatus" role="status">Loading homepage selection…</div></section>' +
      '<div id="liveReviewResults" role="status" aria-live="polite">Loading reviews from Supabase…</div>';
    var refresh = content.querySelector('#reviewsRefresh');
    refresh.addEventListener('click', function () { renderReviews(page); });
    Promise.all([demoAdminRequest('admin-reviews', { action: 'list', page: page }), window.SupabaseClient.rpc('so_home_reviews_admin_list_v108').then(function(r){return r;}).catch(function(){return {error:true};})]).then(function (results) {
      var response=results[0], selection=results[1];
      var selected=new Set((Array.isArray(selection.data)?selection.data:[]).map(function(r){return String(r.review_id);}));
      var selectionStatus=content.querySelector('#v108ReviewSelectionStatus');
      if (nonce !== reviewPageNonce || pageTitle.textContent !== 'Reviews') return;
      var rows = Array.isArray(response.reviews) ? response.reviews : [];
      var target = content.querySelector('#liveReviewResults');
      if (!target) return;
      if (selectionStatus) selectionStatus.textContent=selection.error?'Homepage review selection unavailable. Run the V108 SQL setup.':selected.size+' review(s) selected for homepage.';
      var pending = rows.filter(function (r) { return !r.approved; }).length;
      var approved = rows.length - pending;
      var total = Math.max(0, Number(response.total) || 0);
      var pageSize = Math.max(1, Number(response.pageSize) || 100);
      target.innerHTML =
        '<div class="review-admin-summary"><b>' + total + ' Total Reviews</b><b>' + pending + ' Pending (this page)</b><b>' + approved + ' Approved (this page)</b></div>' +
        '<div class="review-admin-filters"><label>Status <select id="reviewStatusFilter"><option value="all">All reviews</option><option value="pending">Pending</option><option value="approved">Approved</option></select></label>' +
        '<label>Search <input id="reviewSearch" type="search" placeholder="Product, customer, email or comment" autocomplete="off"></label></div>' +
        '<div id="reviewTable" role="region" aria-label="Customer reviews" style="overflow-x:auto"></div>' +
        '<div class="review-admin-summary" style="margin-top:14px"><button type="button" class="btn-sm" id="reviewPrev"' + (!page ? ' disabled' : '') + '>Previous</button>' +
        '<span>Page ' + (page + 1) + ' · Showing ' + (rows.length ? page * pageSize + 1 : 0) + '–' + (page * pageSize + rows.length) + ' of ' + total + '</span>' +
        '<button type="button" class="btn-sm" id="reviewNext"' + ((page + 1) * pageSize >= total ? ' disabled' : '') + '>Next</button></div>';
      var table = target.querySelector('#reviewTable');
      target.querySelector('#reviewPrev').addEventListener('click', function () { renderReviews(page - 1); });
      target.querySelector('#reviewNext').addEventListener('click', function () { renderReviews(page + 1); });
      var status = target.querySelector('#reviewStatusFilter');
      var search = target.querySelector('#reviewSearch');
      function draw() {
        var filter = status.value;
        var q = search.value.trim().toLowerCase();
        var visible = rows.filter(function (r) {
          if (filter === 'pending' && r.approved || filter === 'approved' && !r.approved) return false;
          if (!q) return true;
          return [r.product, r.product_slug, r.reviewer_name, r.account_name,
            r.account_email, r.title, r.comment, r.user_id].join(' ').toLowerCase().includes(q);
        });
        table.innerHTML = !visible.length ? '<p style="padding:20px 12px">No customer reviews match these filters.</p>' :
          '<table class="admin-table review-admin-table"><thead><tr><th>Product</th><th>Customer / Account</th><th>Rating</th><th>Review</th><th>Submitted</th><th>Status</th><th>What Our Customers Say</th><th>Actions</th></tr></thead><tbody>' +
          visible.map(function (r) {
            var link = r.product_slug ? 'product.html?p=' + encodeURIComponent(r.product_slug) : '';
            var date = r.created_at ? new Date(r.created_at) : null;
            var when = date && !isNaN(date.getTime()) ? date.toLocaleString('en-IN', {day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
            var mark = Math.max(0, Math.min(5, Math.round(Number(r.rating) || 0)));
            return '<tr>' +
              '<td>' + (link ? '<a href="' + link + '" target="_blank" rel="noopener noreferrer"><b>' + escHtml(r.product || 'Product') + '</b></a>' : '<b>' + escHtml(r.product || 'Product') + '</b>') + '<small>' + escHtml(r.product_slug || '') + '</small></td>' +
              '<td><div class="v127-review-customer">' + v127ReviewAvatar(r) + '<b>' + escHtml(r.reviewer_name || r.account_name || 'Customer') + '</b></div>' +
              (r.account_email ? '<small>' + escHtml(r.account_email) + '</small>' : '') +
              (r.account_name && r.account_name !== r.reviewer_name ? '<small>Account: ' + escHtml(r.account_name) + '</small>' : '') +
              '<small title="Authenticated account ID">User ID: ' + escHtml(r.user_id || 'Unavailable') + '</small></td>' +
              '<td><b class="review-admin-stars">' + '★'.repeat(mark) + '☆'.repeat(5-mark) + '</b><small>' + mark + '/5</small></td>' +
              '<td class="review-admin-comment"><b>' + escHtml(r.title) + '</b><p>' + escHtml(r.comment) + '</p>' +
              (Array.isArray(r.photos) && r.photos.length ? '<div class="review-admin-photos">' +
              r.photos.map(function (photo, index) {
                return /^https:\/\//i.test(photo) ? '<a target="_blank" rel="noopener noreferrer" href="' + escHtml(photo) + '" aria-label="Open customer photo ' + (index + 1) + '"><img loading="lazy" src="' + escHtml(photo) + '" alt="Customer review photo ' + (index + 1) + '"></a>' : '';
              }).join('') + '</div>' : '') + '</td>' +
              '<td>' + escHtml(when) + '</td><td><span class="status status--' + (r.approved ? 'delivered' : 'processing') + '">' + (r.approved ? 'Approved' : 'Pending') + '</span></td>' +
              '<td><label><input type="checkbox" data-v108-home-review="'+escHtml(r.id)+'" '+(selected.has(String(r.id))?'checked ':'')+(!r.approved||selection.error?'disabled ':'')+'> Show on homepage</label></td>' +
              '<td><div class="review-admin-actions"><button type="button" class="btn-sm" data-review-approval="' + escHtml(r.id) + '" data-review-approved="' + (!r.approved) + '">' + (r.approved ? 'Unapprove' : '✓ Approve') + '</button>' +
              '<button type="button" class="btn-sm btn-sm--danger" data-review-delete="' + escHtml(r.id) + '">Delete</button></div></td></tr>';
          }).join('') + '</tbody></table>';
        table.querySelectorAll('.v127-review-avatar img').forEach(function(img) {
          var loaded = function() { var initial=img.parentElement && img.parentElement.querySelector('.v127-avatar-initial'); if(initial)initial.style.display='none'; img.style.visibility='visible'; };
          var failed = function() { img.remove(); };
          img.addEventListener('load',loaded,{once:true});img.addEventListener('error',failed,{once:true});
          if(img.complete){if(img.naturalWidth)loaded();else failed();}
        });
      }
      table.addEventListener('change', async function(event) {
        var box=event.target.closest('[data-v108-home-review]');if(!box||box.disabled)return;
        var id=box.getAttribute('data-v108-home-review'), desired=box.checked;box.disabled=true;
        try {var result=await window.SupabaseClient.rpc('so_home_reviews_admin_set_v108',{p_review_id:id,p_selected:desired});if(result.error)throw result.error;
          if(desired)selected.add(id);else selected.delete(id);
          if(selectionStatus)selectionStatus.textContent=selected.size+' review(s) selected for homepage.';toast(desired?'Review added to homepage.':'Review removed from homepage.');
        } catch(error){box.checked=!desired;toast('Homepage selection could not be saved. Check V108 SQL setup.','error');}
        finally{box.disabled=false;}
      });
      status.addEventListener('change', draw);
      search.addEventListener('input', draw);
      table.addEventListener('click', function (event) {
        var btn = event.target.closest('[data-review-approval],[data-review-delete]');
        if (!btn || btn.disabled) return;
        var id = btn.getAttribute('data-review-approval') || btn.getAttribute('data-review-delete');
        var deleting = btn.hasAttribute('data-review-delete');
        var approvedValue = btn.getAttribute('data-review-approved') === 'true';
        if (deleting && !window.confirm('Permanently delete this customer review? This cannot be undone.')) return;
        btn.disabled = true;
        demoAdminRequest('admin-reviews', deleting ? { action: 'delete', id: id } :
          { action: 'set-approval', id: id, approved: approvedValue }).then(function () {
          toast(deleting ? 'Review deleted.' : approvedValue ? 'Review approved and published.' : 'Review unpublished.');
          renderReviews(page);
        }).catch(function (error) { toast(error.message || 'Review update failed', 'error'); btn.disabled = false; });
      });
      draw();
    }).catch(function (error) {
      if (nonce !== reviewPageNonce || pageTitle.textContent !== 'Reviews') return;
      var target = content.querySelector('#liveReviewResults');
      if (target) target.innerHTML = '<p role="alert" style="padding:18px;color:#9b3022">Could not load live customer reviews: ' + escHtml(error.message || 'Backend unavailable') + '</p>';
    });
  }

  /* ============================================================ COUPONS */
  function renderCoupons() {
    var coupons = data.coupons();
    content.innerHTML =
      '<div class="page-toolbar"><h3 style="font-size:15px;font-weight:600">' + coupons.length + ' Coupons</h3>' +
      '<button class="btn-sm btn-sm--primary" id="addCouponBtn">+ Add Coupon</button></div>' +
      '<div class="card"><div class="card__body" style="padding:0;overflow-x:auto">' +
      '<table class="admin-table"><thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Min Order</th><th>Used</th><th>Max Uses</th><th>Expiry</th><th>Status</th><th>Actions</th></tr></thead>' +
      '<tbody>' + coupons.map(function (c) {
        return '<tr><td><b style="color:var(--green-600)">' + c.code + '</b></td><td>' + (c.type === 'percent' ? 'Percentage' : 'Flat') + '</td>' +
          '<td>' + (c.type === 'percent' ? c.value + '%' : money(c.value)) + '</td><td>' + money(c.minOrder) + '</td>' +
          '<td>' + c.uses + '</td><td>' + c.maxUses + '</td><td>' + formatDate(c.expiry) + '</td>' +
          '<td><span class="status ' + (c.active ? 'status--delivered' : 'status--cancelled') + '">' + (c.active ? 'Active' : 'Expired') + '</span></td>' +
          '<td><button class="btn-sm" data-toggle-coupon="' + c.id + '">' + (c.active ? '⏸️' : '▶️') + '</button> <button class="btn-sm btn-sm--danger" data-del-coupon="' + c.id + '">🗑️</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    $('#addCouponBtn').addEventListener('click', function () {
      openModal('Add Coupon',
        '<div class="form-row"><div class="form-group"><label>Coupon Code</label><input class="form-control" id="cpCode" placeholder="e.g. SUMMER20"></div>' +
        '<div class="form-group"><label>Discount Type</label><select class="form-control" id="cpType"><option value="percent">Percentage</option><option value="flat">Flat Amount</option></select></div></div>' +
        '<div class="form-row"><div class="form-group"><label>Value</label><input class="form-control" id="cpValue" type="number" placeholder="10"></div>' +
        '<div class="form-group"><label>Min Order</label><input class="form-control" id="cpMin" type="number" placeholder="500"></div></div>' +
        '<div class="form-row"><div class="form-group"><label>Max Uses</label><input class="form-control" id="cpMax" type="number" placeholder="200"></div>' +
        '<div class="form-group"><label>Expiry Date</label><input class="form-control" id="cpExpiry" type="date"></div></div>',
        function (m) {
          var code = m.querySelector('#cpCode').value.toUpperCase();
          if (!code) { toast('Enter a coupon code', 'error'); return; }
          var all = data.coupons();
          all.push({
            id: 'CP' + (all.length + 1).toString().padStart(2, '0'),
            code: code,
            type: m.querySelector('#cpType').value,
            value: parseInt(m.querySelector('#cpValue').value) || 10,
            minOrder: parseInt(m.querySelector('#cpMin').value) || 500,
            maxDiscount: 500,
            uses: 0,
            maxUses: parseInt(m.querySelector('#cpMax').value) || 200,
            active: true,
            expiry: m.querySelector('#cpExpiry').value || '2025-12-31'
          });
          write(AK.coupons, all);
          toast('Coupon ' + code + ' created!');
          renderCoupons();
        }
      );
    });

    $$('[data-toggle-coupon]', content).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var all = data.coupons();
        all.forEach(function (c) { if (c.id === btn.getAttribute('data-toggle-coupon')) c.active = !c.active; });
        write(AK.coupons, all); renderCoupons();
      });
    });

    $$('[data-del-coupon]', content).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-del-coupon');
        var all = data.coupons().filter(function (c) { return c.id !== id; });
        write(AK.coupons, all); toast('Coupon deleted'); renderCoupons();
      });
    });
  }

  /* ============================================================ BANNERS */
  // The storefront and editor use the same X/Y (image-width/image-height %),
  // zoom and object-fit values. Each viewport has its own saved adjustment.
  // V91: only a rasterized PNG silhouette is stored; SVG never enters the DOM.
  function bannerShapeURL(value) {
    return typeof value === 'string' && value.length <= 1600 && /^https:\/\/[^\s"'()\\<>]+\.png$/i.test(value) ? value : '';
  }
  function bannerShapeSource(value) {
    return bannerShapeURL(value) || (typeof value === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 7000000 ? value : '');
  }
  async function rasterizeHeroShape(file) {
    if (!file || !/\.svg$/i.test(file.name) || file.size > 1024 * 1024) throw new Error('Choose an SVG file up to 1 MB.');
    var text = await file.text();
    if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(text)) throw new Error('SVG external resources are not supported.');
    var doc = new DOMParser().parseFromString(text, 'image/svg+xml'), svg = doc.documentElement;
    if (svg.localName !== 'svg' || svg.namespaceURI !== 'http://www.w3.org/2000/svg' || doc.querySelector('parsererror')) throw new Error('Invalid SVG file.');
    // Image context blocks scripts and external loads. Reject active content as well.
    var allowed = /^(svg|g|path|rect|circle|ellipse|polygon|polyline|line|defs|clipPath|mask|use|symbol|linearGradient|radialGradient|stop|pattern|style|title|desc|metadata)$/;
    Array.from(svg.querySelectorAll('*')).concat(svg).forEach(function(el) {
      if (!allowed.test(el.localName)) throw new Error('Export the silhouette as vector paths (no embedded images, text or active content).');
      Array.from(el.attributes).forEach(function(a) {
        if (/^on/i.test(a.localName) || (a.localName === 'href' && !/^#[\w.:-]+$/.test(a.value))) throw new Error('External SVG links or events are not supported.');
      });
    });
    if (/@import/i.test(text) || Array.from(text.matchAll(/url\(([^)]*)\)/gi)).some(function(m){return !/^#[\w.:-]+$/.test(m[1].trim().replace(/^['"]|['"]$/g,''));})) throw new Error('External SVG resources are not supported.');
    var vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    var w = vb.length === 4 ? vb[2] : parseFloat(svg.getAttribute('width'));
    var h = vb.length === 4 ? vb[3] : parseFloat(svg.getAttribute('height'));
    if (!(w > 0 && h > 0 && Number.isFinite(w) && Number.isFinite(h)) || w/h > 20 || h/w > 20) throw new Error('SVG requires a valid viewBox or width and height (aspect ratio up to 20:1).');
    if (vb.length !== 4) svg.setAttribute('viewBox', '0 0 '+w+' '+h);
    var scale = 2048 / Math.max(w,h), width = Math.max(1,Math.round(w*scale)), height = Math.max(1,Math.round(h*scale));
    svg.setAttribute('width', String(width)); svg.setAttribute('height', String(height));
    var blob = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], {type:'image/svg+xml'}));
    try {
      var image = new Image();
      await new Promise(function(resolve,reject){image.onload=resolve;image.onerror=function(){reject(new Error('SVG could not be rendered.'));};image.src=blob;});
      var canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      var ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,width,height);
      var pixels=ctx.getImageData(0,0,width,height), d=pixels.data, hasInk=false;
      for(var i=0;i<d.length;i+=4){var darkness=1-(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;d[i+3]=Math.round(d[i+3]*darkness);d[i]=d[i+1]=d[i+2]=0;if(d[i+3]>10)hasInk=true;}
      if(!hasInk)throw new Error('No black silhouette found. Use a black filled shape on a transparent or white background.');
      ctx.putImageData(pixels,0,0);
      var result=canvas.toDataURL('image/png');if(result.length>7000000)throw new Error('Shape is too complex. Simplify the SVG.');return result;
    } finally { URL.revokeObjectURL(blob); }
  }
  function bannerImageView(value, allowZoomOut) {
    value = value && typeof value === 'object' ? value : {};
    function bounded(v, fallback, min, max) {
      var n = typeof v === 'number' || typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
      return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
    }
    return {
      fit: 'cover',
      zoom: bounded(value.zoom, 1, allowZoomOut ? .1 : 1, 2),
      x: bounded(value.x, 0, -50, 50),
      y: bounded(value.y, 0, -50, 50),
      shape: bannerShapeSource(value.shape)
    };
  }
  function bannerImageSettings(raw, placement) {
    raw = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    return { desktop: bannerImageView(raw.desktop, placement === 'hero'), mobile: bannerImageView(raw.mobile) };
  }

  function getBannerFormHTML(b, fixedPlacement) {
    b = b || {};
    var placement = fixedPlacement || b.position || 'hero';
    var placementName = { hero: 'Hero Section', sidebar: 'Below Featured Products', promo: 'Promo Bar' }[placement] || 'Hero Section';
    return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">' +
      /* Title — full width */
      '<div style="grid-column:1/-1">' +
      '<label class="field-label" for="bTitle">Banner Title *</label>' +
      '<input id="bTitle" class="field-input" placeholder="Enter banner title" value="' + escHtml(b.title || '') + '">' +
      '</div>' +
      /* Link URL */
      '<div>' +
      '<label class="field-label" for="bLink">Link URL</label>' +
      '<input id="bLink" class="field-input" placeholder="e.g. products.html?cat=oils" value="' + escHtml(b.link || '') + '">' +
      '</div>' +
      /* Position */
      '<div>' +
      '<label class="field-label" for="bPosition">Position</label>' +
      '<input id="bPosition" type="hidden" value="' + escHtml(placement) + '">' +
      '<p class="field-input" style="margin:0;background:#f3f7f1;display:flex;align-items:center">' + escHtml(placementName) + '</p>' +
      '</div>' +
      /* Order */
      '<div>' +
      '<label class="field-label" for="bOrder">Display Order</label>' +
      '<input id="bOrder" type="number" class="field-input" min="1" max="20" value="' + (b.order || 1) + '">' +
      '</div>' +
      /* Active toggle */
      '<div>' +
      '<label class="field-label">Status</label>' +
      '<label class="toggle-switch" style="margin-top:4px">' +
      '<input id="bActive" type="checkbox"' + (b.active !== false ? ' checked' : '') + '>' +
      '<span class="toggle-switch__track"></span>' +
      '<span class="toggle-switch__label">Active</span>' +
      '</label>' +
      '</div>' +
      /* Image — full width */
      '<div style="grid-column:1/-1">' +
      '<label class="field-label">Banner Image *</label>' +
      '<input type="file" id="bImgFile" accept="image/*" style="display:none">' +
      '<input type="hidden" id="bImg" value="' + escHtml(b.image || '') + '">' +
      '<div id="bImgDropzone" class="img-dropzone"' + (b.image ? ' style="display:none"' : '') + '>' +
      '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="#92a096" stroke-width="1.5" style="margin-bottom:6px"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>' +
      '<p style="margin:0;font-size:14px;font-weight:600;color:#4a5548">Click to upload or drag & drop</p>' +
      '<p style="margin:4px 0 0;font-size:12px;color:#92a096">PNG, JPG up to 5MB · ' +
      (placement === 'sidebar' ? 'Below Featured: wide photo, 192px desktop / 140px mobile.' :
        placement === 'hero' ? 'Hero: 1600×640px recommended; preview and adjust desktop/mobile separately.' :
        'Promo: image fills the promotional card without stretching; preview desktop/mobile separately.') + '</p>' +
      '</div>' +
      '<div id="bImgPreview" class="img-preview"' + (!b.image ? ' style="display:none"' : '') + '>' +
      '<img id="bImgThumb" src="' + escHtml(b.image || '') + '" title="Double-click to adjust the image position" style="max-height:140px;border-radius:8px;object-fit:cover;cursor:zoom-in">' +
      '<span id="bImgInfo" style="font-size:12px;color:#6f7d72;margin-top:6px">Current image</span>' +
      '<button type="button" id="bImgRemove" class="btn-sm btn-sm--danger" style="margin-top:8px">Remove Image</button>' +
      '</div>' +
      ('<div id="bAlignEditor" class="banner-position-editor" data-placement="' + escHtml(placement) + '"' + (!b.image ? ' hidden' : '') + '>' +
        '<div class="banner-position-editor__head"><strong>Image Size &amp; Position</strong>' +
        '<span>Preview updates immediately. Save to publish on the website.</span></div>' +
        '<div class="banner-position-editor__tabs" role="tablist" aria-label="Banner preview device">' +
        '<button type="button" class="is-active" data-banner-device="desktop" aria-selected="true" role="tab">Desktop Preview</button>' +
        '<button type="button" data-banner-device="mobile" aria-selected="false" role="tab">Mobile Preview</button></div>' +
        (placement === 'hero' ? '<div class="banner-position-editor__shape" style="padding:12px;border:1px solid #cadcc8;border-radius:8px;margin:10px 0"><strong>Custom Hero SVG Shape</strong><p class="small muted">Upload a black filled silhouette on a transparent or white background. Separate shape for each preview device. Existing wave is used when no custom shape is set.</p><input type="file" id="bShapeFile" accept=".svg,image/svg+xml" class="field-input" aria-label="Upload custom SVG shape"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px"><button type="button" id="bShapeRemove" class="btn-sm">Reset to default shape</button><span id="bShapeStatus" role="status" class="small muted"></span></div></div>' : '') +
        '<div class="banner-position-editor__stage-wrap"><div id="bAlignStage" class="banner-position-editor__stage" data-placement="' + escHtml(placement) + '" data-device="desktop" aria-label="Drag to move the banner image" tabindex="0">' +
        '<img id="bAlignImage" src="' + escHtml(b.image || '') + '" alt="Live banner crop preview" draggable="false"></div></div>' +
        '<p class="banner-position-editor__tip">Image fills the frame without stretching. Drag to adjust ' + 'Left / Right and Up / Down' + '. Desktop and mobile settings are separate.</p>' +
        '<div class="banner-position-editor__fields">' +
        '<label>Display Mode<div class="banner-position-editor__mode">Full Width — No Stretch</div></label>' +
        '<label>Image Size <output id="bAlignZoomValue">100%</output><input id="bAlignZoom" type="range" min="10" max="200" step="1" value="100">' + (placement === 'hero' ? '<span id="bAlignZoomHint" class="small muted">Desktop: 10–200%. 100% covers the frame; below 100% may show the background. Position never changes zoom.</span><input id="bAlignZoomNumber" type="number" min="10" max="200" step="1" value="100" aria-label="Desktop image zoom percentage" class="field-input" style="margin-top:6px">' : '') + '</label>' +
        '<label class="banner-position-editor__field--span2">Left / Right <output id="bAlignXValue">0%</output><input id="bAlignX" type="range" min="-50" max="50" step="1" value="0"></label>' +
        '<label class="banner-position-editor__field--span2">Up / Down <output id="bAlignYValue">0%</output><input id="bAlignY" type="range" min="-50" max="50" step="1" value="0"></label>' +
        '</div><button type="button" id="bAlignReset" class="btn-sm">Reset this device</button>' +
        '<p class="banner-position-editor__tip">' + 'Zoom and alignment are independent on both devices. Movement is limited to available space at the chosen zoom. Drag or use the sliders.' + ' Save to publish both desktop and mobile positions.</p>' +
        '</div>') +
      '</div>' +
      '</div>';
  }

  function initBannerImgUpload(modal, previousBanner) {
    var fileInput = modal.querySelector('#bImgFile');
    var dropzone = modal.querySelector('#bImgDropzone');
    var preview = modal.querySelector('#bImgPreview');
    var thumb = modal.querySelector('#bImgThumb');
    var info = modal.querySelector('#bImgInfo');
    var removeBtn = modal.querySelector('#bImgRemove');
    var hiddenInput = modal.querySelector('#bImg');
    var editor = modal.querySelector('#bAlignEditor');
    var editorPreview = modal.querySelector('#bAlignImage');
    if (editor) {
      initBannerImageEditor(modal, previousBanner && previousBanner.image_settings);
      thumb.addEventListener('dblclick', function () {
        editor.hidden = false;
        editor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        modal.querySelector('#bAlignStage').focus({ preventScroll: true });
      });
    }

    function compressImg(file, cb) {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height, maxW = 1600, maxH = 800;
        if (w > maxW || h > maxH) { var r = Math.min(maxW / w, maxH / h); w = Math.round(w * r); h = Math.round(h * r); }
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var cctx = c.getContext('2d');
        /* White backdrop — a transparent PNG must not flatten to black in JPEG */
        cctx.fillStyle = '#ffffff';
        cctx.fillRect(0, 0, w, h);
        cctx.drawImage(img, 0, 0, w, h);
        cb(encodeImage(c, IMG_KB.banner));
      };
      img.src = URL.createObjectURL(file);
    }

    function handleFile(file) {
      if (!file || !file.type.startsWith('image/')) { toast('Select a valid image', 'error'); return; }
      if (file.size > 5 * 1024 * 1024) { toast('Image must be under 5MB', 'error'); return; }
      compressImg(file, function (dataUrl) {
        hiddenInput.value = dataUrl; thumb.src = dataUrl;
        info.textContent = file.name + ' (compressed)';
        dropzone.style.display = 'none'; preview.style.display = 'block';
        if (editor) { editor.hidden = false; editorPreview.src = dataUrl; }
      });
    }

    dropzone.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () { if (fileInput.files[0]) handleFile(fileInput.files[0]); });
    dropzone.addEventListener('dragover', function (e) { e.preventDefault(); dropzone.style.borderColor = '#2f8f43'; });
    dropzone.addEventListener('dragleave', function (e) { e.preventDefault(); dropzone.style.borderColor = '#ccd5cc'; });
    dropzone.addEventListener('drop', function (e) { e.preventDefault(); dropzone.style.borderColor = '#ccd5cc'; if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
    removeBtn.addEventListener('click', function () {
      hiddenInput.value = ''; thumb.src = ''; fileInput.value = '';
      preview.style.display = 'none'; dropzone.style.display = '';
      if (editor) { editor.hidden = true; editorPreview.removeAttribute('src'); }
    });
  }

  function initBannerImageEditor(modal, original) {
    var stage = modal.querySelector('#bAlignStage');
    var placement = stage.getAttribute('data-placement');
    var settings = bannerImageSettings(original, placement);
    modal._bannerImageSettings = settings;
    var device = 'desktop';
    var img = modal.querySelector('#bAlignImage');
    var zoom = modal.querySelector('#bAlignZoom');
    var zoomNumber = modal.querySelector('#bAlignZoomNumber');
    var zoomHint = modal.querySelector('#bAlignZoomHint');
    function desktopHero() { return placement === 'hero' && device === 'desktop'; }
    var x = modal.querySelector('#bAlignX');
    var y = modal.querySelector('#bAlignY');
    var canMoveX = true;
    var tabs = modal.querySelectorAll('[data-banner-device]');
    var dragging = null;
    var shapeFile = modal.querySelector('#bShapeFile'), shapeStatus = modal.querySelector('#bShapeStatus');
    var shapeRemove = modal.querySelector('#bShapeRemove');
    if (shapeFile) {
      shapeFile.addEventListener('change', async function () {
        var file=shapeFile.files[0]; if(!file || modal._shapeBusy)return;
        var target=device; modal._shapeBusy=true;shapeFile.disabled=true;shapeRemove.disabled=true;
        try { settings[target].shape=await rasterizeHeroShape(file);paint(); }
        catch(err){toast(err.message || 'Shape upload failed', 'error');}
        finally{modal._shapeBusy=false;shapeFile.disabled=false;shapeRemove.disabled=false;shapeFile.value='';paint();}
      });
      shapeRemove.addEventListener('click',function(){if(!modal._shapeBusy){settings[device].shape='';paint();}});
    }
    function paint() {
      var v = settings[device];
      if (shapeFile) {
        var defaultShape = device === 'desktop' ? 'assets/img/desktop-v84/wave.svg' : 'assets/img/reference-icons/hero-mobile-exact-shape.svg';
        stage.style.maskImage = 'url("'+(v.shape || defaultShape)+'")';
        stage.style.webkitMaskImage = stage.style.maskImage;
        stage.style.maskSize = stage.style.webkitMaskSize = v.shape && device === 'mobile' ? 'contain' : '100% 100%';
        stage.style.aspectRatio = device === 'desktop' ? '100 / 37.71' : '100 / 84.615';
        stage.style.borderRadius = '0';
        stage.style.maskPosition = stage.style.webkitMaskPosition = 'center';
        stage.style.maskRepeat = stage.style.webkitMaskRepeat = 'no-repeat';
        shapeStatus.textContent = v.shape ? 'Custom '+device+' shape selected' : 'Default '+device+' shape';
      }
      stage.setAttribute('data-device', device);
      var geom = window.ShBannerGeometry;
      stage.style.aspectRatio = String(geom.ratio(placement, device));
      var g = geom.layout(img.naturalWidth, img.naturalHeight, placement, device, v);
      if (g) {
        geom.write(img, 'preview', g);
        img.classList.add('v94-preview-image');
      }
      zoom.min = desktopHero() ? '10' : '100';
      zoom.step = desktopHero() ? '1' : '5';
      zoom.value = String(Math.round(v.zoom * 100));
      if (zoomNumber) { zoomNumber.hidden = !desktopHero(); zoomNumber.disabled = !desktopHero(); zoomNumber.value = zoom.value; }
      if (zoomHint) zoomHint.hidden = !desktopHero();
      if (x) x.value = String(v.x);
      y.value = String(v.y);
      modal.querySelector('#bAlignZoomValue').textContent = Math.round(v.zoom * 100) + '%';
      if (x) modal.querySelector('#bAlignXValue').textContent = v.x + '%';
      modal.querySelector('#bAlignYValue').textContent = v.y + '%';
      Array.prototype.forEach.call(tabs, function (tab) {
        var active = tab.getAttribute('data-banner-device') === device;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }
    Array.prototype.forEach.call(tabs, function (tab) {
      tab.addEventListener('click', function () { device = tab.getAttribute('data-banner-device'); paint(); });
    });
    zoom.addEventListener('input', function () { settings[device].zoom = Number(zoom.value) / 100; paint(); });
    if (zoomNumber) zoomNumber.addEventListener('change', function () {
      if (!desktopHero()) return;
      var n=Number(zoomNumber.value);
      if (zoomNumber.value.trim() && Number.isFinite(n)) settings[device].zoom=Math.max(10,Math.min(200,Math.round(n)))/100;
      paint();
    });
    if (x) x.addEventListener('input', function () {
      var v = settings[device];
      v.x = Number(x.value);
      paint();
    });
    y.addEventListener('input', function () { settings[device].y = Number(y.value); paint(); });
    modal.querySelector('#bAlignReset').addEventListener('click', function () {
      var shape=settings[device].shape; settings[device] = bannerImageView(null); settings[device].shape=shape; paint();
    });
    stage.addEventListener('pointerdown', function (event) {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      event.preventDefault();
      dragging = { id: event.pointerId, clientX: event.clientX, clientY: event.clientY,
        x: settings[device].x, y: settings[device].y, device: device,
        geometry: window.ShBannerGeometry.layout(img.naturalWidth, img.naturalHeight, placement, device, settings[device]) };
      stage.setPointerCapture(event.pointerId);
      stage.classList.add('is-dragging');
    });
    stage.addEventListener('pointermove', function (event) {
      if (!dragging || dragging.id !== event.pointerId || dragging.device !== device || !dragging.geometry) return;
      var bounds = stage.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      var v = settings[dragging.device];
      if (canMoveX && dragging.geometry.travelX > 0.0001) {
        v.x = Math.max(-50, Math.min(50, Math.round(dragging.x + (event.clientX - dragging.clientX) / bounds.width / dragging.geometry.travelX * 100)));
      }
      if (dragging.geometry.travelY > 0.0001) v.y = Math.max(-50, Math.min(50, Math.round(dragging.y - (event.clientY - dragging.clientY) / bounds.height / dragging.geometry.travelY * 100)));
      paint();
    });
    function endDrag(event) {
      if (!dragging || dragging.id !== event.pointerId) return;
      dragging = null; stage.classList.remove('is-dragging');
      if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    img.addEventListener('load', paint);
    paint();
  }

  function readBannerForm(modal) {
    if (modal._shapeBusy) { toast('Shape is still being processed.', 'warn'); return null; }
    var title = modal.querySelector('#bTitle').value.trim();
    var image = modal.querySelector('#bImg').value;
    if (!title) { toast('Banner title is required', 'error'); return null; }
    if (!image) { toast('Please upload a banner image', 'error'); return null; }
    return {
      title: title,
      link: modal.querySelector('#bLink').value.trim() || '',
      image: image,
      position: modal.querySelector('#bPosition').value,
      order: parseInt(modal.querySelector('#bOrder').value) || 1,
      active: modal.querySelector('#bActive').checked,
      image_settings: bannerImageSettings(modal._bannerImageSettings, modal.querySelector('#bPosition').value)
    };
  }

  /* Banner source of truth: Supabase. Local storage is only for explicit
     one-time import of existing browser Paused/Active selections. */
  function bannerApi(action, payload) {
    return demoAdminRequest('admin-banners', Object.assign({ action: action }, payload || {}));
  }

  function bannerNormalize(row) {
    return {
      id: String(row.slug || row.id || '').toLowerCase(),
      title: String(row.title || ''),
      image: String(row.image || ''),
      link: String(row.link || ''),
      position: String(row.position || 'hero'),
      order: Number(row.order || 1),
      active: row.active === true,
      image_settings: bannerImageSettings(row.image_settings, String(row.position || 'hero'))
    };
  }

  function bannerUploadIfNeeded(image) {
    if (!/^data:image\/(?:png|jpeg|webp);base64,/i.test(image)) return Promise.resolve(image);
    return demoAdminRequest('admin-image-upload', { image: image }).then(function (result) {
      if (!result.url) throw new Error('Banner image upload did not return a URL.');
      return result.url;
    });
  }

  function bannerSaveFromModal(modal, banner, notice) {
    var button = modal.querySelector('[data-save]');
    if (button) { button.disabled = true; button.textContent = 'Saving…'; }
    // Refuse legacy writes BEFORE uploading or changing any banner.
    bannerApi('list').then(function (result) {
      if (result.backendVersion !== 'v66-banner-reviews' || result.heroShapeSupport !== true) {
        throw new Error('Backend update required: deploy the V91 demo-payment-kit Edge Function in Supabase. No banner changes were sent.');
      }
      return bannerUploadIfNeeded(banner.image);
    }).then(function (url) {
      banner.image = url;
      return Promise.all(['desktop','mobile'].map(async function(device){
        var view=banner.image_settings[device];
        if (banner.position !== 'hero') { view.shape=''; return; }
        if (view.shape && /^data:image\/png;base64,/.test(view.shape)) view.shape=await bannerUploadIfNeeded(view.shape);
        if (view.shape && !bannerShapeURL(view.shape)) throw new Error('Invalid shape upload URL.');
      }));
    }).then(function () {
      return bannerApi('upsert', { banner: {
        slug: banner.id, title: banner.title, link: banner.link, image: banner.image,
        position: banner.position, order: banner.order, active: banner.active,
        image_settings: banner.image_settings
      } }).then(function () {
        // Confirm hero, promo and below-featured settings are all persisted.
        // Old Edge Functions silently ignore unknown settings. Check persistence
        // before reporting success rather than showing a misleading Saved toast.
        return bannerApi('list').then(function (result) {
          var saved = (result.banners || []).find(function (b) { return b.slug === banner.id; });
          if (!saved || !Object.prototype.hasOwnProperty.call(saved, 'image_settings') ||
              JSON.stringify(bannerImageSettings(saved.image_settings, banner.position)) !==
                JSON.stringify(bannerImageSettings(banner.image_settings, banner.position))) {
            throw new Error('Image may have saved, but position settings did not persist. Apply the image-alignment SQL and deploy the updated Supabase Edge Function.');
          }
        });
      });
    }).then(function () {
      modal.remove();
      toast(notice);
      renderBanners();
    }).catch(function (err) {
      toast('Banner was NOT saved: ' + (err.message || String(err)), 'error');
    }).finally(function () { if (button && button.isConnected) { button.disabled = false; button.textContent = 'Save'; } });
    // openModal requires `false` while the authenticated network request completes.
    return false;
  }

  function renderBanners() {
    content.innerHTML = '<p role="status">Loading banners from Supabase…</p>';
    bannerApi('list').then(function (result) {
      if (pageTitle.textContent !== 'Banners') return;
      renderBannerList((result.banners || []).map(bannerNormalize));
    }).catch(function (err) {
      if (pageTitle.textContent !== 'Banners') return;
      content.innerHTML = '<div style="padding:22px;border:1px solid #f1d7b7;border-radius:12px">' +
        '<h3>Could not load banners from Supabase</h3><p>' + escHtml(err.message || String(err)) + '</p>' +
        '<p class="small muted">Apply backend/schemas/supabase-banners-secure-sync.sql and deploy the updated demo-payment-kit Edge Function. Local browser changes are not live.</p>' +
        '<button type="button" class="btn-sm" id="retryBanners">Retry</button></div>';
      var retry = $('#retryBanners'); if (retry) retry.addEventListener('click', renderBanners);
    });
  }

  // Banner placements use the same secure Supabase table but must never share an admin list.
  // 'sidebar' is the existing database placement for the Below Featured image slider.
  var activeBannerTab = 'hero';
  function renderBannerList(banners) {
    var placements = {
      hero: { title: 'Hero Section Banners', subtitle: 'Top hero carousel only. Does not display below Featured Products.', add: '+ Add Hero Banner' },
      sidebar: { title: 'Below Featured Products Banners', subtitle: 'Only here: slim full-width banner below Featured Products · 192px desktop / 140px mobile · maximum 5 images.', add: '+ Add Image' },
      promo: { title: 'Promo Bar Banners', subtitle: 'Promotional cards between Below Featured and Why Choose Us.', add: '+ Add Promo Banner' }
    };
    if (!placements[activeBannerTab]) activeBannerTab = 'hero';
    var current = activeBannerTab;
    var visibleBanners = banners.filter(function (b) { return b.position === current; });
    var belowCount = banners.filter(function (b) { return b.position === 'sidebar'; }).length;
    var limitHit = current === 'sidebar' && belowCount >= 5;
    var nav = ['hero', 'sidebar', 'promo'].map(function (tab) {
      var count = banners.filter(function (b) { return b.position === tab; }).length;
      var name = tab === 'hero' ? 'Hero Section' : tab === 'sidebar' ? 'Below Featured' : 'Promo Bar';
      var selected = tab === current;
      return '<button type="button" role="tab" data-banner-tab="' + tab + '" aria-controls="bannerSectionPanel" aria-selected="' + selected + '" ' +
        'style="padding:12px 17px;border:1px solid ' + (selected ? '#14643a' : '#d4e1d1') + ';' +
        'border-radius:9px;background:' + (selected ? '#166a3d' : '#fff') + ';color:' + (selected ? '#fff' : '#1c4d30') + ';' +
        'font-size:13px;font-weight:600;cursor:pointer">' + name + ' (' + count + ')</button>';
    }).join('');
    content.innerHTML =
      '<div class="page-toolbar"><h3 style="font-size:15px;font-weight:600">' + banners.length + ' Banners · Saved in Supabase</h3>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button class="btn-sm" id="importBrowserBanners" title="One-time import of browser-only Paused/Active changes">Import existing browser banners</button>' +
      '<button class="btn-sm" id="refreshBanners">↻ Refresh</button></div></div>' +
      '<div role="tablist" aria-label="Choose banner placement" style="display:flex;gap:10px;flex-wrap:wrap;margin:16px 0">' + nav + '</div>' +
      '<div id="bannerSectionPanel" role="tabpanel" aria-label="' + escHtml(placements[current].title) + '">' +
      '<div style="padding:15px 18px;margin:0 0 18px;background:#f1f7eb;border:1px solid #c9dbc3;border-radius:12px;' +
      'display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
      '<div><strong style="display:block;color:#135b32">' + escHtml(placements[current].title) + '</strong>' +
      '<span class="small muted">' + escHtml(placements[current].subtitle) + '</span>' +
      (current === 'sidebar' ? '<div class="small muted" style="margin-top:4px">' + belowCount + '/5 images uploaded. ' +
        (belowCount === 0 ? 'No Below Featured banner is configured; nothing should appear in this section on the storefront.' :
          'Only active images in this tab appear in the below-featured slider.') + '</div>' : '') + '</div>' +
      '<button type="button" class="btn-sm btn-sm--primary" id="addBannerForSection"' + (limitHit ? ' disabled' : '') + '>' +
      escHtml(placements[current].add) + '</button></div>' +
      (visibleBanners.length ? '<div class="product-grid">' + visibleBanners.map(function (b, idx) {
        var uid = String(idx);
        return '<div class="product-admin-card">' +
          '<div class="product-admin-card__img" style="height:160px"><img src="' + escHtml(b.image) + '" alt="' + escHtml(b.title) + '" loading="lazy" onerror="this.style.display=\'none\'"></div>' +
          '<div class="product-admin-card__body">' +
          '<div class="product-admin-card__name">' + escHtml(b.title) + '</div>' +
          '<div class="product-admin-card__cat">Display Order: ' + b.order + '</div>' +
          (b.link ? '<div style="font-size:11px;color:var(--blue);margin-top:4px;word-break:break-all">' + escHtml(b.link) + '</div>' : '') +
          '<div class="product-admin-card__meta" style="margin-top:8px">' +
          '<span class="product-admin-card__stock ' + (b.active ? 'in' : 'out') + '">' + (b.active ? '● Active' : '● Paused') + '</span></div>' +
          '<div class="product-admin-card__actions">' +
          '<button class="btn-sm" data-edit-banner="' + uid + '">✏️ Edit</button>' +
          '<button class="btn-sm" data-toggle-banner="' + uid + '">' + (b.active ? '⏸️ Pause' : '▶️ Activate') + '</button>' +
          '<button class="btn-sm btn-sm--danger" data-del-banner="' + uid + '">🗑️ Delete</button>' +
          '</div></div></div>';
      }).join('') + '</div>' :
        '<div style="padding:28px;border:1px dashed #b8cbbb;background:#fff;border-radius:12px;color:#58645c">' +
        'No ' + escHtml(placements[current].title) + ' uploaded yet. Click ' + escHtml(placements[current].add) + ' to add one.</div>') +
      '</div>';

    $('#refreshBanners').addEventListener('click', renderBanners);
    $$('[data-banner-tab]', content).forEach(function (button) {
      button.addEventListener('click', function () {
        activeBannerTab = button.getAttribute('data-banner-tab');
        renderBannerList(banners);
      });
    });

    $('#importBrowserBanners').addEventListener('click', function () {
      var local = read(AK.banners, null);
      if (!Array.isArray(local) || !local.length) {
        toast('No local banner history in this browser. Nothing to import.', 'warn'); return;
      }
      if (!confirm('Import ' + local.length + ' old browser banners and their Paused/Active settings into Supabase? Existing banners with matching IDs will be updated.')) return;
      var btn = this; btn.disabled = true;
      Promise.all(local.map(function (b) {
        return bannerUploadIfNeeded(String(b.image || '')).then(function (url) {
          return { slug: String(b.id || '').toLowerCase(), title: b.title, link: b.link || '', image: url,
            position: b.position || 'hero', order: Number(b.order || 1), active: b.active === true };
        });
      })).then(function (rows) { return bannerApi('import', { banners: rows }); }).then(function () {
        toast('Existing browser banners imported. Paused status retained.'); renderBanners();
      }).catch(function (err) {
        toast('Import failed: ' + (err.message || String(err)), 'error');
      }).finally(function () { if (btn.isConnected) btn.disabled = false; });
    });

    $('#addBannerForSection').addEventListener('click', function () {
      if (current === 'sidebar' && belowCount >= 5) {
        toast('Maximum 5 Below Featured images allowed. Edit or delete an existing image first.', 'warn'); return;
      }
      var nextOrder = Math.max.apply(null, [0].concat(visibleBanners.map(function (b) { return b.order; }))) + 1;
      var modal = openModal('Add ' + placements[current].title,
        getBannerFormHTML({ position: current, order: nextOrder }, current), function (m) {
          var banner = readBannerForm(m);
          if (!banner) return false;
          // Placement is bound to the tab; never publish a hero image to the bottom slider.
          banner.position = current;
          if (current === 'sidebar' && belowCount >= 5) {
            toast('Maximum 5 Below Featured images allowed.', 'warn'); return false;
          }
          banner.id = 'b' + Date.now();
          return bannerSaveFromModal(m, banner, 'Banner added to ' + placements[current].title + '.');
        });
      initBannerImgUpload(modal, null);
    });

    $$('[data-edit-banner]', content).forEach(function (button) {
      button.addEventListener('click', function () {
        var old = visibleBanners[Number(button.getAttribute('data-edit-banner'))];
        if (!old) return;
        var modal = openModal('Edit ' + placements[current].title, getBannerFormHTML(old, current), function (m) {
          var updated = readBannerForm(m);
          if (!updated) return false;
          updated.id = old.id;
          updated.position = old.position;
          return bannerSaveFromModal(m, updated, 'Banner updated in ' + placements[current].title + '.');
        });
        initBannerImgUpload(modal, old);
      });
    });

    $$('[data-toggle-banner]', content).forEach(function (button) {
      button.addEventListener('click', function () {
        var b = visibleBanners[Number(button.getAttribute('data-toggle-banner'))];
        if (!b) return;
        button.disabled = true;
        bannerApi('toggle', { slug: b.id, active: !b.active }).then(function () {
          toast(b.active ? 'Banner paused on storefront.' : 'Banner activated on storefront.');
          renderBanners();
        }).catch(function (err) {
          toast('Status NOT saved: ' + (err.message || String(err)), 'error');
        }).finally(function () { if (button.isConnected) button.disabled = false; });
      });
    });

    $$('[data-del-banner]', content).forEach(function (button) {
      button.addEventListener('click', function () {
        var b = visibleBanners[Number(button.getAttribute('data-del-banner'))];
        if (!b) return;
        openModal('Delete Banner',
          '<p>Delete <b>' + escHtml(b.title) + '</b> from Supabase? This cannot be undone.</p>', function (m) {
            var saveButton = m.querySelector('[data-save]');
            if (saveButton) saveButton.disabled = true;
            bannerApi('delete', { slug: b.id }).then(function () {
              m.remove(); toast('Banner deleted from Supabase.'); renderBanners();
            }).catch(function (err) {
              toast('Delete failed: ' + (err.message || String(err)), 'error');
            }).finally(function () { if (saveButton && saveButton.isConnected) saveButton.disabled = false; });
            return false;
          }, 'Delete');
      });
    });
  }

  /* ============================================================ REPORTS */
  /*
   * Real orders only, loaded from the existing approved-admin Supabase API.
   * Never treat order totals or demo payment attempts as verified revenue.
   */
  var reportsRequestId = 0;
  function renderReports() {
    var requestId = ++reportsRequestId;
    content.innerHTML = '<p role="status">Loading order activity from Supabase…</p>';

    fetchSupabaseOrders().then(function (result) {
      if (requestId !== reportsRequestId || pageTitle.textContent !== 'Reports') return;

      if (!result || result.failed) {
        content.innerHTML =
          '<div class="card"><div class="card__body" role="alert">' +
          '<h3>Unable to load reports</h3>' +
          '<p>' + escHtml((result && result.message) || 'Admin backend unavailable.') + '</p>' +
          '<p>Please check the approved-admin Supabase Edge Function and permissions. No demo data is substituted.</p>' +
          '<button class="btn-sm" id="reportsRetry">Retry</button>' +
          '</div></div>';
        var retry = $('#reportsRetry');
        if (retry) retry.addEventListener('click', renderReports);
        return;
      }

      var allOrders = Array.isArray(result.orders) ? result.orders : [];
      var range = datePicker.getRange();
      var from = range.start;
      var to = range.end;
      var orders = allOrders.filter(function (o) {
        if (!from || !to) return true;
        var date = new Date(o.createdAt || (o.date + 'T00:00:00'));
        return !isNaN(date.getTime()) && date >= from && date <= to;
      });
      orders.sort(function (a, b) {
        return new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date);
      });

      var counts = { Processing: 0, Shipped: 0, Delivered: 0, Cancelled: 0, Returned: 0 };
      var orderValue = 0;
      orders.forEach(function (o) {
        if (Object.prototype.hasOwnProperty.call(counts, o.status)) counts[o.status]++;
        orderValue += Number(o.amount) || 0;
      });
      var otherCount = orders.length - counts.Processing - counts.Shipped - counts.Delivered - counts.Cancelled - counts.Returned;
      var dateLabel = (from && to) ? fmtDate(from) + ' – ' + fmtDate(to) : 'All dates';
      var rows = orders.map(function (o) {
        var timestamp = new Date(o.createdAt || (o.date + 'T00:00:00'));
        var dateStr = !isNaN(timestamp.getTime()) ? timestamp.toLocaleDateString('en-IN') : '—';
        return '<tr>' +
          '<td><b>' + (o.id || '—') + '</b></td>' +
          '<td>' + (o.customer || '—') + '</td>' +
          '<td>' + dateStr + '</td>' +
          '<td>' + money(o.amount) + '</td>' +
          '<td>' + escHtml(o.status || 'Unknown') + '</td>' +
          '<td>' + escHtml(o.paymentStatus || 'Not recorded') + '</td>' +
          '<td>' + escHtml(o.payMethod || '—') + '</td>' +
          '</tr>';
      }).join('');

      content.innerHTML =
        '<div class="welcome"><h2>Order Activity Report</h2>' +
        '<p>Real orders from Supabase — ' + escHtml(dateLabel) + '</p></div>' +
        '<div class="card" style="margin-bottom:16px"><div class="card__body">' +
        '<p><b>Important:</b> Order value is not verified revenue. Demo payment attempts are excluded. ' +
        'A payment-provider-confirmed backend is required for a true revenue report.</p>' +
        '<p class="small muted">The admin API returns the latest 200 orders at most. ' +
        'This report is not a complete all-time financial statement.</p>' +
        '</div></div>' +
        '<div class="stats-grid">' +
        statCard('Orders in range', orders.length, null, 'up', 'orders') +
        statCard('Order value (not revenue)', money(orderValue), null, 'up', 'sales') +
        statCard('Delivered orders', counts.Delivered, null, 'up', 'orders') +
        statCard('Processing orders', counts.Processing, null, 'up', 'orders') +
        '</div>' +
        '<div class="card" style="margin-top:18px"><div class="card__head">' +
        '<h3>Orders by Status</h3></div><div class="card__body">' +
        '<p>Delivered: <b>' + counts.Delivered + '</b> &nbsp; · &nbsp; Shipped: <b>' + counts.Shipped + '</b>' +
        ' &nbsp; · &nbsp; Processing: <b>' + counts.Processing + '</b> &nbsp; · &nbsp; Cancelled: <b>' + counts.Cancelled + '</b>' +
        ' &nbsp; · &nbsp; Returned: <b>' + counts.Returned + '</b>' +
        (otherCount ? ' &nbsp; · &nbsp; Other: <b>' + otherCount + '</b>' : '') +
        '</p></div></div>' +
        '<div class="card" style="margin-top:18px">' +
        '<div class="card__head"><h3>Order Details (' + orders.length + ')</h3>' +
        '<div class="card__head-actions">' +
        '<button type="button" class="btn-sm" id="reportsRefresh">Refresh</button> ' +
        '<button type="button" class="btn-sm" id="reportsDownload">Download CSV</button>' +
        '</div></div>' +
        '<div class="card__body" style="padding:0;overflow-x:auto">' +
        '<table class="admin-table"><thead><tr>' +
        '<th>Order ID</th><th>Customer</th><th>Date</th><th>Order Value</th>' +
        '<th>Order Status</th><th>Payment Status (recorded)</th><th>Payment Method</th>' +
        '</tr></thead><tbody>' +
        (rows || '<tr><td colspan="7" style="text-align:center;padding:28px">No orders in the selected date range.</td></tr>') +
        '</tbody></table></div></div>';

      $('#reportsRefresh').addEventListener('click', renderReports);
      $('#reportsDownload').addEventListener('click', function () {
        function csvCell(value) {
          var s = String(value == null ? '' : value);
          /* Prevent spreadsheet apps from executing untrusted customer fields as formulas. */
          if (/^[\s\u0000-\u001f]*[=+@\-]/.test(s)) s = "'" + s;
          return '"' + s.replace(/"/g, '""') + '"';
        }
        var csvRows = [['Order ID', 'Customer', 'Date', 'Order value (INR; NOT VERIFIED REVENUE)',
          'Order Status', 'Payment Status (recorded)', 'Payment Method']];
        orders.forEach(function (o) {
          csvRows.push([o.id, o.customer, o.createdAt || o.date, o.amount,
            o.status, o.paymentStatus || '', o.payMethod || '']);
        });
        var text = csvRows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
        var blob = new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = 'shanmuga_orders_' + new Date().toISOString().slice(0, 10) + '.csv';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        toast('Order activity CSV downloaded. These totals are not verified revenue.');
      });
    });
  }

  function drawSalesChart2(id) {
    var canvas = $('#' + id);
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.parentElement.offsetWidth;
    var H = 280;
    canvas.width = W * 2; canvas.height = H * 2;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.scale(2, 2);

    var vals = [42000, 55000, 48000, 72000, 63000, 85000, 78000];
    var max = 100000;
    var padL = 65, padR = 20, padT = 20, padB = 40;
    var cW = W - padL - padR, cH = H - padT - padB;
    var barW = cW / vals.length * 0.6;

    vals.forEach(function (v, i) {
      var x = padL + cW * i / vals.length + (cW / vals.length - barW) / 2;
      var bH = cH * v / max;
      var y = padT + cH - bH;
      var grad = ctx.createLinearGradient(0, y, 0, y + bH);
      grad.addColorStop(0, '#2f8f43'); grad.addColorStop(1, '#16a34a88');
      ctx.fillStyle = grad;
      drawRoundRect(ctx, x, y, barW, bH, 4); ctx.fill();

      ctx.fillStyle = '#92a096'; ctx.font = '10px Inter'; ctx.textAlign = 'center';
      var d = new Date(); d.setDate(d.getDate() - 6 + i);
      ctx.fillText(d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), x + barW / 2, H - 10);
    });
  }

  function drawCatChart() {
    var canvas = $('#catChart');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var S = 240, HS = 280;
    canvas.width = S * 2; canvas.height = HS * 2;
    canvas.style.width = S + 'px'; canvas.style.height = HS + 'px';
    ctx.scale(2, 2);

    var slices = [
      { label: 'Oils', val: 35, color: '#16a34a' },
      { label: 'Rice', val: 22, color: '#f59e0b' },
      { label: 'Body Care', val: 15, color: '#3b82f6' },
      { label: 'Pickles', val: 12, color: '#ef4444' },
      { label: 'Health Mix', val: 10, color: '#8b5cf6' },
      { label: 'Other', val: 6, color: '#94a3b8' }
    ];
    var cx = S / 2, cy = 110, r = 80, inner = 50;
    var total = slices.reduce(function (s, x) { return s + x.val; }, 0);
    var start = -Math.PI / 2;
    slices.forEach(function (s) {
      var angle = (s.val / total) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + angle);
      ctx.fillStyle = s.color; ctx.fill();
      start += angle;
    });
    ctx.beginPath(); ctx.arc(cx, cy, inner, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();

    // Legend
    ctx.font = '11px Inter'; ctx.textAlign = 'left';
    slices.forEach(function (s, i) {
      var lx = 10 + (i % 3) * 80, ly = 210 + Math.floor(i / 3) * 22;
      ctx.fillStyle = s.color;
      ctx.fillRect(lx, ly - 4, 8, 8);
      ctx.fillStyle = '#3f5045';
      ctx.fillText(s.label + ' ' + s.val + '%', lx + 12, ly + 4);
    });
  }

  /* ============= HOMEPAGE PRODUCT PICKER (v17 — image & exact cards) ===== */
  // v17 stores chosen product slugs, not image binaries: source images remain
  // in the protected product catalog. All writes use the approved-admin API.
  var homeSectionLoadId = 0;
  function renderHomeProductSection(sectionKey) {
    var myId = ++homeSectionLoadId;
    var heading = sectionKey === 'featured' ? 'Featured Products' : 'Best Selling This Month';
    var featured = sectionKey === 'featured';
    content.innerHTML = '<p role="status">Loading ' + heading + ' and product images from Supabase…</p>';
    Promise.all([
      demoAdminRequest('admin-homepage-sections', { action: 'list' }),
      fetchCategoriesFromSupabase(), fetchProductsFromSupabase()
    ]).then(function (result) {
      if (myId !== homeSectionLoadId || pageTitle.textContent !== heading) return;
      var sections = result[0].sections || [];
      var row = sections.find(function (r) { return r.section_key === sectionKey; }) || {};
      var cats = result[1], products = result[2];
      var selectedCategories = Array.isArray(row.category_slugs) ? row.category_slugs.slice() : [];
      var savedProductSlugs = Array.isArray(row.product_slugs) ? row.product_slugs.slice() : null;
      var publishedSlugs = savedProductSlugs ? savedProductSlugs.slice() : null;
      var selectedProductSlugs = savedProductSlugs ? savedProductSlugs.slice() : [];
      var productBySlug = {};
      products.forEach(function (p) { productBySlug[p.slug] = p; });
      var catsBySlug = {};
      cats.forEach(function (c) { catsBySlug[c.slug] = c; });
      var tree = orderedCategoryTree(cats);
      function belongsTo(ancestor, categorySlug) {
        var slug = categorySlug, seen = {};
        while (slug && !seen[slug]) {
          if (slug === ancestor) return true;
          seen[slug] = true;
          slug = catsBySlug[slug] && catsBySlug[slug].parent_slug;
        }
        return false;
      }
      function matchingProducts() {
        return products.filter(function (p) {
          return selectedCategories.some(function (c) { return belongsTo(c, p.cat); });
        });
      }
      // Show v16 category matches as an initial, *unpublished* draft so admins
      // can move to explicit choices without unexpectedly blanking the page.
      if (!savedProductSlugs && selectedCategories.length) {
        var old = matchingProducts();
        if (!featured) old.sort(function (a,b) {
          return (Number(b.reviews)||0) - (Number(a.reviews)||0) ||
            (Number(b.rating)||0) - (Number(a.rating)||0);
        });
        selectedProductSlugs = old.slice(0, featured ? 4 : (Number(row.product_limit)||4))
          .map(function (p) { return p.slug; });
      }
      function productPicture(p) {
        // Same image priority as the storefront: first pack variant photo,
        // followed by the regular catalog image/gallery.
        var firstSize = p && p.sizes && p.sizes[0] && p.sizes[0][0];
        var packPhotos = p && p.variant_images && firstSize && p.variant_images[firstSize];
        var url = (Array.isArray(packPhotos) && packPhotos[0]) ||
          (p && (p.img || (p.images && p.images[0]))) || '';
        return url ? '<img src="' + escHtml(url) + '" alt="' + escHtml(p.name) + '" loading="lazy" style="width:92px;height:96px;object-fit:contain;border-radius:8px;background:#f1f9eb;flex:none" onerror="this.style.display=\'none\'">' :
          '<span aria-label="No product image" style="width:92px;height:96px;flex:none;display:grid;place-items:center;background:#eef5e9;color:#678064;border-radius:8px;font-size:11px">No photo</span>';
      }
      function priceLabel(p) {
        return '₹' + (Number(p.price)||0).toLocaleString('en-IN');
      }
      function categoryLabel(p) {
        return escHtml(catsBySlug[p.cat] && catsBySlug[p.cat].name || p.cat || '');
      }
      function selectedProducts() {
        return selectedProductSlugs.map(function (slug) { return productBySlug[slug]; }).filter(Boolean);
      }
      function snapshot() {
        return JSON.stringify({ cats: selectedCategories, products: selectedProductSlugs });
      }
      var publishedSnapshot = JSON.stringify({ cats: selectedCategories, products: publishedSlugs });
      content.innerHTML =
        '<div class="page-toolbar"><h3>' + escHtml(heading) + ' — Homepage</h3>' +
        '<button type="button" class="btn-sm" id="refreshHomeProducts">↻ Refresh</button></div>' +
        '<p class="small muted">First choose categories. Then select individual product pictures. Your storefront shows only the exact products and order you publish.</p>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:18px;align-items:start">' +
        '<section class="card"><div class="card__body" style="padding:20px">' +
        '<h3 style="margin:0 0 15px;font-size:16px">1. Select Categories</h3>' +
        '<div id="homeSectionCategories" style="display:grid;gap:9px;max-height:340px;overflow:auto;padding:4px">' +
        tree.map(function (entry) {
          var c = entry.category;
          var count = products.filter(function (p) { return belongsTo(c.slug, p.cat); }).length;
          return '<label style="display:flex;align-items:center;gap:10px;padding:8px;border:1px solid #e4eadf;border-radius:8px;cursor:pointer;margin-left:' + Math.min(entry.depth,8)*12 + 'px">' +
            '<input type="checkbox" data-home-category="' + escHtml(c.slug) + '" ' + (selectedCategories.indexOf(c.slug) >= 0 ? 'checked' : '') + ' style="width:17px;height:17px;accent-color:#1b7139">' +
            '<span style="flex:1">' + (entry.depth ? '↳ ' : '') + escHtml(c.name) + '</span>' +
            '<small style="color:#849085">' + count + '</small></label>';
        }).join('') + '</div>' +
        '<p class="small muted" style="margin:12px 0">Parent Category includes nested Subcategory products.</p>' +
        '<h3 style="font-size:16px;margin:22px 0 9px">2. Save Selected Products</h3>' +
        '<p class="small muted" id="homeSelectionHelp">' + (featured ? 'Featured Products: select exactly 4 cards.' : 'Best Selling: select as many cards as required (up to 200).') + '</p>' +
        '<button type="button" id="saveHomeProducts" class="btn-sm btn-sm--primary">Save &amp; Publish</button>' +
        '<p id="homeSectionStatus" role="status" class="small" style="margin:10px 0"></p>' +
        '<section id="homeChosenPanel" style="margin-top:14px;background:#eaf6e5;border:1px solid #c8e2bf;border-radius:12px;padding:14px">' +
        '<h3 style="font-size:15px;margin:0 0 8px">Selected Product List <small id="homeSavedCount" style="font-weight:normal"></small></h3>' +
        '<p class="small muted" id="homePublicationState"></p>' +
        '<div id="homeChosenProducts" style="display:grid;gap:8px"></div></section>' +
        '</div></section>' +
        '<section class="card"><div class="card__body" style="padding:20px">' +
        '<h3 style="font-size:16px;margin:0 0 8px">3. Choose Individual Products (With Images)</h3>' +
        '<p class="small muted" id="homeProductCount"></p>' +
        '<div id="homeProductChoiceGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:12px;max-height:540px;overflow:auto"></div>' +
        '<h3 style="font-size:16px;margin:22px 0 8px">Homepage Preview</h3>' +
        '<p class="small muted">Only the selected cards below will appear on the homepage after publishing.</p>' +
        '<div id="homeProductPreview" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(135px,1fr));gap:10px"></div>' +
        '</div></section></div>';
      function paint() {
        // Keep selection tied to currently eligible products. Do not alter the
        // published homepage until the user explicitly saves.
        var matches = matchingProducts(), eligible = {};
        matches.forEach(function (p) { eligible[p.slug] = true; });
        selectedProductSlugs = selectedProductSlugs.filter(function (slug) { return !!eligible[slug]; });
        var selected = selectedProducts();
        $('#homeProductCount').textContent = selectedCategories.length + ' categories • ' + matches.length +
          ' available products • ' + selected.length + ' selected' + (featured ? ' / 4' : '');
        $('#homeProductChoiceGrid').innerHTML = matches.length ? matches.map(function (p) {
          var checked = selectedProductSlugs.indexOf(p.slug) >= 0;
          return '<label style="display:block;border:2px solid ' + (checked ? '#16723a' : '#e5e9df') + ';background:' + (checked ? '#f0f9ed' : '#fff') + ';border-radius:12px;padding:10px;cursor:pointer">' +
            '<span style="display:flex;gap:8px;align-items:center;justify-content:space-between">' +
            '<input type="checkbox" data-home-product="' + escHtml(p.slug) + '" ' + (checked ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#16723a">' +
            '<span style="font-size:11px;color:#16723a">' + (checked ? 'Selected ✓' : 'Select') + '</span></span>' +
            '<div style="display:flex;justify-content:center;margin:8px 0">' + productPicture(p) + '</div>' +
            '<b style="display:block;font-size:13px">' + escHtml(p.name) + '</b>' +
            '<small style="display:block;color:#567d5c">' + categoryLabel(p) + '</small>' +
            '<span style="display:block;font-weight:600;margin-top:5px">' + priceLabel(p) + '</span></label>';
        }).join('') : '<p class="small muted" role="status">Select a category with products to see images.</p>';
        $('#homeProductPreview').innerHTML = selected.length ? selected.map(function (p, idx) {
          return '<article style="text-align:center;background:#fff;border:1px solid #e5e9df;border-radius:10px;padding:10px">' +
            '<small style="display:block;color:#567d5c;margin-bottom:6px">' + (idx+1) + '</small>' +
            productPicture(p) + '<b style="display:block;margin-top:6px;font-size:12px">' + escHtml(p.name) + '</b>' +
            '<span style="display:block;font-size:12px">' + priceLabel(p) + '</span></article>';
        }).join('') : '<p class="small muted">No products selected yet.</p>';
        $('#homeSavedCount').textContent = '(' + selected.length + (featured ? '/4' : '') + ')';
        $('#homePublicationState').textContent = snapshot() === publishedSnapshot ?
          'Published selection (saved in Supabase).' : 'Draft selection — click Save & Publish to update the live homepage.';
        $('#homeChosenProducts').innerHTML = selected.length ? selected.map(function (p, idx) {
          return '<div style="display:flex;align-items:center;gap:10px;border:1px solid #d3e3cb;border-radius:9px;padding:8px;background:#fff">' +
            productPicture(p) + '<div style="flex:1;min-width:0"><b style="font-size:13px">' + (idx+1) + '. ' + escHtml(p.name) + '</b>' +
            '<div class="small muted">' + categoryLabel(p) + ' • ' + priceLabel(p) + '</div></div>' +
            '<div style="display:flex;gap:3px;flex-wrap:wrap;justify-content:end">' +
            '<button type="button" class="btn-sm" data-home-move="up" data-home-slug="' + escHtml(p.slug) + '" ' + (idx===0?'disabled':'') + ' aria-label="Move ' + escHtml(p.name) + ' up">↑</button>' +
            '<button type="button" class="btn-sm" data-home-move="down" data-home-slug="' + escHtml(p.slug) + '" ' + (idx===selected.length-1?'disabled':'') + ' aria-label="Move ' + escHtml(p.name) + ' down">↓</button>' +
            '<button type="button" class="btn-sm" data-home-remove="' + escHtml(p.slug) + '" aria-label="Remove ' + escHtml(p.name) + '">✕</button></div></div>';
        }).join('') : '<p class="small muted">Selected Products will appear here with their images, names and prices.</p>';
      }
      $('#homeSectionCategories').addEventListener('change', function (ev) {
        if (!ev.target.matches('[data-home-category]')) return;
        selectedCategories = $$('[data-home-category]', content).filter(function (el) { return el.checked; })
          .map(function (el) { return el.getAttribute('data-home-category'); });
        $('#homeSectionStatus').textContent = '';
        paint();
      });
      $('#homeProductChoiceGrid').addEventListener('change', function (ev) {
        if (!ev.target.matches('[data-home-product]')) return;
        var slug = ev.target.getAttribute('data-home-product');
        if (ev.target.checked) {
          if (featured && selectedProductSlugs.length >= 4) {
            toast('Featured Products: select exactly 4. Remove a product before choosing another.', 'warn');
            ev.target.checked = false; return;
          }
          if (selectedProductSlugs.length >= 200) {
            toast('Maximum 200 Best Selling products are supported.', 'warn');
            ev.target.checked = false; return;
          }
          if (selectedProductSlugs.indexOf(slug) < 0) selectedProductSlugs.push(slug);
        } else selectedProductSlugs = selectedProductSlugs.filter(function (s) { return s !== slug; });
        $('#homeSectionStatus').textContent = '';
        paint();
      });
      $('#homeChosenProducts').addEventListener('click', function (ev) {
        var button = ev.target.closest('button');
        if (!button) return;
        if (button.hasAttribute('data-home-remove')) {
          selectedProductSlugs = selectedProductSlugs.filter(function (s) { return s !== button.getAttribute('data-home-remove'); });
        } else if (button.hasAttribute('data-home-move')) {
          var idx = selectedProductSlugs.indexOf(button.getAttribute('data-home-slug'));
          var other = idx + (button.getAttribute('data-home-move') === 'up' ? -1 : 1);
          if (idx >= 0 && other >= 0 && other < selectedProductSlugs.length) {
            var temp = selectedProductSlugs[idx];
            selectedProductSlugs[idx] = selectedProductSlugs[other]; selectedProductSlugs[other] = temp;
          }
        }
        $('#homeSectionStatus').textContent = '';
        paint();
      });
      $('#refreshHomeProducts').addEventListener('click', function () { renderHomeProductSection(sectionKey); });
      $('#saveHomeProducts').addEventListener('click', function () {
        if (!selectedCategories.length) { toast('Select at least one category.', 'warn'); return; }
        if (featured && selectedProductSlugs.length !== 4) {
          toast('Please choose exactly 4 Featured Products.', 'warn'); return;
        }
        if (!featured && !selectedProductSlugs.length) {
          toast('Please choose at least one Best Selling product.', 'warn'); return;
        }
        var btn = $('#saveHomeProducts'), status = $('#homeSectionStatus');
        var payload = { action:'save', section_key:sectionKey,
          category_slugs:selectedCategories.slice(), product_slugs:selectedProductSlugs.slice() };
        btn.disabled = true; btn.textContent = 'Publishing…'; status.textContent = '';
        demoAdminRequest('admin-homepage-sections', payload).then(function (response) {
          if (!response.saved || !response.section ||
              JSON.stringify(response.section.product_slugs) !== JSON.stringify(payload.product_slugs))
            throw new Error('Supabase did not confirm saved product selection.');
          publishedSlugs = payload.product_slugs.slice();
          publishedSnapshot = snapshot();
          status.textContent = 'Published ' + publishedSlugs.length + ' selected product cards to Supabase. Refresh your storefront homepage.';
          toast(heading + ' saved and published');
          paint();
        }).catch(function (error) {
          status.textContent = 'Save failed: ' + (error.message || String(error));
          toast(status.textContent, 'error');
        }).finally(function () { btn.disabled = false; btn.textContent = 'Save & Publish'; });
      });
      paint();
    }).catch(function (err) {
      if (myId !== homeSectionLoadId || pageTitle.textContent !== heading) return;
      content.innerHTML = '<div role="alert" style="padding:18px;border:1px solid #f0b2a5;background:#fff2ef;border-radius:10px">' +
        '<h3>Could not load homepage settings</h3><p>' + escHtml(err.message || String(err)) + '</p>' +
        '<p>Run the v17 homepage product picks SQL migration and deploy the approved-admin Edge Function first.</p>' +
        '<button class="btn-sm" id="retryHomeProducts">Retry</button></div>';
      $('#retryHomeProducts').addEventListener('click', function () { renderHomeProductSection(sectionKey); });
    });
  }

  /* ============================================================ SETTINGS */
  /* Eye icons (open / closed) reused for every password toggle */
  var PW_EYE_SVG =
    '<svg class="pw-eye-open" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7.5 11-7.5S23 12 23 12s-4 7.5-11 7.5S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>' +
    '<svg class="pw-eye-off" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:none"><path d="M17.94 17.94A10.5 10.5 0 0112 19.5C5 19.5 1 12 1 12a19.8 19.8 0 015.06-5.94M9.9 4.24A10.5 10.5 0 0112 4.5c7 0 11 7.5 11 7.5a19.8 19.8 0 01-3.22 4.19M1 1l22 22"/><path d="M14.12 14.12a3 3 0 11-4.24-4.24"/></svg>';

  function renderSettings() {
    var settings = read(AK.settings, {
      storeName: 'Shanmuki Organics',
      storeEmail: 'shanmukioilmill@gmail.com',
      storePhone: '+91 866 775 8694',
      address: 'Dharapuram Road, Erode, Tamil Nadu - 638 004',
      currency: 'INR',
      taxRate: 5,
      freeShipMin: 999,
      enableCod: true,
      enableOnline: true,
      maintenanceMode: false
    });

    content.innerHTML =
      '<div class="settings-grid">' +
      '<div class="settings-card"><h4>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 9.5L5 4h14l2 5.5"/><path d="M4 9.5h16V20H4z"/></svg>' +
      'Store Information</h4>' +
      '<div class="form-group"><label>Store Name</label><input class="form-control" id="sName" value="' + escHtml(settings.storeName) + '"></div>' +
      '<div class="form-group"><label>Email</label><input class="form-control" id="sEmail" value="' + escHtml(settings.storeEmail) + '"></div>' +
      '<div class="form-group"><label>Phone</label><input class="form-control" id="sPhone" value="' + escHtml(settings.storePhone) + '"></div>' +
      '<div class="form-group"><label>Address</label><textarea class="form-control" id="sAddr">' + escHtml(settings.address) + '</textarea></div>' +
      '<button class="btn-sm btn-sm--primary" id="saveStoreInfo">Save Changes</button>' +
      '</div>' +

      '<div class="settings-card"><h4>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>' +
      'Payment & Shipping</h4>' +
      '<div class="form-row">' +
      '<div class="form-group"><label>Currency</label><select class="form-control" id="sCurr"><option selected>INR (₹)</option><option>USD ($)</option></select></div>' +
      '<div class="form-group"><label>Tax Rate (%)</label><input class="form-control" id="sTax" type="number" value="' + settings.taxRate + '"></div>' +
      '</div>' +
      '<div class="form-group"><label>Free Shipping Minimum (₹)</label><input class="form-control" id="sFreeShip" type="number" value="' + settings.freeShipMin + '"></div>' +
      '<div class="form-group">' +
      '<div class="switch"><input type="checkbox" id="sCod"' + (settings.enableCod ? ' checked' : '') + '><label class="switch__track" for="sCod"></label><span class="switch__label">Cash on Delivery</span></div>' +
      '</div>' +
      '<div class="form-group">' +
      '<div class="switch"><input type="checkbox" id="sOnline"' + (settings.enableOnline ? ' checked' : '') + '><label class="switch__track" for="sOnline"></label><span class="switch__label">Online Payment (UPI/Card)</span></div>' +
      '</div>' +
      '<button class="btn-sm btn-sm--primary" id="savePayment">Save Changes</button>' +
      '</div>' +

      '<div class="settings-card"><h4>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33"/></svg>' +
      'General Settings</h4>' +
      '<div class="form-group">' +
      '<div class="switch"><input type="checkbox" id="sMaint"' + (settings.maintenanceMode ? ' checked' : '') + '><label class="switch__track" for="sMaint"></label><span class="switch__label">Maintenance Mode</span></div>' +
      '<p style="margin:6px 0 0;font-size:11px;color:#98a29a">ON — the storefront shows a maintenance screen to visitors. OFF — the store is live.</p>' +
      '</div>' +
      '<div class="form-group mt-16"><label>Admin Password (Supabase account)</label>' +
      '<div style="position:relative">' +
      '<input class="form-control" type="password" placeholder="Enter new password" id="sPass" style="padding-right:44px">' +
      '<button type="button" class="pw-eye" data-eye="sPass" aria-label="Show password" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:transparent;border:none;cursor:pointer;color:#9aa79b;padding:2px;display:flex;align-items:center">' + PW_EYE_SVG + '</button>' +
      '</div></div>' +
      '<div class="form-group"><label>Confirm Password</label>' +
      '<div style="position:relative">' +
      '<input class="form-control" type="password" placeholder="Re-enter new password" id="sPass2" style="padding-right:44px">' +
      '<button type="button" class="pw-eye" data-eye="sPass2" aria-label="Show password" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:transparent;border:none;cursor:pointer;color:#9aa79b;padding:2px;display:flex;align-items:center">' + PW_EYE_SVG + '</button>' +
      '</div></div>' +
      '<button class="btn-sm btn-sm--primary" id="saveGeneral">Save Changes</button>' +
      '<div class="form-group mt-16"><label>Admin Login Email (Supabase Auth)</label>' +
      '<input class="form-control" type="email" id="sAdminLoginEmail" value="shanmukioilmill@gmail.com" autocomplete="off" spellcheck="false">' +
      '<p style="margin:6px 0 10px;font-size:11px;color:#789">Separate from the public Store Email. This changes the signed-in admin Auth email only after verification. Password stays unchanged.</p>' +
      '<button class="btn-sm btn-sm--primary" type="button" id="changeAdminLoginEmail">Change Admin Login Email</button></div>' +
      '</div>' +

      '<div class="settings-card"><h4>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h16v16H4z"/><path d="M4 10h16M10 4v16"/></svg>' +
      'Quick Actions</h4>' +
      '<div style="display:flex;flex-direction:column;gap:10px">' +
      '<button class="btn-sm" id="clearData">🗑️ Clear Demo Data</button>' +
      '<button class="btn-sm" id="resetData">🔄 Reset to Default Data</button>' +
      '<button class="btn-sm" id="exportAll">📦 Export All Data (JSON)</button>' +
      '</div>' +
      '</div>' +
      '</div>';

    // Load the shared Supabase record after the local fallback is drawn.
    // Avoid replacing fields once the admin has started editing them.
    var settingsDirty = false;
    ['sName','sEmail','sPhone','sAddr','sCurr','sTax','sFreeShip','sCod','sOnline'].forEach(function (id) {
      var el = $('#' + id);
      if (el) {
        el.addEventListener('input', function () { settingsDirty = true; });
        el.addEventListener('change', function () { settingsDirty = true; });
      }
    });
    demoAdminRequest('admin-store-settings', { action: 'read' }).then(function (res) {
      if (settingsDirty || !$('#sName') || !res || !res.settings) return;
      var cloud = res.settings;
      var stored = {
        storeName: cloud.store_name,
        storeEmail: cloud.store_email,
        storePhone: cloud.store_phone,
        address: cloud.address,
        currency: cloud.currency,
        taxRate: cloud.tax_rate,
        freeShipMin: cloud.free_ship_min,
        enableCod: cloud.enable_cod,
        enableOnline: cloud.enable_online
      };
      var existing = read(AK.settings, {});
      write(AK.settings, Object.assign({}, existing, stored));
      $('#sName').value = stored.storeName;
      $('#sEmail').value = stored.storeEmail;
      $('#sPhone').value = stored.storePhone;
      $('#sAddr').value = stored.address;
      $('#sTax').value = stored.taxRate;
      $('#sFreeShip').value = stored.freeShipMin;
      $('#sCod').checked = stored.enableCod;
      $('#sOnline').checked = stored.enableOnline;
      $('#sCurr').value = stored.currency === 'USD' ? 'USD ($)' : 'INR (₹)';
    }).catch(function () {
      // Missing migration / Edge Function: local values are displayed as
      // a draft, but Save below will report failure rather than claiming sync.
    });

    // Store Information and Payment & Shipping share one server record.
    ['saveStoreInfo', 'savePayment'].forEach(function (id) {
      var btn = $('#' + id);
      if (!btn) return;
      btn.addEventListener('click', function () {
        var s = {
          storeName: $('#sName').value.trim(),
          storeEmail: $('#sEmail').value.trim(),
          storePhone: $('#sPhone').value.trim(),
          address: $('#sAddr').value.trim(),
          currency: $('#sCurr').value.startsWith('USD') ? 'USD' : 'INR',
          taxRate: Number($('#sTax').value),
          freeShipMin: Number($('#sFreeShip').value),
          enableCod: $('#sCod').checked,
          enableOnline: $('#sOnline').checked,
          maintenanceMode: $('#sMaint').checked
        };
        if (!s.storeName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.storeEmail) ||
            !/^[+0-9 ()-]{6,32}$/.test(s.storePhone) || !s.address ||
            !Number.isFinite(s.taxRate) || s.taxRate < 0 || s.taxRate > 100 ||
            !Number.isInteger(s.freeShipMin) || s.freeShipMin < 0) {
          toast('Please check name, email, phone, address and shipping fields.', 'error');
          return;
        }
        btn.disabled = true;
        btn.textContent = 'Saving…';
        demoAdminRequest('admin-store-settings', { action: 'save', settings: s }).then(function (result) {
          if (!result || !result.saved) throw new Error('Cloud save was not confirmed');
          write(AK.settings, s);
          settingsDirty = false;
          toast('✅ Saved in Supabase. Storefront visitors will see updated details.');
        }).catch(function (err) {
          toast('❌ Not published: ' + (err && err.message || 'Supabase save failed'), 'error');
        }).finally(function () {
          btn.disabled = false;
          btn.textContent = 'Save Changes';
        });
      });
    });

    // General settings: Maintenance Mode + real Supabase password change
    $('#saveGeneral').addEventListener('click', function () {
      var btn = this;

      /* 1) Persist settings (merge so other keys are preserved) */
      var s = read(AK.settings, {
        storeName: 'Shanmuki Organics',
        storeEmail: 'shanmukioilmill@gmail.com',
        storePhone: '+91 866 775 8694',
        address: 'Dharapuram Road, Erode, Tamil Nadu - 638 004',
        currency: 'INR',
        taxRate: 5,
        freeShipMin: 999,
        enableCod: true,
        enableOnline: true,
        maintenanceMode: false
      });
      s.maintenanceMode = $('#sMaint').checked;
      write(AK.settings, s);

      /* 2) Optional password change — updates the signed-in Supabase
            currently signed-in approved admin account */
      var p1 = $('#sPass').value;
      var p2 = $('#sPass2').value;
      if (p1 || p2) {
        if (p1.length < 8) { toast('Password must be at least 8 characters', 'error'); return; }
        if (p1 !== p2) { toast('Passwords do not match', 'error'); return; }
        if (!window.SupabaseClient || !window.SupabaseClient.auth) {
          toast('⚠️ Supabase not loaded — settings saved, password NOT changed.', 'warn');
          return;
        }
        btn.disabled = true;
        btn.textContent = '⏳ Updating password…';
        window.SupabaseClient.auth.updateUser({ password: p1 }).then(function (res) {
          btn.disabled = false;
          btn.textContent = 'Save Changes';
          if (res && res.error) {
            var em = (res.error && res.error.message) || 'unknown';
            if (/session/i.test(em)) {
              /* Stale/expired session — force a fresh sign-in */
              toast('⚠️ Session expired — please sign in again with your admin account.', 'warn');
              try { window.SupabaseClient.auth.signOut(); } catch (e) { /* ignore */ }
              showAdminGate();
            } else {
              toast('❌ Password change failed: ' + em, 'error');
            }
            return;
          }
          $('#sPass').value = '';
          $('#sPass2').value = '';
          toast('✅ Supabase admin password changed! Use the new password next time you sign in.');
        });
        return;
      }

      toast(s.maintenanceMode
        ? '🛠️ Maintenance Mode ON — the storefront now shows the maintenance screen.'
        : '✅ Settings saved! Store is live.');
    });

    // Supabase Auth email is a separate identity field, not Store Information.
    // Explicit action only; verification is handled by Supabase (no password write).
    $('#changeAdminLoginEmail').addEventListener('click', function () {
      var btn = this;
      var newEmail = $('#sAdminLoginEmail').value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        toast('Enter a valid admin email address.', 'error'); return;
      }
      var auth = window.SupabaseClient && window.SupabaseClient.auth;
      if (!auth || typeof auth.updateUser !== 'function') {
        toast('Supabase Auth is unavailable. Please sign in again.', 'error'); return;
      }
      if (!confirm('Request an admin login email change to ' + newEmail + '? Supabase may send verification emails. Your password will not change.')) return;
      btn.disabled = true;
      btn.textContent = 'Requesting…';
      auth.updateUser({ email: newEmail }).then(function (result) {
        if (result && result.error) throw result.error;
        toast('✅ Email change requested. Complete the Supabase verification email(s) before signing in with the new address.');
      }).catch(function (error) {
        toast('❌ Email change failed: ' + (error && error.message || 'Unknown error'), 'error');
      }).finally(function () {
        btn.disabled = false;
        btn.textContent = 'Change Admin Login Email';
      });
    });

    /* Eye toggles for the password fields on this page */
    $$('.pw-eye').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var input = $('#' + btn.getAttribute('data-eye'));
        var open = btn.querySelector('.pw-eye-open');
        var off = btn.querySelector('.pw-eye-off');
        var reveal = input.type === 'password';
        input.type = reveal ? 'text' : 'password';
        open.style.display = reveal ? 'none' : 'block';
        off.style.display = reveal ? 'block' : 'none';
        btn.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
      });
    });

    // Quick actions
    $('#clearData').addEventListener('click', function () {
      Object.values(AK).forEach(function (k) { localStorage.removeItem(k); });
      toast('All demo data cleared!'); renderSettings();
    });
    $('#resetData').addEventListener('click', function () {
      Object.values(AK).forEach(function (k) { localStorage.removeItem(k); });
      seedOrders(); seedCustomers(); seedCoupons(); seedBanners();
      toast('Data reset to defaults!'); renderSettings();
    });
    $('#exportAll').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify({
        orders: data.orders(),
        customers: data.customers(),
        coupons: data.coupons(),
        reviews: [], // Do not export private customer reviews into a browser backup.
        banners: data.banners()
      }, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'shanmuga_admin_export.json';
      a.click();
      toast('Data exported!');
    });
  }

  /* ============================================================ HELPERS */
  function formatDate(str) {
    if (!str) return '';
    var d = new Date(str);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /* ============================================================ AUTH GATE */
  /* Admin page must never open without a Supabase sign-in. On load we
     check the session; if absent we hide the dashboard and show a login
     screen. Wrong credentials / unverified email keep the gate closed. */
  var ADMIN_STORAGE_KEY = 'so_admin_session_v1';
  var adminAuthAttempt = 0;
  var adminLoginServiceLoading = null;
  var adminPluginPath = window.adminPluginPath || 'plugins/supabase/';

  /* Hosting may have a stale/incomplete plugins/ upload or block third-party
     scripts. Retry the local SDK first, then the CDN; the project-specific
     client must still load from this site's own plugins/ directory. */
  function loadAdminScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      var timer = setTimeout(function () {
        script.remove();
        reject(new Error('Script load timed out: ' + src));
      }, 6000);
      script.src = src;
      script.onload = function () { clearTimeout(timer); resolve(); };
      script.onerror = function () {
        clearTimeout(timer);
        script.remove();
        reject(new Error('Could not load ' + src));
      };
      document.head.appendChild(script);
    });
  }

  function ensureAdminLoginService() {
    if (window.SupabaseClient && window.Supabase && typeof window.Supabase.signIn === 'function') {
      return Promise.resolve();
    }
    /* A localhost page without the preview server's injected config cannot
       authenticate against LOCAL Supabase. Don't misreport this as a missing
       SDK (or fall back to the hosted project). */
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(location.origin) &&
        (!window.__soSupabaseConfig || !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(window.__soSupabaseConfig.url || ''))) {
      return Promise.reject(new Error('Local Supabase configuration unavailable. Open http://localhost:4173/admin.html using npm run dev:local (not Live Server), and make sure Docker Supabase is running.'));
    }
    if (adminLoginServiceLoading) return adminLoginServiceLoading;
    adminLoginServiceLoading = (async function () {
      if (!window.supabase || typeof window.supabase.createClient !== 'function') {
        try {
          await loadAdminScript(adminPluginPath + 'supabase.umd.js?retry=' + Date.now());
        } catch (e) { /* Try the CDN if local SDK is not deployed. */ }
        if (!window.supabase || typeof window.supabase.createClient !== 'function') {
          await loadAdminScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.0');
        }
      }
      if (!window.SupabaseClient || !window.Supabase || typeof window.Supabase.signIn !== 'function') {
        try {
          await loadAdminScript(adminPluginPath + 'supabase-client.js?v=6&retry=' + Date.now());
        } catch (e) {
          throw new Error('Project login client missing: check ' + adminPluginPath + 'supabase-client.js (or deploy the complete dist/ folder).');
        }
      }
      if (!window.SupabaseClient || !window.Supabase || typeof window.Supabase.signIn !== 'function') {
        throw new Error('Login client could not initialize. Deploy dist/plugins/supabase/supabase-client.js and refresh.');
      }
    })().catch(function (error) {
      console.warn('Admin login service unavailable:', error);
      if (error.message && error.message.indexOf('Project login client missing:') === 0) throw error;
      throw new Error('Login SDK unavailable. Deploy plugins/supabase/supabase.umd.js from dist/ and refresh, or check your connection.');
    }).finally(function () { adminLoginServiceLoading = null; });
    return adminLoginServiceLoading;
  }

  function adminAuthWithTimeout(promise, ms) {
    var timer;
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        timer = setTimeout(function () { reject(new Error('auth-timeout')); }, ms);
      })
    ]).finally(function () { clearTimeout(timer); });
  }

  function adminGateElements() {
    return {
      layout: document.getElementById('adminLayout'),
      gate: document.getElementById('adminGate')
    };
  }
  function showAdminUI() {
    var el = adminGateElements();
    if (el.layout) el.layout.style.display = '';
    if (el.gate) el.gate.style.display = 'none';
  }
  function showAdminGate() {
    var el = adminGateElements();
    if (el.layout) el.layout.style.display = 'none';
    if (el.gate) el.gate.style.display = 'flex';
  }

  function ensureAdminAuth() {
    var attempt = adminAuthAttempt;
    var S = window.Supabase;
    var client = window.SupabaseClient;
    if (!client || !S || typeof S.isAuthenticated !== 'function') {
      /* Supabase failed to load — fail closed (never expose the dashboard) */
      showAdminGate();
      return Promise.resolve(false);
    }
    return adminAuthWithTimeout(Promise.resolve().then(function () { return S.isAuthenticated(); }), 6000).then(function (isAuth) {
      if (attempt !== adminAuthAttempt) return false;
      if (!isAuth) { showAdminGate(); return false; }
      /* A local session exists — but it may be STALE (e.g. the account was
         deleted or its tokens revoked in Supabase). Verify it against the
         server with getUser() before revealing the dashboard. */
      return adminAuthWithTimeout(client.auth.getUser(), 6000).then(function (gu) {
        if (attempt !== adminAuthAttempt) return false;
        if (!gu || !gu.data || !gu.data.user) { showAdminGate(); return false; }
        return adminAuthWithTimeout(demoAdminRequest('admin-check'), 6000).then(function (approval) {
          if (attempt !== adminAuthAttempt || !approval.admin) return false;
          showAdminUI(); return true;
        });
      }).catch(function () {
        if (attempt === adminAuthAttempt) showAdminGate();
        return false;
      });
    }).catch(function () {
      if (attempt === adminAuthAttempt) showAdminGate();
      return false;
    });
  }

  function handleAdminSignOut() {
    adminAuthAttempt++;
    dashboardRequestId++;
    ordersRequestId++;
    customersRequestId++;
    paymentLoadId++;
    var S = window.Supabase;
    if (S && typeof S.signOut === 'function') {
      S.signOut();
    }
    try { localStorage.removeItem(ADMIN_STORAGE_KEY); } catch (e) { /* ignore */ }
    showAdminGate();
  }

  /* ============================================================ INIT */
  /* ============================================================ PROFILE === */
  function initSidebarProfile() {
    var PKEY = 'so_admin_profile_v1';

    function loadProfile() {
      try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { return {}; }
    }
    function saveProfile(obj) {
      localStorage.setItem(PKEY, JSON.stringify(obj));
    }

    var profile = loadProfile();

    var nameEl = document.getElementById('sprofileName');
    var initialEl = document.getElementById('sprofileInitial');
    var imgEl = document.getElementById('sprofileImg');
    var card = document.getElementById('sprofileToggle');
    var menu = document.getElementById('sprofileMenu');
    var avEl = document.getElementById('sprofileAv');
    var fileInput = document.getElementById('avatarFileInput');

    function applyProfile() {
      var name = profile.name || 'Admin';
      var img = profile.img || '';
      nameEl.textContent = name;
      initialEl.textContent = name.charAt(0).toUpperCase();
      if (img) {
        imgEl.src = img;
        imgEl.style.display = 'block';
        initialEl.style.display = 'none';
      } else {
        imgEl.style.display = 'none';
        initialEl.style.display = '';
      }
    }

    applyProfile();

    /* Toggle dropdown */
    card.addEventListener('click', function () {
      var open = menu.classList.toggle('is-open');
      card.classList.toggle('is-open', open);
    });

    /* Close when clicking outside */
    document.addEventListener('click', function (e) {
      if (!document.getElementById('sidebarProfile').contains(e.target)) {
        menu.classList.remove('is-open');
        card.classList.remove('is-open');
      }
    });

    /* Edit Profile — change name */
    document.getElementById('editProfileBtn').addEventListener('click', function () {
      menu.classList.remove('is-open');
      card.classList.remove('is-open');
      var newName = prompt('Enter your display name:', profile.name || 'Admin');
      if (newName && newName.trim()) {
        profile.name = newName.trim();
        saveProfile(profile);
        applyProfile();
        toast('Profile updated', 'ok');
      }
    });

    /* Change Photo — triggers file picker */
    document.getElementById('changeAvatarBtn').addEventListener('click', function () {
      menu.classList.remove('is-open');
      card.classList.remove('is-open');
      fileInput.click();
    });
    avEl.addEventListener('click', function (e) {
      e.stopPropagation();
      fileInput.click();
    });

    fileInput.addEventListener('change', function () {
      var file = fileInput.files && fileInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        /* Compress to 120x120 */
        var img = new Image();
        img.onload = function () {
          var canvas = document.createElement('canvas');
          canvas.width = 120; canvas.height = 120;
          var ctx = canvas.getContext('2d');
          /* White backdrop — transparent avatars would turn BLACK in JPEG */
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, 120, 120);
          /* Crop to square */
          var size = Math.min(img.width, img.height);
          var sx = (img.width - size) / 2;
          var sy = (img.height - size) / 2;
          ctx.drawImage(img, sx, sy, size, size, 0, 0, 120, 120);
          profile.img = canvas.toDataURL('image/jpeg', 0.8);
          saveProfile(profile);
          applyProfile();
          toast('Avatar updated', 'ok');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
      fileInput.value = '';
    });

    /* Change Password */
    document.getElementById('changePwdBtn').addEventListener('click', function () {
      menu.classList.remove('is-open');
      card.classList.remove('is-open');
      var pw = prompt('Enter new password (demo — stored locally):');
      if (pw && pw.trim().length >= 4) {
        profile.pwd = pw.trim();
        saveProfile(profile);
        toast('Password updated', 'ok');
      } else if (pw !== null) {
        toast('Password must be at least 4 characters', 'error');
      }
    });

    /* Log Out — requires a real Supabase sign-out */
    document.getElementById('logoutBtn').addEventListener('click', function () {
      if (confirm('Log out of the admin dashboard?')) {
        handleAdminSignOut();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    /* Fail closed first: hide the dashboard until a Supabase session exists */
    showAdminGate();
    // This only changes the displayed login email, never the Auth user/secret.
    var adminEmailInput = document.getElementById('adminGateEmail');
    if (adminEmailInput && (!adminEmailInput.value || /^admin@shanmugaorganics\.in$/i.test(adminEmailInput.value.trim()))) {
      adminEmailInput.value = 'shanmukioilmill@gmail.com';
    }

    ensureAdminLoginService().then(function () { return ensureAdminAuth(); }).catch(function () {
      showAdminGate();
      return false;
    }).then(function (authed) {
      if (!authed) return; /* gate stays visible; dashboard never renders */
      /* ---- Authenticated: boot the dashboard ---- */
      navigate('dashboard');
      initSidebarProfile();
      /* Live "new orders" indicator: seed the seen-baseline on first run,
         fetch once, then poll Supabase every 60 seconds. */
      if (!readSeenTs()) writeSeenTs(new Date().toISOString());
      pollNewOrders();
      setInterval(pollNewOrders, 60000);
    });

    /* ---- Login form on the gate ---- */
    var gateForm = document.getElementById('adminGateForm');
    if (gateForm) {
      gateForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (document.getElementById('adminGateSubmit').disabled) return;
        adminAuthAttempt++; /* An earlier session check must not undo this login. */
        var email = document.getElementById('adminGateEmail').value.trim();
        var pass = document.getElementById('adminGatePass').value;
        var errEl = document.getElementById('adminGateError');
        var btn = document.getElementById('adminGateSubmit');
        errEl.style.display = 'none';

        if (!email || !pass) {
          errEl.textContent = 'Email and password are required.';
          errEl.style.display = 'block';
          return;
        }
        btn.disabled = true;
        btn.textContent = 'Signing in…';

        var loginStage = 'auth';
        ensureAdminLoginService().then(function () {
          return adminAuthWithTimeout(Promise.resolve().then(function () {
            return window.Supabase.signIn(email, pass);
          }), 12000);
        }).then(function (res) {
          if (res && res.error) throw res.error;
          if (!res || !res.data || !res.data.session || !res.data.user) {
            throw new Error('Login could not be confirmed. Please try again.');
          }
          /* Only a server-approved admin may reveal the dashboard. */
          loginStage = 'approval';
          return adminAuthWithTimeout(demoAdminRequest('admin-check'), 12000);
        }).then(function (approval) {
          if (!approval.admin) throw new Error('Approved admin access required.');
          btn.textContent = '✅ Signed in';
          showAdminUI();
          navigate('dashboard');
          initSidebarProfile();
          if (!readSeenTs()) writeSeenTs(new Date().toISOString());
          pollNewOrders();
          setInterval(pollNewOrders, 60000);
        }).catch(function (error) {
          var m = error && error.message || 'Sign in failed. Please try again.';
          if (m.indexOf('Invalid login credentials') > -1) m = 'Invalid email or password.';
          else if (m.indexOf('Email not confirmed') > -1) m = 'Email not verified — check your inbox for the verification link.';
          else if (m === 'auth-timeout') m = loginStage === 'approval'
            ? 'Admin approval timed out. Check the DEMO backend deployment and try again.'
            : 'Login timed out. Check your connection and try again.';
          else if (loginStage === 'auth' && (m === 'Failed to fetch' || m === 'NetworkError when attempting to fetch resource.')) {
            m = 'Cannot reach Supabase Auth. Check your connection, browser Network tab, and project URL; then try again.';
          }
          errEl.textContent = m;
          errEl.style.display = 'block';
        }).finally(function () {
          btn.disabled = false;
          btn.textContent = 'Sign In';
        });
      });
    }
    /* ---- Show / hide password toggle on the gate ---- */
    var toggleBtn = document.getElementById('togglePass');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        var passInput = document.getElementById('adminGatePass');
        var eyeOpen = document.getElementById('eyeOpen');
        var eyeClosed = document.getElementById('eyeClosed');
        var showing = passInput.type === 'text';
        passInput.type = showing ? 'password' : 'text';
        eyeOpen.style.display = showing ? 'block' : 'none';
        eyeClosed.style.display = showing ? 'none' : 'block';
        toggleBtn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
        passInput.focus();
      });
    }
  });

})();
