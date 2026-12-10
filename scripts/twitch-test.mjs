import {accessDiagnosis} from './youtube-test.mjs';
const PATH='/_test/twitch';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const reply=(body,status=200,html=false)=>new Response(body,{status,headers:{...headers,...(html?{'Referrer-Policy':'same-origin'}:{}),'Content-Type':html?'text/html; charset=utf-8':'application/json; charset=utf-8'}});
const result=(status,code)=>reply(JSON.stringify({ok:status===200,code}),status);
const options=()=>({redirect:'error',signal:AbortSignal.timeout(10000)});
export async function twitchConnectionTest(request,env,fetcher=fetch){
 if(env.RELEASE_APPROVED!=='false'||!env.PSR_TEST_ACCESS_AUD||!env.PSR_TEST_ACCESS_ISSUER)return result(404,'test_disabled');
 if(!['GET','POST'].includes(request.method))return result(405,'method_not_allowed');
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return result(403,'origin_denied');
 const access=await accessDiagnosis(request,env,fetcher);if(access!=='access_verified')return result(403,access);
 if(request.method==='GET')return reply('<!doctype html><html lang="de"><meta charset="utf-8"><title>PolitStreamRadar – Twitch-Test</title><h1>Twitch-Verbindungstest</h1><p>Ein OAuth-Abruf und eine Helix-Abfrage, ohne Datenspeicherung.</p><form method="post" action="'+PATH+'"><button type="submit">Twitch-Verbindung testen</button></form></html>',200,true);
 if(!env.TWITCH_CLIENT_ID||!env.TWITCH_CLIENT_SECRET)return result(503,'twitch_credentials_missing');
 let stage='twitch_oauth_unavailable';
 try{
  const oauth=await fetcher('https://id.twitch.tv/oauth2/token',{...options(),method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.TWITCH_CLIENT_ID,client_secret:env.TWITCH_CLIENT_SECRET,grant_type:'client_credentials'})});
  if(!oauth.ok)return result(502,'twitch_oauth_http_'+oauth.status);
  const token=await oauth.json();
  if(typeof token?.access_token!=='string'||!token.access_token||token.access_token.length>4096||!/^[A-Za-z0-9._~+\/=-]+$/.test(token.access_token)||typeof token.token_type!=='string'||token.token_type.toLowerCase()!=='bearer'||!Number.isFinite(token.expires_in)||token.expires_in<=0)return result(502,'twitch_oauth_invalid_response');
  stage='twitch_helix_unavailable';
  const helix=await fetcher('https://api.twitch.tv/helix/users?login=twitchdev',{...options(),method:'GET',headers:{'Client-Id':env.TWITCH_CLIENT_ID,Authorization:'Bearer '+token.access_token}});
  if(!helix.ok)return result(502,'twitch_helix_http_'+helix.status);
  const data=await helix.json();
  if(!Array.isArray(data?.data)||!data.data.some(x=>x?.login==='twitchdev'&&typeof x.id==='string'&&/^\d+$/.test(x.id)))return result(502,'twitch_helix_invalid_response');
  return result(200,'twitch_connected');
 }catch{return result(502,stage)}
}
