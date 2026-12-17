  function rails() {
    $$('[data-rail]').forEach(function (host) {
      const spec = host.getAttribute('data-rail');
      const chosenSettings = homepageProductChoices && homepageProductChoices[host.getAttribute('data-rail')];
      const limit = chosenSettings && Array.isArray(chosenSettings.category_slugs)
        ? (Array.isArray(chosenSettings.product_slugs) ? chosenSettings.product_slugs.length : Number(chosenSettings.product_limit) || 4)
        : parseInt(host.getAttribute('data-limit') || '0', 10);
      let list = [];
      if (spec === 'featured') list = chosenHomepageProducts('featured') ?? SITE.featured();
      else if (spec === 'bestseller') list = chosenHomepageProducts('bestseller') ?? SITE.products.filter(function (p) { return p.bestseller; });
      else if (spec === 'new') list = SITE.products.filter(function (p) { return p.isNew; });
      else if (spec === 'top') list = SITE.products.slice().sort(function (a, b) { return b.rating - a.rating || b.reviews - a.reviews; });
      else if (spec === 'recent') list = A.Recent.all();
      else if (spec.indexOf('cat:') === 0) list = SITE.incat(spec.slice(4));
      else if (spec.indexOf('slugs:') === 0) list = spec.slice(6).split(',').map(SITE.byslug).filter(Boolean);
      const skip = host.getAttribute('data-skip');
      if (skip) list = list.filter(function (p) { return p.slug !== skip; });
      if (limit) list = list.slice(0, limit);
      if (!list.length) {
        if (chosenSettings && Array.isArray(chosenSettings.category_slugs)) {
          host.innerHTML = '<p class="small muted" role="status" style="grid-column:1/-1;padding:22px 0">No products are available in the selected categories yet.</p>';
        } else {
          const w = host.closest('[data-rail-wrap]'); if (w) w.classList.add('is-hidden');
        }
        return;
      }
      host.innerHTML = list.map(function (p) { return card(p, { showCat: host.hasAttribute('data-showcat') }); }).join('');
    });

    /* category rails */
    $$('[data-catrail]').forEach(function (host) {
      const withCount = host.hasAttribute('data-count');
      /* The home circle rail slides its tiles, so the cards are painted into an
         inner track that JS translates. The host itself stays put and clips the
         tiles, so the whole animation stays inside the section (= banner) width. */
      const slides = host.classList.contains('catrail--circle');
      const track = slides ? document.createElement('div') : host;
      if (slides) {
        track.className = 'catrail__track';
        host.appendChild(track);
      }

      const visibleCategories = SITE.categories.filter(function (c) { return !c.parent_slug; });
      track.innerHTML = visibleCategories.map(function (c) {
        const n = SITE.products.filter(function (p) { return categoryIsAncestor(c.slug, p.cat); }).length;
        const imgSrc = c.img ? c.img : 'assets/img/categories/' + c.slug + '.svg';
        const imgStyle = c.img ? 'width:100%;height:100%;object-fit:contain;object-position:center;transform:none;background:transparent' : '';
        const fallback = 'assets/img/categories/category-placeholder.svg';
        return '<a class="catcard" href="products.html?cat=' + c.slug + '" data-cat-slug="' + c.slug + '">' +
          '<span class="catcard__img"><img src="' + imgSrc + '" alt="' + esc(c.name) + '" loading="lazy" style="' + imgStyle + '" data-category-fit="' + (c.img ? esc(c.slug) : '') + '" data-fallback="' + fallback + '"></span>' +
          '<b>' + esc(c.name) + '</b><span>' + esc(c.ta) + '</span>' +
          (withCount ? '<span class="catcard__count">' + n + ' products</span>' : '') + '</a>';
      }).join('');
      /* safe fallback: if uploaded image fails, revert to the SVG icon */
      track.querySelectorAll('img[data-fallback]').forEach(function (img) {
        img.addEventListener('error', function () {
          img.removeAttribute('data-category-fit');
          var ambient = img.parentElement && img.parentElement.querySelector('[data-category-ambient]');
          if (ambient) ambient.remove();
          if (img.getAttribute('data-v124-fallback') === '1') return;
          img.setAttribute('data-v124-fallback','1');
          img.src = img.getAttribute('data-fallback');
          img.style.cssText = '';
        });
      });

      /* Fit the entire uploaded category image, even after resize. */
      track.querySelectorAll('img[data-category-fit]').forEach(function (img) {
        var slug = img.getAttribute('data-category-fit');
        if (!slug) return;
        var category = SITE.cat(slug);
        if (!category || typeof SITE.fitCategoryImage !== 'function') return;
        var refresh = function () {
          if (img.getAttribute('data-category-fit') !== slug) return;
          SITE.fitCategoryImage(img, category.image_alignment, !!img.closest('.catrail--circle'));
        };
        img.addEventListener('load', refresh);
        if (img.complete && img.naturalWidth) refresh();
        if (typeof ResizeObserver === 'function') {
          var observer = new ResizeObserver(refresh);
          observer.observe(img.parentElement);
        } else {
          window.addEventListener('resize', refresh);
        }
      });

      /* auto-sliding carousel for the home circle rail:
         5 circles per view; every tick advances exactly one tile and the ‹ ›
         arrows step one tile too. The offset is clamped to (total - visible),
         so all the categories pass through the view and a slide is never blank. */
      if (slides) {
        try {
          const total = visibleCategories.length;
          // Match the visible circle count to the CSS breakpoint.
          const getVisible = function () { return window.innerWidth <= 540 ? 2 : window.innerWidth <= 1180 ? 3 : 5; };
          if (total > 0) {
            /* the arrows live in .catrail-wrap — the same width as the rail, so
               nothing about the animation crosses the banner's edges */
            let zone = host.closest('.catrail-wrap');
            if (!zone) {
              zone = document.createElement('div');
              zone.className = 'catrail-wrap';
              host.parentNode.insertBefore(zone, host);
              zone.appendChild(host);
            }
            $$('.catnav__btn', zone).forEach(function (b) { b.remove(); });
            const chevL = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
            const chevR = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"/></svg>';
            const btnL = document.createElement('button');
            btnL.className = 'catnav__btn catnav__btn--left';
            btnL.setAttribute('aria-label', 'Scroll categories left');
            btnL.innerHTML = chevL;
            const btnR = document.createElement('button');
            btnR.className = 'catnav__btn catnav__btn--right';
            btnR.setAttribute('aria-label', 'Scroll categories right');
            btnR.innerHTML = chevR;
            zone.appendChild(btnL);
            zone.appendChild(btnR);

            // V64 mobile-only progress dots: follow the ORIGINAL carousel's
            // state, timer and arrow clicks. No duplicate autoplay timer.
            // Put them underneath the rail, not on top of the category tiles.
            const oldDots = zone.nextElementSibling && zone.nextElementSibling.classList.contains('so-v64-category-dots')
              ? zone.nextElementSibling : null;
            if (oldDots) oldDots.remove();
            const mobileDots = document.createElement('div');
            mobileDots.className = 'so-v64-category-dots';
            mobileDots.setAttribute('role', 'group');
            mobileDots.setAttribute('aria-label', 'Category carousel positions');
            zone.insertAdjacentElement('afterend', mobileDots);

            let off = 0, timer = null;
            const paint = function () {
              const visible = getVisible();
              const maxOff = Math.max(0, total - visible);
              off = Math.min(off, maxOff);
              // The flex track width is the rail width, so percentages use the
              // actual number of cards visible at the current viewport.
              const first=track.firstElementChild, second=first && first.nextElementSibling;
              const stride=second ? second.offsetLeft-first.offsetLeft : first ? first.getBoundingClientRect().width : 0;
              track.style.transform = 'translateX(-' + (off * stride) + 'px)';
              btnL.classList.toggle('is-off', off === 0);
              btnR.classList.toggle('is-off', off === maxOff);
              const dotCount = maxOff + 1;
              if (mobileDots.children.length !== dotCount) {
                mobileDots.innerHTML = Array.from({length:dotCount}, function (_v, i) {
                  return '<button type="button" data-cat-position="' + i + '" aria-label="Show category position ' + (i + 1) + '"></button>';
                }).join('');
              }
              mobileDots.hidden = dotCount <= 1;
              Array.prototype.forEach.call(mobileDots.children, function (dot, i) {
                dot.classList.toggle('is-active', i === off);
                dot.setAttribute('aria-current', i === off ? 'true' : 'false');
              });
            };
            const start = function () { stop(); if(total <= getVisible() || window.matchMedia('(prefers-reduced-motion: reduce)').matches)return; timer = setInterval(function () { off = off >= Math.max(0, total - getVisible()) ? 0 : off + 1; paint(); }, 3500); };
            const stop = function () { clearInterval(timer); };
            mobileDots.addEventListener('click', function (event) {
              const dot = event.target.closest('button[data-cat-position]');
              if (!dot) return;
              off = Math.max(0, Math.min(Number(dot.getAttribute('data-cat-position')) || 0, Math.max(0, total - getVisible())));
              paint();
              if(window.innerWidth <= 700){stop(); zone.setAttribute('data-v62-mobile-manual', 'true');} else start();
            });

            btnL.addEventListener('click', function () { if (off > 0) { off--; paint(); } });
            btnR.addEventListener('click', function () { if (off < Math.max(0, total - getVisible())) { off++; paint(); } });
            window.addEventListener('resize', function(){paint();start();});
            zone.addEventListener('mouseenter', stop);
            zone.addEventListener('mouseleave', start);
            paint();
            start();
          }
        } catch (e) { console.error('[catcarousel] failed:', e); }
      }
      /* Version marker — confirms the fresh renderer + how many cards painted */
      console.log('[SO] categories — painted ' + visibleCategories.length + ' root category circles');
    });
  }

  /* ============================================================= home ==== */
  function setupV110Counters() {
    const numbers = Array.from(document.querySelectorAll('[data-v110-count]'));
    if (!numbers.length || !window.IntersectionObserver || window.__v110CountersReady) return;
    window.__v110CountersReady = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting || !target.getClientRects().length) return;
        observer.unobserve(target);
        const raw = target.dataset.v110Count, end = parseInt(raw, 10), suffix = raw.replace(/^\d+/, '');
        if (reduced.matches) { target.textContent = raw; return; }
        let start;
        function frame(now) {
          if (start === undefined) start = now;
          const progress = Math.min(1, (now - start) / 850);
          target.textContent = Math.floor(end * (1 - Math.pow(1-progress, 3))) + suffix;
          if (progress < 1) requestAnimationFrame(frame); else target.textContent = raw;
        }
        target.textContent = '0' + suffix;
        requestAnimationFrame(frame);
      });
    }, {threshold:0.15});
    numbers.forEach(el => observer.observe(el));
  }

  function home() {
    setupV110Counters();
    const host = $('[data-tmz][data-v107-reviews]');
    if (!host || host.dataset.v108Ready) return;
    host.dataset.v108Ready = '1';
    const track = $('.tmz__track', host), dots = $('.tmz__dots', host), status = $('.v108-review-status',host);
    let pool = [], signature = '', per = 0, page = 0, timer = null, busy = false;
    const visible = () => window.innerWidth <= 700 ? 1 : window.innerWidth <= 1180 ? 2 : 4;
    const stop = () => { if (timer !== null) clearInterval(timer); timer = null; };
    const go = function(i) {
      const count = Math.ceil(pool.length / (per || 1));
      if (!count) return;
      page = (i + count) % count;
      track.style.transform = 'translateX(' + (-page * 100) + '%)';
      $$('button',dots).forEach((b,k) => { b.classList.toggle('is-on',k===page);b.setAttribute('aria-current',String(k===page)); });
    };
    const mobileReview = () => window.matchMedia('(max-width:700px)').matches;
    const start = () => { stop(); if (pool.length > per && !document.hidden && !(host.matches(':hover') && (!mobileReview() || window.matchMedia('(hover:hover)').matches)) && !(host.contains(document.activeElement) && (!mobileReview() || document.activeElement.matches(':focus-visible'))) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => go(page+1),mobileReview()?2500:6000); };
    function render(force) {
      const next = visible(); if (!force && per===next) return;
      const first = per ? page*per : 0; per=next;
      host.style.setProperty('--v107-review-count',String(per));
      const count = Math.ceil(pool.length/per); let html='';
      for(let i=0;i<count;i++) {
        html += '<div class="tmz__page">'+pool.slice(i*per,i*per+per).map(r => {
          const name=String(r.reviewer_name||'Customer');
          const initial=Array.from(name.trim())[0]||'C';
          const avatar=String(r.avatar_url||'').trim().replace(/#v=[0-9]+$/, '');
          const safe=/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(avatar) || /^https:\/\//i.test(avatar);
          return '<div class="tmz__card">'+stars(Math.max(1,Math.min(5,Number(r.rating)||1)))+
            '<blockquote>“'+esc(r.comment||'')+'”</blockquote><div class="tmz__who"><span class="v108-avatar" aria-hidden="true">'+'<span class="v127-avatar-initial">'+esc(initial.toUpperCase())+'</span>'+
            (safe?'<img src="'+esc(avatar)+'" alt="" referrerpolicy="no-referrer" style="visibility:hidden">':'')+
            '</span><span><b>'+esc(name)+'</b></span></div></div>';
        }).join('')+'</div>';
      }
      track.innerHTML=html;
      $$('.v108-avatar img',track).forEach(img=>{
        const loaded=()=>{const initial=img.parentElement?.querySelector('.v127-avatar-initial');if(initial)initial.style.display='none';img.style.visibility='visible';};
        const failed=()=>img.remove();
        img.addEventListener('load',loaded,{once:true});img.addEventListener('error',failed,{once:true});
        if(img.complete){if(img.naturalWidth)loaded();else failed();}
      });
      dots.innerHTML=count>1?Array.from({length:count},(_,i)=>'<button type="button" data-dot="'+i+'" aria-label="Show customer review page '+(i+1)+'"></button>').join(''):'';
      go(Math.min(Math.max(0,count-1),Math.floor(first/per)));start();
    }
    async function refresh() {
      if (busy || document.hidden || !host.isConnected) return;
      busy=true;
      try {
        const client=window.SupabaseClient;if(!client)throw new Error('Unavailable');
        const res=await client.rpc('so_home_reviews_public_v108');if(res.error)throw res.error;
        const rows=Array.isArray(res.data)?res.data:[];const sig=JSON.stringify(rows);
        if(sig!==signature){signature=sig;pool=rows;render(true);}
        status.hidden=!!pool.length;status.textContent=pool.length?'':'No customer reviews selected yet.';
      } catch(error) {
        // Fail closed rather than displaying demo reviews or stale unpublished reviews.
        pool=[];signature='';render(true);status.hidden=false;status.textContent='Customer reviews are temporarily unavailable.';
      } finally {busy=false;}
    }
    dots.addEventListener('click',e=>{const b=e.target.closest('[data-dot]');if(b){go(Number(b.dataset.dot));start();}});
    host.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')stop();});host.addEventListener('pointerleave',start);
    host.addEventListener('focusin',e=>{if(!mobileReview()||e.target.matches(':focus-visible'))stop();});host.addEventListener('focusout',e=>{if(!host.contains(e.relatedTarget))start();});
    window.addEventListener('resize',()=>{render(false);start();});
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{refresh();start();}});
    const poll=setInterval(()=>{if(!host.isConnected){clearInterval(poll);stop();return;}refresh();},30000);
    refresh();
  }

  /* ========================================================= products ==== */
  function products() {
    const filterBtn = document.querySelector('[data-mobile-filter-toggle]');
    const filterPanel = document.querySelector('[data-filters]');
    // V115: mobile-only controls; preserve the original SVG and label.
    const mobileCatalog = window.matchMedia('(max-width: 700px)');
    function setMobileFilter(open) {
      if (!filterBtn || !filterPanel) return;
      filterPanel.classList.toggle('is-open', open);
      filterBtn.setAttribute('aria-expanded', String(open));
      filterBtn.setAttribute('aria-label', open ? 'Close filters' : 'Open filters');
    }
    if (filterBtn && filterPanel) {
      setMobileFilter(false);
      filterBtn.addEventListener('click', function () {
        if (!mobileCatalog.matches) return;
        setMobileFilter(!filterPanel.classList.contains('is-open'));
      });
    }
    const priceCeiling = Math.max(1000, Math.ceil(Math.max.apply(Math, SITE.products.map(function (p) { return Number(p.price) || 0; })) / 100) * 100, parseInt(qs('max') || '0', 10) || 0);
    const state = {
      cats: qs('cat') ? [qs('cat')] : [],
      q: qs('q'),
      tag: qs('tag'),
      min: 0,
      max: parseInt(qs('max') || '0', 10) || priceCeiling,
      rating: 0,
      stockFilter: '',
      sort: 'store',
      page: 1,
      per: 12
    };

    const catbox = $('[data-f-cats]');
    // Render a true nested accordion, not a flat list of one-level children.
    // Parent checkbox includes products in every descendant; selecting a child
    // narrows to its branch. All data comes from the existing Supabase catalog.
    const expandedCats = new Set();
    state.cats.forEach(function (slug) {
      let node = SITE.cat(slug);
      const seen = new Set();
      while (node && !seen.has(node.slug)) {
        seen.add(node.slug);
        if (node.parent_slug) expandedCats.add(node.parent_slug);
        node = node.parent_slug ? SITE.cat(node.parent_slug) : null;
      }
    });

    const productsInCategory = function (category) {
      return SITE.products.filter(function (p) { return categoryIsAncestor(category.slug, p.cat); }).length;
    };

    function categoryLabel(category) {
      return '<span class="cat-tree__title"><span class="cat-tree__en">' + esc(category.name) + '</span>' +
        (category.ta ? '<span class="ta">' + esc(category.ta) + '</span>' : '') + '</span>';
    }

    function categoryCheckbox(category, extraClass) {
      return '<label class="check cat-tree__item' + (extraClass ? ' ' + extraClass : '') + '">' +
        '<input type="checkbox" value="' + esc(category.slug) + '"' +
        (state.cats.indexOf(category.slug) > -1 ? ' checked' : '') +
        ' aria-label="Filter ' + esc(category.name) + ' products">' + categoryLabel(category) +
        '<small>' + productsInCategory(category) + '</small></label>';
    }

    function renderCategoryTree() {
      if (!catbox) return;
      const all = SITE.categories;
      const knownSlugs = new Set(all.map(function (category) { return category.slug; }));
      const roots = all.filter(function (c) { return !c.parent_slug || !knownSlugs.has(c.parent_slug); });
      const rendered = new Set();
      let panelIndex = 0;
      function renderNode(category, depth) {
        if (rendered.has(category.slug)) return ''; // bad legacy data cannot loop
        rendered.add(category.slug);
        const children = all.filter(function (child) { return child.parent_slug === category.slug && !rendered.has(child.slug); });
        if (!children.length) return categoryCheckbox(category, depth ? 'cat-tree__child' : 'cat-tree__standalone');
        const isOpen = expandedCats.has(category.slug);
        const panelId = 'so-cat-children-' + (++panelIndex);
        return '<div class="cat-tree__group" data-category-group="' + esc(category.slug) + '">' +
          '<div class="cat-tree__parent">' +
          '<label class="cat-tree__parent-check" title="Filter all products in ' + esc(category.name) + '">' +
          '<input type="checkbox" value="' + esc(category.slug) + '"' +
          (state.cats.indexOf(category.slug) > -1 ? ' checked' : '') +
          ' aria-label="Filter all products in ' + esc(category.name) + '"></label>' +
          '<button class="cat-tree__toggle" type="button" data-cat-toggle="' + esc(category.slug) + '"' +
          ' aria-expanded="' + isOpen + '" aria-controls="' + panelId + '"' +
          ' aria-label="' + (isOpen ? 'Hide' : 'Show') + ' subcategories of ' + esc(category.name) + '">' +
          categoryLabel(category) + '<small>' + productsInCategory(category) + '</small>' +
          '<span class="cat-tree__chevron" aria-hidden="true">' + ic('chevD') + '</span></button>' +
          '</div><div class="cat-tree__children" data-cat-panel="' + esc(category.slug) + '" id="' + panelId + '"' +
          (isOpen ? '' : ' hidden') + '>' +
          children.map(function (child) { return renderNode(child, depth + 1); }).join('') +
          '</div></div>';
      }
      catbox.classList.add('cat-tree');
      const markup = roots.map(function (root) { return renderNode(root, 0); }).join('') +
        all.filter(function (category) { return !rendered.has(category.slug); })
          .map(function (orphan) { return renderNode(orphan, 0); }).join('');
      catbox.innerHTML = markup;
    }

    renderCategoryTree();
    if (catbox) {
      catbox.addEventListener('click', function (event) {
        const toggle = event.target.closest('[data-cat-toggle]');
        if (!toggle || !catbox.contains(toggle)) return;
        const slug = toggle.getAttribute('data-cat-toggle');
        const open = toggle.getAttribute('aria-expanded') !== 'true';
        if (open) expandedCats.add(slug); else expandedCats.delete(slug);
        toggle.setAttribute('aria-expanded', String(open));
        const category = SITE.cat(slug);
        toggle.setAttribute('aria-label', (open ? 'Hide' : 'Show') + ' subcategories of ' + (category ? category.name : slug));
        const group = toggle.closest('[data-category-group]');
        const panel = group && group.querySelector('[data-cat-panel]');
        if (panel) panel.hidden = !open;
      });
    }
    const q = $('[data-f-q]');
    if (q && state.q) q.value = state.q;
    const minEl = $('[data-f-min]'), maxEl = $('[data-f-max]'), slider = $('[data-f-slider]');
    if (maxEl) { maxEl.value = state.max; maxEl.max = String(priceCeiling); }
    if (slider) { slider.min = '0'; slider.max = String(priceCeiling); slider.step = priceCeiling > 5000 ? '100' : '10'; slider.value = state.max; }

    function updateMobileCategoryTitle() {
      const title = $('[data-mobile-cat-title]');
      if (!title) return;
      const names = state.cats.map(function (slug) {
        const category = SITE.cat(slug);
        return category ? category.name : '';
      }).filter(Boolean);
      title.textContent = names.length ? names.join(' / ') : 'All Products';
    }

    function apply() {
      updateMobileCategoryTitle();
      let list = SITE.products.slice();
      if (state.q) list = A.searchIndex(state.q);
      if (state.cats.length) list = list.filter(function (p) {
        return state.cats.some(function (slug) { return categoryIsAncestor(slug, p.cat); });
      });
      if (state.tag) list = list.filter(function (p) { return p.tags.indexOf(state.tag) > -1; });
      list = list.filter(function (p) { return p.price >= state.min && p.price <= state.max; });
      if (state.rating) list = list.filter(function (p) { return p.rating >= state.rating; });
      if (state.stockFilter === 'in') list = list.filter(function (p) { return p.stock; });
      else if (state.stockFilter === 'out') list = list.filter(function (p) { return !p.stock; });

      const s = state.sort;
      if (s === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
      else if (s === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
      else if (s === 'rating') list.sort(function (a, b) { return b.rating - a.rating || b.reviews - a.reviews; });
      else if (s === 'name') list.sort(function (a, b) { return a.name.localeCompare(b.name); });
      else if (s === 'new') list.sort(function (a, b) { return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || b.id - a.id; });
      else if (s === 'discount') list.sort(function (a, b) { return b.off - a.off; });
      else if (s === 'popular' || (s === 'store' && !state.q && !SITE.products.some(function(p){return p.admin_order_index != null;}))) list.sort(function (a, b) { return (b.bestseller ? 1 : 0) - (a.bestseller ? 1 : 0) || b.reviews - a.reviews; });

      const total = list.length;
      const pages = Math.max(1, Math.ceil(total / state.per));
      state.page = A.clamp(state.page, 1, pages);
      const slice = list.slice((state.page - 1) * state.per, state.page * state.per);

      const grid = $('[data-plist]');
      grid.innerHTML = slice.length
        ? slice.map(function (p) { return card(p, { showCat: true }); }).join('')
        : '<div class="empty" style="grid-column:1/-1"><div class="empty__ic">' + ic('search') + '</div>' +
          '<h4>Nothing matched those filters</h4><p>Try widening the price range or clearing a category.</p>' +
          '<button class="btn btn--outline" data-clear-all>Clear all filters</button></div>';

      $('[data-count-showing]').innerHTML = total
        ? 'Showing <b>' + ((state.page - 1) * state.per + 1) + '–' + Math.min(total, state.page * state.per) + '</b> of <b>' + total + '</b> products'
        : 'No products found';

      /* active filter chips */
      const chips = [];
      state.cats.forEach(function (c) {
        const o = SITE.cat(c);
        chips.push(['cat:' + c, o ? o.name : c]);
      });
      if (state.q) chips.push(['q', '“' + state.q + '”']);
      if (state.tag) chips.push(['tag', state.tag === 'new' ? 'New arrivals' : 'Bestsellers']);
      if (state.rating) chips.push(['rating', state.rating + '★ & above']);
      if (state.max < priceCeiling || state.min > 0) chips.push(['price', money(state.min) + ' – ' + money(state.max)]);
      if (state.stockFilter) chips.push(['stock', state.stockFilter === 'in' ? 'In stock' : 'Out of stock']);
      const af = $('[data-activefilters]');
      af.innerHTML = chips.length
        ? chips.map(function (c) {
            return '<span class="tagx">' + esc(c[1]) + '<button data-rm="' + c[0] + '" aria-label="Remove filter">' + ic('x') + '</button></span>';
          }).join('') + '<button class="fbox__reset" data-clear-all>Clear all</button>'
        : '';

      /* pager */
      const pager = $('[data-pager]');
      let ph = '';
      if (pages > 1) {
        ph += '<button data-go="' + (state.page - 1) + '"' + (state.page === 1 ? ' disabled' : '') + '>Prev</button>';
        for (let i = 1; i <= pages; i++) ph += '<button data-go="' + i + '" class="' + (i === state.page ? 'is-on' : '') + '">' + i + '</button>';
        ph += '<button data-go="' + (state.page + 1) + '"' + (state.page === pages ? ' disabled' : '') + '>Next</button>';
      }
      pager.innerHTML = ph;

      A.Wish.sync();

      /* reflect in the address bar so filters are shareable */
      const p = [];
      if (state.cats.length === 1) p.push('cat=' + state.cats[0]);
      if (state.q) p.push('q=' + encodeURIComponent(state.q));
      if (state.tag) p.push('tag=' + state.tag);
      history.replaceState(null, '', location.pathname + (p.length ? '?' + p.join('&') : ''));
    }

    /* filter events */
    const side = $('[data-filters]');
    if (side) {
      side.addEventListener('change', function (e) {
        const t = e.target;
        if (t.closest('[data-f-cats]')) {
          if (t.type !== 'checkbox') return;
          // Never leave a selected ancestor and its descendant simultaneously
          // checked: the broader parent would otherwise hide the narrower choice.
          if (t.checked) {
            $$('[data-f-cats] input[type="checkbox"]').forEach(function (input) {
              if (input === t) return;
              // Mobile category selection replaces the previous category.
              // Desktop retains its original multi-category behavior.
              if (mobileCatalog.matches || categoryIsAncestor(input.value, t.value) || categoryIsAncestor(t.value, input.value))
                input.checked = false;
            });
          }
          state.cats = $$('[data-f-cats] input[type="checkbox"]:checked').map(function (i) { return i.value; });
          state.page = 1;
          if (mobileCatalog.matches) {
            setMobileFilter(false);
            apply();
            const heading = $('[data-mobile-cat-title]');
            if (heading) heading.scrollIntoView({block: 'center', behavior: 'instant'});
          } else apply();
          return;
        }
        if (t.hasAttribute('data-f-rating')) { state.rating = +t.value; state.page = 1; apply(); return; }
        if (t.hasAttribute('data-f-stock')) { state.stockFilter = t.checked ? t.value : ''; state.page = 1; apply(); return; }
        if (t.hasAttribute('data-f-min') || t.hasAttribute('data-f-max')) {
          state.min = Math.max(0, parseInt(minEl.value || '0', 10));
          state.max = Math.max(state.min, parseInt(maxEl.value || String(priceCeiling), 10));
          if (slider) slider.value = state.max;
          state.page = 1; apply(); return;
        }
      });
      if (slider) slider.addEventListener('input', function () {
        state.max = +slider.value;
        if (maxEl) maxEl.value = state.max;
        state.page = 1; apply();
      });
      side.addEventListener('submit', function (e) {
        if (e.target.hasAttribute('data-f-form')) {
          e.preventDefault();
          state.q = $('[data-f-q]').value.trim(); state.page = 1; apply();
        }
      });
    }

    const sortEl = $('[data-sort]');
    if (sortEl) sortEl.addEventListener('change', function () { state.sort = sortEl.value; state.page = 1; apply(); });
    const perEl = $('[data-per]');
    if (perEl) perEl.addEventListener('change', function () { state.per = +perEl.value; state.page = 1; apply(); });

    document.addEventListener('click', function (e) {
      const go = e.target.closest('[data-go]');
      if (go) { state.page = +go.getAttribute('data-go'); apply(); window.scrollTo({ top: 220, behavior: 'smooth' }); return; }
      const rm = e.target.closest('[data-rm]');
      if (rm) {
        const k = rm.getAttribute('data-rm');
        if (k.indexOf('cat:') === 0) {
          state.cats = state.cats.filter(function (c) { return c !== k.slice(4); });
          $$('[data-f-cats] input').forEach(function (i) { i.checked = state.cats.indexOf(i.value) > -1; });
        } else if (k === 'q') { state.q = ''; if ($('[data-f-q]')) $('[data-f-q]').value = ''; }
        else if (k === 'tag') state.tag = '';
        else if (k === 'rating') { state.rating = 0; $$('[data-f-rating]').forEach(function (i) { i.checked = false; }); }
        else if (k === 'price') { state.min = 0; state.max = priceCeiling; if (minEl) minEl.value = ''; if (maxEl) maxEl.value = priceCeiling; if (slider) slider.value = priceCeiling; }
        else if (k === 'stock') { state.stockFilter = ''; $$('[data-f-stock]').forEach(function (i) { i.checked = false; }); }
        state.page = 1; apply(); return;
      }
      if (e.target.closest('[data-clear-all]')) {
        state.cats = []; state.q = ''; state.tag = ''; state.rating = 0; state.min = 0; state.max = priceCeiling; state.stockFilter = ''; state.page = 1;
        $$('[data-f-cats] input, [data-f-rating], [data-f-stock]').forEach(function (i) { i.checked = false; });
        if (minEl) minEl.value = ''; if (maxEl) maxEl.value = priceCeiling; if (slider) slider.value = priceCeiling;
        if ($('[data-f-q]')) $('[data-f-q]').value = '';
        apply();
      }
    });

    /* pre-title when arriving from a category link */
    const setTx = function (sel, txt) { const el = $(sel); if (el) el.textContent = txt; };
    if (state.cats.length === 1) {
      const c = SITE.cat(state.cats[0]);
      if (c) {
        setTx('[data-page-title]', c.name);
        setTx('[data-page-ta]', c.ta);
        setTx('[data-page-desc]', c.blurb);
        setTx('[data-crumb-current]', c.name);
      }
    } else if (state.q) {
      setTx('[data-page-title]', 'Search: ' + state.q);
      setTx('[data-crumb-current]', 'Search results');
    } else if (state.tag) {
      const t = state.tag === 'new' ? 'New Arrivals' : 'Bestsellers';
      setTx('[data-page-title]', t);
      setTx('[data-crumb-current]', t);
    }

    apply();
  }

  /* ========================================================== product ==== */
  function product() {
    const p = SITE.byslug(qs('p')) || SITE.byslug('groundnut-oil');
    document.title = p.name + ' — ' + SITE.shop.name;
    A.Recent.push(p.slug);

    // Admin stores translated product content in products.admin_details.
    // Keep English copy as a fallback when Tamil copy has not been entered.
    const tamilData = function () {
      const meta = p.admin_details || p.adminDetails || p.details || {};
      const text = p.desc_ta || p.description_tamil || p.descTa || meta.desc_ta || meta.description_tamil || '';
      const lines = p.highlights_ta || p.highlights_tamil || p.highlightsTa || meta.highlights_ta || meta.highlights_tamil || [];
      return {
        desc: typeof text === 'string' ? text.trim() : '',
        highlights: Array.isArray(lines) ? lines.filter(function (s) {
          return typeof s === 'string' && !!s.trim();
        }) : []
      };
    };

    const isTamil = function () {
      return document.documentElement.classList.contains('lang-ta');
    };

    // Change just product copy, rather than rebuilding the whole product
    // page, so selected size, gallery thumbnail, quantity and tabs stay put.
    const updateLocalizedCopy = function () {
      const ta = isTamil();
      const translated = tamilData();
      const desc = (ta && translated.desc) ? translated.desc : (p.desc || '');
      const highlights = (ta && translated.highlights.length)
        ? translated.highlights : (Array.isArray(p.highlights) ? p.highlights : []);

      const summary = host.querySelector('.pdp__desc');
      if (summary) summary.textContent = desc;
      const ticks = host.querySelector('.pdp__ticks');
      if (ticks) ticks.innerHTML = highlights.map(function (line) {
        return '<span class="tick">' + ic('check') + esc(line) + '</span>';
      }).join('');

      const panel = host.querySelector('.tabs__panel[data-panel="d"] .prose');
      if (panel) {
        const first = panel.querySelector('p');
        if (first) first.textContent = desc;
        const heading = panel.querySelector('h4');
        if (heading) heading.textContent = ta ? 'முக்கிய சிறப்பம்சங்கள்' : 'What makes it different';
        const list = panel.querySelector('ul');
        if (list) list.innerHTML = highlights.map(function (line) {
          return '<li>' + esc(line) + '</li>';
        }).join('');
      }
      const tab = host.querySelector('.tabs__bar [data-tab="d"]');
      if (tab) tab.textContent = ta ? 'விளக்கம்' : 'Description';
    };

    let size = p.sizes[0][0];
    /* priceOf and mrpOf: use s[2] for per-size MRP if stored, else fall back to product-level ratio */
    const priceOf = function (s) { return p.sizes.filter(function (z) { return z[0] === s; })[0][1]; };
    const mrpOf   = function (s) {
      var row = p.sizes.filter(function (z) { return z[0] === s; })[0];
      if (row && row[2] && row[2] > row[1]) return row[2];
      /* fallback: scale product-level MRP proportionally */
      return Math.round(row[1] * p.mrp / p.price);
    };

    const host = $('[data-pdp]');
    const reviews = SITE.reviewPool.slice(0, 4);
    /* Star split derived from this product's own rating, so the bars and the
       headline average always agree. Low bands shrink as the rating climbs;
       the 5★/4★ pair then absorbs the remainder to hit the exact mean. */
    const dist = (function (r) {
      const cl = function (v, lo, hi) { return Math.min(hi, Math.max(lo, Math.round(v))); };
      const p3 = cl((5 - r) * 12, 2, 14), p2 = cl((5 - r) * 5, 1, 7), p1 = cl((5 - r) * 3, 1, 5);
      const rest = 100 - p3 - p2 - p1;
      const p5 = A.clamp(Math.round(r * 100) - (3 * p3 + 2 * p2 + p1) - 4 * rest, 0, rest);
      return [p5, rest - p5, p3, p2, p1];
    })(p.rating);

    /* Display ONLY the images actually saved for this product.
       No fabricated category/farm thumbnails for missing image slots. */
    const galleryForSize = function (currentSize) {
      const bySize = p.variant_images && typeof p.variant_images === 'object' ? p.variant_images : {};
      const specific = Array.isArray(bySize[currentSize]) ? bySize[currentSize] : [];
      const hasSpecificGalleries = Object.keys(bySize).some(function (key) {
        return Array.isArray(bySize[key]) && bySize[key].length > 0;
      });
      // Once galleries are assigned, never show a 500 ml photo as the 5 L pack.
      const saved = specific.length ? specific : hasSpecificGalleries ? [] :
        (Array.isArray(p.images) && p.images.length ? p.images : (p.img ? [p.img] : []));
      const unique = [];
      saved.forEach(function (src) {
        if (typeof src !== 'string') return;
        src = src.trim();
        if (src && unique.indexOf(src) < 0) unique.push(src);
      });
      return unique;
    };

    // PDP gallery only. Use the same per-device settings as Admin image alignment.
    let galleryTimer = null, galleryIndex = 0, galleryPaused = false;
    let galleryZoom = 1, galleryOriginX = 50, galleryOriginY = 50;
    const GALLERY_INTERVAL_MS = 1000;
    const GALLERY_ZOOM_MIN = 1;
    const GALLERY_ZOOM_MAX = 3;
    const GALLERY_ZOOM_STEP = 0.25;
    const galleryMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function stopGallery() {
      if (galleryTimer !== null) clearInterval(galleryTimer);
      galleryTimer = null;
      syncGalleryControls();
    }
    function resetGalleryZoom() {
      galleryZoom = 1; galleryOriginX = 50; galleryOriginY = 50;
      applyGalleryViewport();
    }
    function applyGalleryViewport() {
      const stage = host.querySelector('.so-pdp-gallery .gallery__main');
      if (!stage) return;
      stage.style.setProperty('--so-gallery-zoom', String(galleryZoom));
      stage.style.setProperty('--so-gallery-origin-x', galleryOriginX + '%');
      stage.style.setProperty('--so-gallery-origin-y', galleryOriginY + '%');
      stage.style.setProperty('--so-gallery-cursor', galleryZoom > 1 ? 'move' : 'default');
      syncGalleryControls();
    }
    function syncGalleryControls() {
      const play = host.querySelector('[data-gallery-play]');
      if (play) {
        const running = galleryTimer !== null;
        play.classList.toggle('is-running', running);
        play.setAttribute('aria-label', running ? 'Pause automatic slideshow' : 'Play automatic slideshow');
        play.innerHTML = running ? '<span class="so-pdp-gallery__play-icon so-pdp-gallery__play-icon--pause" aria-hidden="true"><i></i><i></i></span>' : '<span class="so-pdp-gallery__play-icon so-pdp-gallery__play-icon--play" aria-hidden="true"></span>';
      }
      const zoomOut = host.querySelector('[data-gallery-zoom="out"]');
      const zoomIn = host.querySelector('[data-gallery-zoom="in"]');
      if (zoomOut) zoomOut.disabled = galleryZoom <= GALLERY_ZOOM_MIN + 0.001;
      if (zoomIn) zoomIn.disabled = galleryZoom >= GALLERY_ZOOM_MAX - 0.001;
    }
    function selectGalleryPhoto(index) {
      const thumbs = Array.from(host.querySelectorAll('[data-thumb]'));
      if (!thumbs.length) return;
      galleryIndex = (index % thumbs.length + thumbs.length) % thumbs.length;
      const th = thumbs[galleryIndex], image = host.querySelector('.so-pdp-gallery .gallery__main > img');
      if (!image) return;
      image.setAttribute('style', SITE.productPhotoStyle(p, size, galleryIndex));
      image.src = th.getAttribute('data-thumb');
      image.alt = p.name + ' — photo ' + (galleryIndex + 1);
      thumbs.forEach(function (button, i) {
        button.classList.toggle('is-on', i === galleryIndex);
        button.setAttribute('aria-pressed', String(i === galleryIndex));
      });
      const rail = th.parentElement, left = th.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft;
      if (left < rail.scrollLeft) rail.scrollLeft = left;
      else if (left + th.offsetWidth > rail.scrollLeft + rail.clientWidth) rail.scrollLeft = left + th.offsetWidth - rail.clientWidth;
      resetGalleryZoom();
    }
    function startGallery() {
      stopGallery();
      if (host.querySelectorAll('[data-thumb]').length < 2) return;
      galleryPaused = false;
      syncGalleryControls();
      galleryTimer = setInterval(function () {
        if (!host.isConnected) { stopGallery(); return; }
        if (!document.hidden) selectGalleryPhoto(galleryIndex + 1);
      }, GALLERY_INTERVAL_MS);
      syncGalleryControls();
    }
    function pauseGallery() { galleryPaused = true; stopGallery(); }
    function updateGalleryFocusFromPointer(clientX, clientY) {
      const stage = host.querySelector('.so-pdp-gallery .gallery__main');
      if (!stage || galleryZoom <= 1) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
      const py = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
      galleryOriginX = px; galleryOriginY = py;
      applyGalleryViewport();
    }
    function zoomGallery(direction) {
      const next = direction === 'in' ? galleryZoom + GALLERY_ZOOM_STEP : galleryZoom - GALLERY_ZOOM_STEP;
      galleryZoom = Math.min(GALLERY_ZOOM_MAX, Math.max(GALLERY_ZOOM_MIN, Math.round(next * 100) / 100));
      if (galleryZoom <= 1) { galleryOriginX = 50; galleryOriginY = 50; }
      applyGalleryViewport();
    }
    window.addEventListener('pagehide', stopGallery);
    window.addEventListener('pageshow', function (event) { if (event.persisted && !galleryPaused && !galleryMotion.matches) startGallery(); });
    if (galleryMotion.addEventListener) galleryMotion.addEventListener('change', function (event) { if (event.matches) pauseGallery(); });
    const draw = function () {
      stopGallery(); galleryIndex = 0; galleryZoom = 1; galleryOriginX = 50; galleryOriginY = 50;
      const gallerySrcs = galleryForSize(size);
      const hasMappedImages = p.variant_images && Object.keys(p.variant_images).some(function (key) {
        return Array.isArray(p.variant_images[key]) && p.variant_images[key].length;
      });
      const mainImage = gallerySrcs[0] || (!hasMappedImages && p.img) || 'assets/img/categories/' + p.cat + '.svg';
      const price = priceOf(size), mrp = mrpOf(size);
      const offPct = mrp > price ? Math.round((mrp - price) / mrp * 100) : 0;
      const arrowIconPrev = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const arrowIconNext = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const zoomInIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.75" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M15.2 15.2L20 20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M10 7.2v5.6M7.2 10h5.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';
      const zoomOutIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.75" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M15.2 15.2L20 20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M7.2 10h5.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';
      const stageTools = '<div class="so-pdp-gallery__tools">' +
        '<div class="so-pdp-gallery__zoom">' +
          '<button type="button" class="so-pdp-gallery__zoom-btn" data-gallery-zoom="in" aria-label="Zoom in">' + zoomInIcon + '</button>' +
          '<button type="button" class="so-pdp-gallery__zoom-btn" data-gallery-zoom="out" aria-label="Zoom out">' + zoomOutIcon + '</button>' +
        '</div>' +
        (gallerySrcs.length > 1 ? '<button type="button" class="so-pdp-gallery__play" data-gallery-play aria-label="Play automatic slideshow"><span class="so-pdp-gallery__play-icon so-pdp-gallery__play-icon--play" aria-hidden="true"></span></button>' : '') +
      '</div>';
      host.innerHTML =
        '<div class="pdp">' +
        '<div class="so-pdp-gallery"><div class="so-pdp-gallery__stage"><div class="gallery__main"><img src="' + esc(mainImage) + '" alt="' + esc(p.name) + '" style="' + SITE.productPhotoStyle(p, size, 0) + '"></div>' +
        (gallerySrcs.length > 1 ? '<button type="button" class="so-pdp-gallery__arrow so-pdp-gallery__arrow--prev" data-gallery-step="-1" aria-label="Previous product photo">' + arrowIconPrev + '</button><button type="button" class="so-pdp-gallery__arrow so-pdp-gallery__arrow--next" data-gallery-step="1" aria-label="Next product photo">' + arrowIconNext + '</button>' : '') + stageTools + '</div>' +
        (gallerySrcs.length ? '<div class="gallery__thumbs" aria-label="Product photos">' +
        gallerySrcs.map(function (src, i) {
          return '<button type="button" class="' + (i === 0 ? 'is-on' : '') + '" data-thumb="' + esc(src) + '" data-thumb-index="' + i + '" aria-pressed="' + (i === 0) + '" aria-label="Photo ' + (i + 1) + ' for ' + esc(size) + '"><img src="' + esc(src) + '" alt="' + esc(size + ' image ' + (i + 1)) + '" style="' + SITE.productPhotoBackgroundStyle(p, size, i) + '"></button>';
        }).join('') + '</div>' : '') + '</div>' +

        '<div><span class="pcard__cat">' + esc(p.catName) + ' · <span class="ta">' + esc(p.catTa) + '</span></span>' +
        '<h1 class="pdp__title">' + esc(p.name) + '</h1>' +
        '<div class="pdp__ta ta">' + esc(p.ta) + '</div>' +
        '<div class="pdp__meta">' + stars(p.rating, 'stars--lg') +
        '<span><b>' + p.rating.toFixed(1) + '</b> · ' + p.reviews + ' reviews</span>' +
        '<span>SKU: ' + p.sku + '</span>' +
        '<span class="badge ' + (p.stock ? 'badge--ok' : 'badge--no') + '">' + (p.stock ? 'In stock' : 'Out of stock') + '</span></div>' +
        '<div class="pdp__price"><b>' + money(price) + '</b>' + (mrp > price ? '<s>' + money(mrp) + '</s>' : '') +
        (offPct > 0 ? '<span class="chip chip--red">' + offPct + '% OFF</span>' : '') +
        '<span class="small muted">incl. all taxes</span></div>' +
        '<p class="pdp__desc">' + esc(p.desc) + '</p>' +

        '<div><b class="small">Choose a pack size</b><div class="pdp__opts">' +
        p.sizes.map(function (s) {
          return '<button class="optbtn' + (s[0] === size ? ' is-on' : '') + '" data-size="' + esc(s[0]) + '">' +
            esc(s[0]) + '<small>' + money(s[1]) + '</small></button>';
        }).join('') + '</div></div>' +

        '<div class="pdp__buy"><span class="qty qty--lg">' +
        '<button data-minus aria-label="Decrease">−</button><input data-qty value="1" readonly aria-label="Quantity">' +
        '<button data-plus aria-label="Increase">+</button></span>' +
        (p.stock
          ? '<button class="btn btn--primary btn--lg" data-buy>' + ic('cart') + ' Add to Cart</button>' +
            '<button class="btn btn--gold btn--lg" data-buynow>Buy Now</button>'
          : '<button class="btn btn--ghost btn--lg" disabled>' + ic('bell') + ' Notify Me</button>') +
        '<button class="btn btn--ghost btn--lg" data-wish="' + p.slug + '" aria-label="Save to wishlist">' + ic('heart') + '</button></div>' +
        (p.stock ? '' : '<div class="notice notice--gold mt-14">' + ic('alert') +
          '<span>This batch has sold out. We press and pack to order, so it usually comes back within a week — call ' +
          '<a class="linkish" data-store-field="phone" data-store-link="phone" href="tel:' + esc(SITE.shop.phoneHref) + '">' + esc(SITE.shop.phone) + '</a> and we will keep one aside for you.</span></div>') +

        '<div class="pdp__ticks">' + (p.highlights || []).map(function (h) {
          return '<span class="tick">' + ic('check') + esc(h) + '</span>';
        }).join('') + '</div>' +
        (p.use ? '<div class="notice mt-14">' + ic('info') + '<span><b>How to use:</b> ' + esc(p.use) + '</span></div>' : '') +
        '</div>' +

        '<aside class="buybox"><h5>Delivery &amp; Assurance</h5>' +
        '<div class="buybox__row">' + ic('truck') + '<span><b>Free delivery above ₹999</b>Erode next day · Tamil Nadu 2–3 days · India 4–7 days</span></div>' +
        '<div class="buybox__row">' + ic('shield') + '<span><b>FSSAI Lic. ' + SITE.shop.fssai + '</b>Made and packed in our own unit</span></div>' +
        '<div class="buybox__row">' + ic('refresh') + '<span><b>48-hour replacement</b>Damaged or leaked in transit — we replace it</span></div>' +
        '<div class="buybox__row">' + ic('lock') + '<span><b>Secure payments</b>UPI, cards, net banking &amp; COD</span></div>' +
        '<div class="buybox__row">' + ic('headset') + '<span><b>Talk to us</b><a class="linkish" data-store-field="phone" data-store-link="phone" href="tel:' + esc(SITE.shop.phoneHref) + '">' + esc(SITE.shop.phone) + '</a></span></div>' +
        '<div class="divider" style="margin:14px 0"></div>' +
        '<h5>Bulk / Wholesale</h5><p class="small muted">Slab pricing from 25 kg per SKU.</p>' +
        '<a class="btn btn--outline btn--sm btn--block mt-8" href="bulk-enquiry.html">Request a rate card</a></aside>' +
        '</div>' +

        '<div class="tabs"><div class="tabs__bar">' +
        '<button data-tab="d" class="is-on">Description</button>' +
        '<button data-tab="s">Specifications</button>' +
        '<button data-tab="r">Reviews (' + p.reviews + ')</button>' +
        '<button data-tab="f">Shipping &amp; Returns</button></div>' +

        '<div class="tabs__panel is-on" data-panel="d"><div class="prose">' +
        '<p>' + esc(p.desc) + '</p>' +
        '<h4>What makes it different</h4><ul>' + (p.highlights || []).map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
        (p.use ? '<h4>Suggested use</h4><p>' + esc(p.use) + '</p>' : '') +
        '<h4>Honest limitations</h4><p>Because nothing is refined, stabilised or preservative-treated, expect natural sediment, seasonal variation in colour and aroma, and a shorter shelf life than a supermarket equivalent. Store it as printed on the pack and use it within the stated window.</p>' +
        '</div></div>' +

        '<div class="tabs__panel" data-panel="s"><table class="spectable"><tbody>' +
        '<tr><th>Product name</th><td>' + esc(p.name) + ' <span class="ta">(' + esc(p.ta) + ')</span></td></tr>' +
        '<tr><th>Category</th><td>' + esc(p.catName) + '</td></tr>' +
        '<tr><th>Available packs</th><td>' + p.sizes.map(function (s) { return esc(s[0]) + ' — ' + money(s[1]); }).join('<br>') + '</td></tr>' +
        Object.keys(p.specs).map(function (k) {
          return '<tr><th>' + esc(k) + '</th><td>' + esc(p.specs[k]) + '</td></tr>';
        }).join('') +
        '<tr><th>FSSAI licence</th><td>' + SITE.shop.fssai + '</td></tr>' +
        '<tr><th>Marketed by</th><td><span data-store-field="name">' + esc(SITE.shop.name) + '</span>, <span data-store-field="address">' + esc(SITE.shop.address || [SITE.shop.addr1,SITE.shop.addr2].join(', ')) + '</span></td></tr>' +
        '</tbody></table></div>' +

        '<div class="tabs__panel" data-panel="r">' +
        '<div class="ratesum"><div class="ratesum__big"><b>' + p.rating.toFixed(1) + '</b>' + stars(p.rating, 'stars--lg') +
        '<span>' + p.reviews + ' verified reviews</span></div><div>' +
        dist.map(function (v, i) {
          return '<div class="ratebar"><span>' + (5 - i) + '★</span><span class="ratebar__track"><i class="ratebar__fill" style="width:' + v + '%"></i></span><span>' + v + '%</span></div>';
        }).join('') + '</div></div>' +
        reviews.map(function (r) {
          return '<div class="review"><div class="review__who">' +
            '<b>' + esc(r.name) + '</b><span>' + esc(r.city) + '</span>' +
            '<span class="badge badge--ok mt-8">' + ic('checkCircle') + ' Verified buyer</span></div>' +
            '<div class="review__body">' + stars(r.stars) + '<h5>' + esc(r.title) + '</h5><p>' + esc(r.text) + '</p></div></div>';
        }).join('') +
        '<div class="notice mt-20">' + ic('info') + '<span>Reviews shown here are a representative sample of feedback received across our catalogue.</span></div></div>' +

        '<div class="tabs__panel" data-panel="f"><div class="prose">' +
        '<h4>Delivery</h4><ul><li>Erode city — same or next day</li><li>Tamil Nadu — 2 to 3 working days</li>' +
        '<li>South India — 3 to 4 working days</li><li>Rest of India — 4 to 7 working days</li></ul>' +
        '<p>Free delivery on prepaid orders above ₹999. Below that, ₹60 within Tamil Nadu and ₹90 elsewhere. Cash on delivery adds ₹40.</p>' +
        '<h4>Returns</h4><p>Damaged, leaking or expired on arrival? Send a photo within 48 hours and we replace it or refund in full — no need to ship anything back. Opened food packs cannot be returned for taste preference.</p>' +
        '</div></div></div>';

      $$('[data-crumb-cat]').forEach(function (el) { el.textContent = p.catName; el.href = 'products.html?cat=' + p.cat; });
      $$('[data-crumb-current]').forEach(function (el) { el.textContent = p.name; });
      A.Wish.sync();
      updateLocalizedCopy();
      applyGalleryViewport();
      if (!galleryPaused && !galleryMotion.matches) startGallery();
      else syncGalleryControls();
    };
    draw();

    // app.js switches the <html> language class when the top-bar button is
    // clicked. Watch that class so the product copy updates without reload.
    let lastTamil = isTamil();
    const languageWatcher = new MutationObserver(function () {
      const current = isTamil();
      if (current === lastTamil) return;
      lastTamil = current;
      updateLocalizedCopy();
    });
    languageWatcher.observe(document.documentElement, {
      attributes: true, attributeFilter: ['class']
    });

    // Even if data.js only keeps the English fields, get the public Tamil
    // fields directly from Supabase (read-only; never changes RLS/settings).
    (async function loadSavedTamilCopy() {
      const existing = tamilData();
      if (existing.desc && existing.highlights.length) return;
      try {
        if (typeof window.__soEnsureSupabase === 'function') {
          await window.__soEnsureSupabase();
        }
        let translated = null;
        if (window.SupabaseAdapter && typeof window.SupabaseAdapter.loadProductTamil === 'function') {
          translated = await window.SupabaseAdapter.loadProductTamil(p.slug);
        }
        if (!translated) {
          const client = window.SupabaseClient;
          if (client && typeof client.from === 'function') {
            const result = await client.from('products')
              .select('admin_details').eq('slug', p.slug).maybeSingle();
            if (!result.error && result.data) translated = result.data.admin_details;
          }
        }
        if (!translated || typeof translated !== 'object') return;
        if (!existing.desc && typeof translated.desc_ta === 'string') {
          p.desc_ta = translated.desc_ta;
        }
        if (!existing.highlights.length && Array.isArray(translated.highlights_ta)) {
          p.highlights_ta = translated.highlights_ta;
        }
        updateLocalizedCopy();
      } catch (error) {
        console.warn('[Product language] Tamil copy unavailable; English fallback remains.', error);
      }
    })();

    host.addEventListener('click', function (e) {
      const s = e.target.closest('[data-size]');
      if (s) { size = s.getAttribute('data-size'); draw(); return; }
      const play = e.target.closest('[data-gallery-play]');
      if (play) { if (galleryTimer !== null) pauseGallery(); else startGallery(); return; }
      const zoom = e.target.closest('[data-gallery-zoom]');
      if (zoom) { pauseGallery(); zoomGallery(zoom.getAttribute('data-gallery-zoom')); return; }
      const step = e.target.closest('[data-gallery-step]');
      if (step) { pauseGallery(); selectGalleryPhoto(galleryIndex + Number(step.getAttribute('data-gallery-step'))); return; }
      const th = e.target.closest('[data-thumb]');
      if (th) { pauseGallery(); selectGalleryPhoto(Number(th.getAttribute('data-thumb-index'))); return; }
      if (e.target.closest('.so-pdp-gallery .gallery__main')) { pauseGallery(); return; }
      const q = $('[data-qty]');
      if (e.target.closest('[data-minus]')) { q.value = Math.max(1, +q.value - 1); return; }
      if (e.target.closest('[data-plus]')) { q.value = Math.min(99, +q.value + 1); return; }
      if (e.target.closest('[data-buy]')) { A.Cart.add(p.slug, size, +q.value); A.Drawer.open(); return; }
      if (e.target.closest('[data-buynow]')) { A.Cart.add(p.slug, size, +q.value); location.href = 'checkout.html'; }
    });

    host.addEventListener('mousemove', function (e) {
      if (!e.target.closest('.so-pdp-gallery .gallery__main')) return;
      updateGalleryFocusFromPointer(e.clientX, e.clientY);
    });
    let galleryTouch = null;
    host.addEventListener('touchstart', function (e) {
      if (!(e.target.closest('.so-pdp-gallery .gallery__main')) || e.touches.length !== 1) { galleryTouch = null; return; }
      galleryTouch = {x:e.touches[0].clientX,y:e.touches[0].clientY,moved:false};
      updateGalleryFocusFromPointer(e.touches[0].clientX, e.touches[0].clientY);
    }, {passive:true});
    host.addEventListener('touchmove', function (e) {
      if (!galleryTouch || !e.touches.length) return;
      galleryTouch.moved = true;
      updateGalleryFocusFromPointer(e.touches[0].clientX, e.touches[0].clientY);
    }, {passive:true});
    host.addEventListener('touchend', function (e) {
      if (!galleryTouch || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX-galleryTouch.x, dy = e.changedTouches[0].clientY-galleryTouch.y;
      const moved = galleryTouch.moved;
      galleryTouch = null;
      if (galleryZoom > 1 && moved) { pauseGallery(); return; }
      if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.4) { pauseGallery(); selectGalleryPhoto(galleryIndex + (dx<0 ? 1 : -1)); }
    }, {passive:true});
    host.addEventListener('touchcancel', function () { galleryTouch = null; }, {passive:true});

    /* related rails */
    const rel = $('[data-related]');
    if (rel) {
      const list = SITE.incat(p.cat).filter(function (x) { return x.slug !== p.slug; })
        .concat(SITE.products.filter(function (x) { return x.cat !== p.cat && x.bestseller; }))
        .slice(0, 4);
      rel.innerHTML = list.map(function (x) { return card(x, { showCat: true }); }).join('');
    }
    const rec = $('[data-recentrail]');
    if (rec) {
      const list = A.Recent.all().filter(function (x) { return x.slug !== p.slug; }).slice(0, 4);
      if (!list.length) rec.closest('section').classList.add('is-hidden');
      else rec.innerHTML = list.map(function (x) { return card(x, { showCat: true }); }).join('');
    }
    A.Wish.sync();
  }

  /* ============================================================= cart ==== */
