import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {collect} from '../scripts/collect.mjs';
import {healthSnapshot} from '../scripts/health.mjs';
async function integrationChecks(config){
 const now="2026-12-10T00:00:00Z",y=config.filter(c=>c.platform==="youtube").slice(0,8),t=config.find(c=>c.enabled&&c.platform==="twitch"),prior={items:[],sources:[],archive:[]},calls=[];
 const response=x=>({ok:true,json:async()=>x});
 const mock=async raw=>{
  calls.push(raw);const [path,query=""]=raw.split("?"),q=new URLSearchParams(query);
  if(path.endsWith("/youtube/v3/channels")){if(q.get("maxResults")!=="50")throw Error("Missing page size");return response({items:y.map(c=>({id:c.id,contentDetails:{relatedPlaylists:{uploads:c.id}}}))})}
  if(path.endsWith("/youtube/v3/playlistItems"))return response({items:[]});
  if(path.endsWith("/oauth2/token"))return response({access_token:"fixture"});
  if(path.endsWith("/helix/users"))return response({data:[{id:t.platformAccountId||"42",login:t.id,display_name:t.name}]});
  if(path.endsWith("/helix/videos"))return response({data:[{id:"456",user_id:t.platformAccountId||"42",stream_id:"123",title:"Fixture",created_at:now,type:"archive"}]});
  throw Error("Unexpected request");
 };
 const result=await collect([...y,t],prior,{YOUTUBE_API_KEY:"fixture",TWITCH_CLIENT_ID:"fixture",TWITCH_CLIENT_SECRET:"fixture",PSR_SEPARATE_TWITCH_LIVE:true},mock,now);
 const incomplete=await collect(y,prior,{YOUTUBE_API_KEY:"fixture"},async raw=>{if(raw.includes("/youtube/v3/channels?"))return response({items:[],nextPageToken:"next"});throw Error("Unavailable")},now);
 const n=Date.parse(now),healthy={updatedAt:now,items:[],sources:[{status:"ok",checkedAt:now}]};
 const cases=[["Eight YouTube channels returned",result.sources.filter(s=>s.platform==="youtube"&&s.status==="ok").length===8],["No redundant Twitch streams call",!calls.some(s=>s.includes("/helix/streams?"))],["Twitch archive retained",result.items.some(x=>x.platform==="twitch"&&x.state==="vod"&&x.id==="twitch-stream-123")],["Incomplete page not successful",incomplete.sources.every(s=>s.status==="error")],["Missing API degrades health",healthSnapshot({...healthy,apiConfiguration:{youtube:"missing"}},n).status==="degraded"],["Old live metric degrades health",healthSnapshot({...healthy,twitchLive:{checkedAt:new Date(n-16*60000).toISOString(),failed:0}},n).status==="degraded"],["Configured API healthy",healthSnapshot({...healthy,apiConfiguration:{youtube:"configured"}},n).status==="ok"]];
 for(const [name,ok] of cases)if(!ok)throw Error(name);return cases.map(x=>x[0])
}
test('Batch pagination, separated Twitch archives and API health',async()=>integrationChecks(JSON.parse(await readFile(new URL('../config/channels.json',import.meta.url),'utf8'))));
