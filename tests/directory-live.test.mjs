import test from 'node:test';
import assert from 'node:assert/strict';
import {publicObservations,renderDirectoryLive} from '../scripts/directory-live.mjs';
const now=Date.parse('2026-12-14T09:00:00Z'),stamp=new Date(now).toISOString();
const y={platform:'youtube',id:'UC'+'a'.repeat(22),creator:'y',name:'Y',language:'de',enabled:true,evidence:'https://example.invalid/y',verifiedAt:'2026-12-14',url:'https://www.youtube.com/channel/UC'+'a'.repeat(22)};
const t={platform:'twitch',id:'fixture',creator:'t',name:'T',language:'de',enabled:true,evidence:'https://example.invalid/t',verifiedAt:'2026-12-14',url:'https://www.twitch.tv/fixture',platformAccountId:'123'};
const row=(c,state,extra={})=>({platform:c.platform,channelId:c.id,state,status:'ok',checkedAt:stamp,...extra});
const raw=(sources,extra={})=>JSON.stringify({version:2,updatedAt:stamp,sources,...extra});
test('only approved current statuses, not extra metadata',()=>{
 const m=publicObservations(raw([row(y,'live',{title:'SECRET'}),row(t,'offline')]),[y,t],now);
 assert.deepEqual([...m],[[y.url,{state:'live',checkedAt:stamp}],[t.url,{state:'offline',checkedAt:stamp}]]);
});
test('stale future unknown and YouTube offline are not confirmed',()=>{
 for(const r of [row(y,'live',{checkedAt:new Date(now-900000).toISOString()}),row(y,'live',{checkedAt:new Date(now+1).toISOString()}),row(y,'offline'),row(y,'unknown'),row(y,'live',{status:'partial'})])assert.equal(publicObservations(raw([r]),[y,t],now).size,0);
 assert.equal(publicObservations(raw([row(y,'live')],{updatedAt:new Date(now-900000).toISOString()}),[y,t],now).size,0);
});
test('old schemas, duplicates, excluded, invalid registry sources',()=>{
 assert.equal(publicObservations(raw([row(y,'live')],{version:1}),[y,t],now).size,0);
 assert.equal(publicObservations(raw([row(y,'live'),row(y,'live')]),[y,t],now).size,0);
 assert.equal(publicObservations(raw([row(y,'live')]),[y,t],now,['y']).size,0);
 assert.equal(publicObservations(raw([row(t,'offline')]),[y],now).size,0);
 assert.equal(publicObservations('{bad',[y,t],now).size,0);
});
test('rewriter matches only original links and reads only staging key',async()=>{
 const handlers=new Map(),reads=[];
 const env={ASSETS:{fetch:async()=>({ok:true,json:async()=>[y,t]})},FEED_KV:{get:async k=>{reads.push(k);return raw([row(y,'live',{title:'SECRET'})])}}};
 const response={fixture:true},rewriter=()=>({on(k,v){handlers.set(k,v);return this},transform(r){return r}});
 assert.equal(await renderDirectoryLive(response,env,{now,rewriter}),response);
 assert.deepEqual(reads,['psr-continuous-stage-v1']);
 const run=href=>{let output='';handlers.get('main a[href]').element({getAttribute:()=>href,after:s=>{output=s}});return output};
 assert.ok(run(y.url).includes('Live bestätigt'));assert.ok(!run(y.url).includes('SECRET'));assert.ok(run(t.url).includes('unbekannt'));assert.equal(run('/channels/y'),'');
});
test('missing KV never claims offline',async()=>{
 const handlers=new Map(),rewriter=()=>({on(k,v){handlers.set(k,v);return this},transform:r=>r});
 await renderDirectoryLive({}, {ASSETS:{fetch:async()=>({ok:true,json:async()=>[y,t]})},FEED_KV:{get:async()=>{throw Error('quota')}}},{now,rewriter});
 let output='';handlers.get('main a[href]').element({getAttribute:()=>t.url,after:s=>{output=s}});assert.ok(output.includes('unbekannt'));
});
