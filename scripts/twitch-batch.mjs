import {matchingTwitchUser} from '../public/twitch-identity.mjs';
import {twitch,sortFeed,dedupeFeed,safeLink} from '../public/core.mjs';
const failureCodes=new Set(['credentials_missing','invalid_token','invalid_response','pagination_incomplete','identity_mismatch','identity_not_returned','timeout','budget_exhausted','request_failed','http_401','http_403','http_429','http_4xx','http_5xx']);
export class TwitchFailure extends Error {constructor(code){super('Twitch request failed');this.code=failureCodes.has(code)?code:'request_failed'}}
export function twitchErrorCode(error){
 if(error instanceof TwitchFailure)return error.code;
 if(error?.name==='TimeoutError'||error?.name==='AbortError')return 'timeout';
 if(error?.message==='Subrequest budget exhausted')return 'budget_exhausted';
 return 'request_failed';
}
export async function twitchJson(fetcher,url,options={}){
 const r=await fetcher(url,{...options,signal:AbortSignal.timeout(15000),redirect:'error'});
 if(!r.ok){const s=r.status;throw new TwitchFailure([401,403,429].includes(s)?'http_'+s:s>=500&&s<600?'http_5xx':s>=400&&s<500?'http_4xx':'request_failed')}
 try{return await r.json()}catch{throw new TwitchFailure('invalid_response')}
}
export async function readTwitchStreams(ids,request){
 const allowed=new Set(ids),rows=new Map(),cursors=new Set();let cursor;
 for(let page=0;page<2;page++){
  const params=new URLSearchParams([['first','100'],...ids.map(id=>['user_id',id])]);if(cursor)params.append('after',cursor);
  const res=await request('streams',params);
  if(!Array.isArray(res?.data)||res.data.length>100)throw new TwitchFailure('invalid_response');
  for(const v of res.data){if(!v||!allowed.has(v.user_id)||typeof v.id!=='string'||!/^\d+$/.test(v.id))throw new TwitchFailure('invalid_response');const prev=rows.get(v.user_id);if(prev&&prev.id!==v.id)throw new TwitchFailure('invalid_response');rows.set(v.user_id,v)}
  cursor=res.pagination?.cursor;if(!cursor)return [...rows.values()];
  if(typeof cursor!=='string'||cursor.length>2048||cursors.has(cursor))throw new TwitchFailure('pagination_incomplete');cursors.add(cursor);
 }
 throw new TwitchFailure('pagination_incomplete');
}
export async function collectTwitchBatch(batch,ensureToken,request,separateLive=false,browserOrder=false){
 for(const r of batch)r.twitchDiagnostics={oauth:'not_checked',identity:'not_checked',live:'not_checked',archive:'not_checked'};
 try{await ensureToken()}catch(e){for(const r of batch)r.twitchDiagnostics.oauth=twitchErrorCode(e);return}
 for(const r of batch)r.twitchDiagnostics.oauth='ok';
 let users;try{const res=await request('users',new URLSearchParams(batch.map(r=>['login',r.channel.id])));if(!Array.isArray(res?.data)||res.pagination?.cursor)throw new TwitchFailure('invalid_response');users=res.data}catch(e){for(const r of batch)r.twitchDiagnostics.identity=twitchErrorCode(e);return}
 const matches=[];for(const r of batch){const u=matchingTwitchUser(r.channel,users);r.twitchDiagnostics.identity=u?'ok':users.some(x=>x?.login===r.channel.id)?'identity_mismatch':'identity_not_returned';if(u)matches.push({r,u})}
 if(!matches.length)return;
 let streams=[],liveFailure=null;
 if(!separateLive){try{streams=await readTwitchStreams(matches.map(x=>x.u.id),request)}catch(e){liveFailure=twitchErrorCode(e)}}
 for(const {r,u} of matches){
  const d=r.twitchDiagnostics,c={id:u.id,login:u.login,name:u.display_name};let liveRows=[],archiveRows=[];
  d.live=separateLive?'separate':liveFailure||'ok';
  if(d.live==='ok')for(const v of streams.filter(v=>v.user_id===u.id)){const row=twitch(v,c,true);if(!row||!safeLink(row)){d.live='invalid_response';liveRows=[];break}liveRows.push(row)}
  try{const response=await request('videos',new URLSearchParams({user_id:u.id,type:'archive',first:'50'}));if(!Array.isArray(response?.data)||response.data.length>50)throw new TwitchFailure('invalid_response');
   for(const v of response.data){if(!v||v.user_id!==u.id||v.type!=='archive')throw new TwitchFailure('invalid_response');const row=twitch(v,c);if(row&&safeLink(row))archiveRows.push(row);else throw new TwitchFailure('invalid_response')}
   d.archive='ok'; // Bounded first page only; an archive cursor is expected, not an error.
  }catch(e){d.archive=twitchErrorCode(e);archiveRows=[]}
  r.rows=(browserOrder?dedupeFeed:sortFeed)([...liveRows,...archiveRows]);
  r.status=d.archive==='ok'&&(d.live==='ok'||d.live==='separate')?'ok':d.archive==='ok'||d.live==='ok'?'partial':'error';
 }
}
export function twitchDiagnosticText(d){
 if(!d||typeof d!=='object')return '';
 const stages={oauth:'OAuth',identity:'Identität',live:'Live',archive:'Archiv'};
 return Object.entries(stages).map(([k,label])=>{const code=d[k];return label+': '+(['ok','separate','not_checked'].includes(code)||failureCodes.has(code)?code:'not_checked')}).join(' · ');
}
