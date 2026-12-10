import {sortFeed,safeLink} from './core.mjs';
import {displayItems} from './feed-state.mjs';
import {favoriteList,toggleFavorite,groupStreams} from './features.mjs';
let favorites=[],confirmed=[];try{favorites=favoriteList(localStorage.getItem('psr-favorites'))}catch{}
const $=id=>document.getElementById(id);let data=null;
const labels={live:'● LIVE',upcoming:'Geplant',vod:'Aufzeichnung',video:'Video'},names={youtube:'YouTube',twitch:'Twitch',kick:'Kick'};
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
function render(){
 if(!data)return;
 const q=$('search').value.toLocaleLowerCase('de');
 const rows=sortFeed(displayItems(data,Date.now()).filter(safeLink)).filter(x=>(!$('platform').value||x.platform===$('platform').value)&&(!$('state').value||x.state===$('state').value)&&(!$('favorites-only').checked||favorites.includes(x.creator))&&(x.title+' '+x.channel).toLocaleLowerCase('de').includes(q));
 $('feed').replaceChildren();$('status').textContent=rows.length+' Einträge · '+(data.updatedAt?'Datenstand: '+new Date(data.updatedAt).toLocaleString('de-DE'):'Noch kein Datenabruf')+(!data.sources.length?' · Noch kein Quellenabruf.':'');
 if(!rows.length)$('feed').append(el('p','Keine passenden Inhalte verfügbar.'));
 for(const group of groupStreams(rows,confirmed)){const x=group[0];const card=el('article','','item');card.id=x.id;card.append(el('p',labels[x.state]||x.state,x.state==='live'?'live':'meta'),el('h2',x.title),el('p',(names[x.platform]||x.platform)+' · '+x.channel+' · '+new Date(x.date).toLocaleString('de-DE'),'meta'));const a=el('a','Zur Originalquelle');a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';const l=el('a','Direktlink');l.href='#'+encodeURIComponent(x.id);const p=el('p','');p.append(l);card.append(a,p);for(const other of group.slice(1)){const link=el('a',names[other.platform]||other.platform);link.href=other.url;link.target='_blank';link.rel='noopener noreferrer';const anchor=el('span','');anchor.id=other.id;const item=el('p','');item.append(anchor,link);card.append(item)}if(x.creator){const fav=el('button',favorites.includes(x.creator)?'★ Favorit entfernen':'☆ Als Favorit speichern');fav.type='button';fav.setAttribute('aria-pressed',String(favorites.includes(x.creator)));fav.addEventListener('click',()=>{favorites=toggleFavorite(favorites,x.creator);try{localStorage.setItem('psr-favorites',JSON.stringify(favorites))}catch{}render()});card.append(fav)}$('feed').append(card)}
 $('sources').replaceChildren(...data.sources.map(s=>el('li',s.name+' · '+(names[s.platform]||s.platform)+' · '+(s.status==='ok'?'Abruf erfolgreich':s.message||'Abruf fehlgeschlagen'))));
}
for(const id of ['search','platform','state','favorites-only'])$(id).addEventListener('input',render);
try{const t=localStorage.getItem('theme');if(['dark','light'].includes(t))document.documentElement.dataset.theme=t}catch{}
$('theme').addEventListener('click',()=>{const t=document.documentElement.dataset.theme,dark=t==='dark'||t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches,next=dark?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('theme',next)}catch{}});
addEventListener('scroll',()=>$('top').hidden=scrollY<300,{passive:true});$('top').addEventListener('click',()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
try{const r=await fetch('/data/multistreams.json');if(r.ok){const v=await r.json();if(Array.isArray(v))confirmed=v}}catch{}
async function refresh(){try{const r=await fetch('/data/feed.json',{cache:'no-store'});if(!r.ok)throw Error();data=await r.json();if(!Array.isArray(data.items)||!Array.isArray(data.sources))throw Error();render();if(location.hash){try{const id=decodeURIComponent(location.hash.slice(1));const target=document.getElementById(id);if(target)target.scrollIntoView();else $('status').append(document.createTextNode(' · Dieser Direktlink ist momentan nicht verfügbar.'))}catch{}}}catch{data=null;$('feed').replaceChildren();$('status').textContent='Feed konnte nicht geladen werden.'}}
await refresh();

try{const r=await fetch('/data/channels.json');if(!r.ok)throw Error();const channels=await r.json();for(const c of channels){const base=c.platform==='youtube'?'https://www.youtube.com/channel/':c.platform==='twitch'?'https://www.twitch.tv/':c.platform==='kick'?'https://kick.com/':null;if(!base||!/^[-\w]+$/.test(c.id)||c.url!==base+c.id)continue;const li=el('li',''),a=el('a',c.name+' · '+names[c.platform]);a.href=c.url;a.rel='noopener noreferrer';a.target='_blank';li.append(a,document.createTextNode(c.enabled?'':' · Live-Abruf noch nicht aktiviert'));const fav=el('button',favorites.includes(c.creator)?'★':'☆');fav.type='button';fav.setAttribute('aria-label','Favorit '+c.name);fav.setAttribute('aria-pressed',String(favorites.includes(c.creator)));fav.dataset.creator=c.creator;fav.addEventListener('click',()=>{favorites=toggleFavorite(favorites,c.creator);try{localStorage.setItem('psr-favorites',JSON.stringify(favorites))}catch{}render();syncFavorites()});li.append(document.createTextNode(' '),fav);$('channels').append(li)}}catch{$('channels').append(el('li','Kanalverzeichnis nicht verfügbar.'))}
function syncFavorites(){for(const b of document.querySelectorAll('button[data-creator]')){const on=favorites.includes(b.dataset.creator);b.textContent=on?'★':'☆';b.setAttribute('aria-pressed',String(on))}}
setInterval(()=>{if(data)render();syncFavorites()},60000);setInterval(refresh,120000);

