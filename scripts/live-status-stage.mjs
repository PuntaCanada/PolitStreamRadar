import {checkedTime,requireClock} from './snapshot-time.mjs';
import {validChannels,chunks} from '../public/feed-state.mjs';
import {matchingTwitchUser} from '../public/twitch-identity.mjs';
import {collectionRegistry,STAGE_TTL} from './stage-privacy.mjs';
import {EXCLUDED_CREATORS} from './collection-exclusions.mjs';
const VERSION=2, KEEP=3600000, FRESH=900000, MARGIN=120000;
// Smaller groups reduce work under the Free CPU limit. Slot-derived rotation
// avoids starving later channels when the 1-hour observations expire first.
export const LIVE_YOUTUBE_BATCH=4;
export function selectLiveYoutube(config,slot){
 const ys=config.filter(c=>c.platform==='youtube'&&c.enabled).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 if(!ys.length)return [];
 const group=Math.floor(slot/300000)%Math.ceil(ys.length/LIVE_YOUTUBE_BATCH);
 return ys.slice(group*LIVE_YOUTUBE_BATCH,(group+1)*LIVE_YOUTUBE_BATCH);
}
const key=(p,id)=>p+':'+id;
const query=(base,params)=>base+'?'+new URLSearchParams(params);
function list(x,max){if(!Array.isArray(x?.items)||x.items.length>max)throw Error('invalid_youtube_list');return x.items}
function twitchList(x,max){if(!Array.isArray(x?.data)||x.data.length>max||x.pagination?.cursor)throw Error('invalid_twitch_list');return x.data}
function unique(rows,field){const result=new Map();for(const r of rows){const id=r?.[field];if(typeof id!=='string'||!id||result.has(id))throw Error('invalid_identity');result.set(id,r)}return result}
function observation(c,state,stamp){return {platform:c.platform,channelId:c.id,state,status:state==='unknown'?'partial':'ok',checkedAt:stamp}}
export function priorObservations(raw,config,now){
 requireClock(now);if(raw==null)return [];
 if(typeof raw!=='string'||raw.length>2000000)throw Error('invalid_stage');
 let data;try{data=JSON.parse(raw)}catch{throw Error('invalid_stage')}
 // Do not import media-level data or older schema.
 if(data?.version!==VERSION)return [];
 if(!Array.isArray(data.sources)||data.sources.length>1000||!Number.isFinite(checkedTime(data.updatedAt))||checkedTime(data.updatedAt)>now)throw Error('invalid_stage');
 const allowed=new Map(config.map(c=>[key(c.platform,c.id),c])),seen=new Set(),out=[];
 for(const row of data.sources){
  const k=key(row?.platform,row?.channelId),c=allowed.get(k),t=checkedTime(row?.checkedAt);
  if(!c||seen.has(k)||!Number.isFinite(t)||t>now||t>checkedTime(data.updatedAt)||t+KEEP<=now+MARGIN)continue;
  if(!['live','offline','unknown'].includes(row.state)||row.platform==='youtube'&&row.state==='offline')continue;
  seen.add(k);out.push(observation(c,now-t>=FRESH?'unknown':row.state,row.checkedAt));
 }
 return out;
}
export function liveStageExpiration(rows,now){
 requireClock(now);let end=now+STAGE_TTL*1000;
 for(const row of rows){const t=checkedTime(row.checkedAt);if(!Number.isFinite(t)||t>now)throw Error('invalid_observation_time');end=Math.min(end,t+KEEP)}
 const expiry=Math.floor(end/1000);if(expiry<=Math.ceil(now/1000)+60)throw Error('stage_expiry_too_close');return expiry;
}
export async function refreshLiveStatus(env,fetcher,stamp,{clock=Date.now,excluded=EXCLUDED_CREATORS}={}){
 const slot=checkedTime(stamp);requireClock(slot);
 const r=await env.ASSETS.fetch('https://assets.invalid/data/channels.json');if(!r.ok)throw Error('registry_unavailable');
 let registry;try{registry=await r.json()}catch{throw Error('registry_json')}
 const config=collectionRegistry(validChannels(registry),excluded);
 const previous=priorObservations(await env.FEED_KV.get('feed'),config,slot);
 const y=selectLiveYoutube(config,slot);
 const t=config.filter(c=>c.platform==='twitch');
 if(t.length>100)throw Error('twitch_registry_limit');
 const fresh=[];
 async function json(url,init={}){const res=await fetcher(url,init);if(!res.ok)throw Error('provider_status');try{return await res.json()}catch{throw Error('provider_json')}}
 if(y.length){
  if(typeof env.YOUTUBE_API_KEY!=='string'||!env.YOUTUBE_API_KEY)throw Error('youtube_credentials');
  const yt=(path,params)=>json(query('https://www.googleapis.com/youtube/v3/'+path,{...params,key:env.YOUTUBE_API_KEY}));
  const channels=await yt('channels',{part:'contentDetails',fields:'nextPageToken,items(id,contentDetails/relatedPlaylists/uploads)',maxResults:'50',id:y.map(c=>c.id).join(',')});
  if(channels.nextPageToken)throw Error('incomplete_channels');
  const byChannel=unique(list(channels,50),'id'),byVideo=new Map(),live=new Set();
  for(const c of y){
   const uploads=byChannel.get(c.id)?.contentDetails?.relatedPlaylists?.uploads;
   if(typeof uploads!=='string'||!/^UU[\w-]{22}$/.test(uploads))throw Error('unverified_uploads');
   const p=await yt('playlistItems',{part:'contentDetails',fields:'items(contentDetails/videoId)',playlistId:uploads,maxResults:'15'});
   for(const v of list(p,15)){
    const id=v?.contentDetails?.videoId;if(typeof id!=='string'||!/^[\w-]{11}$/.test(id)||byVideo.has(id)&&byVideo.get(id)!==c.id)throw Error('invalid_video_id');
    byVideo.set(id,c.id);
   }
  }
  for(const ids of chunks([...byVideo.keys()],50)){
   const v=await yt('videos',{part:'snippet,status',fields:'items(id,snippet(channelId,liveBroadcastContent),status/privacyStatus)',id:ids.join(',')});
   for(const [id,row] of unique(list(v,50),'id')){
    if(!ids.includes(id)||byVideo.get(id)!==row.snippet?.channelId)throw Error('video_identity_mismatch');
    if(row.status?.privacyStatus==='public'&&row.snippet.liveBroadcastContent==='live')live.add(row.snippet.channelId);
   }
  }
  // The uploads window is not exhaustive; absence never proves offline.
  for(const c of y)fresh.push(observation(c,live.has(c.id)?'live':'unknown',stamp));
 }
 if(t.length){
  if(!env.TWITCH_CLIENT_ID||!env.TWITCH_CLIENT_SECRET)throw Error('twitch_credentials');
  const token=await json('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:env.TWITCH_CLIENT_ID,client_secret:env.TWITCH_CLIENT_SECRET,grant_type:'client_credentials'})});
  if(typeof token.access_token!=='string'||!token.access_token||token.access_token.length>4096||!/^[A-Za-z0-9._~+\/=-]+$/.test(token.access_token))throw Error('invalid_token');
  const helix=(path,params)=>json(query('https://api.twitch.tv/helix/'+path,params),{headers:{'Client-Id':env.TWITCH_CLIENT_ID,Authorization:'Bearer '+token.access_token}});
  const users=twitchList(await helix('users',t.map(c=>['login',c.id])),100),ids=new Map();
  for(const c of t){const u=matchingTwitchUser(c,users);if(!u||!c.platformAccountId||ids.has(u.id))throw Error('unverified_twitch_identity');ids.set(u.id,c)}
  const streams=twitchList(await helix('streams',[['first','100'],...[...ids.keys()].map(id=>['user_id',id])]),100);
  const online=new Set();
  for(const s of streams){if(!ids.has(s?.user_id)||online.has(s.user_id)||s.type!=='live')throw Error('invalid_stream');online.add(s.user_id)}
  // Twitch response may contain title and other fields. Never project or log them.
  for(const [id,c] of ids)fresh.push(observation(c,online.has(id)?'live':'offline',stamp));
 }
 if(!fresh.length)throw Error('no_observations');
 const current=new Map(previous.map(s=>[key(s.platform,s.channelId),s]));
 for(const s of fresh)current.set(key(s.platform,s.channelId),s);
 const now=clock();requireClock(now);if(now<slot)throw Error('invalid_clock');
 const sources=[...current.values()].filter(s=>checkedTime(s.checkedAt)+KEEP>now+MARGIN).map(s=>now-checkedTime(s.checkedAt)>=FRESH?{...s,state:'unknown',status:'partial'}:s);
 const data={version:VERSION,updatedAt:stamp,sources};
 const body=JSON.stringify(data);if(body.length>2000000)throw Error('stage_size');
 await env.FEED_KV.put('feed',body,{expiration:liveStageExpiration(sources,now)});
 return data;
}
