const PATH='/_test/youtube';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const reply=(body,status=200,html=false)=>new Response(body,{status,headers:{...headers,...(html?{'Referrer-Policy':'same-origin'}:{}),'Content-Type':html?'text/html; charset=utf-8':'application/json; charset=utf-8'}});
const result=(status,code)=>reply(JSON.stringify({ok:status===200,code}),status);
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const decode=s=>JSON.parse(new TextDecoder().decode(bytes(s)));
export async function accessDiagnosis(request,env,fetcher,now=Date.now()){
 let stage='access_token_invalid';
 try{
  const issuer=env.PSR_TEST_ACCESS_ISSUER,aud=env.PSR_TEST_ACCESS_AUD;
  if(typeof issuer!=='string'||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||typeof aud!=='string'||!aud)return 'access_config_invalid';
  let token=request.headers.get('Cf-Access-Jwt-Assertion');
  if(!token){const cookies=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith('CF_Authorization='));if(cookies.length>1)return 'access_token_invalid';token=cookies[0]?.slice('CF_Authorization='.length)}
  if(!token)return 'access_token_missing';
  if(token.length>16384)return 'access_token_invalid';
  const parts=token.split('.');if(parts.length!==3||parts.some(p=>!p||!/^[A-Za-z0-9_-]+$/.test(p)))return 'access_token_invalid';
  const [h,p,s]=parts,head=decode(h),claims=decode(p);
  if(head.alg!=='RS256'||typeof head.kid!=='string')return 'access_token_invalid';
  if(claims.iss!==issuer)return 'access_issuer_mismatch';
  if(!Array.isArray(claims.aud)||!claims.aud.includes(aud))return 'access_audience_mismatch';
  if(typeof claims.email!=='string'||!claims.email)return 'access_identity_missing';
  if(!Number.isFinite(claims.exp)||claims.exp<=now/1000||(claims.nbf!==undefined&&(!Number.isFinite(claims.nbf)||claims.nbf>now/1000)))return 'access_token_time_invalid';
  stage='access_jwks_unavailable';
  const response=await fetcher(issuer+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok)return stage;
  const {keys}=await response.json();const jwk=keys.find(k=>k.kid===head.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256'));
  if(!jwk)return 'access_signing_key_missing';
  stage='access_signature_invalid';
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(s),new TextEncoder().encode(h+'.'+p))?'access_verified':stage;
 }catch{return stage}
}
export async function verifyAccess(request,env,fetcher,now=Date.now()){return await accessDiagnosis(request,env,fetcher,now)==='access_verified'}
export async function youtubeConnectionTest(request,env,fetcher=fetch){
 if(env.RELEASE_APPROVED!=='false'||!env.PSR_TEST_ACCESS_AUD||!env.PSR_TEST_ACCESS_ISSUER)return result(404,'test_disabled');
 if(!['GET','POST'].includes(request.method))return result(405,'method_not_allowed');
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return result(403,'origin_denied');
 const access=await accessDiagnosis(request,env,fetcher);if(access!=='access_verified')return result(403,access);
 if(request.method==='GET')return reply('<!doctype html><html lang="de"><meta charset="utf-8"><title>PolitStreamRadar – YouTube-Test</title><h1>YouTube-Verbindungstest</h1><p>Eine manuelle API-Abfrage, ohne Datenspeicherung.</p><form method="post" action="'+PATH+'"><button type="submit">YouTube-Verbindung testen</button></form></html>',200,true);
 if(!env.YOUTUBE_API_KEY)return result(503,'key_missing');
 try{
  const q=new URLSearchParams({part:'id',id:'UCK8sQmJBp8GCxrOtXWBpyEA',key:env.YOUTUBE_API_KEY});
  const r=await fetcher('https://www.googleapis.com/youtube/v3/channels?'+q,{redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok)return result(502,'youtube_http_'+r.status);
  const data=await r.json();
  if(!Array.isArray(data.items)||!data.items.some(x=>x?.id==='UCK8sQmJBp8GCxrOtXWBpyEA'))return result(502,'unexpected_response');
  return result(200,'youtube_connected');
 }catch{return result(502,'youtube_unavailable')}
}
