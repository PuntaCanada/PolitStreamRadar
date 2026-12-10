import {accessDiagnosis} from './youtube-test.mjs';
import {auditRegistry,credentialState} from './readiness.mjs';
import {validChannels} from '../public/feed-state.mjs';
const PATH='/_test/audit',PLATFORMS=['youtube','twitch'];
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const reply=(body,status=200,html=false)=>new Response(body,{status,headers:{...headers,...(html?{'Referrer-Policy':'same-origin'}:{}),'Content-Type':html?'text/html; charset=utf-8':'application/json; charset=utf-8'}});
const result=(status,code,details={})=>reply(JSON.stringify({ok:status===200,code,...details}),status);
export async function auditConnectionTest(request,env,fetcher=fetch){
 if(env.RELEASE_APPROVED!=='false'||!env.PSR_TEST_ACCESS_AUD||!env.PSR_TEST_ACCESS_ISSUER)return result(404,'test_disabled');
 if(!['GET','POST'].includes(request.method))return result(405,'method_not_allowed');
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return result(403,'origin_denied');
 const access=await accessDiagnosis(request,env,fetcher);if(access!=='access_verified')return result(403,access);
 if(request.method==='GET')return reply('<!doctype html><html lang="de"><meta charset="utf-8"><title>PolitStreamRadar – Kanal-Audit</title><h1>Vollständiges Kanal-Audit</h1><p>Identitäten aller aktiven YouTube- und Twitch-Profile prüfen. Keine Speicherung, kein Feed-Abruf.</p><form method="post" action="'+PATH+'"><button type="submit">Kanal-Audit starten</button></form></html>',200,true);
 if(PLATFORMS.some(p=>credentialState(env,p)!=='configured'))return result(503,'credentials_missing');
 try{
  const response=await env.ASSETS.fetch('https://assets.invalid/data/channels.json');
  if(!response.ok)return result(502,'registry_unavailable');
  const config=validChannels(await response.json()).filter(c=>c.enabled);
  if(PLATFORMS.some(p=>{const n=config.filter(c=>c.platform===p).length;return n<1||n>100}))return result(502,'registry_out_of_bounds');
  let requests=0,token;
  async function json(url,options={}){
   if(requests>=6)throw Error('Audit budget reached');requests++;
   const r=await fetcher(url,{...options,signal:AbortSignal.timeout(10000),redirect:'error'});if(!r.ok)throw Error('API error');return r.json();
  }
  async function lookup(p,batch){
   const ids=batch.map(c=>c.id);
   if(p==='youtube')return json('https://www.googleapis.com/youtube/v3/channels?'+new URLSearchParams({part:'snippet',id:ids.join(','),maxResults:'50',key:env.YOUTUBE_API_KEY}));
   if(p!=='twitch')throw Error('Unsupported platform');
   if(!token){const t=await json('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:env.TWITCH_CLIENT_ID,client_secret:env.TWITCH_CLIENT_SECRET,grant_type:'client_credentials'})});if(typeof t.access_token!=='string'||!t.access_token)throw Error('Token unavailable');token=t.access_token}
   return json('https://api.twitch.tv/helix/users?'+new URLSearchParams(ids.map(id=>['login',id])),{headers:{'Client-Id':env.TWITCH_CLIENT_ID,Authorization:'Bearer '+token}});
  }
  const rows=(await auditRegistry(config,env,lookup)).map(r=>['resolved','name_review'].includes(r.status)&&!r.apiName?.trim()?{platform:r.platform,id:r.id,status:'invalid_identity'}:r);
  const summary=Object.fromEntries(PLATFORMS.map(p=>{const list=rows.filter(r=>r.platform===p);return [p,{checked:list.length,resolved:list.filter(r=>r.status==='resolved').length,review:list.filter(r=>r.status==='name_review').length,failed:list.filter(r=>!['resolved','name_review'].includes(r.status)).length}]}));
  const failed=rows.some(r=>!['resolved','name_review'].includes(r.status)),review=rows.some(r=>r.status==='name_review');
  return result(failed?502:review?409:200,failed?'audit_incomplete':review?'audit_review_required':'audit_resolved',{requests,summary,rows});
 }catch{return result(502,'audit_unavailable')}
}
