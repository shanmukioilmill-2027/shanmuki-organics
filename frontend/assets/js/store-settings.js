/* Shared, read-only storefront details. Changes are saved to Supabase only via
   the authenticated + allowlisted demo-payment-kit/admin-store-settings API.
   No admin credentials or secret keys are used on the storefront. */
(function () {
  'use strict';
  if (window.StorefrontSettings) return;
  var defaults = {
    storeName: 'Shanmuki Organics',
    storeEmail: 'shanmukioilmill@gmail.com',
    storePhone: '+91 866 775 8694',
    address: 'Dharapuram Road, Erode, Tamil Nadu - 638 004',
    currency: 'INR', taxRate: 5, freeShipMin: 999,
    enableCod: true, enableOnline: true
  };
  var current = Object.assign({}, defaults);
  var desktop = !!(window.matchMedia && window.matchMedia('(min-width:701px)').matches);
  var originalText = new WeakMap();
  var originalLink = new WeakMap();
  var previous = {
    name: ['Shanmuga Organics', 'Shanmuki Organics'],
    phone: ['+91 638 004 0001', '+91 638 004 0002', '+91 866 775 8694'],
    email: ['info@shanmugaorganics.com', 'hello@shanmugaorganics.in', 'shanmukioilmill@gmail.com'],
    addr1: ['Dharapuram Road, Erode'],
    addr2: ['Tamil Nadu - 638 004']
  };
  function firstPhone(phone) {
    var parts = String(phone || '').split(/[\/|,;&]+/).map(function (v) { return v.trim(); }).filter(Boolean);
    return parts[0] || String(phone || '').trim();
  }
  function phoneHref(phone) { return String(firstPhone(phone)).replace(/[^+0-9]/g, ''); }
  function addressParts(address) {
    var parts = String(address || '').split(',').map(function (v) { return v.trim(); }).filter(Boolean);
    return { first: parts.slice(0, 2).join(', '), second: parts.slice(2).join(', ') };
  }
  function normalize(remote) {
    if (!remote || typeof remote !== 'object') return null;
    var next = {};
    ['storeName', 'storeEmail', 'storePhone', 'address'].forEach(function (k) {
      if (typeof remote[k] === 'string' && remote[k].trim()) next[k] = remote[k].trim();
    });
    if (Number.isInteger(Number(remote.freeShipMin)) && Number(remote.freeShipMin) >= 0)
      next.freeShipMin = Number(remote.freeShipMin);
    if (Number.isFinite(Number(remote.taxRate)) && Number(remote.taxRate) >= 0)
      next.taxRate = Number(remote.taxRate);
    if (remote.currency === 'INR' || remote.currency === 'USD') next.currency = remote.currency;
    if (typeof remote.enableCod === 'boolean') next.enableCod = remote.enableCod;
    if (typeof remote.enableOnline === 'boolean') next.enableOnline = remote.enableOnline;
    return next;
  }
  function apply(cfg) {
    current = Object.assign({}, current, cfg);
    var sh = window.SITE && window.SITE.shop;
    if (sh) {
      var a = addressParts(current.address);
      sh.name = current.storeName;
      sh.addr1 = a.first;
      sh.addr2 = a.second;
      sh.address = current.address;
      sh.phone = current.storePhone;
      sh.phoneHref = phoneHref(current.storePhone);
      sh.email = current.storeEmail;
      sh.whatsapp = firstPhone(current.storePhone);
      if (desktop) sh.wholesaleEmail = current.storeEmail;
      sh.freeShipOver = current.freeShipMin;
      sh.taxRate = current.taxRate;
      sh.enableCod = current.enableCod;
      sh.enableOnline = current.enableOnline;
    }
  }
  function replaceKnown(value, olds, next) {
    var updated = String(value);
    olds.forEach(function (old) { updated = updated.split(old).join(next); });
    return updated;
  }
  function syncDocument() {
    apply(current);
    var root = document.body;
    if (!root) return;
    if (desktop) { syncDesktop(root); return; }
    var parts = addressParts(current.address);
    // Only replace legacy store contact strings, never arbitrary user data.
    var substitutions = [
      [previous.name, current.storeName],
      [previous.phone, current.storePhone],
      [previous.email, current.storeEmail],
      [previous.addr1, parts.first],
      [previous.addr2, parts.second]
    ];
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var p = node.parentElement;
        if (!p || p.closest('script,style,noscript,textarea,input,select,[contenteditable="true"]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var node;
    while ((node = walker.nextNode())) {
      var t = node.nodeValue;
      var next = t;
      substitutions.forEach(function (s) { next = replaceKnown(next, s[0], s[1]); });
      // Keep static shipping-policy labels consistent with the admin threshold.
      if (/free (?:shipping|delivery|above)|இலவச|order below|order ₹999 and above/i.test(next)) {
        next = next.replace(/₹999/g, '₹' + current.freeShipMin);
      }
      if (t !== next) node.nodeValue = next;
    }
    var legacyDigits = previous.phone.map(function (p) { return p.replace(/\D/g, ''); });
    Array.prototype.forEach.call(root.querySelectorAll('a[href]'), function (a) {
      var href = a.getAttribute('href') || '';
      if (/^tel:/i.test(href) && legacyDigits.indexOf(href.replace(/\D/g, '')) !== -1) a.setAttribute('href', 'tel:' + phoneHref(current.storePhone));
      if (/^mailto:(info@shanmugaorganics\.com|hello@shanmugaorganics\.in)$/i.test(href))
        a.setAttribute('href', 'mailto:' + current.storeEmail);
      if (/^https:\/\/wa\.me\/\d+$/.test(href) && legacyDigits.indexOf(href.replace(/\D/g, '')) !== -1)
        a.setAttribute('href', 'https://wa.me/' + phoneHref(current.storePhone).replace(/\D/g, ''));
      if (/^https:\/\/www\.google\.com\/maps\/search\//.test(href) && /Dharapuram/i.test(href))
        a.setAttribute('href', 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(current.address));
      if (a.hasAttribute('data-store-link')) {
        var link = a.getAttribute('data-store-link');
        if (link === 'email') a.setAttribute('href', 'mailto:' + current.storeEmail);
        if (link === 'phone') a.setAttribute('href', 'tel:' + phoneHref(current.storePhone));
      }
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-store-field]'), function (el) {
      var field = el.getAttribute('data-store-field');
      var values = { name: current.storeName, email: current.storeEmail, phone: current.storePhone,
        address: current.address, addr1: parts.first, addr2: parts.second,
        freeShipMin: current.freeShipMin };
      if (Object.prototype.hasOwnProperty.call(values, field)) el.textContent = values[field];
    });
    Array.prototype.forEach.call(document.querySelectorAll('meta[name="description"], img[alt], [aria-label]'), function (el) {
      var attr = el.tagName.toLowerCase() === 'meta' ? 'content' : el.hasAttribute('aria-label') ? 'aria-label' : 'alt';
      var original = el.getAttribute(attr) || '';
      var updated = original;
      substitutions.forEach(function (item) { updated = replaceKnown(updated, item[0], item[1]); });
      if (updated !== original) el.setAttribute(attr, updated);
    });
    document.title = replaceKnown(document.title, previous.name, current.storeName);
  }
  // V88: bind only public store contacts, not account/customer form fields.
  function syncDesktop(root) {
    var parts = addressParts(current.address);
    var values = { name:current.storeName, email:current.storeEmail, phone:current.storePhone,
      address:current.address, addr1:parts.first, addr2:parts.second, freeShipMin:current.freeShipMin };
    var subs = [
      [previous.phone, current.storePhone],
      [previous.email.concat(['wholesale@shanmugaorganics.in','wholesale@shanmugaorganics.com']), current.storeEmail],
      [previous.addr1, parts.first], [previous.addr2, parts.second]
    ];
    var publicPages = /^(contact|store|enquiry|wholesale|privacy|terms|returns|faqs|track|about|shipping|product)$/;
    var selectors = '[data-shell="header"],[data-shell="footer"], [data-store-field], [data-store-link], [data-maintenance-veil]';
    if (publicPages.test(root.dataset.page || '')) selectors += ',main,.pagehead,.section,.sec,[data-pdp]';
    function pIsPublicStoreName(p){return !!(p && (p.closest('footer') || publicPages.test(root.dataset.page || '') && !p.closest('[data-shell="header"],form')));}
    var roots = Array.from(root.querySelectorAll(selectors));
    // Some public pages use direct body children rather than <main>.
    if (publicPages.test(root.dataset.page || '') && root.dataset.page !== 'product') roots.push(root);
    roots.forEach(function (area) {
      var walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT, {acceptNode:function(n){
        var p=n.parentElement;return !p || p.closest('script,style,noscript,form,input,textarea,select,[contenteditable], [data-store-field], .so-v84-organic') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }});
      var n; while ((n=walker.nextNode())) {
        var original=originalText.has(n)?originalText.get(n):n.nodeValue;
        var fullAddress=/Dharapuram Road, Erode,\s*Tamil Nadu\s*-\s*638\s*004/g;
        var hasFullAddress=/Dharapuram Road, Erode,\s*Tamil Nadu\s*-\s*638\s*004/.test(original);
        var next=hasFullAddress?original.replace(fullAddress,function(){return current.address;}):original;
        subs.slice(0,hasFullAddress?2:subs.length).forEach(function (s){next=replaceKnown(next,s[0],s[1]);});
        if (pIsPublicStoreName(n.parentElement)) next=replaceKnown(next,previous.name,current.storeName);
        if (next !== original || originalText.has(n)) {originalText.set(n,original);if(n.nodeValue!==next)n.nodeValue=next;}
      }
    });
    root.querySelectorAll('[data-store-field]').forEach(function(el){var field=el.dataset.storeField;if(Object.prototype.hasOwnProperty.call(values,field)&&el.textContent!==String(values[field]))el.textContent=values[field];});
    var legacyDigits=previous.phone.map(function(p){return p.replace(/\D/g,'');});
    root.querySelectorAll('a[href]').forEach(function(a){
      var href=originalLink.get(a)||a.getAttribute('href')||'', kind=a.dataset.storeLink;
      if(!kind){
        if(/^tel:/i.test(href)&&legacyDigits.includes(href.replace(/\D/g,'')))kind='phone';
        else if(/^mailto:/i.test(href)&&subs[1][0].includes(href.slice(7)))kind='email';
        else if(/^https:\/\/wa\.me\/\d+$/.test(href)&&legacyDigits.includes(href.replace(/\D/g,'')))kind='whatsapp';
        else if(/^https:\/\/www\.google\.com\/maps\/search\//.test(href)&&/Dharapuram/i.test(href))kind='map';
      }
      if(!kind)return;
      originalLink.set(a,href);a.dataset.storeLink=kind;
      var target=kind==='phone'?'tel:'+phoneHref(current.storePhone):kind==='email'?'mailto:'+current.storeEmail:kind==='whatsapp'?'https://wa.me/'+phoneHref(current.storePhone).replace(/\D/g,''):kind==='map'?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(current.address):null;
      if(target&&a.getAttribute('href')!==target)a.setAttribute('href',target);
      if(a.classList.contains('so-ref-utility-bar__maroon-phone'))a.setAttribute('aria-label','Call '+current.storePhone);
    });
    if ((root.dataset.page || '') === 'store') {
      root.querySelectorAll('.icard').forEach(function(card){
        var title=card.querySelector('h4'), detail=card.querySelector('p');
        if(!title || title.textContent.trim()!=='Finding us' || !detail)return;
        var initial=originalText.get(detail)||detail.textContent; originalText.set(detail,initial);
        detail.textContent=current.address===defaults.address?initial:'Visit us at '+current.address+'. Use Open in Maps for directions.';
      });
    }
    root.querySelectorAll('.so-ref-utility-bar__maroon').forEach(function(el){el.setAttribute('aria-label','Free Shipping on Orders Above ₹'+current.freeShipMin+'. Call '+current.storePhone);});
  }
  function workerRead() {
    var ctrl=typeof AbortController==='function'?new AbortController():null;
    var timer=ctrl?setTimeout(function(){ctrl.abort();},desktop?4000:2500):null;
    return fetch('/api/store-settings',{method:'GET',credentials:'omit',cache:'no-store',...(ctrl?{signal:ctrl.signal}:{})})
      .then(function(res){return res.ok?res.json():null;}).then(function(r){return normalize(r&&r.settings);})
      .catch(function(){return null;}).finally(function(){if(timer)clearTimeout(timer);});
  }
  async function directRead() {
    var client=window.SupabaseClient;
    if(!client || typeof client.from!=='function')return null;
    var ctrl=typeof AbortController==='function'?new AbortController():null;
    var timer=ctrl?setTimeout(function(){ctrl.abort();},4000):null;
    try {
      var q=client.from('storefront_settings').select('store_name,store_email,store_phone,address,currency,tax_rate,free_ship_min,enable_cod,enable_online').eq('id',1);
      if(ctrl&&typeof q.abortSignal==='function')q=q.abortSignal(ctrl.signal);
      var result=await q.maybeSingle();
      if(result.error||!result.data)return null;
      var r=result.data;
      return normalize({storeName:r.store_name,storeEmail:r.store_email,storePhone:r.store_phone,address:r.address,currency:r.currency,taxRate:r.tax_rate,freeShipMin:r.free_ship_min,enableCod:r.enable_cod,enableOnline:r.enable_online});
    }catch(e){return null;}finally{if(timer)clearTimeout(timer);}
  }
  var pending=null;
  function refresh(){
    if(pending)return pending;
    pending=(async function(){
      // Desktop uses the same configured Supabase project as Admin; Worker GET is fallback.
      var cfg=desktop?await directRead():null;
      if(!cfg)cfg=await workerRead();
      if(cfg)apply(cfg);else if(desktop)console.warn('[store-settings] Public settings read unavailable; retaining last known values.');
      if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',syncDocument,{once:true});else syncDocument();
      return Object.assign({},current);
    })().finally(function(){pending=null;});
    return pending;
  }
  apply(current);
  var ready=refresh();
  window.StorefrontSettings={ready:ready,get:function(){return Object.assign({},current);},sync:syncDocument,refresh:refresh};
  if(desktop){
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)refresh();});
  }
})();
