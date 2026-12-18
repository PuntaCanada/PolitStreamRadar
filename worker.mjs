import {previewConnectionTest} from './scripts/preview-test.mjs';
import {auditConnectionTest} from './scripts/audit-test.mjs';
import {combinedConnectionTest} from './scripts/combined-test.mjs';
import {twitchConnectionTest} from './scripts/twitch-test.mjs';
import {youtubeConnectionTest,accessDiagnosis} from './scripts/youtube-test.mjs';
import {edgeProof,EDGE_PATH} from './scripts/edge-proof.mjs';
import {websiteReleaseApproved,releaseApproved} from './scripts/release.mjs';
import {collectionScheduledSlot,collectionWindow,runContinuous} from './scripts/continuous-collection.mjs';
import {refreshLiveStatus} from './scripts/live-status-stage.mjs';
import {directoryResponse} from './scripts/directory-release.mjs';
import {operationalStatus} from './scripts/readiness.mjs';
import {publicFeedResponse,publicHealthResponse,encodeValidatedFeed} from './scripts/public-feed.mjs';
import {checkedTime} from './scripts/snapshot-time.mjs';
import {collectionRegistry,projectStage,stageExpiration} from './scripts/stage-privacy.mjs';
import {EXCLUDED_CREATORS} from './scripts/collection-exclusions.mjs';
import {decodeStoredFeed,emptyStoredFeed,FEED_MAX_BYTES} from './scripts/stored-feed.mjs';
import {collect} from './scripts/collect.mjs';
import {budgetedFetch} from './public/media.mjs';
import {validChannels} from './public/feed-state.mjs';
import {chooseBatch,mergeBatch} from './public/scheduler.mjs';
import {twitchLiveSnapshot,applyTwitchSnapshot} from './scripts/operations.mjs';
import {sortFeed,youtube,twitch} from './public/core.mjs';
import {recheckYoutube} from './scripts/live-check.mjs';
import {discover,resolveHint,claimDiscoverySlot} from './scripts/discovery.mjs';
import {webSubEnabled,chooseHint,renewOne,readHint,pruneReceipts} from './scripts/websub.mjs';
export async function refreshStored(env,collectFn,fetcher,now,{stage=false,clock=Date.now}={}){
 const stamp=checkedTime(now);if(!Number.isFinite(stamp))throw Error("Invalid refresh timestamp");
 const decoded=decodeStoredFeed(await env.FEED_KV.get("feed"),stamp);
 const stored=decoded.data;
 if(stored&&checkedTime(stored.updatedAt)>=stamp)return stored;
 const configResponse=await env.ASSETS.fetch("https://assets.invalid/data/channels.json");
 if(!configResponse.ok)throw Error("Registry unavailable");
 const registry=validChannels(await configResponse.json());
 const config=stage?collectionRegistry(registry,EXCLUDED_CREATORS):registry;
 const prior=stage?projectStage(stored||emptyStoredFeed(),config,clock()):stored||emptyStoredFeed();
 let hint=null;if(webSubEnabled(env)){try{hint=chooseHint(await readHint(env,Date.parse(now)),config.filter(c=>c.enabled&&c.platform==='youtube').map(c=>c.id),Date.parse(now))}catch{}}
 const bounded=fetcher?budgetedFetch(fetcher,45):fetcher;
 const fresh=await collectFn(chooseBatch(config,prior,hint),prior,{...env,PSR_SEPARATE_TWITCH_LIVE:true},bounded?budgetedFetch(bounded,35):bounded,now);
 if(decoded.status==='invalid'&&!fresh.sources?.some(s=>s.status==='ok'||s.status==='partial'))throw Error('Stored feed recovery incomplete');
 if(bounded)fetcher=bounded;
 let data=mergeBatch(config,prior,fresh,now);data.apiConfiguration=operationalStatus(env,config);
 if(env.YOUTUBE_API_KEY){
  const valid=new Set(config.filter(c=>c.enabled&&c.platform==='youtube').map(c=>c.id)),present=new Set(data.items.map(x=>x.id));
  for(const x of prior.items){if(x.platform==='youtube'&&['live','upcoming'].includes(x.state)&&valid.has(x.sourceId)&&!present.has(x.id)&&Date.parse(x.checkedAt)>=Date.parse(now)-900000)data.items.push(x)}
  const request=async ids=>{const q=new URLSearchParams({part:'snippet,liveStreamingDetails,status,contentDetails',id:ids.join(','),key:env.YOUTUBE_API_KEY});const r=await fetcher('https://www.googleapis.com/youtube/v3/videos?'+q,{signal:AbortSignal.timeout(10000),redirect:'error'});if(!r.ok)throw Error('Live check failed');return r.json()};
  data=await recheckYoutube(config,data,request,youtube,now);
  if(hint)data=await resolveHint(config,data,hint,request,youtube,now);
  if(env.DISCOVERY_ENABLED==='true'&&env.STATE_DB){
   try{data=await discover(config,data,now,slot=>claimDiscoverySlot(env.STATE_DB,slot),async id=>{const q=new URLSearchParams({part:'snippet',channelId:id,eventType:'live',type:'video',maxResults:'50',key:env.YOUTUBE_API_KEY});const r=await fetcher('https://www.googleapis.com/youtube/v3/search?'+q,{signal:AbortSignal.timeout(10000),redirect:'error'});if(!r.ok)throw Error('Search failed');return r.json()},request,youtube)}catch{}
  }
 }
 if(env.TWITCH_CLIENT_ID&&env.TWITCH_CLIENT_SECRET){
  let token;const request=async(path,params)=>{if(!token){const r=await fetcher('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:env.TWITCH_CLIENT_ID,client_secret:env.TWITCH_CLIENT_SECRET,grant_type:'client_credentials'}),redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Token');token=(await r.json()).access_token;if(!token)throw Error('Token')}
   const r=await fetcher('https://api.twitch.tv/helix/'+path+'?'+new URLSearchParams(params),{headers:{'Client-Id':env.TWITCH_CLIENT_ID,Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Helix');return r.json()};
  data=applyTwitchSnapshot(data,await twitchLiveSnapshot(config,request,twitch,now));
 }
 if(webSubEnabled(env)){try{await renewOne(env,config,Date.parse(now),fetcher);if(Math.floor(Date.parse(now)/300000)%12===0)await pruneReceipts(env,Date.parse(now))}catch{}}
 data.items=sortFeed(data.items);if(!data.discovery&&prior.discovery)data.discovery=prior.discovery;
 const writeTime=stage?clock():stamp;
 if(stage)data=projectStage(data,config,writeTime);
 const encoded=encodeValidatedFeed(data,stamp);
 if(stage)await env.FEED_KV.put("feed",encoded.body,{expiration:stageExpiration(encoded.data,writeTime)});
 else await env.FEED_KV.put("feed",encoded.body);
 return encoded.data;
}
export default {
 async scheduled(controller,env,ctx){
  const now=Date.now(),slot=collectionScheduledSlot(controller,now);
  if(slot===null||!collectionWindow(env,slot,now)||!env.STATE_DB)return;
  ctx.waitUntil(runContinuous(env,slot,{refresh:(isolated,fetcher,stamp)=>refreshLiveStatus(isolated,fetcher,stamp),fetcher:fetch,report:diagnostic=>console.warn('collection_daily_v1 failure',JSON.stringify(diagnostic))}).then(status=>{if(status!=='disabled')console.log('collection_daily_v1',status)}));
 },
 async fetch(request,env){const path=new URL(request.url).pathname;const full=releaseApproved(env),website=websiteReleaseApproved(env);if((full||website)&&(path==='/_test'||path.startsWith('/_test/')))return new Response(null,{status:404,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});if(website&&!full)return directoryResponse(request,env);if(path===EDGE_PATH)return edgeProof(request,env,{access:(r,e)=>accessDiagnosis(r,e,fetch),deliver:publicFeedResponse,maxBytes:FEED_MAX_BYTES});if(new URL(request.url).pathname==='/_test/preview')return previewConnectionTest(request,env);if(new URL(request.url).pathname==='/_test/audit')return auditConnectionTest(request,env);if(new URL(request.url).pathname==='/_test/combined')return combinedConnectionTest(request,env);if(new URL(request.url).pathname==='/_test/youtube')return youtubeConnectionTest(request,env);if(new URL(request.url).pathname==='/_test/twitch')return twitchConnectionTest(request,env);if(!releaseApproved(env))return new Response('Nicht freigegeben',{status:503,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Content-Type':'text/plain; charset=utf-8'}});const u=new URL(request.url);if(u.pathname.startsWith('/websub/'))return new Response(null,{status:404,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}}); // Pilot version never admits WebSub; permanent collection requires separate approval.
 if(u.pathname==='/healthz')return publicHealthResponse(request,env);if(u.pathname!=='/data/feed.json')return env.ASSETS.fetch(request);return publicFeedResponse(request,env)}
};
