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

