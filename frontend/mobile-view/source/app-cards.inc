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
