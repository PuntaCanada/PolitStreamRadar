// Deliberately page-local: no localStorage, cookies, service worker, network or tracking.
const $=id=>document.getElementById(id);
$('theme')?.addEventListener('click',()=>{const t=document.documentElement.dataset.theme;document.documentElement.dataset.theme=(t==='dark'||t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches)?'light':'dark'});
addEventListener('scroll',()=>{if($('top'))$('top').hidden=scrollY<300},{passive:true});
$('top')?.addEventListener('click',()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
const cards=[...document.querySelectorAll('#directory article')],favorites=new Set();
function render(){const q=($('dir-search')?.value||'').trim().toLocaleLowerCase('de'),p=$('dir-platform')?.value||'',only=$('dir-favorites')?.checked;let count=0;for(const c of cards){c.hidden=!(c.textContent.toLocaleLowerCase('de').includes(q)&&(!p||c.dataset.platform.split(' ').includes(p))&&(!only||favorites.has(c.dataset.slug)));if(!c.hidden)count++;const b=c.querySelector('.dir-fav'),on=favorites.has(c.dataset.slug);b.textContent=on?'★ Favorit':'☆ Favorit';b.setAttribute('aria-pressed',String(on))}if($('dir-count'))$('dir-count').textContent=count+(count===1?' Kanalprofil sichtbar':' Kanalprofile sichtbar')+' · Favoriten gelten nur für diese Ansicht'}
for(const id of ['dir-search','dir-platform','dir-favorites'])$(id)?.addEventListener('input',render);
for(const c of cards)c.querySelector('.dir-fav').addEventListener('click',()=>{const s=c.dataset.slug;if(favorites.has(s))favorites.delete(s);else favorites.add(s);render()});

// Expire visible observations locally; no polling or extra network requests.
function expireLive(){const now=Date.now();for(const el of document.querySelectorAll('[data-live-checked]')){const t=Date.parse(el.dataset.liveChecked);if(!Number.isFinite(t)||t>now||now-t>=900000){el.textContent='· Status unbekannt';el.classList.remove('live');el.removeAttribute('data-live-checked')}}}
expireLive();if(document.querySelector('[data-live-checked]')){setInterval(expireLive,15000);document.addEventListener('visibilitychange',expireLive);addEventListener('pageshow',expireLive)}
