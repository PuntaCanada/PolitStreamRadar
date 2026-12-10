import {accessDiagnosis} from './youtube-test.mjs';
import {collect} from './collect.mjs';
import {validChannels} from '../public/feed-state.mjs';
import {budgetedFetch} from '../public/media.mjs';
const PATH='/_test/combined',PLATFORMS=['youtube','twitch'];
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const reply=(body,status=200,html=false)=>new Response(body,{status,headers:{...headers,...(html?{'Referrer-Policy':'same-origin'}:{}),'Content-Type':html?'text/html; charset=utf-8':'application/json; charset=utf-8'}});
const result=(status,code,summary)=>reply(JSON.stringify({ok:status===200,code,...(summary?{summary}:{})}),status);
const key=(platform,id)=>platform+':'+id;
export async function combinedConnectionTest(request,env,fetcher=fetch,collector=collect){
 if(env.RELEASE_APPROVED!=='false'||!env.PSR_TEST_ACCESS_AUD||!env.PSR_TEST_ACCESS_ISSUER)return result(404,'test_disabled');
 if(!['GET','POST'].includes(request.method))return result(405,'method_not_allowed');
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return result(403,'origin_denied');
 const access=await accessDiagnosis(request,env,fetcher);if(access!=='access_verified')return result(403,access);
 if(request.method==='GET')return reply('<!doctype html><html lang="de"><meta charset="utf-8"><title>PolitStreamRadar – Gemeinsamer Abruf</title><h1>YouTube + Twitch: gemeinsamer Abruf</h1><p>Je zwei aktive Profile, keine Speicherung, keine automatische Aktualisierung.</p><form method="post" action="'+PATH+'"><button type="submit">Gemeinsamen Abruf testen</button></form></html>',200,true);
 if(!env.YOUTUBE_API_KEY||!env.TWITCH_CLIENT_ID||!env.TWITCH_CLIENT_SECRET)return result(503,'credentials_missing');
 try{
  const response=await env.ASSETS.fetch('https://assets.invalid/data/channels.json');
  if(!response.ok)return result(502,'registry_unavailable');
  const registry=validChannels(await response.json());
  const config=PLATFORMS.flatMap(p=>registry.filter(c=>c.enabled&&c.platform===p).slice(0,2));
  if(PLATFORMS.some(p=>!config.some(c=>c.platform===p)))return result(502,'registry_incomplete');
  const credentials={YOUTUBE_API_KEY:env.YOUTUBE_API_KEY,TWITCH_CLIENT_ID:env.TWITCH_CLIENT_ID,TWITCH_CLIENT_SECRET:env.TWITCH_CLIENT_SECRET};
  const data=await collector(config,{items:[],sources:[],archive:[]},credentials,budgetedFetch(fetcher,16),new Date().toISOString());
  if(!Array.isArray(data?.sources)||!Array.isArray(data?.items))return result(502,'invalid_collection');
  const expected=new Set(config.map(c=>key(c.platform,c.id))),seen=new Set();
  for(const s of data.sources){const k=key(s.platform,s.channelId);if(!expected.has(k)||seen.has(k)||!['ok','partial','error'].includes(s.status))return result(502,'invalid_collection');seen.add(k)}
  if(seen.size!==expected.size||data.items.some(x=>!expected.has(key(x.platform,x.sourceId))))return result(502,'invalid_collection');
  const summary=Object.fromEntries(PLATFORMS.map(p=>{const sources=data.sources.filter(s=>s.platform===p),items=data.items.filter(x=>x.platform===p);return [p,{checked:sources.length,successful:sources.filter(s=>s.status==='ok').length,partial:sources.filter(s=>s.status==='partial').length,failed:sources.filter(s=>s.status==='error').length,items:items.length,live:items.filter(x=>x.state==='live').length}]}));
  return data.sources.every(s=>s.status==='ok')?result(200,'combined_connected',summary):result(502,'combined_incomplete',summary);
 }catch{return result(502,'combined_unavailable')}
}
