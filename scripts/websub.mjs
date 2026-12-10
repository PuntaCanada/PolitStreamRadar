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

export function webSubEnabled(env){return env.WEBSUB_ENABLED==="true"&&typeof env.WEBSUB_SECRET==="string"&&env.WEBSUB_SECRET.length>=32&&typeof env.WEBSUB_CALLBACK_TOKEN==="string"&&/^[a-zA-Z0-9_-]{32,100}$/.test(env.WEBSUB_CALLBACK_TOKEN)&&typeof env.WEBSUB_CHANNELS==="string"}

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
 const allow=env.WEBSUB_CHANNELS.split(',').filter(x=>/^UC[\w-]{22}$/.test(x)).slice(0,100);
 if(request.method==='GET'){const challenge=validateChallenge(u.searchParams,allow);return challenge===null?reply(404):reply(200,challenge)}
 if(request.method!=='POST')return reply(405);
 if(!/^application\/atom\+xml(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return reply(415);
 let body;try{body=await limitedBody(request)}catch{return reply(413)}
 try{
  if(!await verifySignature(body,request.headers.get('x-hub-signature'),env.WEBSUB_SECRET))return reply(403);
  const hint=parseWebSubHint(new TextDecoder('utf-8',{fatal:true}).decode(body),allow);if(!hint)return reply(400);
  const now=Date.now(),slot=Math.floor(now/600000),key='websub:'+slot;
  // Best-effort coalescing, KV is eventually consistent; not a hard write quota.
  if(!await env.FEED_KV.get(key))await env.FEED_KV.put(key,JSON.stringify({...hint,receivedAt:new Date(now).toISOString()}),{expirationTtl:1200});
  return reply(204);
 }catch{return reply(503)}
}
