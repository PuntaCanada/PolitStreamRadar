import {readFile,writeFile,rename} from 'node:fs/promises';
import {youtube,twitch,sortFeed,safeLink} from '../public/core.mjs';
const config=JSON.parse(await readFile(new URL('../config/channels.json',import.meta.url),'utf8'));
if(!Array.isArray(config)||config.some(c=>!c||!['youtube','twitch'].includes(c.platform)||!c.id||!c.name))throw Error('Ungültige Kanalkonfiguration');
if(new Set(config.map(c=>c.platform+':'+c.id)).size!==config.length)throw Error('Doppelte Kanäle');
const rows=[],sources=[],out=new URL('../public/data/feed.json',import.meta.url);
const old=JSON.parse(await readFile(out,'utf8'));
async function json(url,options={}){
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(15000),redirect:'error'});
 if(!r.ok)throw Error('HTTP '+r.status);return r.json();
}
function yt(path,params){
 if(!process.env.YOUTUBE_API_KEY)throw Error('API-Zugang fehlt');
 return json('https://www.googleapis.com/youtube/v3/'+path+'?'+new URLSearchParams({...params,key:process.env.YOUTUBE_API_KEY}));
}
let token;
async function helix(path,params){
 const client=process.env.TWITCH_CLIENT_ID,secret=process.env.TWITCH_CLIENT_SECRET;
 if(!client||!secret)throw Error('API-Zugang fehlt');
 if(!token)token=(await json('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:client,client_secret:secret,grant_type:'client_credentials'})})).access_token;
 if(!token)throw Error('App-Token fehlt');
 return json('https://api.twitch.tv/helix/'+path+'?'+new URLSearchParams(params),{headers:{'Client-Id':client,Authorization:'Bearer '+token}});
}
for(const c of config){
 const current=[];
 try{
 if(c.platform==='youtube'){
 if(!/^UC[\w-]{22}$/.test(c.id))throw Error('Ungültige Kanal-ID');
 const ch=(await yt('channels',{part:'contentDetails',id:c.id})).items?.[0],uploads=ch?.contentDetails?.relatedPlaylists?.uploads;
 if(!uploads)throw Error('Kanal nicht gefunden');
 const ids=(await yt('playlistItems',{part:'contentDetails',playlistId:uploads,maxResults:'50'})).items.map(x=>x.contentDetails.videoId);
 if(ids.length){const vs=await yt('videos',{part:'snippet,liveStreamingDetails,status',id:ids.join(',')});current.push(...vs.items.filter(v=>v.snippet.channelId===c.id).map(youtube))}
 }else{
 if(!/^\d+$/.test(c.id))throw Error('Ungültige Kanal-ID');
 const u=(await helix('users',{id:c.id})).data[0];if(!u)throw Error('Kanal nicht gefunden');
 const channel={id:u.id,login:u.login,name:u.display_name};
 const live=(await helix('streams',{user_id:c.id})).data,videos=(await helix('videos',{user_id:c.id,type:'archive',first:'50'})).data;
 current.push(...live.map(v=>twitch(v,channel,true)),...videos.map(v=>twitch(v,channel)));
 }
 rows.push(...current.filter(Boolean));sources.push({platform:c.platform,channelId:c.id,name:c.name,status:'ok',checkedAt:new Date().toISOString()});
 }catch{
 rows.push(...old.items.filter(x=>x.platform===c.platform&&x.channelId===c.id&&['video','vod'].includes(x.state)));
 sources.push({platform:c.platform,channelId:c.id,name:c.name,status:'error',checkedAt:new Date().toISOString(),message:'Abruf fehlgeschlagen; vorhandene Aufzeichnungen können veraltet sein.'});
 }
}
const data={updatedAt:new Date().toISOString(),items:sortFeed(rows.filter(Boolean).filter(safeLink)),sources};
const tmp=new URL('../public/data/feed.tmp',import.meta.url);
await writeFile(tmp,JSON.stringify(data,null,2)+'\n');await rename(tmp,out);
if(sources.some(s=>s.status==='error'))process.exitCode=1;
