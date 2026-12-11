import {decodeStoredFeed,emptyStoredFeed,encodeStoredFeed} from './stored-feed.mjs';
import {healthSnapshot} from './health.mjs';
import {validChannels} from '../public/feed-state.mjs';

// The bundled fallback is deliberately empty, never an unvalidated asset response.
const emptyBody=JSON.stringify({updatedAt:null,...emptyStoredFeed()});
const headers={'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
export async function publicFeedResponse(request,env,now=Date.now()){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD','Cache-Control':'no-store'}});
 try{
  const raw=await env.FEED_KV.get('feed',{cacheTtl:60});
  const decoded=decodeStoredFeed(raw,now);
  if(decoded.status==='invalid')throw Error('invalid_feed');
  const missing=decoded.status==='missing';
  return new Response(request.method==='HEAD'?null:missing?emptyBody:raw,{headers:{...headers,'Cache-Control':missing?'no-store':'public, max-age=60'}});
 }catch{return new Response(null,{status:503,headers:{...headers,'Cache-Control':'no-store'}})}
}

// The exact serialized candidate must satisfy the same decoder before any write.
export function encodeValidatedFeed(data,now){
 const encoded=encodeStoredFeed(data);
 if(decodeStoredFeed(encoded.body,now).status!=='valid')throw Error('Invalid candidate feed');
 return encoded;
}

// Health and delivery must agree on storage integrity, with the same existing read count.
export async function publicHealthResponse(request,env,now=Date.now()){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
 let report;
 try{
  const registry=await env.ASSETS.fetch('https://assets.invalid/data/channels.json');
  if(!registry.ok)throw Error('Registry unavailable');
  const config=validChannels(await registry.json());
  const decoded=decodeStoredFeed(await env.FEED_KV.get('feed'),now);
  report=healthSnapshot(decoded.data,now,config);
 }catch{report=healthSnapshot(null,now)}
 return new Response(request.method==='HEAD'?null:JSON.stringify(report),{status:report.status==='ok'?200:503,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
