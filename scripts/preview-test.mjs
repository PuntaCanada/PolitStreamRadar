import {accessDiagnosis} from './youtube-test.mjs';
import {collect} from './collect.mjs';
import {validChannels} from '../public/feed-state.mjs';
import {budgetedFetch} from '../public/media.mjs';
import {safeLink,sortFeed} from '../public/core.mjs';
const PATH='/_test/preview',PLATFORMS=['youtube','twitch'];
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; style-src 'unsafe-inline'",'Content-Type':'text/html; charset=utf-8'};
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const form='<form method="post" action="'+PATH+'"><button type="submit">Feed manuell abrufen</button></form>';
const page=body=>'<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>PolitStreamRadar – Private Feed-Vorschau</title><style>body{font:1rem system-ui;max-width:54rem;margin:auto;padding:1rem;line-height:1.55;color-scheme:light dark}article{border:1px solid #888;border-radius:.6rem;padding:1rem;margin:1rem 0;overflow-wrap:anywhere}button{font:inherit;padding:.6rem}h2{font-size:1.2rem}a{overflow-wrap:anywhere}</style></head><body><main><h1>PolitStreamRadar – Private Feed-Vorschau</h1><p>Geschützter Test. Nur je zwei aktive Profile, keine vollständige Live-Abdeckung, keine Speicherung und kein automatischer Abruf.</p>'+body+'</main></body></html>';
const reply=(body,status=200)=>new Response(page(body),{status,headers});
const error=(status,code)=>reply('<p role="alert">'+escape(code)+'</p>',status);
const key=(platform,id)=>platform+':'+id;
const labels={live:'LIVE',upcoming:'Geplant',vod:'Aufzeichnung',video:'Video',unknown:'Live-Status nicht bestätigt'};
export async function previewConnectionTest(request,env,fetcher=fetch,collector=collect){
 if(env.RELEASE_APPROVED!=='false'||!env.PSR_TEST_ACCESS_AUD||!env.PSR_TEST_ACCESS_ISSUER)return error(404,'test_disabled');
 if(!['GET','POST'].includes(request.method))return error(405,'method_not_allowed');
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return error(403,'origin_denied');
 const access=await accessDiagnosis(request,env,fetcher);if(access!=='access_verified')return error(403,access);
 if(request.method==='GET')return reply(form);
 if(!env.YOUTUBE_API_KEY||!env.TWITCH_CLIENT_ID||!env.TWITCH_CLIENT_SECRET)return error(503,'credentials_missing');
 try{
  const response=await env.ASSETS.fetch('https://assets.invalid/data/channels.json');
  if(!response.ok)return error(502,'registry_unavailable');
  const registry=validChannels(await response.json());
  const config=PLATFORMS.flatMap(p=>registry.filter(c=>c.enabled&&c.platform===p).slice(0,2));
  if(PLATFORMS.some(p=>config.filter(c=>c.platform===p).length!==2)||config.some(c=>c.platform==='twitch'&&!c.platformAccountId))return error(502,'registry_incomplete');
  const credentials={YOUTUBE_API_KEY:env.YOUTUBE_API_KEY,TWITCH_CLIENT_ID:env.TWITCH_CLIENT_ID,TWITCH_CLIENT_SECRET:env.TWITCH_CLIENT_SECRET};
  const now=new Date().toISOString();
  const data=await collector(config,{items:[],sources:[],archive:[]},credentials,budgetedFetch(fetcher,16),now);
  if(!Array.isArray(data?.sources)||!Array.isArray(data?.items)||data.items.length>200)return error(502,'invalid_collection');
  const expected=new Map(config.map(c=>[key(c.platform,c.id),c])),seen=new Map();
  for(const s of data.sources){const k=key(s.platform,s.channelId);if(!expected.has(k)||seen.has(k)||!['ok','partial','error'].includes(s.status))return error(502,'invalid_collection');seen.set(k,s.status)}
  if(seen.size!==expected.size)return error(502,'invalid_collection');
  for(const x of data.items){const k=key(x.platform,x.sourceId),c=expected.get(k);if(!c||seen.get(k)==='error'||!safeLink(x)||!Object.hasOwn(labels,x.state)||typeof x.title!=='string'||typeof x.id!=='string'||!Number.isFinite(Date.parse(x.date))||(x.platform==='youtube'?x.channelId!==c.id:String(x.channelId)!==c.platformAccountId)||(seen.get(k)==='partial'&&x.state!=='unknown'))return error(502,'invalid_collection')}
  const complete=data.sources.every(s=>s.status==='ok');
  const items=sortFeed(data.items);
  const sources=config.map(c=>'<li>'+escape(c.name)+' · '+escape(c.platform)+' · '+escape(seen.get(key(c.platform,c.id)))+'</li>').join('');
  const cards=items.map(x=>'<article><p>'+escape(labels[x.state])+' · '+escape(x.platform)+' · '+escape(expected.get(key(x.platform,x.sourceId)).name)+'</p><h2>'+escape(x.title.slice(0,300))+'</h2><p><time>'+escape(x.date)+'</time> (UTC bei Z)</p><a href="'+escape(x.url)+'" target="_blank" rel="noopener noreferrer">Zur Originalquelle</a></article>').join('');
  return reply(form+'<p role="status">'+(complete?'preview_connected':'preview_incomplete')+' · '+items.length+' Inhalte · Abruf '+escape(now)+'</p><details open><summary>Quellenstatus</summary><ul>'+sources+'</ul></details>'+(cards||'<p>Keine Inhalte in dieser Stichprobe. Kein Nachweis, dass alle Kanäle offline sind.</p>'),complete?200:502);
 }catch{return error(502,'preview_unavailable')}
}
