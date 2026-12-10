export function subscriptionAction(rows,desired,now){
 const wanted=new Set(desired);
 const remove=rows.find(r=>!wanted.has(r.channel_id)&&(r.expires_at>now||r.pending_mode==="unsubscribe"||r.pending_mode==="subscribe"&&r.pending_until>now)&&r.retry_after<=now&&!(r.pending_mode==="unsubscribe"&&r.pending_until>now));
 if(remove)return {id:remove.channel_id,mode:"unsubscribe"};
 for(const id of desired){
  const r=rows.find(x=>x.channel_id===id);
  if(!r||((r.pending_until||0)<=now&&(r.retry_after||0)<=now&&(r.expires_at||0)<=now+86400000))return {id,mode:"subscribe"};
 }
 return null;
}

export function notificationStamp(xml,now){
 if(typeof xml!=="string")return null;
 const entry=xml.match(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/)?.[1];
 const candidates=entry?[...entry.matchAll(/<updated>([^<]{1,60})<\/updated>/g)]:[];
 const m=candidates.length===1?candidates[0]:candidates.length===0?xml.split(/<entry(?:\s|>)/)[0].match(/<updated>([^<]{1,60})<\/updated>/):null;
 const t=m?Date.parse(m[1]):NaN;
 return Number.isFinite(t)&&t>=now-3600000&&t<=now+120000?t:null;
}

export function eventIdentity(hint,stamp){return hint.channelId+":"+hint.videoId+":"+stamp}

export async function twitchLiveSnapshot(config,request,normalize,now){
 const list=config.filter(c=>c.enabled&&c.platform==="twitch").slice(0,100),rows=[],checked=[],failed=[];
 if(!list.length)return {rows,checked,failed,checkedAt:now};
 try{
  const users=await request("users",list.map(c=>["login",c.id]));
  if(!Array.isArray(users.data))throw Error("Invalid users");
  const byId=new Map(),seen=new Set();
  for(const u of users.data){const c=list.find(c=>c.id===u.login);if(c&&/^\d+$/.test(String(u.id))&&!seen.has(c.id)){byId.set(String(u.id),{c,u});seen.add(c.id)}}
  if(!byId.size)throw Error("No mapped users");
  const res=await request("streams",[["first","100"],...[...byId.keys()].map(id=>["user_id",id])]);
  if(!Array.isArray(res.data)||res.pagination?.cursor)throw Error("Incomplete streams");
  for(const [id,{c,u}] of byId){const matches=res.data.filter(v=>String(v.user_id)===id);if(matches.length>1){failed.push(c.id);continue}
   if(matches.length){const v=normalize(matches[0],{id,login:c.id,name:u.display_name},true);if(!v){failed.push(c.id);continue}rows.push({...v,sourceId:c.id,creator:c.creator,checkedAt:now,liveCheckedAt:now})}
   checked.push(c.id);
  }
  for(const c of list)if(!seen.has(c.id))failed.push(c.id);
 }catch{return {rows:[],checked:[],failed:list.map(c=>c.id),checkedAt:now}}
 return {rows,checked,failed,checkedAt:now};
}

export function applyTwitchSnapshot(data,snap){
 const attempted=new Set([...snap.checked,...snap.failed]),newIds=new Set(snap.rows.map(x=>x.id));
 return {...data,items:[...data.items.filter(x=>!(x.platform==="twitch"&&x.state==="live"&&attempted.has(x.sourceId))&&!newIds.has(x.id)),...snap.rows],twitchLive:{checked:snap.checked.length,failed:snap.failed.length,found:snap.rows.length,checkedAt:snap.checkedAt}};
}
