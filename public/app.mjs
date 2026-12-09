import {sortFeed,safeLink} from './core.mjs';
const $=id=>document.getElementById(id);let data=null;
const labels={live:'● LIVE',upcoming:'Geplant',vod:'Aufzeichnung',video:'Video'},names={youtube:'YouTube',twitch:'Twitch',kick:'Kick'};
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
function render(){
 if(!data)return;
 const q=$('search').value.toLocaleLowerCase('de');
 const rows=sortFeed(data.items.filter(safeLink)).filter(x=>(!$('platform').value||x.platform===$('platform').value)&&(!$('state').value||x.state===$('state').value)&&(x.title+' '+x.channel).toLocaleLowerCase('de').includes(q));
 $('feed').replaceChildren();$('status').textContent=rows.length+' Einträge · '+(data.updatedAt?'Datenstand: '+new Date(data.updatedAt).toLocaleString('de-DE'):'Noch kein Datenabruf')+(!data.sources.length?' · Keine Kanäle freigegeben.':'');
 if(!rows.length)$('feed').append(el('p','Keine passenden Inhalte verfügbar.'));
 for(const x of rows){const card=el('article','','item');card.id=x.id;card.append(el('p',labels[x.state]||x.state,x.state==='live'?'live':'meta'),el('h2',x.title),el('p',(names[x.platform]||x.platform)+' · '+x.channel+' · '+new Date(x.date).toLocaleString('de-DE'),'meta'));const a=el('a','Zur Originalquelle');a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';const l=el('a','Direktlink');l.href='#'+encodeURIComponent(x.id);const p=el('p','');p.append(l);card.append(a,p);$('feed').append(card)}
 $('sources').replaceChildren(...data.sources.map(s=>el('li',s.name+' · '+(names[s.platform]||s.platform)+' · '+(s.status==='ok'?'Abruf erfolgreich':s.message||'Abruf fehlgeschlagen'))));
}
for(const id of ['search','platform','state'])$(id).addEventListener('input',render);
try{const t=localStorage.getItem('theme');if(['dark','light'].includes(t))document.documentElement.dataset.theme=t}catch{}
$('theme').addEventListener('click',()=>{const t=document.documentElement.dataset.theme,dark=t==='dark'||t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches,next=dark?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('theme',next)}catch{}});
addEventListener('scroll',()=>$('top').hidden=scrollY<300,{passive:true});$('top').addEventListener('click',()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
try{const r=await fetch('/data/feed.json',{cache:'no-store'});if(!r.ok)throw Error();data=await r.json();if(!Array.isArray(data.items)||!Array.isArray(data.sources))throw Error();render();if(location.hash){try{document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()}catch{}}}catch{$('status').textContent='Feed konnte nicht geladen werden.'}
