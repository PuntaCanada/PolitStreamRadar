import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {leanBody,fullBody,fullScript,selectLeanBatch} from '../scripts/full-preview.mjs';
import {previewAppearanceCSS} from '../scripts/preview-appearance.mjs';
const registry=[...Array.from({length:64},(_,i)=>({id:'y'+i,platform:'youtube',name:'Y'+i,enabled:true})),...Array.from({length:11},(_,i)=>({id:'t'+i,platform:'twitch',name:'T'+i,enabled:true,platformAccountId:String(i+1)}))];
test('persistent Lean keeps one visible KV load and collapses technical controls by default',()=>{
 const html=leanBody(true,true),open=html.indexOf('<details id="full-admin"'),close=html.indexOf('</details><p id="full-status"');
 assert.ok(open>0&&close>open);
 assert.match(html,/<details id="full-admin" class="feed-admin"><summary>/);
 assert.doesNotMatch(html,/<details open/);
 assert.equal((html.match(/id="full-load"/g)||[]).length,1);
 assert.ok(html.indexOf('id="full-load"')<open);
 for(const id of ['full-group-1','full-group-20','full-refresh','full-retry','full-diagnostics'])assert.ok(html.indexOf('id="'+id+'"')>open&&html.indexOf('id="'+id+'"')<close);
 assert.ok(html.indexOf('id="full-status"')>close);
 assert.doesNotMatch(leanBody(false,false),/id="full-load"|id="full-admin"/);
 assert.doesNotMatch(fullBody,/id="full-admin"/);
});
function browser(transform=(v)=>v){
 let now=Date.now(),doc;const el=()=>({value:'',children:[],handlers:{},attrs:{},dataset:{},selectedIndex:0,disabled:true,append(...x){this.children.push(...x);for(const c of x)c.parent=this},replaceChildren(...x){this.children=[];this.append(...x)},addEventListener(e,fn){this.handlers[e]=fn},setAttribute(k,v){this.attrs[k]=v},get lastElementChild(){return this.children.at(-1)},contains(e){return !!e&&(this===e||this.children.some(c=>c.contains?.(e)))},closest(){return this.parent},focus(){doc.activeElement=this}});
 const fields=Object.fromEntries(['full-groups','full-refresh','full-load','full-retry','full-diagnostics','full-storage','full-status','full-sources','full-search','full-platform','full-state','full-channel','full-count','full-feed','full-more','full-empty','full-metric-live','full-metric-upcoming','full-metric-items','full-metric-sources','full-reset',...['all','live','upcoming','video','vod'].map(x=>'full-quick-'+x),...Array.from({length:20},(_,i)=>'full-group-'+(i+1))].map(id=>[id,el()]));
 fields['full-groups'].dataset.mode='lean';const calls=[];let tick;
 doc={getElementById:id=>fields[id]??null,createElement:()=>el(),activeElement:null,handlers:{},addEventListener(e,fn){this.handlers[e]=fn}};
 class Clock extends Date{static now(){return now}constructor(...args){super(...(args.length?args:[now]))}}
 vm.runInNewContext(fullScript,{document:doc,Date:Clock,Option:function(text,value){this.text=text;this.value=value},fetch:async(url,opt)=>{const g=Number(url.match(/group=(\d+)/)[1]);calls.push([g,opt.method]);const cs=selectLeanBatch(registry,g),date=new Date(now).toISOString(),items=Array.from({length:g<=16?65:g===20?8:2},(_,i)=>{const c=cs[i%cs.length],state=g<=16?(g===1&&i===0?'live':g===1&&i===1?'upcoming':'video'):'vod';return {id:g+'-'+i,platform:c.platform,sourceId:c.id,name:c.name,title:'Fixture '+g+' '+i,state,date,url:c.platform==='youtube'?'https://www.youtube.com/watch?v='+String(g*100+i).padStart(11,'0'):'https://www.twitch.tv/videos/'+(g*100+i)}});return {status:200,headers:{get:()=> 'application/json'},json:async()=>transform({group:g,checkedAt:date,sources:cs.map(c=>({id:c.id,name:c.name,platform:c.platform,status:'ok'})),items})}},setInterval:fn=>{tick=fn}});
 return {fields,calls,doc,advance:ms=>{now+=ms;tick()},foreground:ms=>{now+=ms;doc.handlers.visibilitychange()},tick:()=>tick(),click:id=>fields[id].handlers.click(),change:(id,v,event='change')=>{fields[id].value=v;fields[id].handlers[event]()}};
}
test('quick filters, select, reset and pagination use only loaded fixtures; German counts',async()=>{
 const b=browser(),f=b.fields;assert.equal(b.calls.length,0);await b.click('full-load');assert.equal(b.calls.length,20);assert.ok(b.calls.every(x=>x[1]==='GET'));
 assert.equal(f['full-metric-items'].textContent,'1.054');assert.match(f['full-count'].textContent,/100 von 1\.054/);
 await b.click('full-quick-live');assert.equal(f['full-state'].value,'live');assert.equal(f['full-quick-live'].attrs['aria-pressed'],'true');assert.equal(f['full-feed'].children.length,1);
 b.change('full-state','upcoming');assert.equal(f['full-quick-upcoming'].attrs['aria-pressed'],'true');assert.equal(f['full-quick-live'].attrs['aria-pressed'],'false');
 await b.click('full-quick-vod');assert.equal(f['full-feed'].children.length,14);assert.ok(f['full-feed'].children.every(x=>x.dataset.platform==='twitch'&&x.children[0].children[0].className==='platform platform-twitch'));
 b.change('full-platform','youtube');assert.equal(f['full-empty'].hidden,false);
 await b.click('full-reset');assert.equal(f['full-quick-all'].attrs['aria-pressed'],'true');assert.equal(f['full-reset'].disabled,true);assert.equal(f['full-feed'].children.length,100);
 await b.click('full-more');assert.equal(f['full-feed'].children.length,200);
 b.change('full-search','Fixture 1 0','input');assert.equal(f['full-feed'].children.length,1);
 assert.equal(f['full-feed'].children[0].children.at(-1).rel,'noopener noreferrer');
 b.tick();assert.equal(b.calls.length,20);
});
test('new layout keeps native focus, responsive controls and local platform styling',()=>{assert.match(previewAppearanceCSS,/feed-card>a\{align-self:end/);assert.match(previewAppearanceCSS,/platform-youtube/);assert.match(previewAppearanceCSS,/platform-twitch/);assert.match(previewAppearanceCSS,/aria-pressed=true/);assert.doesNotMatch(previewAppearanceCSS,/@import|url\(/)});

test('minute tick preserves DOM and focus until real expiry; then restores surviving link or focuses result count',async()=>{
 const b=browser(),f=b.fields;await b.click('full-load');const feed=f['full-feed'],link=feed.children[2].lastElementChild;link.focus();const card=feed.children[2];b.advance(60000);assert.equal(feed.children[2],card);assert.equal(b.doc.activeElement,link);
 assert.match(link.attrs['aria-label'],/^Zur Originalquelle: Fixture /);
 b.advance(840001);assert.equal(f['full-metric-live'].textContent,'0');assert.equal(f['full-metric-upcoming'].textContent,'0');assert.equal(b.doc.activeElement.attrs['aria-label'],link.attrs['aria-label']);assert.notEqual(b.doc.activeElement,link);
 b.advance(85500000);assert.equal(f['full-metric-items'].textContent,'0');assert.equal(b.doc.activeElement,f['full-count']);assert.equal(b.calls.length,20);
});
test('whitespace query can be reset and hidden final pagination control does not strand focus',async()=>{
 const b=browser(),f=b.fields;await b.click('full-load');b.change('full-search','   ','input');assert.equal(f['full-reset'].disabled,false);f['full-reset'].focus();await b.click('full-reset');assert.equal(f['full-search'].value,'');assert.equal(b.doc.activeElement,f['full-search']);
 await b.click('full-quick-vod');assert.equal(f['full-more'].hidden,true);await b.click('full-reset');for(let i=0;i<10;i++){f['full-more'].focus();await b.click('full-more');assert.equal(b.doc.activeElement,f['full-feed'].children[(i+1)*100].lastElementChild)}assert.equal(f['full-more'].hidden,true);assert.equal(b.calls.length,20);
});
test('control boundaries meet 3:1 contrast against their light and dark adjacent surfaces',()=>{
 const lum=hex=>{const c=hex.match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
 for(const [a,b] of [['64748b','ffffff'],['64748b','eef3f8'],['64748b','f4f6fa'],['71839b','1b2638'],['71839b','142033'],['71839b','111827']]){const x=lum(a),y=lum(b);assert.ok((Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=3)}
 assert.match(previewAppearanceCSS,/--control-line:#64748b/);assert.match(previewAppearanceCSS,/--control-line:#71839b/);assert.match(previewAppearanceCSS,/aria-pressed=true\]\{border-color:var\(--control-line\);text-decoration:underline/);
});

test('unloaded and expired groups have truthful counts, historical diagnosis and manual recovery',async()=>{
 const b=browser(),f=b.fields;assert.match(f['full-status'].textContent,/20 Gruppen nicht geladen/);
 await b.click('full-group-5');assert.match(f['full-status'].textContent,/19 Gruppen nicht geladen/);
 await b.click('full-load');assert.equal(b.calls.length,21);assert.match(f['full-status'].textContent,/0 Gruppen nicht geladen/);
 b.advance(86400000);assert.match(f['full-status'].textContent,/20\/20 Gruppen/);
 b.foreground(1);assert.match(f['full-status'].textContent,/0\/20 Gruppen.*20 Gruppen nicht geladen.*20 abgelaufen/);
 assert.equal(f['full-group-5'].textContent,'YT 5 · abgelaufen');assert.match(f['full-storage'].textContent,/abgelaufen/);assert.match(f['full-diagnostics'].children[0].textContent,/HTTP 200.*lokal abgelaufen/);
 assert.equal(f['full-retry'].disabled,false);assert.equal(b.calls.length,21);
 await b.click('full-group-5');assert.match(f['full-status'].textContent,/1\/20 Gruppen.*19 Gruppen nicht geladen.*19 abgelaufen/);assert.equal(f['full-group-5'].textContent,'YT 5 · gespeichert');assert.equal(b.calls.length,22);assert.ok(b.calls.every(x=>x[1]==='GET'));
});
test('live and upcoming TTL exact boundary, video archives remain and foreground expiry never fetches',async()=>{
 const b=browser(),f=b.fields;await b.click('full-group-1');assert.equal(f['full-metric-live'].textContent,'1');assert.equal(f['full-metric-upcoming'].textContent,'1');
 b.advance(900000);assert.equal(f['full-metric-live'].textContent,'1');b.foreground(1);
 assert.equal(f['full-metric-live'].textContent,'0');assert.equal(f['full-metric-upcoming'].textContent,'0');assert.equal(f['full-metric-items'].textContent,'63');assert.equal(f['full-group-1'].textContent,'YT 1 · gespeichert');assert.equal(b.calls.length,1);
});
test('malformed group content rejected before metrics or DOM; other groups recover independently',async()=>{
 const b=browser(v=>v.group===1?{...v,items:[{...v.items[0],url:'javascript:alert(1)'}]}:v.group===2?{...v,sources:v.sources.map((s,i)=>i?s:{...s,status:'fake'})}:v.group===3?{...v,items:[{...v.items[0],name:'wrong'}]}:v),f=b.fields;
 await b.click('full-load');assert.equal(b.calls.length,20);assert.match(f['full-status'].textContent,/17\/20 Gruppen.*3 Gruppen nicht geladen/);assert.match(f['full-diagnostics'].children[0].textContent,/Gruppeninhalt ungültig/);assert.equal(f['full-metric-items'].textContent,'859');assert.ok(f['full-feed'].children.every(c=>!c.lastElementChild.href.startsWith('javascript:')));assert.ok(b.calls.every(x=>x[1]==='GET'));
});
