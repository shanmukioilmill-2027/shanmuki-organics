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
