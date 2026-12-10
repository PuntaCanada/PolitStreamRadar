import {youtube,twitch,sortFeed,safeLink} from '../public/core.mjs';
import {atomEntries,budgetedFetch} from '../public/media.mjs';
import {collectKick,feedTopic} from '../public/features.mjs';
import {validChannels,chunks,estimatedYoutubeUnits,reconcile} from '../public/feed-state.mjs';
export async function collect(config,old,env,fetcher,now=new Date().toISOString()){
validChannels(config);const fetch=budgetedFetch(fetcher,44);
const results=config.map(channel=>({channel,rows:[],status:channel.enabled?'error':'disabled'}));
const y=results.filter(r=>r.channel.platform==='youtube'&&r.channel.enabled),t=results.filter(r=>r.channel.platform==='twitch'&&r.channel.enabled);
let units=0,token;
async function json(url,options={}){
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(15000),redirect:'error'});if(!r.ok)throw Error('HTTP '+r.status);return r.json();
}
function yt(path,params){
 if(!env.YOUTUBE_API_KEY)throw Error('API-Zugang fehlt');
 if(++units>100)throw Error('Abrufbudget erreicht');
 return json('https://www.googleapis.com/youtube/v3/'+path+'?'+new URLSearchParams({...params,key:env.YOUTUBE_API_KEY}));
}
async function helix(path,params){
 const client=env.TWITCH_CLIENT_ID,secret=env.TWITCH_CLIENT_SECRET;
 if(!client||!secret)throw Error('API-Zugang fehlt');
 if(!token)token=(await json('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:client,client_secret:secret,grant_type:'client_credentials'})})).access_token;
 if(!token)throw Error('App-Token fehlt');
 return json('https://api.twitch.tv/helix/'+path+'?'+new URLSearchParams(params),{headers:{'Client-Id':client,Authorization:'Bearer '+token}});
}
if(env.YOUTUBE_API_KEY&&estimatedYoutubeUnits(y.length)<=100){
 for(const batch of chunks(y,50)){
  let channels;try{const response=await yt('channels',{part:'contentDetails',maxResults:'50',id:batch.map(r=>r.channel.id).join(',')});channels=response.items;if(!Array.isArray(channels)||response.nextPageToken)throw Error()}catch{continue}
  const byVideo=new Map(),ready=new Set(),broken=new Set();
  for(const r of batch){
   try{
    const ch=channels.find(c=>c.id===r.channel.id),uploads=ch?.contentDetails?.relatedPlaylists?.uploads;if(!uploads)throw Error();
    const p=(await yt('playlistItems',{part:'contentDetails',playlistId:uploads,maxResults:'15'})).items;if(!Array.isArray(p))throw Error();
    for(const item of p){const id=item.contentDetails?.videoId;if(!/^[\w-]{11}$/.test(id))throw Error();if(byVideo.has(id)&&byVideo.get(id)!==r)throw Error();byVideo.set(id,r)}
    ready.add(r);
   }catch{broken.add(r)}
  }
  for(const ids of chunks([...byVideo.keys()],50)){
   try{const items=(await yt('videos',{part:'snippet,liveStreamingDetails,status,contentDetails',id:ids.join(',')})).items;if(!Array.isArray(items))throw Error();
   for(const v of items){const r=byVideo.get(v.id);if(!r||v.snippet?.channelId!==r.channel.id)continue;const row=youtube(v);if(row&&safeLink(row))r.rows.push(row)}
   }catch{for(const id of ids)broken.add(byVideo.get(id))}
  }
  for(const r of ready)if(!broken.has(r))r.status='ok';else r.rows=[];
 }
}
for(const batch of chunks(t,100)){
 try{
  const logins=new URLSearchParams();for(const r of batch)logins.append('login',r.channel.id);
  const users=(await helix('users',logins)).data;if(!Array.isArray(users))throw Error();
  const byLogin=new Map(users.map(u=>[u.login,u])),params=new URLSearchParams({first:'100'});
  for(const r of batch){const u=byLogin.get(r.channel.id);if(u)params.append('user_id',u.id)}
  if(!params.has('user_id'))continue;
  const streamResponse=env.PSR_SEPARATE_TWITCH_LIVE===true?{data:[]}:await helix('streams',params);const streams=streamResponse.data;if(!Array.isArray(streams)||streamResponse.pagination?.cursor)throw Error();
  for(const r of batch){
   const u=byLogin.get(r.channel.id);if(!u)continue;
   try{const videos=(await helix('videos',{user_id:u.id,type:'archive',first:'50'})).data;if(!Array.isArray(videos))throw Error();
    const c={id:u.id,login:u.login,name:u.display_name};
    r.rows=sortFeed([...streams.filter(v=>v.user_id===u.id).map(v=>twitch(v,c,true)),...videos.filter(v=>v.user_id===u.id).map(v=>twitch(v,c))].filter(Boolean).filter(safeLink));r.status='ok';
   }catch{r.rows=[]}
  }
 }catch{}
}
const k=results.filter(r=>r.channel.platform==='kick'&&r.channel.enabled);
if(k.length){
 try{
  const client=env.KICK_CLIENT_ID,secret=env.KICK_CLIENT_SECRET;
  if(!client||!secret)throw Error('API-Zugang fehlt');
  const auth=await json('https://id.kick.com/oauth/token',{method:'POST',body:new URLSearchParams({client_id:client,client_secret:secret,grant_type:'client_credentials'})});
  if(typeof auth.access_token!=='string'||!auth.access_token)throw Error('Token fehlt');
  const request=(path,params)=>json('https://api.kick.com'+path+'?'+new URLSearchParams(params),{headers:{Authorization:'Bearer '+auth.access_token}});
  for(const batch of chunks(k,50)){
   const found=await collectKick(request,batch.map(r=>r.channel));
   for(const f of found){const r=batch.find(r=>r.channel.id===f.channel.id);r.rows=f.rows.filter(safeLink);r.status=f.status}
  }
 }catch{}
}
// Official Atom feed provides uploads without asserting live status.
for(const r of y.filter(r=>r.status!=='ok')){
 try{
  const response=await fetch(feedTopic(r.channel.id),{signal:AbortSignal.timeout(10000),redirect:'error'});
  if(!response.ok)throw Error('HTTP '+response.status);
  const length=Number(response.headers.get('content-length'));if(length>250000)throw Error('Feed too large');
  const xml=await response.text();
  r.rows=atomEntries(xml,r.channel);r.status='partial';
 }catch{r.rows=[]}
}
const data=reconcile(old,results,now);data.items=sortFeed(data.items);data.youtubeUnits=units;
return data;
}
