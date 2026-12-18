import {STAGE_TTL} from './stage-privacy.mjs';
export const STEP=300000, RUNS=288, HTTP=45, YOUTUBE=16, KEY='psr-continuous-stage-v1';
export const CLAIM='UPDATE collection_daily_v1 SET attempts=CASE WHEN day=? THEN attempts+1 ELSE 1 END, completed=CASE WHEN day=? THEN completed ELSE 0 END, day=?, last_slot=?, in_flight=1 WHERE id=1 AND in_flight=0 AND day<=? AND last_slot<? AND (day<? OR attempts<288)';
export const FINISH='UPDATE collection_daily_v1 SET completed=completed+1,in_flight=0 WHERE id=1 AND day=? AND last_slot=? AND in_flight=1';
// Cloudflare can dispatch the existing five-minute trigger at a non-boundary
// timestamp. Only normalize a trusted, current scheduled event to its UTC slot.
// The strict admission function still rejects stale/future/duplicate slots.
export function collectionScheduledSlot(controller,now){
 const scheduled=controller?.scheduledTime;
 if(controller?.cron!=='*/5 * * * *'||!Number.isSafeInteger(scheduled)||scheduled<0||!Number.isSafeInteger(now)||scheduled>now)return null;
 const slot=Math.floor(scheduled/STEP)*STEP;
 return now<slot+STEP?slot:null;
}
export function collectionWindow(env,scheduled,now){
 if(env?.WEBSITE_RELEASE_APPROVED!=='true'||env.COLLECTION_APPROVED!=='true'||env.RELEASE_APPROVED!=='false'||env.DISCOVERY_ENABLED!=='false'||env.WEBSUB_ENABLED!=='false'||env.PSR_COLLECTION_PILOT_START!==undefined)return null;
 if(!Number.isSafeInteger(scheduled)||scheduled<0||scheduled%STEP!==0||!Number.isSafeInteger(now)||now<scheduled||now>=scheduled+STEP)return null;
 return {day:Math.floor(scheduled/86400000),slot:scheduled/STEP,deadline:scheduled+STEP};
}
function changes(r){if(r?.success!==true||![0,1].includes(r?.meta?.changes))throw Error('uncertain');return r.meta.changes}
export function providerKind(input,init={}){
 const u=new URL(input),method=init.method||'GET';
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash)return null;
 if(method==='GET'&&u.hostname==='www.googleapis.com'&&/^\/youtube\/v3\/(channels|playlistItems|videos)$/.test(u.pathname))return 'youtube';
 if(method==='GET'&&u.hostname==='www.youtube.com'&&u.pathname==='/xml/feeds/videos.xml')return 'atom';
 if(method==='POST'&&u.hostname==='id.twitch.tv'&&u.pathname==='/oauth2/token')return 'twitch';
 if(method==='GET'&&u.hostname==='api.twitch.tv'&&/^\/helix\/(users|streams|videos)$/.test(u.pathname))return 'twitch';
 return null;
}
// Only known internal codes can leave this boundary. Never log external errors,
// URLs, keys, IDs, response bodies, stack traces or arbitrary messages.
const REFRESH_FAILURES = new Set([
 'registry_unavailable','Invalid registry','Invalid channel','Invalid or duplicate ID','Invalid or duplicate platform account ID',
 'invalid_exclusions','invalid_stage','invalid_observation_time','stage_expiry_too_close',
 'twitch_registry_limit','youtube_credentials','invalid_youtube_list','incomplete_channels',
 'invalid_identity','unverified_uploads','invalid_video_id','video_identity_mismatch',
 'twitch_credentials','invalid_token','invalid_twitch_list','unverified_twitch_identity',
 'invalid_stream','no_observations','invalid_clock','stage_size','provider_json',
 'registry_json','incomplete','finish_uncertain'
]);
export async function runContinuous(env,scheduled,{refresh,fetcher,clock=Date.now,report=()=>{}}){
 const window=collectionWindow(env,scheduled,clock());if(!window||!env.STATE_DB)return 'disabled';
 const {day,slot,deadline}=window,db=env.STATE_DB;
 let admitted;try{admitted=changes(await db.prepare(CLAIM).bind(day,day,day,slot,day,slot,day).run())}catch{return 'admission_unavailable'}
 if(!admitted)return 'not_admitted';
 let failed=false,requests=0,youtube=0,reads=0,writes=0,firstFailure=null,lastProvider=null;
 function stop(code,details={}){failed=true;if(!firstFailure)firstFailure={code,...details};throw Error(code)}
 function guard(){const t=clock();if(failed||t<scheduled||t>=deadline)stop('collection_deadline_or_stopped')}
 function safeReport(error){
  const code=firstFailure?.code||(error instanceof Error&&REFRESH_FAILURES.has(error.message)?error.message:'unclassified_refresh_failure');
  const diagnostic={code,provider:firstFailure?.provider??lastProvider,requests,youtube,reads,writes};
  if(Number.isInteger(firstFailure?.status)&&firstFailure.status>=100&&firstFailure.status<=599)diagnostic.status=firstFailure.status;
  try{report(diagnostic)}catch{} // Logging failure never releases the lock.
 }
 const bounded=async(input,init={})=>{
  guard();let kind;try{kind=providerKind(input,init)}catch{}
  if(!kind||requests>=HTTP||(kind==='youtube'&&youtube>=YOUTUBE))stop('collection_budget',{provider:kind??null});
  requests++;if(kind==='youtube')youtube++;
  // Endpoint family only, no request URLs or arbitrary path fragments.
  const path=new URL(input).pathname;
  lastProvider=kind==='youtube'?'youtube:'+path.split('/').pop():kind==='twitch'?'twitch:'+path.split('/').pop():'youtube:atom';
  try{const timeout=AbortSignal.timeout(Math.max(1,Math.min(15000,deadline-clock())));const signal=init.signal?AbortSignal.any([init.signal,timeout]):timeout;
   const response=await fetcher(input,{...init,redirect:'error',signal});if(!response.ok)stop('provider_http',{provider:lastProvider,status:response.status});guard();return response;
  }catch{stop('provider_transport_or_timeout',{provider:lastProvider})}
 };
 const isolated={...env,FEED_KV:{async get(key){guard();if(key!=='feed'||++reads!==1)stop('read_budget');try{return await env.FEED_KV.get(KEY)}catch{stop('kv_read_failed')}},async put(key,body,options){guard();if(key!=='feed'||++writes!==1)stop('write_budget'); const expiration=options?.expiration,now=clock();if(!Number.isSafeInteger(expiration)||expiration<=Math.ceil(now/1000)+60||expiration>Math.floor(now/1000)+STAGE_TTL)stop('invalid_stage_expiration');try{await env.FEED_KV.put(KEY,body,{expiration})}catch{stop('kv_write_failed')}}}};
 try{guard();const stamp=new Date(scheduled).toISOString();const data=await refresh(isolated,bounded,stamp);guard();
  if(reads!==1||writes!==1||requests===0||!data?.sources?.some(s=>s.checkedAt===stamp&&['ok','partial'].includes(s.status)))throw Error('incomplete');
  try{if(changes(await db.prepare(FINISH).bind(day,slot).run())!==1)throw Error('finish_uncertain')}catch{stop('finish_uncertain')}return 'completed';
 }catch(error){safeReport(error);return 'stopped'}
}
