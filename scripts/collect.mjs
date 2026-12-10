import {collectTwitchBatch,twitchJson,TwitchFailure} from './twitch-batch.mjs';
import {youtube,sortFeed,dedupeFeed,safeLink} from '../public/core.mjs';
import {atomEntries,budgetedFetch} from '../public/media.mjs';
import {feedTopic} from '../public/features.mjs';
import {validChannels,chunks,estimatedYoutubeUnits,reconcile} from '../public/feed-state.mjs';
export async function collect(config,old,env,fetcher,now=new Date().toISOString(),options={}){
const browserOrder=options.order==='browser';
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
async function ensureToken(){
 const client=env.TWITCH_CLIENT_ID,secret=env.TWITCH_CLIENT_SECRET;
 if(!client||!secret)throw new TwitchFailure('credentials_missing');
 if(!token){const response=await twitchJson(fetch,'https://id.twitch.tv/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:client,client_secret:secret,grant_type:'client_credentials'})});if(typeof response?.access_token!=='string'||!response.access_token||response.access_token.length>4096||!/^[A-Za-z0-9._~+\/=-]+$/.test(response.access_token))throw new TwitchFailure('invalid_token');token=response.access_token}
}
async function helix(path,params){
 await ensureToken();
 return twitchJson(fetch,'https://api.twitch.tv/helix/'+path+'?'+params.toString(),{headers:{'Client-Id':env.TWITCH_CLIENT_ID,Authorization:'Bearer '+token}});
}
if(env.YOUTUBE_API_KEY&&estimatedYoutubeUnits(y.length)<=100){
 for(const batch of chunks(y,50)){
  let channels;try{const response=await yt('channels',{part:'contentDetails',fields:'nextPageToken,items(id,contentDetails/relatedPlaylists/uploads)',maxResults:'50',id:batch.map(r=>r.channel.id).join(',')});channels=response.items;if(!Array.isArray(channels)||response.nextPageToken)throw Error()}catch{continue}
  const byVideo=new Map(),ready=new Set(),broken=new Set();
  for(const r of batch){
   try{
    const ch=channels.find(c=>c.id===r.channel.id),uploads=ch?.contentDetails?.relatedPlaylists?.uploads;if(!uploads)throw Error();
    const p=(await yt('playlistItems',{part:'contentDetails',fields:'items(contentDetails/videoId)',playlistId:uploads,maxResults:'15'})).items;if(!Array.isArray(p))throw Error();
    for(const item of p){const id=item.contentDetails?.videoId;if(!/^[\w-]{11}$/.test(id))throw Error();if(byVideo.has(id)&&byVideo.get(id)!==r)throw Error();byVideo.set(id,r)}
    ready.add(r);
   }catch{broken.add(r)}
  }
  for(const ids of chunks([...byVideo.keys()],50)){
   try{const items=(await yt('videos',{part:'snippet,liveStreamingDetails,status,contentDetails',fields:'items(id,snippet(title,channelId,channelTitle,publishedAt,liveBroadcastContent),liveStreamingDetails(actualStartTime,actualEndTime,scheduledStartTime),status/privacyStatus,contentDetails/duration)',id:ids.join(',')})).items;if(!Array.isArray(items))throw Error();
   for(const v of items){const r=byVideo.get(v.id);if(!r||v.snippet?.channelId!==r.channel.id)continue;const row=youtube(v);if(row&&safeLink(row))r.rows.push(row)}
   }catch{for(const id of ids)broken.add(byVideo.get(id))}
  }
  for(const r of ready)if(!broken.has(r))r.status='ok';else r.rows=[];
 }
}
for(const batch of chunks(t,100))await collectTwitchBatch(batch,ensureToken,helix,env.PSR_SEPARATE_TWITCH_LIVE===true,browserOrder);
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
const data=reconcile(old,results,now);data.items=browserOrder?dedupeFeed(data.items):sortFeed(data.items);data.youtubeUnits=units;
return data;
}
