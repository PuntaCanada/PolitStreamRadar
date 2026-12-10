import {safeLink} from '../public/core.mjs';
const prefix='private-preview:v1:group:',maxBytes=262144,ttl=86400;
const code='(?:ok|separate|not_checked|credentials_missing|invalid_token|invalid_response|pagination_incomplete|identity_mismatch|identity_not_returned|timeout|budget_exhausted|request_failed|http_401|http_403|http_429|http_4xx|http_5xx)';
const diagPattern=new RegExp('^OAuth: '+code+' · Identität: '+code+' · Live: '+code+' · Archiv: '+code+'$');
const states=new Set(['live','upcoming','video','vod','unknown']);
export function privateMode(url,enabled){
 const q=new URL(url).searchParams,p=q.getAll('persist'),s=q.getAll('snapshot');
 if(!p.length&&!s.length)return {persist:false,snapshot:false};
 if(enabled!=='true'||p.length!==1||p[0]!=='1'||q.get('batch')!=='full'||s.length>1||s.length===1&&s[0]!=='1')return null;
 return {persist:true,snapshot:s.length===1};
}
const signature=config=>JSON.stringify(config.map(c=>[c.platform,c.id,c.platformAccountId??null,c.name]));
function key(group){if(!Number.isInteger(group)||group<1||group>8)throw Error('invalid_group');return prefix+group}
function valid(payload,group,config,now){
 if(!payload||payload.group!==group||!Array.isArray(payload.sources)||payload.sources.length!==config.length||!Array.isArray(payload.items)||payload.items.length>400)return false;
 const t=Date.parse(payload.checkedAt);if(!Number.isFinite(t)||t>now+60000||now-t>ttl*1000)return false;
 const expected=new Map(config.map(c=>[c.platform+':'+c.id,c])),seen=new Map();
 for(const s of payload.sources){const k=s.platform+':'+s.id,c=expected.get(k);if(!c||seen.has(k)||s.name!==c.name||!['ok','partial','error'].includes(s.status)||typeof s.diagnostic!=='string'||s.diagnostic.length>200||(s.platform==='youtube'?s.diagnostic!=='':s.diagnostic!==''&&!diagPattern.test(s.diagnostic)))return false;seen.set(k,s)}
 for(const x of payload.items){const k=x.platform+':'+x.sourceId,c=expected.get(k);if(!c||seen.get(k)?.status==='error'||x.name!==c.name||typeof x.id!=='string'||typeof x.title!=='string'||x.title.length>300||!states.has(x.state)||!Number.isFinite(Date.parse(x.date))||!safeLink(x))return false;
  if(x.platform==='youtube'&&(x.id!=='youtube-'+x.url.slice(-11)||seen.get(k)?.status==='partial'&&x.state!=='unknown'))return false;
  if(x.platform==='twitch'&&seen.get(k)?.status==='partial'&&!(x.state==='live'&&seen.get(k).diagnostic.includes(' · Live: ok · ')||x.state==='vod'&&seen.get(k).diagnostic.endsWith(' · Archiv: ok')))return false;
  if(x.platform==='twitch'&&(!/^twitch-(stream|video)-\d+$/.test(x.id)||(x.state==='live'?x.url!=='https://www.twitch.tv/'+c.id:!/^https:\/\/www\.twitch\.tv\/videos\/\d+$/.test(x.url))))return false;
 }
 return true;
}
export async function savePrivateGroup(kv,group,config,payload,now=Date.now()){
 if(!valid(payload,group,config,now))throw Error('invalid_snapshot');
 const body=JSON.stringify({registry:signature(config),payload});if(new TextEncoder().encode(body).length>maxBytes)throw Error('snapshot_too_large');
 await kv.put(key(group),body,{expirationTtl:ttl});
}
export async function readPrivateGroup(kv,group,config,now=Date.now()){
 const raw=await kv.get(key(group));if(typeof raw!=='string'||raw.length>maxBytes)return null;
 let record;try{record=JSON.parse(raw)}catch{return null}
 if(record?.registry!==signature(config)||!valid(record.payload,group,config,now))return null;
 // Do not renew checkedAt. Remove expired LIVE/Geplant at read time as well as in browser.
 const p=record.payload,age=now-Date.parse(p.checkedAt);
 return {group:p.group,checkedAt:p.checkedAt,sources:p.sources.map(({platform,id,name,status,diagnostic})=>({platform,id,name,status,diagnostic})),items:p.items.filter(x=>!['live','upcoming'].includes(x.state)||age<=900000).map(({id,platform,sourceId,name,title,state,date,url})=>({id,platform,sourceId,name,title,state,date,url}))};
}
