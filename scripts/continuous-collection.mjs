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
export async function runContinuous(env,scheduled,{refresh,fetcher,clock=Date.now}){
 const window=collectionWindow(env,scheduled,clock());if(!window||!env.STATE_DB)return 'disabled';
 const {day,slot,deadline}=window,db=env.STATE_DB;
 let admitted;try{admitted=changes(await db.prepare(CLAIM).bind(day,day,day,slot,day,slot,day).run())}catch{return 'admission_unavailable'}
 if(!admitted)return 'not_admitted';
 let failed=false,requests=0,youtube=0,reads=0,writes=0;
 function guard(){const t=clock();if(failed||t<scheduled||t>=deadline){failed=true;throw Error('collection_stopped')}}
 const bounded=async(input,init={})=>{
  guard();let kind;try{kind=providerKind(input,init)}catch{}
  if(!kind||requests>=HTTP||(kind==='youtube'&&youtube>=YOUTUBE)){failed=true;throw Error('collection_budget')}
  requests++;if(kind==='youtube')youtube++;
  try{const timeout=AbortSignal.timeout(Math.max(1,Math.min(15000,deadline-clock())));const signal=init.signal?AbortSignal.any([init.signal,timeout]):timeout;
   const response=await fetcher(input,{...init,redirect:'error',signal});if(!response.ok)throw Error('provider_status');guard();return response;
  }catch{failed=true;throw Error('provider_stop')}
 };
 const isolated={...env,FEED_KV:{async get(key){guard();if(key!=='feed'||++reads!==1){failed=true;throw Error('read_budget')}try{return await env.FEED_KV.get(KEY)}catch{failed=true;throw Error('storage_stop')}},async put(key,body,options){guard();if(key!=='feed'||++writes!==1){failed=true;throw Error('write_budget')}const expiration=options?.expiration,now=clock();if(!Number.isSafeInteger(expiration)||expiration<=Math.ceil(now/1000)+60||expiration>Math.floor(now/1000)+STAGE_TTL){failed=true;throw Error('invalid_stage_expiration')}try{await env.FEED_KV.put(KEY,body,{expiration})}catch{failed=true;throw Error('storage_stop')}}}};
 try{guard();const stamp=new Date(scheduled).toISOString();const data=await refresh(isolated,bounded,stamp);guard();
  if(reads!==1||writes!==1||requests===0||!data?.sources?.some(s=>s.checkedAt===stamp&&['ok','partial'].includes(s.status)))throw Error('incomplete');
  if(changes(await db.prepare(FINISH).bind(day,slot).run())!==1)throw Error('finish_uncertain');return 'completed';
 }catch{return 'stopped'}
}
