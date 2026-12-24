import { animCss } from './anim'
import { animOf, blockMarkup, formsConfig, googleHref, resolver, sec, vars } from './generator'
import { e, resolveShared } from './registry'
import type { Project } from './config'

const CSS = `body{margin:0}[data-id]{position:relative}[data-id]:hover{outline:1px dashed rgba(139,92,246,.6);outline-offset:-1px}.sel{outline:2px solid #8b5cf6!important;outline-offset:-2px}
img[data-f]{cursor:pointer}.sel [data-el]{cursor:move;outline:1px dashed rgba(139,92,246,.9)}.eh{position:absolute;right:-6px;bottom:-6px;width:12px;height:12px;background:#8b5cf6;border-radius:3px;cursor:nwse-resize;z-index:25}
.tb{position:absolute;top:8px;right:8px;display:flex;gap:2px;background:#18181b;border:1px solid #3f3f46;border-radius:8px;padding:2px;z-index:20;font:12px system-ui}.tb button{all:unset;cursor:pointer;color:#e4e4e7;padding:4px 8px;border-radius:6px}.tb button:hover{background:#7c3aed}.tb .mv{cursor:grab}
.rh{position:absolute;left:50%;bottom:-5px;width:56px;height:10px;margin-left:-28px;background:#8b5cf6;border-radius:6px;cursor:ns-resize;z-index:20}
.dl{position:fixed;left:0;right:0;height:4px;background:#8b5cf6;z-index:30;pointer-events:none;display:none}.pop{animation:pop .25s}@keyframes pop{from{opacity:0;transform:scale(.98)}}.empty{padding:64px;text-align:center;opacity:.5;font-family:system-ui}`
const TOOLBAR = '<div class="tb"><button class="mv" title="Drag to move">⠿</button><button data-act="up" title="Move up">↑</button><button data-act="down" title="Move down">↓</button><button data-act="dup" title="Duplicate">⧉</button><button data-act="del" title="Delete">✕</button></div><div class="rh" title="Drag to resize"></div>'
const EMPTY = '<p class="empty">This page is empty. Drag a component here, drop a photo, or click a component on the left.</p>'

// Loaded once. After that the canvas is patched in place, so nothing reloads or flashes.
export const SHELL = `<!doctype html><html><head><meta charset="utf-8"><script src="https://cdn.tailwindcss.com"></script><style id="v"></style><style id="cx"></style><style>${CSS}</style></head><body><div id="root"></div><div class="dl" id="dl"></div><script>
const P=m=>parent.postMessage(m,'*'),R=()=>document.getElementById('root'),B=()=>[...R().querySelectorAll(':scope>[data-id]')];
window.__idx=y=>{const b=B();for(let i=0;i<b.length;i++){const r=b[i].getBoundingClientRect();if(y<r.top+r.height/2)return i}return b.length};
window.__lineY=i=>{const b=B();if(!b.length)return 8;return i<b.length?b[i].getBoundingClientRect().top:b[b.length-1].getBoundingClientRect().bottom};
const line=i=>{const d=document.getElementById('dl');d.style.display=i<0?'none':'block';if(i>=0)d.style.top=(window.__lineY(i)-2)+'px'};
onerror=m=>P({err:String(m)});
document.addEventListener('click',e=>{e.preventDefault();const a=e.target.closest('[data-act]');if(a){P({act:a.dataset.act,id:a.closest('[data-id]').dataset.id});return}const s=e.target.closest('[data-id]');P({sel:s?s.dataset.id:null})},true);
document.addEventListener('dblclick',e=>{const i=e.target.closest('img[data-f]');if(i){const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=()=>{if(f.files[0])P({dropImg:{id:i.closest('[data-id]').dataset.id,f:i.dataset.f,file:f.files[0]}})};f.click();return}const a=e.target.closest('a[href^="/"]');if(a)P({goto:a.getAttribute('href')})});
const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
document.addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();line(e.target.closest('img[data-f]')?-1:window.__idx(e.clientY))});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)line(-1)});
document.addEventListener('drop',e=>{const fs=[...(e.dataTransfer?e.dataTransfer.files:[])].filter(f=>f.type.startsWith('image/'));if(!fs.length)return;e.preventDefault();line(-1);const i=e.target.closest('img[data-f]');if(i)P({dropImg:{id:i.closest('[data-id]').dataset.id,f:i.dataset.f,file:fs[0]}});else P({dropNew:{i:window.__idx(e.clientY),files:fs}})});
let d=null;
function snap(el,x,y,free){const p=el.parentElement,W=p.clientWidth,w=el.offsetWidth,h=el.offsetHeight;let px=x*W/100,py=y,gx=null,gy=null;
if(!free){px=Math.round(px/8)*8;py=Math.round(py/8)*8;const X=[0,W/2,W],Y=[0,p.clientHeight/2];for(const o of p.querySelectorAll(':scope>[data-el]')){if(o===el)continue;X.push(o.offsetLeft,o.offsetLeft+o.offsetWidth/2,o.offsetLeft+o.offsetWidth);Y.push(o.offsetTop,o.offsetTop+o.offsetHeight/2,o.offsetTop+o.offsetHeight)}
for(const t of X){const k=[0,w/2,w].find(k=>Math.abs(x*W/100+k-t)<7);if(k!==undefined){px=t-k;gx=t;break}}for(const t of Y){const k=[0,h/2,h].find(k=>Math.abs(y+k-t)<7);if(k!==undefined){py=t-k;gy=t;break}}}
const r=p.getBoundingClientRect();guide('gx',gx===null?null:'left:'+(r.left+gx)+'px;top:0;bottom:0;width:1px');guide('gy',gy===null?null:'top:'+(r.top+gy)+'px;left:0;right:0;height:1px');
el.style.left=Math.max(0,px/W*100)+'%';el.style.top=Math.max(0,py)+'px'}
function guide(id,css){let g=document.getElementById(id);if(!g){g=document.createElement('div');g.id=id;document.body.appendChild(g)}g.style.cssText=css===null?'display:none':'position:fixed;z-index:40;pointer-events:none;background:#ec4899;'+css}
document.addEventListener('dblclick',e=>{const t=e.target,s=t.closest('[data-id]');if(!s||t.closest('[data-el],nav a,footer a')||t.children.length||!t.textContent.trim()||/^(IMG|INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;e.preventDefault();const old=t.textContent.trim();t.contentEditable='plaintext-only';t.focus();
t.addEventListener('keydown',k=>{k.stopPropagation();if(k.key==='Enter'){k.preventDefault();t.blur()}if(k.key==='Escape'){t.textContent=old;t.blur()}});
t.addEventListener('blur',()=>{t.removeAttribute('contenteditable');const val=t.textContent.trim();if(val&&val!==old)P({text:{id:s.dataset.id,old:old,val:val}})},{once:true})});
let fl=null;document.addEventListener('mousedown',e=>{const el=e.target.closest('[data-float]');if(!el||e.button)return;e.preventDefault();fl={el:el,id:el.closest('[data-id]').dataset.id,x:e.clientX,y:e.clientY,l:parseFloat(el.style.left)||0,t:parseFloat(el.style.marginTop)||0,nx:null}},true);
document.addEventListener('mousemove',e=>{if(!fl)return;const W=(fl.el.offsetParent||document.body).clientWidth;fl.nx=Math.min(95,Math.max(0,fl.l+(e.clientX-fl.x)*100/W));fl.ny=Math.round(fl.t+e.clientY-fl.y);fl.el.style.left=fl.nx+'%';fl.el.style.marginTop=fl.ny+'px'});
document.addEventListener('mouseup',()=>{if(fl&&fl.nx!==null)P({float:{id:fl.id,x:String(Math.round(fl.nx*10)/10),y:String(fl.ny)}});fl=null});
let last=null;document.addEventListener('mousedown',e=>{const el=e.target.closest('[data-el]');last=el?{id:el.closest('[data-id]').dataset.id,n:+el.dataset.el}:null},true);
document.addEventListener('keydown',e=>{const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!m||!last)return;const el=document.querySelector('[data-id="'+last.id+'"] [data-el="'+last.n+'"]');if(!el)return;e.preventDefault();const k=e.shiftKey?10:1,W=el.parentElement.clientWidth,x=Math.max(0,(parseFloat(el.style.left)||0)+m[0]*k*100/W),y=Math.max(0,(parseFloat(el.style.top)||0)+m[1]*k);el.style.left=x+'%';el.style.top=y+'px';P({el:{id:last.id,n:last.n,x:x,y:y}})});
document.addEventListener('mousedown',e=>{if(e.button)return;const r=e.target.closest('.rh');if(r){e.preventDefault();const b=r.closest('[data-id]');d={k:'rz',b,y:e.clientY,h:b.offsetHeight};return}
const m=e.target.closest('.mv');if(m){e.preventDefault();d={k:'mv',id:m.closest('[data-id]').dataset.id,i:-1};return}
const h=e.target.closest('.eh'),el=h?h.parentElement:e.target.closest('[data-el]');if(el){e.preventDefault();const s=el.closest('[data-id]');d={k:h?'er':'em',el,s,sw:s.getBoundingClientRect().width,x:e.clientX,y:e.clientY,l:parseFloat(el.style.left)||0,t:parseFloat(el.style.top)||0,w:parseFloat(el.style.width)||0,hh:el.offsetHeight,moved:false}}});
document.addEventListener('mousemove',e=>{if(!d)return;if(d.k==='rz')d.b.style.minHeight=Math.max(60,d.h+e.clientY-d.y)+'px';else if(d.k==='mv'){d.i=window.__idx(e.clientY);line(d.i)}else{d.moved=true;if(d.k==='em'){snap(d.el,d.l+(e.clientX-d.x)/d.sw*100,d.t+e.clientY-d.y,e.altKey)}else{d.el.style.width=Math.max(2,d.w+(e.clientX-d.x)/d.sw*100)+'%';d.el.style.height=Math.max(8,d.hh+e.clientY-d.y)+'px'}}});
document.addEventListener('mouseup',()=>{if(!d)return;guide('gx',null);guide('gy',null);if(d.k==='rz')P({rz:d.b.dataset.id,h:parseInt(d.b.style.minHeight)||0});else if(d.k==='mv'){line(-1);if(d.i>=0)P({mv:d.id,i:d.i})}else if(d.moved){const el=d.el;P({el:{id:d.s.dataset.id,n:+el.dataset.el,x:parseFloat(el.style.left),y:parseFloat(el.style.top),...(d.k==='er'?{w:parseFloat(el.style.width),h:parseFloat(el.style.height)}:{})}})}d=null});
</script></body></html>`

export function syncPreview(doc: Document, project: Project, o: { page: string; sel?: string }) {
  const p = resolveShared(project)
  const style = doc.getElementById('v'), cx = doc.getElementById('cx'), root = doc.getElementById('root')
  if (!style || !root || !cx) return
  if (style.textContent !== vars(p)) style.textContent = vars(p)
  if (cx.textContent !== p.site.css) cx.textContent = p.site.css
  const href = googleHref(p); let link = doc.getElementById('gf') as HTMLLinkElement | null
  if (href) { if (!link) { link = doc.createElement('link'); link.id = 'gf'; link.rel = 'stylesheet'; doc.head.appendChild(link) } if (link.getAttribute('href') !== href) link.setAttribute('href', href) } else link?.remove()
  const page = p.pages.find(g => g.id === o.page) ?? p.pages[0], res = resolver(p, 'preview')
  const have = new Map<string, HTMLElement>(), first = !root.firstElementChild
  root.querySelectorAll<HTMLElement>(':scope > [data-id]').forEach(n => have.set(n.dataset.id!, n))
  const keep = new Set(page.blocks.map(b => b.id))
  have.forEach((n, id) => { if (!keep.has(id)) n.remove() })
  root.querySelectorAll('.empty').forEach(n => n.remove())
  if (!page.blocks.length) root.insertAdjacentHTML('afterbegin', EMPTY)
  let prev: Element | null = null
  for (const b of page.blocks) {
    const html = blockMarkup(b, res, 'preview')
    let n = have.get(b.id)
    if (!n || n.dataset.h !== html) {
      const nn = doc.createElement('div'); nn.dataset.id = b.id; nn.dataset.h = html; nn.innerHTML = html
      if (!n && !first) nn.classList.add('pop')
      if (n) n.replaceWith(nn); n = nn
    }
    const ref: Element | null = prev ? prev.nextElementSibling : root.firstElementChild
    if (ref !== n) root.insertBefore(n, ref)
    prev = n
  }
  root.querySelectorAll<HTMLElement>(':scope > [data-id]').forEach(n => {
    const on = n.dataset.id === o.sel
    n.classList.toggle('sel', on)
    n.querySelectorAll('.tb, .rh, .eh').forEach(x => x.remove())
    if (on) { n.insertAdjacentHTML('beforeend', TOOLBAR); n.querySelectorAll('[data-el]').forEach(el => el.insertAdjacentHTML('beforeend', '<i class="eh"></i>')) }
  })
}

// Full-site page used for "Preview site" and for publishing: every page, navigation, working forms and animations
export function previewSite(project: Project, o: { origin?: string } = {}) {
  const p = resolveShared(project), res = resolver(p, 'preview'), gf = googleHref(p), forms = formsConfig(p, o.origin ?? '')
  const body = p.pages.map(g => `<div data-path="${e(g.path)}" data-title="${e(g.title || g.name)}" data-desc="${e(g.description)}" hidden>${g.blocks.map(b => { const a = animOf(b); return `<div class="${a ? 'pv-' + a : ''}" style="--d:${sec(b.style.dur)}s">${blockMarkup(b, res, 'preview')}</div>` }).join('')}</div>`).join('')
  const js = `const F=${JSON.stringify(forms).replace(/</g, '\\u003c')},S=${JSON.stringify(p.site.shop)},N=${JSON.stringify(p.name).replace(/</g, '\\u003c')};
const show=()=>{const h=(location.hash.slice(1)||'/').replace(/\\/+$/,'')||'/';let f=null;document.querySelectorAll('[data-path]').forEach(d=>{const m=d.dataset.path===h;d.hidden=!m;if(m)f=d});document.querySelectorAll('body>p.nf').forEach(x=>x.remove());if(!f)document.body.insertAdjacentHTML('afterbegin','<p class="nf" style="padding:64px;text-align:center">404: page not found</p>');else{document.title=f.dataset.title+' | '+N;const m=document.querySelector('meta[name=description]');if(m&&f.dataset.desc)m.content=f.dataset.desc}scrollTo(0,0)};
addEventListener('hashchange',show);show();
const post=async(name,d,say,ok)=>{if(d._gotcha)return;
if(F.provider==='mailto'){location.href='mailto:'+F.endpoint+'?subject='+encodeURIComponent('Message from the website')+'&body='+encodeURIComponent(Object.entries(d).map(([k,v])=>k+': '+v).join('\\n'));ok();return}
if(!F.endpoint){say('This form is not connected yet.',false);return}
say('Sending…',true);try{const r=await fetch(F.endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({...d,form:name,...(F.provider==='web3forms'?{access_key:F.key}:{})})});if(!r.ok)throw 0;say(F.success,true);ok()}catch(x){say(F.error,false)}};
let cart=[];try{cart=JSON.parse(localStorage.getItem('pcart')||'[]')}catch(x){}
const money=n=>{try{return new Intl.NumberFormat(undefined,{style:'currency',currency:(S.currency||'usd').toUpperCase()}).format(n)}catch(x){return n.toFixed(2)}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const badge=()=>{let b=document.getElementById('cartbtn');const n=cart.reduce((a,i)=>a+i.qty,0);if(!n){if(b)b.remove();return}if(!b){b=document.createElement('button');b.id='cartbtn';b.style.cssText='position:fixed;right:20px;bottom:20px;z-index:50;padding:12px 18px;border-radius:999px;background:var(--accent);color:#fff;font:600 14px system-ui;border:0;cursor:pointer';b.onclick=()=>panel();document.body.appendChild(b)}b.textContent='Cart ('+n+')'};
const saveCart=()=>{try{localStorage.setItem('pcart',JSON.stringify(cart))}catch(x){}badge()};
const total=()=>cart.reduce((a,i)=>a+i.qty*i.price,0);
const panel=()=>{let d=document.getElementById('cartpanel');if(d)d.remove();d=document.createElement('div');d.id='cartpanel';d.style.cssText='position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.5);display:flex;justify-content:flex-end';
d.innerHTML='<div style="width:min(420px,100%);height:100%;overflow:auto;background:var(--bg);color:var(--text);padding:20px;font-family:system-ui"><div style="display:flex;justify-content:space-between"><b>Your cart</b><button data-x style="background:none;border:0;color:inherit;cursor:pointer">✕</button></div>'+(cart.length?cart.map((i,n)=>'<div style="display:flex;justify-content:space-between;gap:8px;margin:12px 0"><span>'+esc(i.title)+' × '+i.qty+'</span><span>'+money(i.price*i.qty)+' <button data-rm="'+n+'" style="background:none;border:0;color:inherit;cursor:pointer">✕</button></span></div>').join('')+'<div style="margin:16px 0;font-weight:600">Total: '+money(total())+'</div>'+(S.mode==='stripe'?'<p style="font-size:13px;opacity:.7">Card payment works on the exported site. Choose “order by form” in Site settings > Shop for this hosted version.</p>':'<form data-order><input name="name" required placeholder="Name" style="width:100%;padding:10px;margin:4px 0"><input name="email" type="email" required placeholder="Email" style="width:100%;padding:10px;margin:4px 0"><button style="margin-top:8px;padding:12px 18px;border-radius:8px;border:0;background:var(--accent);color:#fff;cursor:pointer">Place order</button><p data-status style="font-size:14px"></p></form>'):'<p style="opacity:.7;margin-top:16px">Your cart is empty.</p>')+'</div>';document.body.appendChild(d)};
badge();
document.addEventListener('click',e=>{const add=e.target.closest('[data-add]');if(add){e.preventDefault();const id=add.dataset.add,f=cart.find(i=>i.id===id);if(f)f.qty++;else cart.push({id,title:add.dataset.title,price:Number(add.dataset.price)||0,qty:1});saveCart();panel();return}
if(e.target.closest('[data-x]')||e.target.id==='cartpanel'){document.getElementById('cartpanel')?.remove();return}
const rm=e.target.closest('[data-rm]');if(rm){cart.splice(Number(rm.dataset.rm),1);saveCart();panel();return}
const a=e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');if(h.startsWith('/')&&!h.startsWith('//')){e.preventDefault();location.hash=h}else if(h.startsWith('#')&&h.length>1){e.preventDefault();const t=document.getElementById(h.slice(1));if(t)t.scrollIntoView({behavior:'smooth'})}});
document.addEventListener('submit',e=>{const f=e.target.closest('form[data-form],form[data-order]');if(!f)return;e.preventDefault();const st=f.querySelector('[data-status]')||(f.parentElement&&f.parentElement.querySelector('[data-status]'));const say=(t,ok)=>{if(st){st.textContent=t;st.style.cssText='margin-top:8px;font-size:14px;color:'+(ok?'#22c55e':'#ef4444')}};const d=Object.fromEntries(new FormData(f));
if(f.hasAttribute('data-order')){d.order=cart.map(i=>i.qty+' x '+i.title+' ('+money(i.price)+')').join('\\n');d.total=money(total());post('order',d,say,()=>{cart=[];saveCart();setTimeout(()=>document.getElementById('cartpanel')?.remove(),1200)})}else post(f.dataset.form,d,say,()=>f.reset())});`
  return `<!doctype html><html lang="${e(p.site.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${e(p.site.description)}"><title>${e(p.name)}</title><script src="https://cdn.tailwindcss.com"></script>${gf ? `<link rel="stylesheet" href="${gf}">` : ''}<style>${vars(p)}${p.site.css}${animCss}.pv-fade{animation:pf var(--d) both}.pv-slide-up{animation:ps var(--d) both}.pv-zoom{animation:pz var(--d) both}@keyframes pf{from{opacity:0}}@keyframes ps{from{opacity:0;transform:translateY(32px)}}@keyframes pz{from{opacity:0;transform:scale(.92)}}</style></head><body>${body}<script>${js}</script></body></html>`
}
