// A single, non-renewable pilot. No live activation in this module.
export const PILOT_STEP=300000,PILOT_RUNS=9,PILOT_HTTP=45,PILOT_KEY='psr-collection-pilot-v1';
export const PILOT_CLAIM_SQL='UPDATE collection_pilot_v1 SET start_ms=COALESCE(start_ms,?),attempts=attempts+1,last_slot=?,in_flight=1 WHERE id=1 AND (start_ms IS NULL OR start_ms=?) AND attempts<9 AND in_flight=0 AND last_slot<?';
export const PILOT_FINISH_SQL='UPDATE collection_pilot_v1 SET in_flight=0,completed=completed+1 WHERE id=1 AND start_ms=? AND last_slot=? AND in_flight=1';
export function pilotWindow(env,scheduled,now){
 if(env?.WEBSITE_RELEASE_APPROVED!=='true'||env.COLLECTION_APPROVED!=='true'||env.RELEASE_APPROVED!=='false'||env.DISCOVERY_ENABLED!=='false'||env.WEBSUB_ENABLED!=='false')return null;
 const raw=env.PSR_COLLECTION_PILOT_START,start=typeof raw==='string'?Date.parse(raw):NaN;
 if(!Number.isSafeInteger(start)||start<0||start%PILOT_STEP!==0||new Date(start).toISOString()!==raw)return null;
 const end=start+PILOT_RUNS*PILOT_STEP;
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(scheduled)||scheduled%PILOT_STEP!==0||scheduled<start||scheduled>=end||now<scheduled||now>=scheduled+PILOT_STEP)return null;
 return {start,end,slot:scheduled/PILOT_STEP,deadline:scheduled+PILOT_STEP};
}
function changes(result){if(result?.success!==true||![0,1].includes(result?.meta?.changes))throw Error('uncertain_admission');return result.meta.changes}
export async function runCollectionPilot(env,scheduled,{refresh,fetcher,clock=Date.now}){
 const window=pilotWindow(env,scheduled,clock());if(!window||!env.STATE_DB)return 'disabled';
 const {start,end,slot,deadline}=window,db=env.STATE_DB;
 let admitted;try{admitted=changes(await db.prepare(PILOT_CLAIM_SQL).bind(start,slot,start,slot).run())}catch{return 'admission_unavailable'}
 if(!admitted)return 'not_admitted';
 // The durable in_flight bit remains set on any uncertain or failed execution. No automatic retry/unlock.
 let failed=false,requests=0,reads=0,writes=0;
 function guard(){if(failed||clock()<scheduled||clock()>=deadline){failed=true;throw Error('pilot_stopped')}}
 const guardedFetch=async(input,init={})=>{
  guard();if(requests>=PILOT_HTTP){failed=true;throw Error('pilot_budget')}
  requests++;try{
   const timeout=AbortSignal.timeout(Math.max(1,Math.min(15000,deadline-clock()))),original=init.signal;
   const signal=original?AbortSignal.any([original,timeout]):timeout;
   const response=await fetcher(input,{...init,redirect:'error',signal});
   if([401,403,429].includes(response.status)){failed=true;throw Error('pilot_provider_stop')}
   guard();return response;
  }catch{failed=true;throw Error('pilot_provider_stop')}
 };
 const isolated={...env,FEED_KV:{async get(key){guard();if(key!=='feed'||++reads!==1){failed=true;throw Error('pilot_read_budget')}try{return await env.FEED_KV.get(PILOT_KEY)}catch{failed=true;throw Error('pilot_storage_stop')}},async put(key,body){guard();if(key!=='feed'||++writes!==1){failed=true;throw Error('pilot_write_budget')}try{await env.FEED_KV.put(PILOT_KEY,body,{expiration:Math.floor(end/1000)+3600})}catch{failed=true;throw Error('pilot_storage_stop')}}}};
 try{
  guard();await refresh(isolated,guardedFetch,new Date(scheduled).toISOString());guard();
  if(reads!==1||writes!==1||requests===0)throw Error('pilot_incomplete');
  if(changes(await db.prepare(PILOT_FINISH_SQL).bind(start,slot).run())!==1)throw Error('pilot_finish_uncertain');
  return 'completed';
 }catch{return 'stopped'}
}
