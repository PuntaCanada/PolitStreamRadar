export function kick(v,c){
 const id=v?.id,slug=v?.channel?.slug,uid=v?.broadcaster_user?.id;
 if(typeof id!=="string"||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)||slug!==c.id||!Number.isSafeInteger(uid)||uid!==c.broadcasterId||typeof v.title!=="string"||!v.title.trim()||!Number.isFinite(Date.parse(v.started_at)))return null;
 return {id:"kick-stream-"+id.toLowerCase(),platform:"kick",channelId:String(uid),channel:c.name,title:v.title,state:"live",date:v.started_at,url:"https://kick.com/"+slug};
}

export async function collectKick(request,channels,maxPages=8){
 const results=channels.map(channel=>({channel,rows:[],status:"error"}));
 if(!results.length)return results;
 const lookup=await request("/public/v1/channels",channels.map(c=>["slug",c.id]));
 if(!Array.isArray(lookup.data))throw Error("Invalid channel response");
 const pending=new Map();
 for(const r of results){
  const c=lookup.data.find(c=>c.slug===r.channel.id);
  if(!c||!Number.isSafeInteger(c.broadcaster_user_id)||typeof c.stream?.is_live!=="boolean")continue;
  if(!c.stream.is_live){r.status="ok";continue}
  pending.set(c.slug,{r,broadcasterId:c.broadcaster_user_id});
 }
 if(!pending.size)return results;
 let cursor=null;const seen=new Set();
 for(let i=0;i<maxPages&&pending.size;i++){
  const page=await request("/public/v2/livestreams",cursor?[["cursor",cursor]]:[]);
  if(!Array.isArray(page.data))throw Error("Invalid stream response");
  for(const v of page.data){
   const p=pending.get(v?.channel?.slug);if(!p)continue;
   const row=kick(v,{...p.r.channel,broadcasterId:p.broadcasterId});
   if(row){p.r.rows=[row];p.r.status="ok";pending.delete(v.channel.slug)}
  }
  const next=page.pagination?.next_cursor;
  if(typeof next!=="string"||!next||seen.has(next))break;
  seen.add(next);cursor=next;
 }
 return results;
}

export function favoriteList(raw){
 try{const x=JSON.parse(raw);return Array.isArray(x)?[...new Set(x.filter(s=>typeof s==="string"&&/^[a-z0-9-]{1,100}$/.test(s)))].slice(0,500):[]}catch{return []}
}

export function toggleFavorite(list,id){return list.includes(id)?list.filter(x=>x!==id):favoriteList(JSON.stringify([...list,id]))}

export function groupStreams(rows,confirmed){
 const byId=new Map(rows.map(x=>[x.id,x])),used=new Set(),groups=[];
 for(const ids of confirmed){
  if(!Array.isArray(ids)||ids.length<2||new Set(ids).size!==ids.length)continue;
  const entries=ids.map(id=>byId.get(id)).filter(Boolean);
  if(entries.length<2||entries.some(x=>used.has(x.id)||!x.creator||x.creator!==entries[0].creator)||new Set(entries.map(x=>x.platform)).size!==entries.length)continue;
  entries.forEach(x=>used.add(x.id));groups.push(entries);
 }
 for(const x of rows)if(!used.has(x.id))groups.push([x]);
 const positions=new Map(rows.map((x,i)=>[x.id,i]));
 return groups.sort((a,b)=>Math.min(...a.map(x=>positions.get(x.id)))-Math.min(...b.map(x=>positions.get(x.id))));
}

export function dailyQuota(n,minutes){if(!Number.isInteger(minutes)||minutes<1)throw Error("Invalid interval");return Math.ceil(1440/minutes)*(Math.ceil(n/50)+2*n)}

export function feedTopic(id){if(!/^UC[\w-]{22}$/.test(id))throw Error("Invalid YouTube channel");return "https://www.youtube.com/xml/feeds/videos.xml?channel_id="+id}
