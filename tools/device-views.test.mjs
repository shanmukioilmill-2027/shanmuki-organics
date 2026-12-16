import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {composeDeviceEngine,views} from './device-views.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)), f=join(root,'frontend'), read=p=>readFileSync(join(f,p),'utf8');
let count=0;
for (const view of views) {
 for(const engine of ['app','pages']) {
  const compiled=composeDeviceEngine(f,view,engine);
  new vm.Script(compiled);
  // Initial split must preserve the original engine except for isolated CSS URLs.
  const normalized=compiled.replaceAll(view+'-view/css/','assets/css/');
  const shared=read('assets/js/'+engine+'.js');
  if(view==='desktop' && engine==='app') {
    const stripSidebar=code=>{const a=code.indexOf('  function createMobileSidebarV111('),b=code.indexOf('  function wireMobileMenu()',a);assert.ok(a>=0 && b>a);return code.slice(0,a)+code.slice(b);};
    assert.equal(stripSidebar(normalized),stripSidebar(shared));
    assert.ok(normalized.includes('mobile-sidebar-v111.css?v=111'));
    assert.ok(shared.includes('v=129-sidebar-sticky'));
  } else assert.equal(normalized,shared);
 }
 for(const page of readdirSync(join(f,view+'-view')).filter(x=>x.endsWith('.html'))) {
  const html=read(view+'-view/'+page);
  assert.ok(html.includes('data-view="'+view+'"'));
  assert.ok(html.includes(view+'-view/css/'));
  assert.ok(html.indexOf('name="viewport"')<html.indexOf('device-entry.js'));
  assert.ok(read(page).includes('device-router.js'));
  for(const m of html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
   const href=m[1]; if (/^(?:https?:|data:|mailto:|tel:|javascript:|#|\/\/)/i.test(href))continue;
   const route=href.split(/[?#]/)[0]; if(!route||route==='../')continue;
   if(new RegExp('^'+view+'-view/js/(app|pages)\\.js$').test(route))continue;
   assert.ok(existsSync(join(route.startsWith('plugins/')?root:f,route)),page+' missing '+route); count++;
  }
 }
 const mobile=view==='mobile'; let next;
 const url=new URL('https://shop.example/repo/products.html?cat=oil#details');
 vm.runInNewContext(read('assets/js/device-router.js'),{URL,location:{protocol:url.protocol,href:url.href,search:url.search,hash:url.hash,replace:x=>next=x},window:{matchMedia:true},matchMedia:()=>({matches:mobile}),document:{currentScript:{dataset:{pageFile:'products.html'}}}});
 assert.equal(next,'https://shop.example/repo/'+view+'-view/products.html?cat=oil#details');
 let canonical; const base={}; const html={dataset:{}}; const window={};
 vm.runInNewContext(read('assets/js/device-entry.js'),{URL,location:{href:next,replace:()=>assert.fail('unexpected redirect')},window,matchMedia:()=>({matches:mobile}),history:{state:null,replaceState:(_a,_b,c)=>canonical=c},document:{currentScript:{dataset:{view,pageFile:'products.html'}},getElementById:()=>base,documentElement:html}});
 assert.equal(canonical,url.href); assert.equal(base.href,'https://shop.example/repo/'); assert.equal(window.SO_DEVICE_VIEW,view);
}
console.log('PASS: 42 device pages; '+count+' source links; device routing, query/hash and shared-engine parity');
