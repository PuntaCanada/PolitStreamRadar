export function discoveryChannel(config,now){
 const slot=Math.floor(now/300000);if(slot%4!==0)return null;
 const eligible=config.filter(c=>c.enabled&&c.platform==="youtube").sort((a,b)=>a.id.localeCompare(b.id));
 return eligible.length?eligible[Math.floor(slot/4)%eligible.length]:null;
}

export async function discover(config,data,now,claim,search,lookup,normalize){
 const c=discoveryChannel(config,Date.parse(now));if(!c)return data;
 if(!await claim(Math.floor(Date.parse(now)/1200000)))return data;
 const metric={channelId:c.id,checkedAt:now,status:"error",found:0};
 try{
  const result=await search(c.id);if(!Array.isArray(result.items))throw Error("Invalid search");
  const ids=[...new Set(result.items.filter(x=>x.snippet?.channelId===c.id&&/^[\w-]{11}$/.test(x.id?.videoId||"")).map(x=>x.id.videoId))].slice(0,50);
  const items=new Map(data.items.map(x=>[x.id,x]));
  if(ids.length){const response=await lookup(ids);if(!Array.isArray(response.items))throw Error("Invalid details");
   for(const v of response.items){if(!ids.includes(v.id)||v.snippet?.channelId!==c.id)continue;const row=normalize(v);if(row?.state!=="live")continue;items.set(row.id,{...row,sourceId:c.id,creator:c.creator,checkedAt:now,liveCheckedAt:now});metric.found++}}
  metric.status="ok";return {...data,items:[...items.values()],discovery:metric};
 }catch{return {...data,discovery:metric}}
}

export function leaseDue(row,now){return !row||((row.pending_until||0)<=now&&(row.retry_after||0)<=now&&(row.expires_at||0)<=now+86400000)}

export function leaseSeconds(s){return typeof s==="string"&&/^\d{1,8}$/.test(s)&&Number(s)>=60&&Number(s)<=31536000?Number(s):null}

export async function resolveHint(config,data,hint,lookup,normalize,now){
 const c=hint&&config.find(c=>c.enabled&&c.platform==="youtube"&&c.id===hint.channelId);
 if(!c||!/^[\w-]{11}$/.test(hint.videoId)||!Number.isFinite(Date.parse(hint.receivedAt))||Date.parse(hint.receivedAt)>Date.parse(now)||Date.parse(hint.receivedAt)<Date.parse(now)-600000)return data;
 try{
  const result=await lookup([hint.videoId]);if(!Array.isArray(result.items))throw Error("Invalid details");
  const v=result.items.find(x=>x.id===hint.videoId&&x.snippet?.channelId===c.id),row=v?normalize(v):null;
  if(!row||row.id!=="youtube-"+hint.videoId)return data;
  return {...data,items:[...data.items.filter(x=>x.id!==row.id),{...row,sourceId:c.id,creator:c.creator,checkedAt:now,liveCheckedAt:now}]};
 }catch{return data}
}

/* At most 100 old discovery slots pruned per hourly claim, even without WebSub.
   Batch is atomic in D1; a failed/ambiguous result denies the new claim. */
export async function claimDiscoverySlot(db,slot){
 if(!Number.isSafeInteger(slot)||slot<0)throw Error('invalid_discovery_slot');
 const insert=db.prepare('INSERT OR IGNORE INTO discovery_slots(slot) VALUES(?)').bind(slot);
 let result;
 if(slot%3===0){
  const prune=db.prepare('DELETE FROM discovery_slots WHERE slot IN (SELECT slot FROM discovery_slots WHERE slot<? ORDER BY slot LIMIT 100)').bind(slot-144);
  const responses=await db.batch([insert,prune]);
  if(!Array.isArray(responses)||responses.length!==2||responses[1]?.success!==true||!Number.isSafeInteger(responses[1]?.meta?.changes)||responses[1].meta.changes<0||responses[1].meta.changes>100)throw Error('discovery_quota_unavailable');
  result=responses[0];
 }else result=await insert.run();
 if(result?.success!==true||![0,1].includes(result?.meta?.changes))throw Error('discovery_quota_unavailable');
 return result.meta.changes===1;
}
