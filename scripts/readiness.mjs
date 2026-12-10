export function credentialState(env,platform){
 const required={youtube:["YOUTUBE_API_KEY"],twitch:["TWITCH_CLIENT_ID","TWITCH_CLIENT_SECRET"],kick:["KICK_CLIENT_ID","KICK_CLIENT_SECRET"]}[platform];
 if(!required)return "unsupported";
 return required.every(k=>typeof env[k]==="string"&&env[k].trim().length>0)?"configured":"missing";
}

export function inspectBatch(platform,batch,response){
 const list=platform==="youtube"?response?.items:response?.data;
 if(!Array.isArray(list)||response.nextPageToken||response.pagination?.cursor)throw Error("Incomplete API response");
 const identifier=x=>platform==="youtube"?x?.id:platform==="twitch"?x?.login:x?.slug;
 const name=x=>platform==="youtube"?x?.snippet?.title:platform==="twitch"?x?.display_name:null;
 const stable=x=>platform==="youtube"?x?.id:platform==="twitch"?String(x?.id??""):String(x?.broadcaster_user_id??"");
 const normalize=s=>String(s||"").normalize("NFKC").toLocaleLowerCase("de").replace(/[^\p{L}\p{N}]+/gu,"");
 return batch.map(c=>{
  const hits=list.filter(x=>identifier(x)===c.id);
  if(hits.length!==1)return {platform,id:c.id,status:hits.length?"ambiguous":"not_returned"};
  const x=hits[0],sid=stable(x);
  if(platform!=="youtube"&&!/^\d+$/.test(sid))return {platform,id:c.id,status:"invalid_identity"};
  if(c.platformAccountId&&c.platformAccountId!==sid)return {platform,id:c.id,status:"identity_mismatch"};
  const title=name(x);
  return {platform,id:c.id,status:typeof title==="string"&&normalize(title)!==normalize(c.name)?"name_review":"resolved",accountId:sid,...(typeof title==="string"?{apiName:title.slice(0,200)}:{})};
 });
}

export async function auditRegistry(config,env,request){
 const out=[];
 for(const p of ["youtube","twitch","kick"]){
  const entries=config.filter(c=>c.enabled&&c.platform===p),cap=p==="twitch"?100:50;
  if(credentialState(env,p)!=="configured"){out.push(...entries.map(c=>({platform:p,id:c.id,status:"credentials_missing"})));continue}
  for(let i=0;i<entries.length;i+=cap){
   const b=entries.slice(i,i+cap);
   try{out.push(...inspectBatch(p,b,await request(p,b)))}catch{out.push(...b.map(c=>({platform:p,id:c.id,status:"request_failed"})))}
  }
 }
 return out;
}

export function operationalStatus(env,config){
 const status={};for(const p of ["youtube","twitch","kick"])if(config.some(c=>c.enabled&&c.platform===p))status[p]=credentialState(env,p);
 return status;
}
