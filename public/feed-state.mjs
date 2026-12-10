export function validChannels(list){
 if(!Array.isArray(list))throw Error("Invalid registry");
 const seen=new Set(),accountIds=new Set();
 for(const c of list){
  if(!c||typeof c.id!=="string"||!c.name||!/^[a-z0-9-]+$/.test(c.creator)||c.language!=="de"||typeof c.enabled!=="boolean"||!/^https:\/\/[^ ]+$/.test(c.evidence)||!/^\d{4}-\d\d-\d\d$/.test(c.verifiedAt))throw Error("Invalid channel");
  const base=c.platform==="youtube"&&/^UC[\w-]{22}$/.test(c.id)?"https://www.youtube.com/channel/":c.platform==="twitch"&&/^[a-z0-9_]{1,25}$/.test(c.id)?"https://www.twitch.tv/":null;
  if(!base||c.url!==base+c.id||seen.has(c.platform+":"+c.id))throw Error("Invalid or duplicate ID");
  if(c.platformAccountId!==undefined){
   if(c.platform!=="twitch"||typeof c.platformAccountId!=="string"||!/^[1-9]\d*$/.test(c.platformAccountId)||accountIds.has(c.platformAccountId))throw Error("Invalid or duplicate platform account ID");
   accountIds.add(c.platformAccountId);
  }
  seen.add(c.platform+":"+c.id);
 }
 return list;
}

export function chunks(xs,n){if(!Number.isInteger(n)||n<1)throw Error("Invalid batch size");const out=[];for(let i=0;i<xs.length;i+=n)out.push(xs.slice(i,i+n));return out}

export function estimatedYoutubeUnits(n){return Math.ceil(n/50)+n+Math.ceil(n*50/50)}

export function reconcile(old,results,now){
 const items=[],sources=[],archive=new Map(),cutoff=Date.parse(now)-30*86400000;
 for(const x of old.archive||[])if(/^(youtube|twitch)-/.test(x.id)&&Date.parse(x.lastSeen)>=cutoff)archive.set(x.id,x);
 for(const {channel:c,rows,status,twitchDiagnostics} of results){
  const previous=(old.items||[]).filter(x=>x.platform===c.platform&&x.sourceId===c.id);
  const last=old.sources?.find(x=>x.platform===c.platform&&x.channelId===c.id)?.lastSuccessAt||null;
  sources.push({platform:c.platform,channelId:c.id,name:c.name,status,checkedAt:now,lastSuccessAt:["ok","partial"].includes(status)?now:last,message:status==="error"?"Abruf fehlgeschlagen; keine Live-Aussage möglich.":status==="disabled"?"Anbindung noch nicht aktiviert.":status==="partial"?(c.platform==="twitch"?"Twitch-Abruf teilweise erfolgreich; siehe Live-/Archivstatus.":"Atom-Feed: Live-Status nicht verifiziert."):null,...(twitchDiagnostics?{twitchDiagnostics}:{})});
  if(["ok","partial"].includes(status))items.push(...rows.map(x=>({...x,sourceId:c.id,creator:c.creator,checkedAt:now})));
  if(previous.length){const known=new Set(rows.map(x=>x.id));for(const x of previous)if(!known.has(x.id)||!["ok","partial"].includes(status))archive.set(x.id,{id:x.id,lastSeen:x.checkedAt||old.updatedAt||now});}
 }
 for(const x of items)archive.delete(x.id);
 return {updatedAt:now,items,sources,archive:[...archive.values()].filter(x=>Date.parse(x.lastSeen)>=cutoff)};
}

export function displayItems(data,now){return data.items.filter(x=>{const t=Date.parse(x.checkedAt);return Number.isFinite(t)&&t<=now+60000&&t>=now-(["live","upcoming"].includes(x.state)?15*60000:24*3600000)})}
