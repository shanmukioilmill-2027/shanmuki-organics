/* V101 desktop grid: home-only scroll, catalog normal wrapping. */
(function () {
  'use strict';
  const desktop = matchMedia('(min-width:701px)');
  const masks = new Map();
  let scheduled = false, observer = null;
  const q = (s, root=document) => Array.from(root.querySelectorAll(s));
  function maskBounds(url) {
    if (masks.has(url)) return masks.get(url);
    const promise = new Promise(resolve => {
      const img = new Image(); img.crossOrigin='anonymous';
      img.onload = () => {
        try {
          const w=img.naturalWidth,h=img.naturalHeight;
          if(!w||!h||w*h>5000000) return resolve(null);
          const c=document.createElement('canvas');c.width=w;c.height=h;
          const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
          const a=ctx.getImageData(0,0,w,h).data;
          let x0=w,y0=h,x1=-1,y1=-1;
          for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(a[(y*w+x)*4+3]>10){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
          if(x1<x0||y1<y0)return resolve(null);
          const bw=x1-x0+1,bh=y1-y0+1;
          if(bw/w<.1||bh/h<.1)return resolve(null);
          resolve({size:`${100*w/bw}% ${100*h/bh}%`,position:`${bw===w?50:100*x0/(w-bw)}% ${bh===h?50:100*y0/(h-bh)}%`});
        } catch (_) { resolve(null); }
      };
      img.onerror=()=>resolve(null); img.src=url;
    });
    masks.set(url,promise);return promise;
  }
  function hero() {
    q('#heroSlider .hero__artwork.so-v91-shape-desktop').forEach(el=>{
      const raw=el.style.getPropertyValue('--so-v91-shape-desktop').trim();
      const m=/^url\("(https:\/\/[^\s"'()\\<>]+\.png)"\)$/i.exec(raw);
      if(!m||el.dataset.v96Mask===m[1])return;
      el.dataset.v96Mask=m[1]; el.classList.remove('v96-normalized-mask');
      maskBounds(m[1]).then(bounds=>{
        if(!bounds||!el.isConnected||el.dataset.v96Mask!==m[1])return;
        el.style.setProperty('--v96-mask-size',bounds.size);
        el.style.setProperty('--v96-mask-position',bounds.position);
        el.classList.add('v96-normalized-mask');
      });
    });
  }
  function gridIcon(n) {
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    const width=10,gap=3,total=n*width+(n-1)*gap;
    svg.setAttribute('viewBox',`0 0 ${total+4} 28`);svg.setAttribute('aria-hidden','true');
    svg.style.width=`${total+4}px`;
    for(let i=0;i<n;i++){const r=document.createElementNS(ns,'rect');r.setAttribute('x',2+i*(width+gap));r.setAttribute('y',4);r.setAttribute('width',width);r.setAttribute('height',20);r.setAttribute('rx','.6');svg.appendChild(r);}
    return svg;
  }
  function hideLegacyGridTools(grid,group) {
    const scope=grid.dataset.rail?grid.closest('section'):(grid.closest('.v100-grid-host')||grid.parentElement);
    if(!scope)return;
    const numberOfColumns=b=>{
      for(const a of b.attributes){
        if(/(?:column|cols|grid|density)/i.test(a.name)&&/^[1-6]$/.test(a.value))return Number(a.value);
      }
      const label=[b.title,b.getAttribute('aria-label'),b.textContent].filter(Boolean).join(' ');
      const m=label.match(/(?:^|\b)([1-6])\s*[- ]?\s*(?:columns?|cols?|per row|column grid)/i);
      if(m)return Number(m[1]);
      // Old filled-bar buttons can be identified by repeated SVG rectangles.
      const rects=b.querySelectorAll('svg rect');
      return rects.length>=2&&rects.length<=6?rects.length:0;
    };
    q('button',scope).forEach(b=>{
      if(group.contains(b)||grid.contains(b))return;
      const parent=b.parentElement;if(!parent||parent===scope||parent.contains(grid)||parent.contains(group)||parent.classList.contains('v98-legacy-grid-tools'))return;
      const buttons=Array.from(parent.children).filter(x=>x.matches('button'));
      if(buttons.length<3||buttons.length>6||buttons.length!==parent.children.length)return;
      const numbers=buttons.map(numberOfColumns);
      // Require a complete consecutive set of at least three grid choices.
      if(numbers.every((n,i)=>n>0&&(!i||n===numbers[i-1]+1)))parent.classList.add('v98-legacy-grid-tools');
    });
  }
  const gridStates = new Map();
  function grids() {
    for(const [grid,state] of gridStates){if(!grid.isConnected){state.group.remove();gridStates.delete(grid);}}
    q('[data-rail="featured"],[data-rail="bestseller"],body[data-page="products"] [data-plist]').forEach(grid=>{
      if(gridStates.has(grid)){hideLegacyGridTools(grid,gridStates.get(grid).group);return;}
      const rail=grid.dataset.rail||'catalog',key='so-v96-desktop-cols-'+rail;
      let value=rail==='catalog'?3:4;
      try{const saved=Number(sessionStorage.getItem(key));if(saved>=2&&saved<=6&&Number.isInteger(saved))value=saved;}catch(_){}
      const host=grid.parentElement;
      const group=document.createElement('div');group.hidden=true;group.style.display='none';group.className='v96-grid-tools v100-grid-tools'+(rail==='catalog'?' v96-grid-tools--catalog':'');group.setAttribute('role','group');group.setAttribute('aria-label','Desktop product columns');
      const isHome=document.body.dataset.page==='home' && rail!=='catalog';
      const wrap=isHome?document.createElement('div'):null;
      if(wrap){wrap.className='v100-grid-scroll v101-home-scroll';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Scrollable product grid');}
      const header=rail!=='catalog'&&grid.closest('section')?.querySelector('.sec-head');
      if(header){header.appendChild(group);header.classList.add('v100-grid-head');}else grid.before(group);
      host.classList.add('v100-grid-host');
      if(wrap){grid.before(wrap);wrap.appendChild(grid);}
      grid.classList.add('v96-grid','v100-grid');
      function set(n){if(!desktop.matches)return;const cols=Math.min(6,Math.max(2,Number(n)||value));grid.dataset.v96Cols=String(cols);grid.style.setProperty('--v96-columns',cols);if(wrap){wrap.dataset.v96Cols=String(cols);wrap.scrollLeft=0;}q('button',group).forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.columns)===cols)));try{sessionStorage.setItem(key,String(cols));}catch(_){}}
      for(let n=2;n<=6;n++){const b=document.createElement('button');b.type='button';b.dataset.columns=String(n);b.title=n+' columns';b.setAttribute('aria-label',b.title);b.appendChild(gridIcon(n));b.addEventListener('click',()=>set(n));group.appendChild(b);}
      gridStates.set(grid,{group,wrap,host,header});set(value);hideLegacyGridTools(grid,group);
    });
  }
  function restoreMobileGrids(){
    for(const [grid,{group,wrap,host,header}] of gridStates){
      if(wrap?.isConnected&&grid.parentElement===wrap)wrap.before(grid);
      wrap?.remove();group.remove();host.classList.remove('v100-grid-host');header?.classList?.remove('v100-grid-head');
      grid.classList.remove('v96-grid','v100-grid');grid.style.removeProperty('--v96-columns');delete grid.dataset.v96Cols;
    }
    gridStates.clear();
  }
  function pairText(el,ta) {
    if(!el||!ta||el.closest('.v96-en,.v96-ta')||el.querySelector(':scope > .v96-ta'))return;
    const nodes=Array.from(el.childNodes).filter(n=>n.nodeType===3&&n.textContent.trim());
    if(!nodes.length)return;
    const en=document.createElement('span'),other=document.createElement('span');en.className='v96-en';other.className='v96-ta';other.hidden=true;other.style.display='none';other.textContent=ta;
    nodes[0].before(en);nodes.forEach(n=>en.appendChild(n));en.after(other);
  }
  function language() {
    const labels=[['.so-v84-home','முகப்பு'],['.so-v85-categories','அனைத்து வகைகள்'],['.so-v84-best','அதிக விற்பனை'],['.so-v84-desktop-nav a[href="track-order.html"]','ஆர்டரைக் கண்காணிக்க'],['.so-ref-utility-bar__location > span:not(.v96-en):not(.v96-ta)','அங்காடி இருப்பிடம்'],['.so-ref-utility-bar__wholesale > span:not(.v96-en):not(.v96-ta)','மொத்த விற்பனை விசாரணை']];
    labels.forEach(([s,t])=>q(s).forEach(e=>pairText(e,t)));
    q('.sec-head a.linkish,.so-v62-category-cta').forEach(e=>{
      const s=e.textContent.trim();if(s==='View All Products →')pairText(e,'அனைத்து பொருட்களையும் காண →');if(s==='See All Bestsellers →')pairText(e,'அதிக விற்பனை பொருட்களைக் காண →');
    });
    q('.so-market-card').forEach(card=>{
      const p=window.SITE?.byslug?.(card.dataset.slug);if(!p)return;
      const meta=p.admin_details||p.adminDetails||p.details||{};
      const ta=p.desc_ta||p.description_tamil||p.descTa||meta.desc_ta||meta.description_tamil||'';
      if(typeof ta==='string'&&ta.trim())pairText(card.querySelector('.so-market-card__description'),ta.trim());
    });
    const pageTitle=document.querySelector('[data-page-title]'),pageTa=document.querySelector('[data-page-ta]');
    if(pageTitle&&pageTa){const s=pageTitle.textContent.trim();let t=s==='Bestsellers'?'அதிக விற்பனை':s==='New Arrivals'?'புதிய வரவுகள்':s.startsWith('Search: ')?'தேடல்: '+s.slice(8):null;if(t)pairText(pageTa,t);}
  }
  function observe(){if(observer&&desktop.matches&&document.body)observer.observe(document.body,{childList:true,subtree:true,characterData:true});}
  function sync(){
    scheduled=false;
    if(!desktop.matches)return;
    // Ignore mutations made by this enhancement itself.
    if(observer)observer.disconnect();
    try {
      [hero,grids,language].forEach(fn=>{try{fn();}catch(error){console.warn('[desktop enhancement]',fn.name,error);}});
    } finally { observe(); }
  }
  function schedule(){if(!desktop.matches||scheduled)return;scheduled=true;requestAnimationFrame(sync);}
  function init(){
    observer=new MutationObserver(schedule);
    observe();
    desktop.addEventListener('change',()=>{if(desktop.matches){observe();schedule();}else {observer.disconnect();restoreMobileGrids();}});
    schedule();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* V114: extend V112 photo recovery to storefront product grids, including
   catalog filters/pagination, related cards and wishlist. Desktop only. */
(function () {
  'use strict';
  const desktop = matchMedia('(min-width:701px)');
  const selector = '.so-market-card .so-market-card__photo-link > img[data-so-card-image]';
  const states = new Map();
  const normalize = src => { try { return new URL(src, document.baseURI).href; } catch (_) { return src; } };
  const linkOf = img => img.closest('.so-market-card__photo-link');
  function show(img) {
    img.hidden = false;
    linkOf(img)?.classList.remove('is-broken');
  }
  function recover(img, state) {
    if (!desktop.matches || !img.isConnected) return;
    const next = state.photos.find(item => !state.tried.has(normalize(item.src)));
    if (!next) {
      img.hidden = true;
      linkOf(img)?.classList.add('is-broken');
      return;
    }
    state.tried.add(normalize(next.src));
    show(img);
    if (state.product && typeof window.SITE?.productPhotoStyle === 'function') {
      img.style.cssText = window.SITE.productPhotoStyle(state.product, state.product.unit, next.index);
    }
    img.src = next.src;
  }
  function prepare(img) {
    if (states.has(img)) return;
    // V112 already handles the homepage rails on installations that have it.
    if (img.closest('body[data-page="home"] :is([data-rail="featured"],[data-rail="bestseller"])') &&
        document.querySelector('script[src*="home-desktop-photo-v112.js"]')) return;
    const original = img.getAttribute('src');
    if (!original || !original.trim()) return;
    const slug = img.closest('.so-market-card')?.dataset.slug;
    const product = window.SITE?.byslug?.(slug);
    const variants = product?.variant_images || {};
    const hasVariants = Object.values(variants).some(list => Array.isArray(list) && list.length);
    const source = hasVariants ? variants[product.unit] : product?.images;
    const photos = (Array.isArray(source) ? source : []).map((src,index) => ({src:typeof src === 'string' ? src.trim() : '',index})).filter(item => item.src);
    const state = {product, photos, tried:new Set([normalize(original)]), original,
      style:img.getAttribute('style'), loading:img.getAttribute('loading'), decoding:img.getAttribute('decoding')};
    state.load = () => { if (desktop.matches && img.naturalWidth > 0) show(img); };
    state.error = () => recover(img,state);
    states.set(img,state);
    img.addEventListener('load',state.load);
    img.addEventListener('error',state.error);
    img.loading = 'eager';
    img.decoding = 'async';
    if (img.complete && img.naturalWidth > 0) show(img);
    else if (img.complete && img.naturalWidth === 0) recover(img,state);
  }
  function detach(img,state,restore) {
    img.removeEventListener('load',state.load);
    img.removeEventListener('error',state.error);
    states.delete(img);
    if (!restore) return;
    for (const [key,value] of [['style',state.style],['loading',state.loading],['decoding',state.decoding]]) {
      if (value === null) img.removeAttribute(key); else img.setAttribute(key,value);
    }
    if (img.getAttribute('src') !== state.original) {
      show(img);
      img.setAttribute('src',state.original);
    }
  }
  function sync() {
    if (!desktop.matches) return;
    for (const [img,state] of states) if (!img.isConnected) detach(img,state,false);
    document.querySelectorAll(selector).forEach(prepare);
  }
  function start() {
    if (!document.body || document.body.dataset.page === 'admin') return;
    const observer = new MutationObserver(sync);
    function update() {
      observer.disconnect();
      if (desktop.matches) {
        observer.observe(document.body,{childList:true,subtree:true});
        sync();
      } else {
        for (const [img,state] of states) detach(img,state,img.isConnected);
      }
    }
    desktop.addEventListener('change',update);
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
