import {sortFeed,safeLink} from './core.mjs';
import {durationLabel,thumbnail} from './media.mjs';
import {channelHref,filterRows,filterDirectory,discoveryStatus} from './channel-view.mjs';
import {sourceHealth} from './scheduler.mjs';
import {displayItems} from './feed-state.mjs';
import {favoriteList,toggleFavorite,groupStreams} from './features.mjs';
let favorites=[],confirmed=[];try{favorites=favoriteList(localStorage.getItem('psr-favorites'))}catch{}
const $=id=>document.getElementById(id);let data=null,registry=[];const pageCreator=document.documentElement.dataset.creator||'';
const labels={live:'● LIVE',upcoming:'Geplant',vod:'Aufzeichnung',video:'Video',unknown:'Upload · Live-Status ungeprüft'},names={youtube:'YouTube',twitch:'Twitch'};
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
function render(){
 syncFavorites();updateDirectory();if(!data)return;
 const q=$('search').value.toLocaleLowerCase('de');
 const rows=filterRows(sortFeed(displayItems(data,Date.now()).filter(safeLink)),{creator:pageCreator||$('creator').value,days:$('days').value}).filter(x=>(!$('platform').value||x.platform===$('platform').value)&&(!$('state').value||x.state===$('state').value)&&(!$('favorites-only').checked||favorites.includes(x.creator))&&(x.title+' '+x.channel).toLocaleLowerCase('de').includes(q));
 $('feed').replaceChildren();$('status').textContent=rows.length+' Einträge · '+(data.updatedAt?'Datenstand: '+new Date(data.updatedAt).toLocaleString('de-DE'):'Noch kein Datenabruf')+(!data.sources.length?' · Noch kein Quellenabruf.':'');
 if(!rows.length)$('feed').append(el('p','Keine passenden Inhalte verfügbar.'));
 for(const group of groupStreams(rows,confirmed)){const x=group[0];const card=el('article','','item');card.id=x.id;if($('show-thumbs').checked){const src=thumbnail(x);if(src){const img=el('img','');img.src=src;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.className='thumb';card.append(img)}}card.append(el('p',labels[x.state]||x.state,x.state==='live'?'live':'meta'),el('h2',x.title),el('p',(names[x.platform]||x.platform)+' · '+x.channel+' · '+new Date(x.date).toLocaleString('de-DE')+(durationLabel(x.duration)?' · '+durationLabel(x.duration):''),'meta'));const a=el('a','Zur Originalquelle');a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';const l=el('a','Direktlink');l.href='#'+encodeURIComponent(x.id);const p=el('p','');p.append(l);const cp=channelHref(x.creator);if(cp){const ca=el('a','Kanal ansehen');ca.href=cp;p.append(document.createTextNode(' · '),ca)}card.append(a,p);for(const other of group.slice(1)){const link=el('a',names[other.platform]||other.platform);link.href=other.url;link.target='_blank';link.rel='noopener noreferrer';const anchor=el('span','');anchor.id=other.id;const item=el('p','');const direct=el('a','Direktlink');direct.href='#'+encodeURIComponent(other.id);item.append(anchor,link,document.createTextNode(' · '),direct);card.append(item)}if(x.creator){const fav=el('button',favorites.includes(x.creator)?'★ Favorit entfernen':'☆ Als Favorit speichern');fav.type='button';fav.setAttribute('aria-pressed',String(favorites.includes(x.creator)));fav.addEventListener('click',()=>{favorites=toggleFavorite(favorites,x.creator);try{localStorage.setItem('psr-favorites',JSON.stringify(favorites))}catch{}render()});card.append(fav)}$('feed').append(card)}
 const healthLabels={ok:'Abruf erfolgreich',partial:'Uploads ohne Live-Prüfung',error:'Abruf fehlgeschlagen',disabled:'Deaktiviert',pending:'Wartet auf Erstabruf',stale:'Abruf überfällig'};
 const visibleSources=pageCreator?data.sources.filter(s=>registry.some(c=>c.creator===pageCreator&&c.platform===s.platform&&c.id===s.channelId)):data.sources.filter(s=>Object.hasOwn(names,s.platform));
 const counts={};for(const s of visibleSources){const h=sourceHealth(s,Date.now());counts[h]=(counts[h]||0)+1}
 $('health').textContent=Object.entries(counts).map(([k,v])=>v+' '+healthLabels[k]).join(' · ')||'Noch keine Abrufe.';const lc=data.liveCheck;$('discovery-health').textContent=discoveryStatus(data.discovery,Date.now());$('live-health').textContent=lc&&Number.isFinite(lc.attempted)?'Letzte YouTube-Nachprüfung (alle Kanäle): '+lc.attempted+' geprüft · '+lc.confirmed+' API-bestätigt · '+lc.failed+' fehlgeschlagen · '+new Date(lc.checkedAt).toLocaleString('de-DE'):'Noch keine separate Live-Nachprüfung.';
 $('sources').replaceChildren(...visibleSources.map(s=>{const h=sourceHealth(s,Date.now());return el('li',s.name+' · '+(names[s.platform]||s.platform)+' · '+healthLabels[h]+(s.checkedAt?' · '+new Date(s.checkedAt).toLocaleString('de-DE'):'')+(s.lastSuccessAt?' · letzter erfolgreicher Abruf '+new Date(s.lastSuccessAt).toLocaleString('de-DE'):''))}));
}
for(const id of ['search','platform','state','favorites-only','show-thumbs','creator','days'])$(id).addEventListener('input',render);
try{const t=localStorage.getItem('theme');if(['dark','light'].includes(t))document.documentElement.dataset.theme=t}catch{}
$('theme').addEventListener('click',()=>{const t=document.documentElement.dataset.theme,dark=t==='dark'||t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches,next=dark?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('theme',next)}catch{}});
addEventListener('scroll',()=>$('top').hidden=scrollY<300,{passive:true});$('top').addEventListener('click',()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
try{const r=await fetch('/data/multistreams.json');if(r.ok){const v=await r.json();if(Array.isArray(v))confirmed=v}}catch{}
let loadedOnce=false,refreshing=false;
async function refresh(){if(refreshing)return;refreshing=true;try{const r=await fetch('/data/feed.json',{cache:'no-store'});if(!r.ok)throw Error();data=await r.json();if(!Array.isArray(data.items)||!Array.isArray(data.sources))throw Error();render();if(location.hash&&!loadedOnce){try{const id=decodeURIComponent(location.hash.slice(1));const target=document.getElementById(id);if(target)target.scrollIntoView();else $('status').append(document.createTextNode(' · Dieser Direktlink ist momentan nicht verfügbar.'))}catch{}}loadedOnce=true;}catch{data=null;$('feed').replaceChildren();$('status').textContent='Feed konnte nicht geladen werden.'}finally{refreshing=false}}
// Add the same controls to existing static channel pages without rewriting them.
const directory=$('channels');
const tools=el('div','','directory-tools');
const searchLabel=el('label','Kanäle suchen'),dirSearch=el('input','');dirSearch.type='search';dirSearch.placeholder='Name oder Plattform';searchLabel.append(dirSearch);
const favLabel=el('label',''),dirOnly=el('input','');dirOnly.type='checkbox';favLabel.className='favorite-filter';favLabel.append(dirOnly,document.createTextNode(' Nur favorisierte Kanäle'));
const dirCount=el('p','');dirCount.setAttribute('role','status');tools.append(searchLabel,favLabel,dirCount);directory.before(tools);
const dh=el('p','Noch keine separate Live-Suche.');dh.id='discovery-health';$('live-health').after(dh);
function updateDirectory(){const visible=new Set(filterDirectory(registry,dirSearch.value,dirOnly.checked,favorites).map(c=>c.platform+':'+c.id));let n=0;for(const li of directory.querySelectorAll('li[data-profile]')){li.hidden=!visible.has(li.dataset.profile);if(!li.hidden)n++}dirCount.textContent=n+' sichtbare Profile'}
dirSearch.addEventListener('input',updateDirectory);dirOnly.addEventListener('input',updateDirectory);
await refresh();

try{const r=await fetch('/data/channels.json');if(!r.ok)throw Error();const channels=await r.json();registry=channels.filter(c=>Object.hasOwn(names,c.platform));$('channels').replaceChildren();const seen=new Set();for(const c of [...registry].sort((a,b)=>a.name.localeCompare(b.name,'de'))){if(!channelHref(c.creator))continue;if(!seen.has(c.creator)){seen.add(c.creator);const opt=el('option',c.name);opt.value=c.creator;$('creator').append(opt)}if(pageCreator&&c.creator!==pageCreator)continue;const base=c.platform==='youtube'?'https://www.youtube.com/channel/':c.platform==='twitch'?'https://www.twitch.tv/':null;if(!base||!/^[-\w]+$/.test(c.id)||c.url!==base+c.id)continue;const li=el('li',''),a=el('a',c.name+' · '+names[c.platform]);li.dataset.profile=c.platform+':'+c.id;a.href=c.url;a.rel='noopener noreferrer';a.target='_blank';const detail=el('a','Kanalprofil');detail.href=channelHref(c.creator);detail.setAttribute('aria-label','Kanalprofil: '+c.name);li.append(detail,document.createTextNode(' · '),c.enabled?a:document.createTextNode(c.name+' · '+names[c.platform]+' · '+(c.auditStatus==='not_returned'?'Deaktiviert: API-Profil nicht gefunden':'Live-Abruf noch nicht aktiviert')));const fav=el('button',favorites.includes(c.creator)?'★':'☆');fav.type='button';fav.setAttribute('aria-label','Favorit '+c.name);fav.setAttribute('aria-pressed',String(favorites.includes(c.creator)));fav.dataset.creator=c.creator;fav.addEventListener('click',()=>{favorites=toggleFavorite(favorites,c.creator);try{localStorage.setItem('psr-favorites',JSON.stringify(favorites))}catch{}render();syncFavorites()});li.append(document.createTextNode(' '),fav);$('channels').append(li)}if(pageCreator){$('creator').value=pageCreator;$('creator').disabled=true}render()}catch{$('channels').append(el('li','Kanalverzeichnis nicht verfügbar.'))}
function syncFavorites(){for(const b of document.querySelectorAll('button[data-creator]')){const on=favorites.includes(b.dataset.creator);b.textContent=on?'★':'☆';b.setAttribute('aria-pressed',String(on))}}
addEventListener('storage',e=>{if(e.key==='psr-favorites'||e.key===null){try{favorites=favoriteList(localStorage.getItem('psr-favorites'))}catch{favorites=[]}render()}});
setInterval(()=>{if(data&&!document.hidden)render()},60000);setInterval(()=>{if(!document.hidden)refresh()},120000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
if('serviceWorker' in navigator&&location.protocol==='https:'){
 navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(registration=>{
  let lastCheck=-Infinity,checking=false,activationRequested=false,offer=null;
  function showUpdate(){
   if(!registration.waiting||offer)return;
   offer=el('button','Neue App-Version laden');offer.type='button';
   offer.setAttribute('aria-label','Neue App-Version laden; aktuelle Filter können zurückgesetzt werden');
   offer.addEventListener('click',()=>{
    if(!registration.waiting)return;
    activationRequested=true;
    registration.waiting.postMessage({type:'PSR_ACTIVATE_UPDATE'});
   });
   const header=document.querySelector('header');(header||document.body).append(offer);
  }
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(activationRequested){activationRequested=false;location.reload()}});
  function observe(worker){if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='installed')showUpdate()})}
  registration.addEventListener('updatefound',()=>observe(registration.installing));
  observe(registration.installing);showUpdate();
  async function checkUpdate(){
   if(document.hidden||navigator.onLine===false||checking||Date.now()-lastCheck<60000)return;
   checking=true;lastCheck=Date.now();try{await registration.update();showUpdate()}catch{}finally{checking=false}
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void checkUpdate()});
  for(const name of ['pageshow','focus','online'])window.addEventListener(name,()=>void checkUpdate());
  void checkUpdate();
 }).catch(()=>{});
}


// Shared navigation for existing static creator pages, without replacing their content.
const footer=document.querySelector('footer');if(footer&&!footer.querySelector('nav[aria-label="Rechtliche Informationen"]')){const nav=el('nav','');nav.setAttribute('aria-label','Rechtliche Informationen');for(const [url,label] of [['/impressum','Impressum (Entwurf)'],['/datenschutz','Datenschutz (Entwurf)'],['/melden','Melden (Entwurf)']]){if(nav.childNodes.length)nav.append(document.createTextNode(' · '));const link=el('a',label);link.href=url;nav.append(link)}footer.append(nav)}
