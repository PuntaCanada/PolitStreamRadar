import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {collect} from '../scripts/collect.mjs';
async function fullBudgetCheck(config){
 const calls=[],now="2026-12-10T00:00:00Z",yt=config.filter(c=>c.platform==="youtube"),tw=config.filter(c=>c.platform==="twitch"),videos=new Map();
 for(let i=0;i<yt.length;i++)for(let j=0;j<15;j++){
  const id=String(i).padStart(3,"0")+String(j).padStart(8,"0");
  videos.set(id,{id,status:{privacyStatus:"public"},snippet:{channelId:yt[i].id,title:"Fixture",publishedAt:now},contentDetails:{duration:"PT1M"}});
 }
 const response=x=>({ok:true,json:async()=>x});
 const mock=async raw=>{
  calls.push(raw);
  const [path,query=""]=raw.split("?"),q=new URLSearchParams(query);
  if(path.endsWith("/youtube/v3/channels"))return response({items:yt.map(c=>({id:c.id,contentDetails:{relatedPlaylists:{uploads:c.id}}}))});
  if(path.endsWith("/youtube/v3/playlistItems")){
   if(q.get("maxResults")!=="15")throw Error("Unbounded playlist");
   return response({items:[...videos.values()].filter(v=>v.snippet.channelId===q.get("playlistId")).map(v=>({contentDetails:{videoId:v.id}}))});
  }
  if(path.endsWith("/youtube/v3/videos"))return response({items:q.get("id").split(",").map(id=>videos.get(id))});
  if(path.endsWith("/oauth2/token"))return response({access_token:"fixture"});
  if(path.endsWith("/helix/users"))return response({data:tw.map((c,i)=>({id:c.platformAccountId||String(i+1),login:c.id,display_name:c.name}))});
  if(path.endsWith("/helix/streams")||path.endsWith("/helix/videos"))return response({data:[]});
  throw Error("Unexpected request");
 };
 const data=await collect(config,{items:[],sources:[],archive:[]},{YOUTUBE_API_KEY:"fixture",TWITCH_CLIENT_ID:"fixture",TWITCH_CLIENT_SECRET:"fixture"},mock,now);
 if(calls.length!==20||data.youtubeUnits!==12||data.sources.some(s=>s.status!=="ok")||data.items.length!==yt.length*15||calls.some(u=>!["www.googleapis.com","id.twitch.tv","api.twitch.tv"].includes(new URL(u).hostname)))throw Error("Full-budget regression "+JSON.stringify({calls:calls.length,units:data.youtubeUnits,status:data.sources.map(x=>x.status),items:data.items.length}));
 return {calls:calls.length,units:data.youtubeUnits,allSourcesOK:true,fixtureItems:data.items.length};
}
test('Rotating YouTube/Twitch batch fits free subrequest budget',async()=>{const c=JSON.parse(await readFile(new URL('../config/channels.json',import.meta.url),'utf8'));await fullBudgetCheck([...c.filter(x=>x.platform==="youtube").slice(0,8),...c.filter(x=>x.enabled&&x.platform==="twitch").slice(0,5)])});
