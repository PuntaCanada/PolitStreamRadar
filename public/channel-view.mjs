export function channelPath(id){return typeof id==="string"&&/^[a-z0-9-]{1,100}$/.test(id)?"/channels/"+id+".html":null}
// File paths remain available for preflight; browser links use canonical asset URLs.
export function channelHref(id){const file=channelPath(id);return file?file.slice(0,-5):null}

export function filterRows(rows,{creator="",days="",now=Date.now()}={}){
 const window=Number(days);
 return rows.filter(x=>(!creator||x.creator===creator)&&(![1,7,30].includes(window)||Number.isFinite(Date.parse(x.date))&&Date.parse(x.date)>=now-window*86400000));
}

export function filterDirectory(rows,query,only,favorites){
 const q=String(query||"").trim().toLocaleLowerCase("de");
 return rows.filter(x=>(!only||favorites.includes(x.creator))&&[x.name,x.platform,x.creator].join(" ").toLocaleLowerCase("de").includes(q));
}
export function discoveryStatus(metric,now){
 if(!metric||!Number.isFinite(Date.parse(metric.checkedAt)))return "Noch keine separate Live-Suche.";
 const age=now-Date.parse(metric.checkedAt);
 if(age>40*60000||age< -60000)return "Separate Live-Suche überfällig.";
 return metric.status==="ok"?"Letzte separate Live-Suche: "+metric.found+" bestätigte Live-Treffer.":"Separate Live-Suche fehlgeschlagen.";
}
