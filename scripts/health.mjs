import {checkedTime} from './snapshot-time.mjs';
const counter=x=>Number.isSafeInteger(x)&&x>=0;
const timestamp=checkedTime;
export function healthSnapshot(data,now,config){
 const counts={ok:0,partial:0,error:0,pending:0,stale:0,disabled:0};
 if(!data||!Array.isArray(data.sources)||!Array.isArray(data.items)||!Number.isFinite(now))return {status:"unavailable",updatedAt:null,counts};
 const stamp=timestamp(data.updatedAt),age=now-stamp;
 const strict=config!==undefined;
 const expected=new Map(),seen=new Set(),platforms=new Set();
 if(strict){
  if(!Array.isArray(config))return {status:"unavailable",updatedAt:null,counts};
  for(const c of config)if(c?.enabled){const k=c.platform+':'+c.id;if(!['youtube','twitch'].includes(c.platform)||typeof c.id!=='string'||expected.has(k))return {status:"unavailable",updatedAt:null,counts};expected.set(k,c);platforms.add(c.platform)}
 }
 let unexpected=0,duplicates=0,invalid=0;
 for(const s of data.sources){
  if(!s||typeof s!=='object'||Array.isArray(s)){invalid++;continue}
  if(strict){
   const k=s.platform+':'+s.channelId;
   if(!expected.has(k)){unexpected++;continue}
   if(seen.has(k)){duplicates++;continue}
   seen.add(k);
   if(s.status==='disabled'){invalid++;counts.error++;continue}
  }
  const t=timestamp(s.checkedAt),validStatus=['ok','partial','error','pending','disabled','stale'].includes(s.status);
  if(!validStatus){invalid++;counts.error++;continue}
  const k=s.status==='disabled'?'disabled':!Number.isFinite(t)?'pending':now-t>60*60000||t>now+60000?'stale':s.status;counts[k]++;
 }
 const coverage=strict?{expected:expected.size,missing:expected.size-seen.size,unexpected,duplicates,invalid}:null;
 let liveFailures=0,staleLive=0;
 const metrics=[['youtube',data.liveCheck],['twitch',data.twitchLive]];
 for(const [platform,x] of metrics){
  if(x==null){if(strict&&platforms.has(platform)&&data.apiConfiguration?.[platform]==='configured')staleLive++;continue}
  const badCount=!counter(x.failed)||x.failed>100;
  if(!badCount)liveFailures+=x.failed;
  const t=timestamp(x.checkedAt);if(badCount||!Number.isFinite(t)||t<now-15*60000||t>now+60000)staleLive++;
 }
 const missingApis=strict?[...platforms].filter(p=>data.apiConfiguration?.[p]!=='configured').length:Object.values(data.apiConfiguration||{}).filter(x=>x!=='configured').length;
 const fresh=Number.isFinite(stamp)&&age>=-60000&&age<=25*60000;
 const active=counts.ok+counts.partial+counts.error+counts.pending+counts.stale;
 const problems=counts.error+counts.pending+counts.stale+counts.partial+liveFailures+missingApis+staleLive+invalid+(coverage?coverage.missing+unexpected+duplicates:0);
 const status=!fresh||!active||counts.ok+counts.partial===0?"unavailable":problems>0?"degraded":"ok";
 return {status,updatedAt:Number.isFinite(stamp)?new Date(stamp).toISOString():null,counts,liveFailures,missingApis,staleLive,...(coverage?{coverage}:{})};
}

export function monitorHealthy(body,httpStatus,now=Date.now(),requireCoverage=false){
 const stamp=timestamp(body?.updatedAt);if(httpStatus!==200||body?.status!=='ok'||!Number.isFinite(stamp)||stamp<now-25*60000||stamp>now+60000)return false;
 const c=body.counts;
 if(!c||!['ok','partial','error','pending','stale','disabled'].every(k=>counter(c[k]))||c.ok===0||['partial','error','pending','stale'].some(k=>c[k]!==0))return false;
 if(!['liveFailures','missingApis','staleLive'].every(k=>body[k]===0))return false;
 const v=body.coverage;
 return (!requireCoverage&&!v)||(!!v&&counter(v.expected)&&v.expected===c.ok&&['missing','unexpected','duplicates','invalid'].every(k=>v[k]===0));
}
