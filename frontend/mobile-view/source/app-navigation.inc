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

