import {collect} from './scripts/collect.mjs';
import {validChannels} from './public/feed-state.mjs';
import {chooseBatch,mergeBatch} from './public/scheduler.mjs';
import {sortFeed,youtube} from './public/core.mjs';
import {recheckYoutube} from './scripts/live-check.mjs';
import {handleWebSub,webSubEnabled,chooseHint} from './scripts/websub.mjs';
export async function refreshStored(env,collectFn,fetcher,now){
 const stored=await env.FEED_KV.get("feed","json");
 if(stored&&(!Array.isArray(stored.items)||!Array.isArray(stored.sources)))throw Error("Invalid stored feed");
 const configResponse=await env.ASSETS.fetch("https://assets.invalid/data/channels.json");
 if(!configResponse.ok)throw Error("Registry unavailable");
 const config=validChannels(await configResponse.json());
 const prior=stored||{items:[],sources:[],archive:[]};
 let hint=null;if(webSubEnabled(env)){const slot=Math.floor(Date.parse(now)/600000);try{const raw=await env.FEED_KV.get('websub:'+(slot-1),'json');hint=chooseHint(raw,config.filter(c=>c.enabled&&c.platform==='youtube').map(c=>c.id),Date.parse(now))}catch{}}
 const fresh=await collectFn(chooseBatch(config,prior,hint),prior,env,fetcher,now);
 let data=mergeBatch(config,prior,fresh,now);
 if(env.YOUTUBE_API_KEY){
  const request=async ids=>{const q=new URLSearchParams({part:'snippet,liveStreamingDetails,status,contentDetails',id:ids.join(','),key:env.YOUTUBE_API_KEY});const r=await fetcher('https://www.googleapis.com/youtube/v3/videos?'+q,{signal:AbortSignal.timeout(10000),redirect:'error'});if(!r.ok)throw Error('Live check failed');return r.json()};
  data=await recheckYoutube(config,data,request,youtube,now);
 }
 data.items=sortFeed(data.items);
 const body=JSON.stringify(data);
 if(body.length>2000000)throw Error("Feed exceeds size limit");
 await env.FEED_KV.put("feed",body);
 return data;
}
export default {
 async scheduled(controller,env,ctx){ctx.waitUntil(refreshStored(env,collect,fetch,new Date(controller.scheduledTime).toISOString()))},
 async fetch(request,env){const u=new URL(request.url);if(u.pathname.startsWith('/websub/'))return handleWebSub(request,env);if(u.pathname!=='/data/feed.json')return env.ASSETS.fetch(request);if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});try{const data=await env.FEED_KV.get('feed',{cacheTtl:60});if(!data)return env.ASSETS.fetch(request);return new Response(request.method==='HEAD'?null:data,{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=60','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})}catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})}}
};
