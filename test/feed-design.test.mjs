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
function browser(){
 const el=()=>({value:'',children:[],handlers:{},attrs:{},dataset:{},selectedIndex:0,disabled:true,append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},addEventListener(e,fn){this.handlers[e]=fn},setAttribute(k,v){this.attrs[k]=v}});
 const fields=Object.fromEntries(['full-groups','full-refresh','full-load','full-retry','full-diagnostics','full-storage','full-status','full-sources','full-search','full-platform','full-state','full-channel','full-count','full-feed','full-more','full-empty','full-metric-live','full-metric-upcoming','full-metric-items','full-metric-sources','full-reset',...['all','live','upcoming','video','vod'].map(x=>'full-quick-'+x),...Array.from({length:20},(_,i)=>'full-group-'+(i+1))].map(id=>[id,el()]));
 fields['full-groups'].dataset.mode='lean';const calls=[];let tick;
 vm.runInNewContext(fullScript,{document:{getElementById:id=>fields[id]??null,createElement:()=>el()},Option:function(text,value){this.text=text;this.value=value},fetch:async(url,opt)=>{const g=Number(url.match(/group=(\d+)/)[1]);calls.push([g,opt.method]);const cs=selectLeanBatch(registry,g),date=new Date().toISOString(),items=Array.from({length:g<=16?65:g===20?8:2},(_,i)=>{const c=cs[i%cs.length],state=g<=16?(g===1&&i===0?'live':g===1&&i===1?'upcoming':'video'):'vod';return {id:g+'-'+i,platform:c.platform,sourceId:c.id,name:c.name,title:'Fixture '+g+' '+i,state,date,url:c.platform==='youtube'?'https://www.youtube.com/watch?v='+String(g*100+i).padStart(11,'0'):'https://www.twitch.tv/videos/'+(g*100+i)}});return {status:200,headers:{get:()=> 'application/json'},json:async()=>({group:g,checkedAt:date,sources:cs.map(c=>({id:c.id,name:c.name,platform:c.platform,status:'ok'})),items})}},setInterval:fn=>{tick=fn}});
 return {fields,calls,tick:()=>tick(),click:id=>fields[id].handlers.click(),change:(id,v,event='change')=>{fields[id].value=v;fields[id].handlers[event]()}};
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
