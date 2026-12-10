import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {collect} from '../scripts/collect.mjs';
async function fullBudgetCheck(config){
 const calls=[],now="2026-12-10T00:00:00Z",yt=config.filter(c=>c.platform==="youtube"),tw=config.filter(c=>c.platform==="twitch"),ki=config.filter(c=>c.platform==="kick"),videos=new Map();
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
  if(path.endsWith("/oauth2/token")||path.endsWith("/oauth/token"))return response({access_token:"fixture"});
  if(path.endsWith("/helix/users"))return response({data:tw.map((c,i)=>({id:String(i+1),login:c.id,display_name:c.name}))});
  if(path.endsWith("/helix/streams")||path.endsWith("/helix/videos"))return response({data:[]});
  if(path.endsWith("/public/v1/channels"))return response({data:ki.map(c=>({slug:c.id,broadcaster_user_id:42,stream:{is_live:true}}))});
  if(path.endsWith("/public/v2/livestreams")){
   const n=calls.filter(s=>s.includes("/public/v2/livestreams")).length;
   return response(n<8?{data:[],pagination:{next_cursor:String(n)}}:{data:ki.map(c=>({id:"12345678-abcd-1234-abcd-123456789abc",channel:{slug:c.id},broadcaster_user:{id:42},title:"Fixture",started_at:now})),pagination:{}});
  }
  throw Error("Unexpected request");
 };
 const data=await collect(config,{items:[],sources:[],archive:[]},{YOUTUBE_API_KEY:"fixture",TWITCH_CLIENT_ID:"fixture",TWITCH_CLIENT_SECRET:"fixture",KICK_CLIENT_ID:"fixture",KICK_CLIENT_SECRET:"fixture"},mock,now);
 if(calls.length!==42||data.youtubeUnits!==24||data.sources.some(s=>s.status!=="ok")||data.items.length!==yt.length*15+1||!data.items.some(x=>x.platform==="kick"&&x.state==="live"))throw Error("Full-budget regression "+JSON.stringify({calls:calls.length,units:data.youtubeUnits,status:data.sources.map(x=>x.status),items:data.items.length}));
 return {calls:calls.length,units:data.youtubeUnits,allSourcesOK:true,fixtureItems:data.items.length};
}
test('Full registry fits free subrequest budget with eight Kick pages',async()=>fullBudgetCheck(JSON.parse(await readFile(new URL('../config/channels.json',import.meta.url),'utf8')).slice(0,23)));
