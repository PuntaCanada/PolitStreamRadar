import {readFile} from 'node:fs/promises';
import {validChannels} from '../public/feed-state.mjs';
import {auditRegistry} from './readiness.mjs';
const config=validChannels(JSON.parse(await readFile(new URL('../config/channels.json',import.meta.url),'utf8')));
const tokens=new Map();let calls=0;
async function json(url,options={}){
 if(++calls>20)throw Error('Audit budget reached');
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(10000),redirect:'error'});if(!r.ok)throw Error('API error');return r.json();
}
async function request(p,b){
 const ids=b.map(c=>c.id);
 if(p==='youtube')return json('https://www.googleapis.com/youtube/v3/channels?'+new URLSearchParams({part:'snippet',id:ids.join(','),maxResults:'50',key:process.env.YOUTUBE_API_KEY}));
 if(p!=='twitch')throw Error('Unsupported platform');
 const client=process.env.TWITCH_CLIENT_ID,secret=process.env.TWITCH_CLIENT_SECRET;
 if(!tokens.has(p)){
  const token=await json('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:client,client_secret:secret,grant_type:'client_credentials'})});
  if(typeof token.access_token!=='string'||!token.access_token)throw Error('Token unavailable');tokens.set(p,token.access_token);
 }
 const query=new URLSearchParams(ids.map(id=>['login',id]));
 return json('https://api.twitch.tv/helix/users?'+query,{headers:{Authorization:'Bearer '+tokens.get(p),'Client-Id':client}});
}
const rows=await auditRegistry(config,process.env,request);
const counts={};for(const r of rows)counts[r.status]=(counts[r.status]||0)+1;
console.log(JSON.stringify({checkedAt:new Date().toISOString(),requests:calls,counts,rows},null,2));
if(rows.some(r=>r.status!=='resolved'))process.exitCode=1;
