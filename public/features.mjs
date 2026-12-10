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
