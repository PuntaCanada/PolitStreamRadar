import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {collectionScheduledSlot,collectionWindow,runContinuous,providerKind,STEP,RUNS,KEY} from '../scripts/continuous-collection.mjs';
const start=Date.parse('2026-12-13T00:00:00.000Z'),yt='https://www.googleapis.com/youtube/v3/videos',tw='https://api.twitch.tv/helix/videos';
function fixture(){const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../migrations/0009_collection_daily.sql',import.meta.url),'utf8'));let now=start,calls=0;const kv=[];
 const env={WEBSITE_RELEASE_APPROVED:'true',COLLECTION_APPROVED:'true',RELEASE_APPROVED:'false',DISCOVERY_ENABLED:'false',WEBSUB_ENABLED:'false',STATE_DB:{prepare(q){return {bind(...args){return {run:async()=>({success:true,meta:sql.prepare(q).run(...args)})}}}}},FEED_KV:{get:async k=>{kv.push(['read',k]);return null},put:async(k,b,o)=>{kv.push(['write',k,o])}}};
 const deps={clock:()=>now,fetcher:async()=>{calls++;return new Response('ok')},refresh:async(e,f,stamp)=>{await e.FEED_KV.get('feed');await f(yt);await e.FEED_KV.put('feed','fixture',{expiration:Math.floor(now/1000)+3600});return {sources:[{checkedAt:stamp,status:'ok'}]}}};return {env,deps,kv,sql,setNow:n=>now=n,calls:()=>calls,row:()=>sql.prepare('SELECT * FROM collection_daily_v1').get()}}
test('exact flags, no pilot or stale/future/unaligned slots; endpoint allowlist',()=>{const f=fixture();try{assert.ok(collectionWindow(f.env,start,start));for(const key of ['WEBSITE_RELEASE_APPROVED','COLLECTION_APPROVED','RELEASE_APPROVED','DISCOVERY_ENABLED','WEBSUB_ENABLED'])assert.equal(collectionWindow({...f.env,[key]:undefined},start,start),null);assert.equal(collectionWindow({...f.env,PSR_COLLECTION_PILOT_START:''},start,start),null);for(const n of [start-1,start+STEP])assert.equal(collectionWindow(f.env,start,n),null);assert.equal(collectionWindow(f.env,start+1,start+1),null);assert.equal(providerKind(yt),'youtube');assert.equal(providerKind(tw),'twitch');assert.equal(providerKind('https://www.googleapis.com/youtube/v3/search'),null);assert.equal(providerKind('https://www.youtube.com/xml/feeds/videos.xml'),'atom');assert.equal(providerKind('https://id.twitch.tv/oauth2/token',{method:'POST'}),'twitch');assert.equal(providerKind('https://evil.invalid'),null)}finally{f.sql.close()}});
test('288 admitted slots, duplicate rejected, UTC rollover and isolated TTL',async()=>{const f=fixture();try{for(let i=0;i<RUNS;i++){const t=start+i*STEP;f.setNow(t);assert.equal(await runContinuous(f.env,t,f.deps),'completed');assert.equal(await runContinuous(f.env,t,f.deps),'not_admitted')}assert.equal(f.row().attempts,288);assert.equal(f.row().completed,288);const next=start+86400000;f.setNow(next);assert.equal(await runContinuous(f.env,next,f.deps),'completed');assert.equal(f.row().attempts,1);assert.equal(f.row().completed,1);for(const [op,k,o] of f.kv){assert.equal(k,KEY);if(op==='write')assert.ok(Number.isSafeInteger(o.expiration)&&o.expiration>start/1000)}}finally{f.sql.close()}});
test('45 total and 16 YouTube attempts cap; caught errors cannot write or resume next day',async()=>{for(const [url,max] of [[tw,45],[yt,16]]){const f=fixture();try{const deps={...f.deps,refresh:async(e,g)=>{await e.FEED_KV.get('feed');for(let i=0;i<=max;i++)try{await g(url)}catch{};await e.FEED_KV.put('feed','x')}};assert.equal(await runContinuous(f.env,start,deps),'stopped');assert.equal(f.calls(),max);assert.equal(f.kv.length,1);f.setNow(start+86400000);assert.equal(await runContinuous(f.env,start+86400000,f.deps),'not_admitted');assert.equal(f.row().in_flight,1)}finally{f.sql.close()}}});
test('provider, KV, deadline, missing evidence and D1 failures fail closed',async()=>{for(const scenario of ['quota','transport','kv','expired','empty','db']){const f=fixture();try{let deps=f.deps;if(scenario==='quota')deps={...deps,fetcher:async()=>new Response(null,{status:429})};if(scenario==='transport')deps={...deps,fetcher:async()=>{throw Error('down')}};if(scenario==='kv')f.env.FEED_KV.get=async()=>{throw Error('down')};if(scenario==='expired')deps={...deps,fetcher:async()=>{f.setNow(start+STEP);return new Response('ok')}};if(scenario==='empty')deps={...deps,refresh:async(...a)=>{await f.deps.refresh(...a);return {sources:[]}}};if(scenario==='db')f.env.STATE_DB={prepare(){throw Error('down')}};assert.equal(await runContinuous(f.env,start,deps),scenario==='db'?'admission_unavailable':'stopped');if(scenario!=='empty')assert.equal(f.kv.filter(x=>x[0]==='write').length,0);if(scenario!=='db'){f.setNow(start+STEP);assert.equal(await runContinuous(f.env,start+STEP,f.deps),'not_admitted')}}finally{f.sql.close()}}});
test('parallel admission and durable stop on incomplete run',async()=>{const f=fixture();try{let finish;const hold=new Promise(r=>finish=r);const first=runContinuous(f.env,start,{...f.deps,refresh:async()=>{await hold;throw Error('aborted')}});assert.equal(await runContinuous(f.env,start,f.deps),'not_admitted');finish();assert.equal(await first,'stopped');assert.equal(f.row().attempts,1);assert.equal(f.row().completed,0)}finally{f.sql.close()}});

test('current real non-boundary scheduler timestamp maps to exactly one UTC slot, without loosening admission',async()=>{
 const actual=Date.parse('2026-12-18T18:40:47.000Z'),slot=Date.parse('2026-12-18T18:40:00.000Z'),now=actual+1303;
 const f=fixture();
 try{
  const c={cron:'*/5 * * * *',scheduledTime:actual};
  assert.equal(collectionScheduledSlot(c,now),slot);
  assert.equal(collectionScheduledSlot(c,slot+STEP),null);
  assert.equal(collectionScheduledSlot(c,actual-1),null);
  assert.equal(collectionScheduledSlot({...c,cron:'* * * * *'},now),null);
  assert.equal(collectionScheduledSlot({...c,scheduledTime:actual/1000},now),null);
  assert.equal(collectionWindow(f.env,actual,now),null); // strict core unchanged
  f.setNow(now);
  assert.equal(await runContinuous(f.env,collectionScheduledSlot(c,now),f.deps),'completed');
  assert.equal(await runContinuous(f.env,collectionScheduledSlot(c,now),f.deps),'not_admitted');
  assert.equal(f.row().attempts,1);assert.equal(f.row().completed,1);
 }finally{f.sql.close()}
});

test('safe diagnostics preserve the first HTTP failure, count attempts and keep the lock without secrets',async()=>{
 const f=fixture(),reports=[];
 try{
  const deps={...f.deps,report:d=>reports.push(d),fetcher:async()=>new Response('private response body SECRET_TOKEN',{status:403})};
  assert.equal(await runContinuous(f.env,start,deps),'stopped');
  assert.deepEqual(reports,[{code:'provider_http',provider:'youtube:videos',requests:1,youtube:1,reads:1,writes:0,status:403}]);
  assert.equal(f.row().in_flight,1);assert.equal(f.row().attempts,1);assert.equal(f.row().completed,0);
  f.setNow(start+STEP);
  assert.equal(await runContinuous(f.env,start+STEP,deps),'not_admitted');
  assert.equal(reports.length,1);assert.equal(f.kv.length,1);
 }finally{f.sql.close()}
});
test('known validation, unknown external exceptions and failing logger never leak or retry',async()=>{
 for(const [err,expected] of [['unverified_uploads','unverified_uploads'],['https://secret.invalid/?key=EXAMPLE_PRIVATE_KEY','unclassified_refresh_failure']]){
  const f=fixture(),reports=[];
  try{
   assert.equal(await runContinuous(f.env,start,{...f.deps,refresh:async()=>{throw Error(err)},report:d=>{reports.push(d);throw Error('logger failure')}}),'stopped');
   assert.equal(reports[0].code,expected);assert.equal(reports[0].requests,0);
   assert.ok(!JSON.stringify(reports).includes('EXAMPLE_PRIVATE_KEY'));
   assert.equal(f.row().completed,0);assert.equal(f.row().in_flight,1);
  }finally{f.sql.close()}
 }
});
test('network errors, KV failures, empty observations and uncertain finish are separately diagnosable',async()=>{
 for(const [scenario,code] of [['network','provider_transport_or_timeout'],['kv','kv_read_failed'],['empty','incomplete'],['finish','finish_uncertain']]){
  const f=fixture(),reports=[];
  try{
   let deps={...f.deps,report:d=>reports.push(d)};
   if(scenario==='network')deps.fetcher=async()=>{throw Error('sensitive raw network error')};
   if(scenario==='kv')f.env.FEED_KV.get=async()=>{throw Error('sensitive KV details')};
   if(scenario==='empty')deps.refresh=async(...args)=>{await f.deps.refresh(...args);return {sources:[]}};
   if(scenario==='finish'){const original=f.env.STATE_DB.prepare;f.env.STATE_DB.prepare=q=>q.startsWith('UPDATE collection_daily_v1 SET completed=')?{bind:()=>({run:async()=>{throw Error('sensitive DB error')}})}:original(q)}
   assert.equal(await runContinuous(f.env,start,deps),'stopped');
   assert.equal(reports[0].code,code);assert.ok(!JSON.stringify(reports).includes('sensitive'));
   assert.equal(f.row().in_flight,1);
  }finally{f.sql.close()}
 }
});
test('production stopped ledger row remains locked after upgrade, including on the next UTC day',async()=>{
 const f=fixture(),reports=[];
 try{
  f.sql.prepare('UPDATE collection_daily_v1 SET day=?,attempts=?,completed=?,last_slot=?,in_flight=? WHERE id=1').run(20805,1,0,5992066,1);
  for(const slot of [5992067,5992068,Math.ceil(5992066/288)*288]){
   const instant=slot*STEP;f.setNow(instant);
   assert.equal(await runContinuous(f.env,instant,{...f.deps,report:d=>reports.push(d)}),'not_admitted');
  }
  assert.equal(f.calls(),0);assert.equal(f.kv.length,0);assert.equal(reports.length,0);
  assert.equal(f.row().attempts,1);assert.equal(f.row().completed,0);assert.equal(f.row().in_flight,1);
 }finally{f.sql.close()}
});
