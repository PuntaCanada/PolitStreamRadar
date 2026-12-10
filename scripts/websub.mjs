export function parseWebSubHint(xml,allow){
 if(typeof xml!=="string"||xml.length>32768||/<!DOCTYPE|<!ENTITY/i.test(xml)||!/<feed(?:\s|>)/.test(xml)||!/<\/feed>\s*$/.test(xml)||!xml.includes('xmlns="http://www.w3.org/2005/Atom"')||!xml.includes('xmlns:yt="http://www.youtube.com/xml/schemas/2015"'))return null;
 const matches=[...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/g)];if(matches.length!==1)return null;
 const entry=matches[0][1],c=[...entry.matchAll(/<yt:channelId>(UC[\w-]{22})<\/yt:channelId>/g)],v=[...entry.matchAll(/<yt:videoId>([\w-]{11})<\/yt:videoId>/g)];
 return c.length===1&&v.length===1&&allow.includes(c[0][1])?{channelId:c[0][1],videoId:v[0][1]}:null;
}

export function validateChallenge(params,allow){
 const mode=params.get("hub.mode"),topic=params.get("hub.topic"),challenge=params.get("hub.challenge");
 if(!["subscribe","unsubscribe"].includes(mode)||!challenge||challenge.length>256||!/^[\x21-\x7e]+$/.test(challenge))return null;
 if(!allow.some(id=>topic==="https://www.youtube.com/xml/feeds/videos.xml?channel_id="+id||topic==="https://www.youtube.com/feeds/videos.xml?channel_id="+id))return null;
 return challenge;
}

export function webSubEnabled(env){return env.WEBSUB_ENABLED==="true"&&!!env.STATE_DB&&typeof env.WEBSUB_SECRET==="string"&&env.WEBSUB_SECRET.length>=32&&typeof env.WEBSUB_CALLBACK_TOKEN==="string"&&/^[a-zA-Z0-9_-]{32,100}$/.test(env.WEBSUB_CALLBACK_TOKEN)&&typeof env.WEBSUB_CHANNELS==="string"}

export function chooseHint(hint,allow,now){
 return hint&&allow.includes(hint.channelId)&&/^[\w-]{11}$/.test(hint.videoId)&&Number.isFinite(Date.parse(hint.receivedAt))&&Date.parse(hint.receivedAt)<=now&&Date.parse(hint.receivedAt)>=now-600000?hint:null;
}
export async function verifySignature(body,header,secret,cryptoImpl=crypto){
 const m=typeof header==='string'&&header.match(/^(sha1|sha256)=([a-f0-9]+)$/i);
 if(!m)return false;const hash=m[1].toLowerCase()==='sha1'?'SHA-1':'SHA-256',hex=m[2];
 if(hex.length!==(hash==='SHA-1'?40:64))return false;
 const bytes=Uint8Array.from(hex.match(/../g),x=>parseInt(x,16));
 const key=await cryptoImpl.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash},false,['verify']);
 return cryptoImpl.subtle.verify('HMAC',key,bytes,body);
}
async function limitedBody(request){
 const reader=request.body?.getReader();if(!reader)throw Error('Missing body');const chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>32768){await reader.cancel();throw Error('Body too large')}chunks.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}return bytes;
}
export async function handleWebSub(request,env){
 const reply=(status,body=null)=>new Response(body,{status,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff'}});
 const u=new URL(request.url);
 if(!webSubEnabled(env)||u.pathname!=='/websub/youtube/'+env.WEBSUB_CALLBACK_TOKEN)return reply(404);
 const allow=allowedChannels(env);
 if(request.method==='GET'){
  const challenge=validateChallenge(u.searchParams,allow),seconds=leaseSeconds(u.searchParams.get('hub.lease_seconds'));
  if(challenge===null||seconds===null||u.searchParams.get('hub.mode')!=='subscribe')return reply(404);
  const id=allow.find(id=>u.searchParams.get('hub.topic').endsWith('channel_id='+id));const now=Date.now();
  try{const result=await env.STATE_DB.prepare('UPDATE websub_leases SET expires_at=?,pending_until=0 WHERE channel_id=? AND pending_until>?').bind(now+seconds*1000,id,now).run();return result.meta.changes===1?reply(200,challenge):reply(404)}catch{return reply(503)}
 }
 if(request.method!=='POST')return reply(405);
 if(!/^application\/atom\+xml(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return reply(415);
 let body;try{body=await limitedBody(request)}catch{return reply(413)}
 try{
  if(!await verifySignature(body,request.headers.get('x-hub-signature'),env.WEBSUB_SECRET))return reply(403);
  const xml=new TextDecoder('utf-8',{fatal:true}).decode(body),hint=parseWebSubHint(xml,allow);if(!hint)return reply(400);
  const now=Date.now(),slot=Math.floor(now/600000);if(!freshNotification(xml,now))return reply(204);
  const lease=await env.STATE_DB.prepare('SELECT expires_at FROM websub_leases WHERE channel_id=?').bind(hint.channelId).first();
  if(!lease||lease.expires_at<=now)return reply(403);
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),b=>b.toString(16).padStart(2,'0')).join('');
  await env.STATE_DB.prepare('INSERT OR IGNORE INTO websub_events(digest,slot,channel_id,video_id,received_at) VALUES(?,?,?,?,?)').bind(digest,slot,hint.channelId,hint.videoId,now).run();
  return reply(204);
 }catch{return reply(503)}
}

import {leaseDue,leaseSeconds} from './discovery.mjs';
export function allowedChannels(env){return [...new Set((env.WEBSUB_CHANNELS||'').split(',').filter(x=>/^UC[\w-]{22}$/.test(x)))].slice(0,100)}
export async function renewOne(env,config,now,fetcher){
 if(!webSubEnabled(env))return false;
 const origin=env.WEBSUB_ORIGIN;
 if(typeof origin!=='string'||!/^https:\/\/[a-z0-9.-]+$/.test(origin))return false;
 const allow=allowedChannels(env).filter(id=>config.some(c=>c.id===id&&c.enabled&&c.platform==='youtube'));
 const rows=(await env.STATE_DB.prepare('SELECT * FROM websub_leases').all()).results||[];
 const id=allow.find(id=>leaseDue(rows.find(r=>r.channel_id===id),now));if(!id)return false;
 const claim=await env.STATE_DB.prepare('INSERT INTO websub_leases(channel_id,pending_until,retry_after) VALUES(?,?,?) ON CONFLICT(channel_id) DO UPDATE SET pending_until=excluded.pending_until,retry_after=excluded.retry_after WHERE pending_until<=? AND retry_after<=? AND expires_at<=?').bind(id,now+600000,now+3600000,now,now,now+86400000).run();
 if(claim.meta.changes!==1)return false;
 const body=new URLSearchParams({'hub.mode':'subscribe','hub.topic':'https://www.youtube.com/xml/feeds/videos.xml?channel_id='+id,'hub.callback':origin+'/websub/youtube/'+env.WEBSUB_CALLBACK_TOKEN,'hub.secret':env.WEBSUB_SECRET,'hub.lease_seconds':'864000'});
 try{const r=await fetcher('https://pubsubhubbub.appspot.com/subscribe',{method:'POST',body,redirect:'error',signal:AbortSignal.timeout(10000)});return r.status===202}catch{return false}
}
export async function readHint(env,now){
 if(!webSubEnabled(env))return null;
 const r=await env.STATE_DB.prepare('SELECT channel_id,video_id,received_at FROM websub_events WHERE slot>=? AND slot<=? AND received_at>? AND received_at<=? ORDER BY slot DESC LIMIT 1').bind(Math.floor(now/600000)-1,Math.floor(now/600000),now-600000,now).first();
 return r?{channelId:r.channel_id,videoId:r.video_id,receivedAt:new Date(r.received_at).toISOString()}:null;
}

export function freshNotification(xml,now){
 const header=xml.split(/<entry(?:\s|>)/)[0],m=header.match(/<updated>([^<]{1,60})<\/updated>/);
 const t=m?Date.parse(m[1]):NaN;
 return Number.isFinite(t)&&t>=now-3600000&&t<=now+120000;
}
