import {checkedTime} from './snapshot-time.mjs';
import {validChannels} from '../public/feed-state.mjs';
import {collectionRegistry} from './stage-privacy.mjs';
import {EXCLUDED_CREATORS} from './collection-exclusions.mjs';
import {KEY} from './continuous-collection.mjs';
const FRESH=900000, MAX=2000000;
export function publicObservations(raw,config,now,excluded=EXCLUDED_CREATORS){
 const result=new Map();
 if(!Number.isSafeInteger(now)||typeof raw!=='string'||raw.length>MAX)return result;
 let data;try{data=JSON.parse(raw)}catch{return result}
 const stamp=checkedTime(data?.updatedAt);
 if(data?.version!==2||!Number.isFinite(stamp)||stamp>now||now-stamp>=FRESH||!Array.isArray(data.sources)||data.sources.length>1000)return result;
 const allowed=new Map(collectionRegistry(validChannels(config),excluded).map(c=>[c.platform+':'+c.id,c.url]));
 const seen=new Set(),duplicates=new Set();
 for(const row of data.sources){
  const k=row?.platform+':'+row?.channelId,url=allowed.get(k);
  if(!url)continue;
  if(seen.has(k)){duplicates.add(url);continue}seen.add(k);
  const t=checkedTime(row.checkedAt);
  if(!Number.isFinite(t)||t>stamp||t>now||now-t>=FRESH||row.status!=='ok')continue;
  if(row.state!=='live'&&(row.platform!=='twitch'||row.state!=='offline'))continue;
  result.set(url,{state:row.state,checkedAt:row.checkedAt});
 }
 for(const url of duplicates)result.delete(url);
 return result;
}
export async function renderDirectoryLive(response,env,{now=Date.now(),rewriter=()=>new HTMLRewriter()}={}){
 let observations=new Map();
 try{
  const registry=await env.ASSETS.fetch('https://assets.invalid/data/channels.json');
  if(registry.ok)observations=publicObservations(await env.FEED_KV.get(KEY),await registry.json(),now);
 }catch{} // No stale fallback and no provider calls.
 try{
  return rewriter().on('main .notice',{element(el){
   el.setInnerContent((observations.size?'Live-Status: bestätigte Beobachtungen sind höchstens 15 Minuten alt.':'Aktuell liegen keine frischen bestätigten Live-Beobachtungen vor.')+' Unbekannt bedeutet nicht offline. Seite neu laden, um den gespeicherten Stand abzurufen. Kanalbezeichnungen sind redaktionell und können von aktuellen Plattformnamen abweichen.');
  }}).on('main a[href]',{element(el){
   const href=el.getAttribute('href');
   if(typeof href!=='string'||!/^https:\/\/www\.(?:youtube\.com\/channel\/UC[\w-]{22}|twitch\.tv\/[a-z0-9_]{1,25})$/.test(href))return;
   const o=observations.get(href);
   if(!o){el.after(' · Status unbekannt');return}
   // Only strictly validated UTC timestamps and fixed labels enter markup.
   el.after(' <span class="dir-live'+(o.state==='live'?' live':'')+'" data-live-checked="'+o.checkedAt+'">· '+(o.state==='live'?'Live bestätigt':'Offline bestätigt')+' <small>(vor ≤15 Min. geprüft)</small></span>',{html:true});
  }}).transform(response);
 }catch{return response}
}
