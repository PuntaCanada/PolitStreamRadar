import test from 'node:test';
import assert from 'node:assert/strict';
import {checkedTime,contentTime} from '../scripts/snapshot-time.mjs';
import {savePrivateGroup,inspectPrivateGroup} from '../scripts/private-preview-kv.mjs';
import {decodeStoredFeed,encodeStoredFeed,FEED_MAX_BYTES} from '../scripts/stored-feed.mjs';
const now=Date.parse('2026-12-11T12:00:00Z'),iso=t=>new Date(t).toISOString();
const config=Array.from({length:4},(_,i)=>({id:'UC'+String(i).padStart(22,'0'),platform:'youtube',name:'Fixture '+i}));
const key='private-preview:v2:lean:group:1',legacy='private-preview:v1:group:1';
const make=(t=now)=>({group:1,checkedAt:iso(t),sources:config.map(c=>({id:c.id,name:c.name,platform:c.platform,status:'ok',diagnostic:''})),items:config.map((c,i)=>({id:'youtube-'+String(i).padStart(11,'0'),platform:'youtube',sourceId:c.id,name:c.name,title:'Fixture',state:i===0?'live':'video',date:iso(t),url:'https://www.youtube.com/watch?v='+String(i).padStart(11,'0')}))});
function fixture(){const m=new Map(),calls=[];let broken=false;return {m,calls,break:v=>{broken=v},kv:{get:async k=>{calls.push(['get',k]);if(broken)throw Error('offline');return m.get(k)??null},put:async(k,v,o)=>{calls.push(['put',k,o]);if(broken)throw Error('offline');m.set(k,v)}}}}
test('strict generated UTC timestamps reject coercion, calendar rollover and invalid clock',async()=>{
 for(const t of [null,0,[],{},[iso(now)],{toString:0},'2026-02-31T12:00:00Z','2026-12-11T24:00:00Z','2026-12-11','0'])assert.ok(Number.isNaN(checkedTime(t)));
 assert.equal(checkedTime('2026-12-11T12:00:00Z'),now);assert.equal(checkedTime('2026-12-11T12:00:00.1Z'),now+100);
 assert.equal(contentTime('2026-12-11T13:00:00+01:00'),now);assert.ok(Number.isNaN(contentTime([iso(now)])));assert.ok(Number.isNaN(contentTime('2026-02-31T12:00:00Z')));assert.ok(Number.isNaN(contentTime('2026-12-11T24:00:00Z')));assert.equal(contentTime('2024-02-29T12:00:00.123456Z'),Date.parse('2024-02-29T12:00:00.123Z'));
 const f=fixture();await assert.rejects(()=>savePrivateGroup(f.kv,1,config,make(),NaN,'lean'),/invalid_clock/);await assert.rejects(()=>inspectPrivateGroup(f.kv,1,config,Infinity,'lean'),/invalid_clock/);assert.equal(f.calls.length,0);
});
test('malformed stored timestamps are invalid, not transient KV failures',async()=>{
 const f=fixture();await savePrivateGroup(f.kv,1,config,make(),now,'lean');const raw=f.m.get(key);
 for(const bad of [[iso(now)],{toString:0},null,'2026-12-11','2026-02-31T12:00:00Z']){
  const r=JSON.parse(raw);r.payload.checkedAt=bad;f.m.set(key,JSON.stringify(r));assert.deepEqual(await inspectPrivateGroup(f.kv,1,config,now,'lean'),{code:'snapshot_invalid'});
  await assert.rejects(()=>savePrivateGroup(f.kv,1,config,{...make(),checkedAt:bad},now,'lean'),/invalid_snapshot/);
 }
 const r=JSON.parse(raw);r.payload.items[0].date=[iso(now)];f.m.set(key,JSON.stringify(r));assert.deepEqual(await inspectPrivateGroup(f.kv,1,config,now,'lean'),{code:'snapshot_invalid'});
});
test('both KV formats enforce UTF-8 bytes before accepting cached data',async()=>{
 const f=fixture();for(const [mode,k] of [['lean',key],['full',legacy]]){
  await savePrivateGroup(f.kv,1,config,make(),now,mode);const r=JSON.parse(f.m.get(k));r.padding='界'.repeat(100000);const raw=JSON.stringify(r);assert.ok(raw.length<262144);assert.ok(Buffer.byteLength(raw)>262144);f.m.set(k,raw);assert.deepEqual(await inspectPrivateGroup(f.kv,1,config,now,mode),{code:'snapshot_invalid'});
 }
});
test('storage failure, failed write and later restore do not renew or overwrite snapshot',async()=>{
 const f=fixture();await savePrivateGroup(f.kv,1,config,make(),now,'lean');const before=f.m.get(key);f.break(true);
 await assert.rejects(()=>inspectPrivateGroup(f.kv,1,config,now,'lean'),/offline/);await assert.rejects(()=>savePrivateGroup(f.kv,1,config,make(now+300000),now+300000,'lean'),/offline/);
 assert.equal(f.m.get(key),before);f.break(false);const p=await inspectPrivateGroup(f.kv,1,config,now+900001,'lean');assert.equal(p.payload.items.length,3);assert.equal(p.payload.checkedAt,iso(now));assert.equal(f.m.get(key),before);
 assert.deepEqual(await inspectPrivateGroup(f.kv,1,config,now+86400001,'lean'),{code:'snapshot_expired'});
});
function feed(t=now){const p=make(t);return {updatedAt:iso(t),items:p.items.map(v=>({...v,checkedAt:iso(t)})),sources:p.sources.map(s=>({platform:s.platform,channelId:s.id,status:'ok',checkedAt:iso(t),lastSuccessAt:iso(t)})),archive:[]}}
test('future public storage decoder distinguishes missing, malformed, oversized and future-dated data',()=>{
 assert.equal(decodeStoredFeed(null,now).status,'missing');assert.equal(decodeStoredFeed(JSON.stringify(feed()),now).status,'valid');
 for(const raw of ['{',JSON.stringify({...feed(),updatedAt:iso(now+60001)}),JSON.stringify({...feed(),updatedAt:[iso(now)]}),JSON.stringify({...feed(),archive:{}}),JSON.stringify({...feed(),items:[null]}),JSON.stringify({...feed(),sources:[null]}),JSON.stringify({...feed(),padding:'界'.repeat(700000)})])assert.deepEqual(decodeStoredFeed(raw,now),{status:'invalid',data:null});
 assert.equal(decodeStoredFeed(JSON.stringify(feed(now+60000)),now).status,'valid');
});
test('large multibyte archive is pruned oldest-first without dropping active rows or exceeding byte cap',()=>{
 const x=feed();x.archive=Array.from({length:30000},(_,i)=>({id:'youtube-'+String(i).padStart(11,'0')+'界'.repeat(30),lastSeen:iso(now-i*1000)}));
 const r=encodeStoredFeed(x);assert.ok(Buffer.byteLength(r.body)<=FEED_MAX_BYTES);assert.ok(r.data.archive.length<x.archive.length);assert.deepEqual(r.data.items,x.items);assert.deepEqual(r.data.sources,x.sources);assert.deepEqual(r.data.archive,x.archive.slice(0,r.data.archive.length));assert.equal(x.archive.length,30000);
 assert.throws(()=>encodeStoredFeed({...feed(),items:[{title:'界'.repeat(700000)}]}),/Feed exceeds size limit/);
});

test('corrupt identity fields and absent registry signature return permanent invalid status',async()=>{
 const f=fixture();await savePrivateGroup(f.kv,1,config,make(),now,'lean');const raw=f.m.get(key);
 for(const mutate of [r=>delete r.registry,r=>r.payload.sources[0].id={toString:0},r=>r.payload.items[0].sourceId={toString:0},r=>r.payload.items[0].platform={toString:0}]){
  const r=JSON.parse(raw);mutate(r);f.m.set(key,JSON.stringify(r));assert.deepEqual(await inspectPrivateGroup(f.kv,1,config,now,'lean'),{code:'snapshot_invalid'});
 }
});
