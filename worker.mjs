import {collect} from './scripts/collect.mjs';
export async function refreshStored(env,collectFn,fetcher,now){
 const stored=await env.FEED_KV.get("feed","json");
 if(stored&&(!Array.isArray(stored.items)||!Array.isArray(stored.sources)))throw Error("Invalid stored feed");
 const configResponse=await env.ASSETS.fetch("https://assets.invalid/data/channels.json");
 if(!configResponse.ok)throw Error("Registry unavailable");
 const config=await configResponse.json();
 const data=await collectFn(config,stored||{items:[],sources:[],archive:[]},env,fetcher,now);
 const body=JSON.stringify(data);
 if(body.length>2000000)throw Error("Feed exceeds size limit");
 await env.FEED_KV.put("feed",body);
 return data;
}
export default {
 async scheduled(controller,env,ctx){ctx.waitUntil(refreshStored(env,collect,fetch,new Date(controller.scheduledTime).toISOString()))},
 async fetch(request,env){const u=new URL(request.url);if(u.pathname!=='/data/feed.json')return env.ASSETS.fetch(request);if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});try{const data=await env.FEED_KV.get('feed');if(!data)return env.ASSETS.fetch(request);return new Response(request.method==='HEAD'?null:data,{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=60','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})}catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})}}
};
