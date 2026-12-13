import {checkedTime,requireClock} from './snapshot-time.mjs';
// Private staging only; never authorizes public feed distribution.
export const RETENTION=Object.freeze({youtube:86400000,twitch:82800000});
export const STAGE_TTL=3600;
const MARGIN=120000;
const expiry=(platform,value)=>Object.hasOwn(RETENTION,platform)?checkedTime(value)+RETENTION[platform]:NaN;
const fresh=(platform,value,now)=>checkedTime(value)<=now&&expiry(platform,value)>now+MARGIN;
const key=(platform,id)=>platform+':'+id;
// A reviewed exclusion applies across all platforms of a creator.
export function collectionRegistry(config,excluded=[]){
 if(!Array.isArray(excluded)||excluded.some(s=>typeof s!=='string'||!/^[a-z0-9-]{1,100}$/.test(s)))throw Error('invalid_exclusions');
 const blocked=new Set(excluded);
 return config.filter(c=>c.enabled&&!blocked.has(c.creator));
}
export function projectStage(data,config,now){
 requireClock(now);
 const allowed=new Map(config.filter(c=>c.enabled).map(c=>[key(c.platform,c.id),c]));
 const sources=[],sourceKeys=new Set(),items=[];
 for(const s of data.sources||[]){
  const k=key(s.platform,s.channelId);
  if(!allowed.has(k)||sourceKeys.has(k))continue;
  if(s.checkedAt!==null&&!fresh(s.platform,s.checkedAt,now))continue;
  if(s.checkedAt===null&&s.status!=='pending')continue;
  sources.push({platform:s.platform,channelId:s.channelId,status:s.status,checkedAt:s.checkedAt,lastSuccessAt:s.checkedAt!==null&&fresh(s.platform,s.lastSuccessAt,now)&&checkedTime(s.lastSuccessAt)<=checkedTime(s.checkedAt)?s.lastSuccessAt:null});
  sourceKeys.add(k);
 }
 for(const x of data.items||[]){
  const k=key(x.platform,x.sourceId),c=allowed.get(k);
  if(!c||!sourceKeys.has(k)||!fresh(x.platform,x.checkedAt,now))continue;
  const row={id:x.id,platform:x.platform,sourceId:x.sourceId,creator:c.creator,title:x.title,channel:x.channel,state:x.state,date:x.date,url:x.url,checkedAt:x.checkedAt};
  if(Number.isSafeInteger(x.duration)&&x.duration>=0)row.duration=x.duration;
  for(const field of ['liveCheckedAt','liveAttemptAt'])if(fresh(x.platform,x[field],now))row[field]=x[field];
  items.push(row);
 }
 // Archive IDs have no reliable source association for targeted erasure; drop all.
 return {updatedAt:data.updatedAt,items,sources,archive:[]};
}
// Absolute logical KV expiry, not a guarantee of physical infrastructure erasure.
export function stageExpiration(data,now){
 requireClock(now);let limit=now+STAGE_TTL*1000;
 for(const [rows,fields] of [[data.items,['checkedAt','liveCheckedAt','liveAttemptAt']],[data.sources,['checkedAt','lastSuccessAt']]]){
  for(const row of rows)for(const field of fields){
   if(row[field]==null)continue;
   const until=expiry(row.platform,row[field]);
   if(!Number.isFinite(until)||checkedTime(row[field])>now)throw Error('invalid_stage_timestamp');
   limit=Math.min(limit,until);
  }
 }
 const seconds=Math.floor(limit/1000);
 if(seconds<=Math.ceil(now/1000)+60)throw Error('stage_expiry_too_close');
 return seconds;
}
