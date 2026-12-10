import {twitchDiagnosticText} from './twitch-batch.mjs';

// A disjoint plan: 64 YouTube profiles in eight blocks, 11 Twitch profiles in three blocks.
export function selectFullBatch(registry,group){
 if(!Number.isInteger(group)||group<1||group>8)return null;
 const y=registry.filter(c=>c.enabled&&c.platform==='youtube'),t=registry.filter(c=>c.enabled&&c.platform==='twitch');
 if(y.length!==64||t.length!==11||t.some(c=>!c.platformAccountId))return null;
 return [...y.slice((group-1)*8,group*8),...t.slice((group-1)*5,group*5)];
}
export function fullPayload(group,config,data,items,now){
 const names=new Map(config.map(c=>[c.platform+':'+c.id,c.name]));
 return {group,checkedAt:now,sources:data.sources.map(s=>({platform:s.platform,id:s.channelId,name:names.get(s.platform+':'+s.channelId),status:s.status,diagnostic:s.platform==='twitch'?twitchDiagnosticText(s.twitchDiagnostics):''})),items:items.map(x=>({id:x.id,platform:x.platform,sourceId:x.sourceId,name:names.get(x.platform+':'+x.sourceId),title:x.title.slice(0,300),state:x.state,date:x.date,url:x.url}))};
}
// All data are transient. Failed retries replace the previous group rather than retaining stale LIVE claims.
export function mergeFullGroups(groups,now){
 const sources=new Map(),items=new Map(),conflicts=new Set();let completed=0,successful=0,partial=0,failed=0;
 for(const [group,batch] of groups){
  if(!batch||batch.group!==group||!Number.isFinite(Date.parse(batch.checkedAt))||Date.parse(batch.checkedAt)>now+60000)continue;
  completed++;const own=new Set();
  for(const s of batch.sources){const k=s.platform+':'+s.id;if(sources.has(k))throw Error('Overlapping groups');own.add(k);sources.set(k,{...s,checkedAt:batch.checkedAt});if(s.status==='ok')successful++;else if(s.status==='partial')partial++;else failed++}
  for(const x of batch.items){const s=sources.get(x.platform+':'+x.sourceId);if(!own.has(x.platform+':'+x.sourceId)||!s||s.status==='error')continue;
   const age=now-Date.parse(batch.checkedAt);if(age>(['live','upcoming'].includes(x.state)?900000:86400000))continue;
   if(items.has(x.id)&&items.get(x.id).sourceId!==x.sourceId)conflicts.add(x.id);else items.set(x.id,x);
  }
 }
 for(const id of conflicts)items.delete(id);
 const rank={live:0,upcoming:1,video:2,vod:2,unknown:2};
 return {completed,successful,partial,failed,sources:[...sources.values()],items:[...items.values()].sort((a,b)=>rank[a.state]-rank[b.state]||(a.state==='upcoming'?Date.parse(a.date)-Date.parse(b.date):Date.parse(b.date)-Date.parse(a.date))||a.id.localeCompare(b.id))};
}
export const fullBody='<section class="panel"><strong>Gemeinsamer privater Feed · 75 aktive Profile</strong><p class="muted">Acht Gruppen einzeln starten. Ergebnisse bleiben nur in diesem Tab. Kein automatischer Datenabruf; bei Neuladen gehen sie verloren.</p><div id="full-groups" class="controls"></div><p id="full-status" role="status">Noch keine Gruppe abgerufen.</p><details><summary>Quellenstatus</summary><ul id="full-sources" class="sources"></ul></details><p><a href="/_test/preview">Zur einzelnen Vorschau</a></p></section><section class="panel"><div class="filters"><label>Suche<input id="full-search" type="search"></label><label>Plattform<select id="full-platform"><option value="">Alle</option><option value="youtube">YouTube</option><option value="twitch">Twitch</option></select></label><label>Inhalt<select id="full-state"><option value="">Alle</option><option value="live">LIVE</option><option value="upcoming">Geplant</option><option value="video">Video</option><option value="vod">Aufzeichnung</option><option value="unknown">Unbestätigt</option></select></label><label>Kanal<select id="full-channel"><option value="">Alle</option></select></label></div><p id="full-count" role="status"></p></section><section id="full-feed" class="feed" aria-label="Gemeinsamer Feed"></section><p><button id="full-more" type="button" hidden>Weitere 100 anzeigen</button></p>';
function fullClient(){
 const get=id=>document.getElementById(id),groups=new Map(),errors=new Set(),buttons=[],clock=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',dateStyle:'medium',timeStyle:'short'});let busy=false,limit=100;
 const make=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
 const norm=s=>s.normalize('NFKC').toLocaleLowerCase('de-DE');
 const names={live:'LIVE',upcoming:'Geplant',video:'Video',vod:'Aufzeichnung',unknown:'Live-Status unbestätigt'};
 const safe=x=>typeof x.url==='string'&&(x.platform==='youtube'?/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(x.url):x.platform==='twitch'&&/^https:\/\/www\.twitch\.tv\/(?:[a-zA-Z0-9_]+|videos\/\d+)$/.test(x.url));
 function render(){
  const data=mergeFullGroups(groups,Date.now()),q=norm(get('full-search').value.trim()),p=get('full-platform').value,s=get('full-state').value,c=get('full-channel');const selected=c.value;
  c.replaceChildren(new Option('Alle',''));for(const x of data.sources)c.append(new Option(x.name+' · '+x.platform,x.platform+':'+x.id));c.value=selected;if(c.selectedIndex<0)c.value='';
  get('full-status').textContent=(data.completed===8&&data.successful===75?'Alle 75 Quellen erfolgreich. ':'Gesamtfeed noch nicht vollständig erfolgreich. ')+data.completed+'/8 Gruppen · '+data.successful+'/75 ok · '+data.partial+' teilweise · '+data.failed+' Fehler · '+errors.size+' Gruppen ohne Antwort. Live-Angaben verfallen nach 15 Minuten; keine vollständige Live-Abdeckung.';
  get('full-sources').replaceChildren(...data.sources.map(x=>make('li',x.name+' · '+x.platform+' · '+x.status+' · '+clock.format(new Date(x.checkedAt))+(x.diagnostic?' · '+x.diagnostic:''),'source')));
  const rows=data.items.filter(x=>(!q||norm(x.title+' '+x.name).includes(q))&&(!p||x.platform===p)&&(!s||x.state===s)&&(!c.value||x.platform+':'+x.sourceId===c.value)&&safe(x));
  get('full-count').textContent=Math.min(limit,rows.length)+' von '+rows.length+' passenden Inhalten · '+data.items.length+' gesamt';
  get('full-feed').replaceChildren(...rows.slice(0,limit).map(x=>{const a=make('article',''),m=make('div','','meta');m.append(make('strong',x.platform==='youtube'?'▶ YouTube':'◈ Twitch','platform'),make('span',names[x.state],'state '+x.state));const link=make('a','Zur Originalquelle ↗');link.href=x.url;link.target='_blank';link.rel='noopener noreferrer';a.append(m,make('h2',x.title),make('p',x.name,'muted'),make('small',clock.format(new Date(x.date))+' Uhr'),link);return a}));get('full-more').hidden=rows.length<=limit;
 }
 for(let g=1;g<=8;g++){
  const b=make('button','Gruppe '+g);b.type='button';buttons.push(b);get('full-groups').append(b);
  b.addEventListener('click',async()=>{if(busy)return;busy=true;buttons.forEach(x=>x.disabled=true);get('full-status').textContent='Gruppe '+g+' wird abgerufen …';
   groups.delete(g);errors.delete(g);
   try{const r=await fetch('/_test/preview?batch=full&group='+g,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error'});if(![200,502].includes(r.status)||!r.headers.get('Content-Type')?.startsWith('application/json'))throw Error();const v=await r.json();if(v.group!==g||!Array.isArray(v.sources)||v.sources.length!==8+(g<=2?5:g===3?1:0)||!Array.isArray(v.items)||v.items.length>400||!Number.isFinite(Date.parse(v.checkedAt)))throw Error();groups.set(g,v);mergeFullGroups(groups,Date.now());b.textContent='Gruppe '+g+' · '+(v.sources.every(x=>x.status==='ok')?'ok':'teilweise/Fehler');}catch{groups.delete(g);errors.add(g);b.textContent='Gruppe '+g+' · erneut versuchen';}finally{busy=false;buttons.forEach(x=>x.disabled=false);render()}
  });
 }
 for(const id of ['full-search','full-platform','full-state','full-channel'])get(id).addEventListener(id==='full-search'?'input':'change',()=>{limit=100;render()});get('full-more').addEventListener('click',()=>{limit+=100;render()});
 render();setInterval(()=>{if(!busy)render()},60000); // Only local freshness/rendering, never a provider request.
}
export const fullScript=mergeFullGroups.toString()+';('+fullClient.toString()+')();';
