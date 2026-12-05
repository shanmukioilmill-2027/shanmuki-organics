/* V99 desktop-only grid refinement: 2-6 columns, fixed-width icons, bounded scroll wrappers. */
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
    const total=26, gap=2.2, inner=total-(n-1)*gap, bar=Math.max(1.6, inner/n), outer=30;
    svg.setAttribute('viewBox',`0 0 ${outer} 28`);svg.setAttribute('aria-hidden','true');
    svg.style.width=`${outer}px`;
    const used=n*bar+(n-1)*gap, start=(outer-used)/2;
    for(let i=0;i<n;i++){
      const r=document.createElementNS(ns,'rect');
      r.setAttribute('x',String(start+i*(bar+gap)).slice(0,6));
      r.setAttribute('y','4');r.setAttribute('width',String(bar).slice(0,6));r.setAttribute('height','20');r.setAttribute('rx','.7');
      svg.appendChild(r);
    }
    return svg;
  }
  function hideLegacyGridTools(grid,group) {
    const scope=grid.dataset.rail?grid.closest('section'):grid.parentElement;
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
  function ensureScrollWrap(grid) {
    if(grid.parentElement?.classList.contains('v99-grid-scroll'))return grid.parentElement;
    const wrap=document.createElement('div');
    wrap.className='v99-grid-scroll';
    grid.before(wrap);
    wrap.appendChild(grid);
    return wrap;
  }
  function grids() {
    q('[data-rail="featured"],[data-rail="bestseller"],body[data-page="products"] [data-plist]').forEach(grid=>{
      if(grid.classList.contains('v96-grid')){const scope=grid.dataset.rail?grid.closest('section'):grid.parentElement;const existing=scope?.querySelector('.v96-grid-tools');ensureScrollWrap(grid);if(existing)hideLegacyGridTools(grid,existing);return;}
      const rail=grid.dataset.rail||'catalog',key='so-v96-desktop-cols-'+rail;
      let value=rail==='catalog'?3:4;
      try{const saved=Number(sessionStorage.getItem(key));if(saved>=2&&saved<=6&&Number.isInteger(saved))value=saved;}catch(_){}
      const group=document.createElement('div');group.hidden=true;group.style.display='none';group.className='v96-grid-tools'+(rail==='catalog'?' v96-grid-tools--catalog':'');group.setAttribute('role','group');group.setAttribute('aria-label','Desktop product columns');
      function set(n){const cols=Math.min(6,Math.max(2,Number(n)||value));grid.dataset.v96Cols=String(cols);grid.style.setProperty('--v96-columns',cols);const wrap=ensureScrollWrap(grid);wrap.dataset.v96Cols=String(cols);q('button',group).forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.columns)===cols)));try{sessionStorage.setItem(key,String(cols));}catch(_){}}
      for(let n=2;n<=6;n++){const b=document.createElement('button');b.type='button';b.dataset.columns=String(n);b.title=n+' column'+(n===1?'':'s');b.setAttribute('aria-label',b.title);b.appendChild(gridIcon(n));b.addEventListener('click',()=>{if(desktop.matches)set(n);});group.appendChild(b);}
      const header=rail!=='catalog'&&grid.closest('section')?.querySelector('.sec-head');
      if(header)header.appendChild(group);else grid.before(group);
      grid.classList.add('v96-grid');set(value);hideLegacyGridTools(grid,group);
    });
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
    desktop.addEventListener('change',()=>{if(desktop.matches){observe();schedule();}else observer.disconnect();});
    schedule();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
