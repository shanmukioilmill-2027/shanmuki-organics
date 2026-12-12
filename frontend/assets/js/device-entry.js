/* Keep canonical storefront URLs and root-relative legacy navigation intact. */
(function () {
  'use strict';
  var script = document.currentScript, mode = script.dataset.view, page = script.dataset.pageFile;
  if (!/^(mobile|desktop)$/.test(mode) || !/^[a-z-]+\.html$/.test(page)) return;
  var current = new URL(location.href), segment = '/' + mode + '-view';
  var at = current.pathname.lastIndexOf(segment);
  if (at < 0) return;
  var root = new URL(current.href); root.pathname = current.pathname.slice(0, at + 1); root.search = ''; root.hash = '';
  document.getElementById('so-view-base').href = root.href;
  window.SO_DEVICE_VIEW = mode;
  document.documentElement.dataset.soDeviceView = mode;
  if (/^https?:$/.test(current.protocol)) {
    var expected = matchMedia('(max-width:700px)').matches ? 'mobile' : 'desktop';
    if (expected !== mode) {
      var other = new URL(expected + '-view/' + page, root); other.search = current.search; other.hash = current.hash;
      location.replace(other.href); return;
    }
    var canonical = new URL(page, root); canonical.search = current.search; canonical.hash = current.hash;
    try { history.replaceState(history.state, '', canonical.href); } catch (_) {}
  }
})();
