/* V94: shared banner geometry; no network, auth or storage access. */
(function (global) {
  'use strict';
  function ratio(kind, device) {
    if (kind === 'hero') return device === 'desktop' ? 100 / 37.71 : 100 / 84.615;
    if (kind === 'sidebar') return device === 'desktop' ? 6.25 : 360 / 140;
    return 2.65;
  }
  function clamp(n, low, high, fallback) {
    return Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : fallback;
  }
  function layout(iw, ih, kind, device, view) {
    if (!(iw > 0 && ih > 0)) return null;
    view = view || {};
    var a = ratio(kind, device), photo = iw / ih;
    var zoom = clamp(Number(view.zoom), kind === 'hero' && device === 'desktop' ? .1 : 1, 2, 1);
    var w = Math.max(1, photo / a) * zoom;
    var h = Math.max(1, a / photo) * zoom;
    // Position values apply only to their own axis. When covered, constrain
    // travel to actual available overhang, preventing blank edges at >=100%.
    var x = clamp(Number(view.x), -50, 50, 0);
    var y = clamp(Number(view.y), -50, 50, 0);
    return { width: w * 100, height: h * 100,
      left: (1 - w) * 50 + x * Math.abs(w - 1),
      top: (1 - h) * 50 - y * Math.abs(h - 1),
      travelX: Math.abs(w - 1), travelY: Math.abs(h - 1) };
  }
  function write(img, prefix, g) {
    if (!g) return;
    ['width','height','left','top'].forEach(function (key) {
      img.style.setProperty('--v94-' + prefix + '-' + key, g[key] + '%');
    });
  }
  function bind(img, kind, desktop, mobile) {
    if (!img) return;
    function refresh() {
      if (!img.naturalWidth || !img.naturalHeight) return;
      write(img, 'desktop', layout(img.naturalWidth, img.naturalHeight, kind, 'desktop', desktop));
      write(img, 'mobile', layout(img.naturalWidth, img.naturalHeight, kind, 'mobile', mobile));
      img.classList.add('v94-banner-image');
    }
    img.addEventListener('load', refresh);
    if (img.complete) refresh();
  }
  global.ShBannerGeometry = { ratio: ratio, layout: layout, write: write, bind: bind };
})(typeof window !== 'undefined' ? window : globalThis);
