import {safeLink} from '../public/core.mjs';
import {checkedTime,contentTime,requireClock} from './snapshot-time.mjs';
const prefix='private-preview:v1:group:',maxBytes=262144,ttl=86400;
const code='(?:ok|separate|not_checked|credentials_missing|invalid_token|invalid_response|pagination_incomplete|identity_mismatch|identity_not_returned|timeout|budget_exhausted|request_failed|http_401|http_403|http_429|http_4xx|http_5xx)';
const diagPattern=new RegExp('^OAuth: '+code+' · Identität: '+code+' · Live: '+code+' · Archiv: '+code+'$');
const states=new Set(['live','upcoming','video','vod','unknown']);
export function privateMode(url,enabled,leanEnabled){
 const q=new URL(url).searchParams,p=q.getAll('persist'),s=q.getAll('snapshot');
 if(!p.length&&!s.length)return {persist:false,snapshot:false};
 const batches=q.getAll('batch'),mode=batches[0];
 if(batches.length!==1||!(mode==='full'&&enabled==='true'||mode==='lean'&&leanEnabled==='true')||p.length!==1||p[0]!=='1'||s.length>1||s.length===1&&s[0]!=='1')return null;
 return {persist:true,snapshot:s.length===1};
}
const signature=config=>JSON.stringify(config.map(c=>[c.platform,c.id,c.platformAccountId??null,c.name]));
function key(group,mode){if(!['full','lean'].includes(mode)||!Number.isInteger(group)||group<1||group>(mode==='lean'?20:8))throw Error('invalid_group');return (mode==='lean'?'private-preview:v2:lean:group:':prefix)+group}
function valid(payload,group,config,now,mode){
 if(mode==='lean'&&(config.length!==(group<=16?4:group===20?2:3)||config.some(c=>c.platform!==(group<=16?'youtube':'twitch'))))return false;
 if(!payload||payload.group!==group||!Array.isArray(payload.sources)||payload.sources.length!==config.length||!Array.isArray(payload.items)||payload.items.length>(mode==='lean'?200:400))return false;
 const t=checkedTime(payload.checkedAt);if(!Number.isFinite(t)||t>now+60000||now-t>ttl*1000)return false;
 const expected=new Map(config.map(c=>[c.platform+':'+c.id,c])),seen=new Map();
 for(const s of payload.sources){if(!s||typeof s!=='object'||typeof s.platform!=='string'||typeof s.id!=='string')return false;const k=s.platform+':'+s.id,c=expected.get(k);if(!c||seen.has(k)||s.name!==c.name||!['ok','partial','error'].includes(s.status)||typeof s.diagnostic!=='string'||s.diagnostic.length>200||(s.platform==='youtube'?s.diagnostic!=='':s.diagnostic!==''&&!diagPattern.test(s.diagnostic)))return false;seen.set(k,s)}
 const itemIds=new Set();for(const x of payload.items){if(!x||typeof x!=='object'||typeof x.platform!=='string'||typeof x.sourceId!=='string')return false;if(mode==='lean'&&itemIds.has(x.id))return false;itemIds.add(x.id);const k=x.platform+':'+x.sourceId,c=expected.get(k);if(!c||seen.get(k)?.status==='error'||x.name!==c.name||typeof x.id!=='string'||typeof x.title!=='string'||x.title.length>300||!states.has(x.state)||!Number.isFinite(contentTime(x.date))||!safeLink(x))return false;
  if(x.platform==='youtube'&&(x.id!=='youtube-'+x.url.slice(-11)||seen.get(k)?.status==='partial'&&x.state!=='unknown'))return false;
  if(x.platform==='twitch'&&seen.get(k)?.status==='partial'&&!(x.state==='live'&&seen.get(k).diagnostic.includes(' · Live: ok · ')||x.state==='vod'&&seen.get(k).diagnostic.endsWith(' · Archiv: ok')))return false;
  if(x.platform==='twitch'&&(!/^twitch-(stream|video)-\d+$/.test(x.id)||(x.state==='live'?x.url!=='https://www.twitch.tv/'+c.id:!/^https:\/\/www\.twitch\.tv\/videos\/\d+$/.test(x.url))))return false;
 }
 return true;
}
function projected(p){return {group:p.group,checkedAt:p.checkedAt,sources:p.sources.map(({platform,id,name,status,diagnostic})=>({platform,id,name,status,diagnostic})),items:p.items.map(({id,platform,sourceId,name,title,state,date,url})=>({id,platform,sourceId,name,title,state,date,url}))}}
export async function savePrivateGroup(kv,group,config,payload,now=Date.now(),mode='full'){
 requireClock(now);
 const k=key(group,mode);
 if(!valid(payload,group,config,now,mode)||mode==='lean'&&!payload.sources.every(s=>s.status==='ok'))throw Error('invalid_snapshot');
 const body=JSON.stringify({registry:signature(config),payload:projected(payload)});if(new TextEncoder().encode(body).length>maxBytes)throw Error('snapshot_too_large');
 await kv.put(k,body,{expirationTtl:ttl});
}
export async function inspectPrivateGroup(kv,group,config,now=Date.now(),mode='full'){
 requireClock(now);
 const raw=await kv.get(key(group,mode));
 if(raw==null)return {code:'snapshot_missing'};
 if(typeof raw!=='string'||raw.length>maxBytes||new TextEncoder().encode(raw).length>maxBytes)return {code:'snapshot_invalid'};
 let record;try{record=JSON.parse(raw)}catch{return {code:'snapshot_invalid'}}
 if(!record||typeof record!=='object'||typeof record.registry!=='string')return {code:'snapshot_invalid'};
 if(record.registry!==signature(config))return {code:'snapshot_registry_changed'};
 const t=checkedTime(record.payload?.checkedAt);if(Number.isFinite(t)&&now-t>ttl*1000)return {code:'snapshot_expired'};
 if(!valid(record.payload,group,config,now,mode)||mode==='lean'&&!record.payload.sources.every(s=>s.status==='ok'))return {code:'snapshot_invalid'};
 const p=projected(record.payload),age=now-t;
 p.items=p.items.filter(x=>!['live','upcoming'].includes(x.state)||age<=900000);
 return {payload:p};
}
export async function readPrivateGroup(kv,group,config,now=Date.now(),mode='full'){
 return (await inspectPrivateGroup(kv,group,config,now,mode)).payload??null;
}
