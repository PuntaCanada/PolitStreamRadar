import {checkedTime,contentTime,requireClock} from './snapshot-time.mjs';
import {safeLink} from '../public/core.mjs';

export const FEED_MAX_BYTES=2000000;
const encoder=new TextEncoder();
const bytes=s=>/[^\x00-\x7f]/.test(s)?encoder.encode(s).length:s.length;
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string'&&x.length>0;
const statuses=new Set(['ok','partial','error','pending','disabled','stale']);
const states=new Set(['live','upcoming','video','vod','unknown']);
const platform=x=>x==='youtube'||x==='twitch';
const id=x=>typeof x==='string'&&/^(youtube|twitch)-/.test(x);
export function emptyStoredFeed(){return {items:[],sources:[],archive:[]}}
/* Treat malformed stored JSON as invalid data, not a KV transport failure. */
export function decodeStoredFeed(raw,now){
 requireClock(now);
 if(raw==null)return {status:'missing',data:null};
 if(typeof raw!=='string'||raw.length>FEED_MAX_BYTES||bytes(raw)>FEED_MAX_BYTES)return {status:'invalid',data:null};
 let x;try{x=JSON.parse(raw)}catch{return {status:'invalid',data:null}}
 const invalid={status:'invalid',data:null};
 if(!record(x)||!Array.isArray(x.items)||!Array.isArray(x.sources)||!Array.isArray(x.archive))return invalid;
 const stamp=checkedTime(x.updatedAt);
 if(!Number.isFinite(stamp)||stamp>now+60000)return invalid;
 // A bounded, per-decode cache reuses only strictly validated string timestamps.
 const cache=new Map([[x.updatedAt,stamp]]);
 const parse=value=>{
  if(typeof value!=='string')return NaN;
  if(cache.has(value))return cache.get(value);
  const t=checkedTime(value);
  if(Number.isFinite(t)&&cache.size<256)cache.set(value,t);
  return t;
 };
 const within=t=>Number.isFinite(t)&&t<=stamp;
 const keys=new Set();
 for(const s of x.sources){
  if(!record(s)||!platform(s.platform)||!text(s.channelId)||!statuses.has(s.status)||s.status==='ok'&&s.checkedAt===null)return invalid;
  const checked=s.checkedAt===null?null:parse(s.checkedAt);
  if(checked!==null&&!within(checked))return invalid;
  if(s.lastSuccessAt!=null){const success=parse(s.lastSuccessAt);if(checked===null||!within(success)||success>checked)return invalid;}
  const key=s.platform+':'+s.channelId;if(keys.has(key))return invalid;keys.add(key);
 }
 const ids=new Set();
 for(const v of x.items){
  if(!record(v)||!platform(v.platform)||!text(v.sourceId)||!id(v.id)||!v.id.startsWith(v.platform+'-')||ids.has(v.id)||!keys.has(v.platform+':'+v.sourceId)||!text(v.title)||!states.has(v.state)||!Number.isFinite(contentTime(v.date))||!safeLink(v))return invalid;
  if(!within(parse(v.checkedAt))||v.platform==='youtube'&&v.id!=='youtube-'+v.url.slice(-11)||v.platform==='twitch'&&v.state==='live'&&v.url.toLowerCase()!=='https://www.twitch.tv/'+v.sourceId.toLowerCase())return invalid;
  ids.add(v.id);
 }
 for(const a of x.archive)if(!record(a)||!id(a.id)||!within(parse(a.lastSeen)))return invalid;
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
