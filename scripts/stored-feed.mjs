import {checkedTime,contentTime,requireClock} from './snapshot-time.mjs';
import {safeLink} from '../public/core.mjs';

export const FEED_MAX_BYTES=2000000;
const bytes=s=>new TextEncoder().encode(s).length;
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string'&&x.length>0;
const statuses=new Set(['ok','partial','error','pending','disabled','stale']);
const states=new Set(['live','upcoming','video','vod','unknown']);
const platform=x=>x==='youtube'||x==='twitch';
const time=x=>Number.isFinite(checkedTime(x));
const fresh=(x,now)=>time(x)&&checkedTime(x)<=now+60000;
const id=x=>typeof x==='string'&&/^(youtube|twitch)-/.test(x);
export function emptyStoredFeed(){return {items:[],sources:[],archive:[]}}
/* Treat malformed stored JSON as invalid data, not a KV transport failure. */
export function decodeStoredFeed(raw,now){
 requireClock(now);
 if(raw==null)return {status:'missing',data:null};
 if(typeof raw!=='string'||raw.length>FEED_MAX_BYTES||bytes(raw)>FEED_MAX_BYTES)return {status:'invalid',data:null};
 let x;try{x=JSON.parse(raw)}catch{return {status:'invalid',data:null}}
 const invalid={status:'invalid',data:null};
 if(!record(x)||!Array.isArray(x.items)||!Array.isArray(x.sources)||!Array.isArray(x.archive)||!fresh(x.updatedAt,now))return invalid;
 const stamp=checkedTime(x.updatedAt);
 const keys=new Set();
 for(const s of x.sources){
  if(!record(s)||!platform(s.platform)||!text(s.channelId)||!statuses.has(s.status)||s.checkedAt!==null&&!fresh(s.checkedAt,now)||s.status==='ok'&&s.checkedAt===null||s.lastSuccessAt!=null&&!fresh(s.lastSuccessAt,now))return invalid;
  if(s.checkedAt!==null&&checkedTime(s.checkedAt)>stamp||s.lastSuccessAt!=null&&(s.checkedAt===null||checkedTime(s.lastSuccessAt)>checkedTime(s.checkedAt)))return invalid;
  const key=s.platform+':'+s.channelId;if(keys.has(key))return invalid;keys.add(key);
 }
 const ids=new Set();
 for(const v of x.items){
  if(!record(v)||!platform(v.platform)||!text(v.sourceId)||!id(v.id)||!v.id.startsWith(v.platform+'-')||ids.has(v.id)||!keys.has(v.platform+':'+v.sourceId)||!text(v.title)||!states.has(v.state)||!Number.isFinite(contentTime(v.date))||!fresh(v.checkedAt,now)||!safeLink(v))return invalid;
  if(checkedTime(v.checkedAt)>stamp||v.platform==='youtube'&&v.id!=='youtube-'+v.url.slice(-11)||v.platform==='twitch'&&v.state==='live'&&v.url.toLowerCase()!=='https://www.twitch.tv/'+v.sourceId.toLowerCase())return invalid;
  ids.add(v.id);
 }
 for(const a of x.archive)if(!record(a)||!id(a.id)||!fresh(a.lastSeen,now)||checkedTime(a.lastSeen)>stamp)return invalid;
 return {status:'valid',data:x};
}
/* Retain all current items and sources. Only oldest historical archive metadata
   may be discarded to satisfy the existing byte cap. Never write a partial active feed. */
export function encodeStoredFeed(data){
 const raw=JSON.stringify(data);
 if(bytes(raw)<=FEED_MAX_BYTES)return {body:raw,data};
 if(!Array.isArray(data.archive))throw Error('invalid_archive');
 const base={...data,archive:[]},empty=JSON.stringify(base);
 const remaining=FEED_MAX_BYTES-bytes(empty);
 if(remaining<0)throw Error('Feed exceeds size limit');
 const sorted=data.archive.map(row=>({row,stamp:checkedTime(row.lastSeen)})).sort((a,b)=>b.stamp-a.stamp||a.row.id.localeCompare(b.row.id));
 const archive=[];let used=0;
 for(const {row} of sorted){const size=bytes(JSON.stringify(row))+(archive.length?1:0);if(used+size>remaining)break;archive.push(row);used+=size}
 const next={...base,archive},body=JSON.stringify(next);
 if(bytes(body)>FEED_MAX_BYTES)throw Error('Feed exceeds size limit');
 return {body,data:next};
}
