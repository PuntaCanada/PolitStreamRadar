import {claimLeanQuota} from './private-lean-quota.mjs';
import {privateMode,savePrivateGroup,readPrivateGroup,inspectPrivateGroup} from './private-preview-kv.mjs';
import {selectFullBatch,selectLeanBatch,fullPayload,fullBody,leanBody,fullScript} from './full-preview.mjs';
import {accessDiagnosis} from './youtube-test.mjs';
import {collect} from './collect.mjs';
import {validChannels} from '../public/feed-state.mjs';
import {budgetedFetch} from '../public/media.mjs';
import {safeLink,sortFeed} from '../public/core.mjs';
import {labels,escape,key,parsePreviewBatch,selectPreviewBatch,batchForm,previewPage,renderPreview} from './preview-ui.mjs';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Type':'text/html; charset=utf-8'};
const reply=(body,status=200,full=false,persist=false)=>{const nonce=crypto.randomUUID();return new Response(previewPage(body,nonce,full?fullScript:undefined,persist),{status,headers:{...headers,'Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; style-src 'unsafe-inline'; font-src 'none'; script-src 'nonce-"+nonce+"'"+(full?"; connect-src 'self'":"")}})};
const jsonReply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}});
const error=(status,code)=>reply('<p role="alert">'+escape(code)+'</p>',status);
export async function previewConnectionTest(request,env,fetcher=fetch,collector=collect){
 if(env.RELEASE_APPROVED!=='false'||!env.PSR_TEST_ACCESS_AUD||!env.PSR_TEST_ACCESS_ISSUER)return error(404,'test_disabled');
 if(!['GET','POST'].includes(request.method))return error(405,'method_not_allowed');
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return error(403,'origin_denied');
 const access=await accessDiagnosis(request,env,fetcher);if(access!=='access_verified')return error(403,access);
 const batch=parsePreviewBatch(request.url);if(!batch)return error(400,'invalid_batch');
 const storage=privateMode(request.url,env.PSR_PRIVATE_KV_ENABLED,env.PSR_LEAN_KV_ENABLED);
 if(!storage||storage.snapshot&&request.method!=='GET')return error(404,'private_storage_disabled');
 if(request.method==='GET'&&!storage.snapshot){
  if(batch.mode==='lean')return reply(leanBody(storage.persist,env.PSR_LEAN_KV_ENABLED==='true'),200,true,storage.persist);
  if(batch.mode==='full')return reply(storage.persist?fullBody.replace('<p id="full-status"','<p><button id="full-load" type="button" disabled>Gespeicherten Feed laden</button></p><p id="full-status"').replace('Ergebnisse bleiben nur in diesem Tab. Kein automatischer Datenabruf; bei Neuladen gehen sie verloren.','Private KV-Snapshots: 24 Stunden, Live 15 Minuten. Kein automatischer Datenabruf. Gespeicherte Daten nach Neuladen manuell laden.'):fullBody.replace('Zur einzelnen Vorschau</a>','Zur einzelnen Vorschau</a> · <a href="/_test/preview?batch=lean">CPU-schonender Gesamtfeed</a>'),200,true,storage.persist);
  return reply(batchForm(batch)+(env.PSR_PRIVATE_KV_ENABLED==='true'?'<p><a href="/_test/preview?batch=full&amp;persist=1">Private gespeicherte Vorschau</a></p>':''));
 }
 if(!storage.snapshot&&(!env.YOUTUBE_API_KEY||!env.TWITCH_CLIENT_ID||!env.TWITCH_CLIENT_SECRET))return error(503,'credentials_missing');
 try{
  const response=await env.ASSETS.fetch('https://assets.invalid/data/channels.json');
  if(!response.ok)return storage.snapshot&&batch.mode==='lean'?jsonReply({code:'registry_unavailable'},502):error(502,'registry_unavailable');
  const registry=validChannels(await response.json());
  const config=batch.mode==='lean'?selectLeanBatch(registry,batch.group):batch.mode==='full'?selectFullBatch(registry,batch.group):selectPreviewBatch(registry,batch);
  if(!config)return storage.snapshot&&batch.mode==='lean'?jsonReply({code:'registry_incomplete'},502):error(502,'registry_incomplete');
  if(batch.mode==='lean'&&storage.persist){
   try{if(!env.FEED_KV||!env.STATE_DB)throw Error('storage_unavailable');if(!await claimLeanQuota(env.STATE_DB,batch.group,storage.snapshot?'read':'write'))return jsonReply({code:'private_quota_exhausted'},429)}
   catch{return jsonReply({code:'private_quota_unavailable'},503)}
  }
  if(storage.snapshot){try{if(batch.mode==='lean'){const result=await inspectPrivateGroup(env.FEED_KV,batch.group,config,Date.now(),batch.mode);return result.payload?jsonReply(result.payload):jsonReply({code:result.code},404)}const p=await readPrivateGroup(env.FEED_KV,batch.group,config,Date.now(),batch.mode);return p?jsonReply(p):jsonReply({code:'snapshot_missing'},404)}catch{return jsonReply({code:'storage_read_failed'},503)}}
  const credentials={YOUTUBE_API_KEY:env.YOUTUBE_API_KEY,TWITCH_CLIENT_ID:env.TWITCH_CLIENT_ID,TWITCH_CLIENT_SECRET:env.TWITCH_CLIENT_SECRET};
  const now=new Date().toISOString();
  const data=await collector(config,{items:[],sources:[],archive:[]},credentials,budgetedFetch(fetcher,batch.budget),now,['full','lean'].includes(batch.mode)?{order:'browser'}:{});
  if(!Array.isArray(data?.sources)||!Array.isArray(data?.items)||data.items.length>batch.maxItems)return error(502,'invalid_collection');
  const expected=new Map(config.map(c=>[key(c.platform,c.id),c])),seen=new Map(),diagnostics=new Map();
  for(const s of data.sources){const k=key(s.platform,s.channelId);if(!expected.has(k)||seen.has(k)||!['ok','partial','error'].includes(s.status))return error(502,'invalid_collection');seen.set(k,s.status);if(s.platform==='twitch'&&s.twitchDiagnostics)diagnostics.set(k,s.twitchDiagnostics)}
  if(seen.size!==expected.size)return error(502,'invalid_collection');
  for(const x of data.items){const k=key(x.platform,x.sourceId),c=expected.get(k);if(!c||seen.get(k)==='error'||!safeLink(x)||!Object.hasOwn(labels,x.state)||typeof x.title!=='string'||typeof x.id!=='string'||!Number.isFinite(Date.parse(x.date))||(x.platform==='youtube'?x.channelId!==c.id:String(x.channelId)!==c.platformAccountId)||(seen.get(k)==='partial'&&(x.platform==='youtube'?x.state!=='unknown':!(x.state==='live'&&diagnostics.get(k)?.live==='ok'||x.state==='vod'&&diagnostics.get(k)?.archive==='ok'))))return error(502,'invalid_collection')}
  const complete=data.sources.every(s=>s.status==='ok');
  if(['full','lean'].includes(batch.mode)){
   const payload=fullPayload(batch.group,config,data,data.items,now); // collector deduplicates; browser merges/sorts.
   if(storage.persist&&(batch.mode!=='lean'||complete)){try{await savePrivateGroup(env.FEED_KV,batch.group,config,payload,Date.now(),batch.mode)}catch{return jsonReply({code:'storage_write_failed'},503)}}
   return jsonReply(payload,complete?200:502);
  }
  const items=sortFeed(data.items);
  return reply(batchForm(batch)+renderPreview(config,seen,items,complete,now,diagnostics),complete?200:502);
 }catch{return storage.snapshot&&batch.mode==='lean'?jsonReply({code:'preview_unavailable'},502):error(502,'preview_unavailable')}
}
