/* V112 — desktop homepage photos only. No catalog writes or mobile changes. */
(function () {
  'use strict';
  const desktop = matchMedia('(min-width:701px)');
  const selector = 'body[data-page="home"] :is([data-rail="featured"],[data-rail="bestseller"]) img[data-so-card-image]';
  const states = new WeakMap();
  function reveal(img) {
    img.hidden = false;
    img.closest('.so-market-card__photo-link')?.classList.remove('is-broken');
  }
  function recover(img, state) {
    if (!desktop.matches || !img.isConnected) return;
    const next = state.sources.find(src => !state.tried.has(src));
    if (!next) {
      img.hidden = true;
      img.closest('.so-market-card__photo-link')?.classList.add('is-broken');
      return;
    }
    state.tried.add(next);
    reveal(img);
    const index = state.sources.indexOf(next);
    if (state.product && typeof window.SITE?.productPhotoStyle === 'function' && index >= 0) {
      img.style.cssText = window.SITE.productPhotoStyle(state.product, state.product.unit, index);
    }
    img.src = next;
  }
  function prepare(img) {
    if (states.has(img)) return;
    const slug = img.closest('.so-market-card')?.dataset.slug;
    const product = window.SITE?.byslug?.(slug);
    const variant = product?.variant_images || {};
    const hasVariants = Object.values(variant).some(list => Array.isArray(list) && list.length);
    const photos = hasVariants ? variant[product.unit] : product?.images;
    const original = img.getAttribute('src');
    const sources = (Array.isArray(photos) ? photos : []).filter(src => typeof src === 'string' && src.trim()).map(src => src.trim());
    const state = {sources, product, tried: new Set([original])};
    states.set(img, state);
    img.addEventListener('load', () => { if (desktop.matches && img.naturalWidth > 0) reveal(img); });
    img.addEventListener('error', () => recover(img, state));
    // Native lazy loading can defer absolutely positioned, clipped images.
    // Fetch primary photos as soon as the live product card is rendered.
    img.loading = 'eager';
    img.decoding = 'async';
    if (img.complete && img.naturalWidth > 0) reveal(img);
    else if (img.complete && img.naturalWidth === 0 && original) recover(img, state);
  }
  function sync() {
    if (desktop.matches) document.querySelectorAll(selector).forEach(prepare);
  }
  function start() {
    if (document.body?.dataset.page !== 'home') return;
    const rails = document.querySelectorAll('[data-rail="featured"],[data-rail="bestseller"]');
    const observer = new MutationObserver(sync);
    function update() {
      observer.disconnect();
      if (!desktop.matches) return;
      rails.forEach(rail => observer.observe(rail, {childList:true, subtree:true}));
      sync();
    }
    desktop.addEventListener('change', update);
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
