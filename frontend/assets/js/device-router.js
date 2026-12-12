/* Canonical storefront entries: select the existing 700/701px view. */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || !window.matchMedia) return;
  var page = document.currentScript.dataset.pageFile;
  if (!/^[a-z-]+\.html$/.test(page)) return;
  var mode = matchMedia('(max-width:700px)').matches ? 'mobile' : 'desktop';
  var target = new URL(mode + '-view/' + page, location.href);
  target.search = location.search; target.hash = location.hash;
  location.replace(target.href);
})();
