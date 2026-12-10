export function selectLiveCandidates(config,data,now){
 const allowed=new Map(config.filter(c=>c.enabled&&c.platform==="youtube").map(c=>[c.id,c]));
 const rank={live:0,upcoming:1,unknown:2};
 const candidates=data.items.filter(x=>x.platform==="youtube"&&allowed.has(x.sourceId)&&/^youtube-[\w-]{11}$/.test(x.id)&&Object.hasOwn(rank,x.state)&&Number.isFinite(Date.parse(x.checkedAt))&&Date.parse(x.checkedAt)>=now-86400000&&Date.parse(x.checkedAt)<=now+60000);
 return candidates.sort((a,b)=>rank[a.state]-rank[b.state]||Date.parse(a.liveAttemptAt||a.liveCheckedAt||a.checkedAt)-Date.parse(b.liveAttemptAt||b.liveCheckedAt||b.checkedAt)||a.id.localeCompare(b.id)).slice(0,100);
}

export async function recheckYoutube(config,data,request,normalize,now){
 const candidates=selectLiveCandidates(config,data,Date.parse(now)),byId=new Map(data.items.map(x=>[x.id,x]));
 const attempted=new Set(),confirmed=new Set(),failed=new Set();
 for(let i=0;i<candidates.length;i+=50){
  const batch=candidates.slice(i,i+50);batch.forEach(x=>attempted.add(x.id));
  let response;try{response=await request(batch.map(x=>x.id.slice(8)));if(!Array.isArray(response.items))throw Error("Invalid response")}catch{batch.forEach(x=>failed.add(x.id));continue}
  for(const x of batch){
   const v=response.items.find(v=>v.id===x.id.slice(8)&&v.snippet?.channelId===x.sourceId),row=v?normalize(v):null;
   if(!row){byId.delete(x.id);continue}
   byId.set(x.id,{...x,...row,checkedAt:now,liveCheckedAt:now,liveAttemptAt:now});confirmed.add(x.id);
  }
 }
 for(const id of failed){const x=byId.get(id);if(x&&["live","upcoming"].includes(x.state))byId.delete(id);else if(x)byId.set(id,{...x,liveAttemptAt:now})}
 return {...data,items:[...byId.values()],liveCheck:{attempted:attempted.size,confirmed:confirmed.size,failed:failed.size,checkedAt:now,requests:Math.ceil(candidates.length/50)}};
}
