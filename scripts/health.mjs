export function healthSnapshot(data,now){
 const counts={ok:0,partial:0,error:0,pending:0,stale:0,disabled:0};
 if(!data||!Array.isArray(data.sources)||!Array.isArray(data.items))return {status:"unavailable",updatedAt:null,counts};
 const stamp=Date.parse(data.updatedAt),age=now-stamp;
 for(const s of data.sources){
  const t=Date.parse(s.checkedAt),k=s.status==="disabled"?"disabled":!Number.isFinite(t)?"pending":now-t>60*60000||t>now+60000?"stale":Object.hasOwn(counts,s.status)?s.status:"error";counts[k]++;
 }
 const liveFailures=(Number.isSafeInteger(data.liveCheck?.failed)?data.liveCheck.failed:0)+(Number.isSafeInteger(data.twitchLive?.failed)?data.twitchLive.failed:0);
 const missingApis=Object.values(data.apiConfiguration||{}).filter(x=>x!=='configured').length;
 const staleLive=[data.liveCheck,data.twitchLive].filter(x=>x&&(!Number.isFinite(Date.parse(x.checkedAt))||Date.parse(x.checkedAt)<now-15*60000||Date.parse(x.checkedAt)>now+60000)).length;
 const fresh=Number.isFinite(stamp)&&age>=-60000&&age<=25*60000;
 const active=counts.ok+counts.partial+counts.error+counts.pending+counts.stale;
 const status=!fresh||!active||counts.ok+counts.partial===0?"unavailable":counts.error+counts.pending+counts.stale+counts.partial+liveFailures+missingApis+staleLive>0?"degraded":"ok";
 return {status,updatedAt:Number.isFinite(stamp)?new Date(stamp).toISOString():null,counts,liveFailures,missingApis,staleLive};
}

export function monitorHealthy(body,httpStatus,now=Date.now()){const stamp=typeof body?.updatedAt==="string"?Date.parse(body.updatedAt):NaN;return httpStatus===200&&body?.status==="ok"&&Number.isFinite(stamp)&&stamp>=now-25*60000&&stamp<=now+60000}
