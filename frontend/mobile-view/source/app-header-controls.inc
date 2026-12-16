  function createMobileSidebarV111(header, onClose, onSearch) {
    var media = window.matchMedia('(max-width:700px)');
    var style = document.getElementById('so-v111-sidebar-css');
    if (!style) { style = document.createElement('link'); style.id='so-v111-sidebar-css'; style.rel='stylesheet'; style.media='(max-width:700px)'; style.href='assets/css/mobile-sidebar-v111.css?v=129-sidebar-sticky'; document.head.appendChild(style); }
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
        '<a class="so-v111-account" href="signin.html" data-v111-account><span class="so-v111-account-icon">'+icon('login')+'</span><span class="so-v111-account-text"><strong>My Account</strong><small data-v111-account-sub>Login / Register</small></span>'+chevron()+'</a>'+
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
    return {root:root,panel:panel,media:media,open:function(){find.value='';expanded.clear();list.hidden=false;catToggle.setAttribute('aria-expanded','true');render();var auth=document.querySelector('[data-mobile-auth-link]'),a=root.querySelector('[data-v111-account]');if(auth){a.href=auth.href;a.querySelector('[data-v111-account-sub]').textContent=auth.getAttribute('aria-label')==='My account'?'Open Profile':'Login / Register';}langPills();tab('menu');root.hidden=false;panel.focus({preventScroll:true});},close:function(){root.hidden=true;}};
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
