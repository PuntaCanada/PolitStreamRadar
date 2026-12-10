export function discoveryChannel(config,now){
 const slot=Math.floor(now/600000);if(slot%2!==0)return null;
 const eligible=config.filter(c=>c.enabled&&c.platform==="youtube").sort((a,b)=>a.id.localeCompare(b.id));
 return eligible.length?eligible[Math.floor(slot/2)%eligible.length]:null;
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
