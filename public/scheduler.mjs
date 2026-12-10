export function chooseBatch(config,previous,hint=null){
 const last=new Map((previous.sources||[]).map(s=>[s.platform+":"+s.channelId,s.checkedAt]));
 const caps={youtube:8,twitch:5},key=c=>c.platform+":"+c.id,result=[];
 for(const p of Object.keys(caps))result.push(...config.filter(c=>c.enabled&&c.platform===p).sort((a,b)=>(Date.parse(last.get(key(a)))||0)-(Date.parse(last.get(key(b)))||0)||key(a).localeCompare(key(b))).slice(0,caps[p]));
 if(hint){const c=config.find(c=>c.enabled&&c.platform==='youtube'&&c.id===hint.channelId);const lastY=result.findLastIndex(c=>c.platform==='youtube');if(c&&lastY>=0&&!result.some(x=>x.platform==='youtube'&&x.id===c.id))result[lastY]=c;}
 return result;
}

export function mergeBatch(config,previous,fresh,now){
 const key=c=>c.platform+":"+(c.channelId??c.id),allowed=new Set(config.filter(c=>c.enabled).map(key)),selected=new Set(fresh.sources.map(key)),cutoff=Date.parse(now)-86400000;
 const sourceMap=new Map((previous.sources||[]).filter(s=>allowed.has(key(s))&&!selected.has(key(s))).map(s=>[key(s),s]));
 for(const s of fresh.sources)if(allowed.has(key(s)))sourceMap.set(key(s),s);
 for(const c of config)if(c.enabled&&!sourceMap.has(key(c)))sourceMap.set(key(c),{platform:c.platform,channelId:c.id,name:c.name,status:"pending",checkedAt:null,lastSuccessAt:null,message:"Noch kein Abruf in der Rotation."});
 const items=(previous.items||[]).filter(x=>{const k=x.platform+":"+x.sourceId;return allowed.has(k)&&!selected.has(k)&&Date.parse(x.checkedAt)>=cutoff});
 items.push(...fresh.items.filter(x=>allowed.has(x.platform+":"+x.sourceId)));
 const archive=new Map((previous.archive||[]).filter(x=>/^(youtube|twitch)-/.test(x.id)&&Date.parse(x.lastSeen)>=Date.parse(now)-30*86400000).map(x=>[x.id,x]));
 for(const x of fresh.archive||[])if(/^(youtube|twitch)-/.test(x.id))archive.set(x.id,x);
 for(const x of items)archive.delete(x.id);
 return {updatedAt:now,items,sources:[...sourceMap.values()],archive:[...archive.values()],youtubeUnits:fresh.youtubeUnits||0};
}

export function sourceHealth(s,now){
 const ts=Date.parse(s.checkedAt);
 if(!Number.isFinite(ts))return "pending";
 if(ts>now+60000||now-ts>60*60000)return "stale";
 return ["ok","partial","error","disabled"].includes(s.status)?s.status:"pending";
}

export function quotaEstimate(nY,nT){
 const y=Math.min(nY,8),t=Math.min(nT,5),yt=y?1+y+Math.ceil(y*15/50):0;
 return {youtubePerRun:yt,youtubePerDay:yt*288,externalWorst:yt+y+(t?3+t:0),kvWritesPerDay:288};
}
