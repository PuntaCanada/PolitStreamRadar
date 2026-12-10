export function channelPath(id){return typeof id==="string"&&/^[a-z0-9-]{1,100}$/.test(id)?"/channels/"+id+".html":null}

export function filterRows(rows,{creator="",days="",now=Date.now()}={}){
 const window=Number(days);
 return rows.filter(x=>(!creator||x.creator===creator)&&(![1,7,30].includes(window)||Number.isFinite(Date.parse(x.date))&&Date.parse(x.date)>=now-window*86400000));
}
