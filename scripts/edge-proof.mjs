// One-shot diagnostic only. No provider or production-feed access.
export const EDGE_PATH='/_test/edge-proof';
export const EDGE_MAX_BYTES=2000000;
export const EDGE_PREFIX='psr-edge-proof-v1:';
export const EDGE_STAMP='2020-01-02T00:00:00.000Z';
const channelId='UC'+'a'.repeat(22);
const source={platform:'youtube',channelId,status:'ok',checkedAt:EDGE_STAMP,lastSuccessAt:EDGE_STAMP};
export function edgeItem(i){const id=String(i).padStart(11,'0');return {id:'youtube-'+id,platform:'youtube',sourceId:channelId,title:'Synthetic fixture',state:'video',date:EDGE_STAMP,checkedAt:EDGE_STAMP,url:'https://www.youtube.com/watch?v='+id}}
export const EDGE_SMALL=JSON.stringify({updatedAt:EDGE_STAMP,sources:[source],items:[edgeItem(0)],archive:[]});
export const EDGE_CORRUPT='{"items":';
const cases=Object.freeze({small:{key:'small',bytes:EDGE_SMALL.length,status:200},'max-repeat':{key:'max-repeat',bytes:EDGE_MAX_BYTES,status:200},'max-unique':{key:'max-unique',bytes:EDGE_MAX_BYTES,status:200},oversize:{key:'oversize',bytes:EDGE_MAX_BYTES+1,status:503},corrupt:{key:'corrupt',bytes:EDGE_CORRUPT.length,status:503},head:{key:'max-unique',bytes:EDGE_MAX_BYTES,status:200,head:true},missing:{status:200},'kv-failure':{status:503}});
export const EDGE_CASE_IDS=Object.freeze(Object.keys(cases));
export const EDGE_CLAIM_SQL='INSERT OR IGNORE INTO edge_proof_v1 (case_id) VALUES (?)';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const json=(status,body)=>new Response(JSON.stringify(body),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
const error=(status,code)=>json(status,{ok:false,code});
function enabled(env,now,maxBytes){const expiry=env.PSR_EDGE_PROOF_UNTIL;const end=typeof expiry==='string'?Date.parse(expiry):NaN;return env.RELEASE_APPROVED==='false'&&env.WEBSUB_ENABLED==='false'&&env.DISCOVERY_ENABLED==='false'&&maxBytes===EDGE_MAX_BYTES&&Number.isFinite(end)&&new Date(end).toISOString()===expiry&&end>now&&end<=now+1800000}
// Dependencies are supplied only by the Worker, never by request data.
export async function edgeProof(request,env,{access,deliver,maxBytes,now=Date.now()}){
 if(!enabled(env,now,maxBytes))return error(404,'test_disabled');
 const url=new URL(request.url);if(url.pathname!==EDGE_PATH)return error(404,'test_disabled');
 if(!['GET','POST'].includes(request.method))return error(405,'method_not_allowed');
 if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return error(403,'origin_denied');
 let auth;try{auth=await access(request,env)}catch{return error(403,'access_denied')}
 if(auth!=='access_verified')return error(403,'access_denied');
 if(request.method==='GET'){
  if(url.search)return error(400,'invalid_case');
  const body='<!doctype html><html lang="de"><meta charset="utf-8"><title>PolitStreamRadar – synthetischer Einmaltest</title><h1>Geschützter synthetischer Einmaltest</h1><p>Jeder Testfall nur einmal. Keine Wiederholung nach Fehler oder CPU-Abbruch. Kein Provider-Abruf. Nur freigegebene Testdaten.</p>'+EDGE_CASE_IDS.map(id=>'<form method="post" action="'+EDGE_PATH+'?case='+id+'"><button type="submit">'+id+'</button></form>').join('')+'</html>';
  return new Response(body,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
 }
 const params=[...url.searchParams];if(params.length!==1||params[0][0]!=='case'||!Object.hasOwn(cases,params[0][1]))return error(400,'invalid_case');
 const id=params[0][1],spec=cases[id];
 try{const claim=await env.STATE_DB.prepare(EDGE_CLAIM_SQL).bind(id).run();if(claim?.success!==true||![0,1].includes(claim?.meta?.changes))throw Error('uncertain');if(claim.meta.changes===0)return error(429,'case_already_consumed')}catch{return error(503,'admission_unavailable')}
 let raw,reads=0,readFailed=false;
 const fakeEnv={FEED_KV:{async get(key,options){
  if(key!=='feed'||++reads!==1)throw Error('unexpected_read');
  if(id==='kv-failure'){readFailed=true;throw Error('synthetic_transport_failure')}
  if(id==='missing'){raw=null;return raw}
  try{raw=await env.FEED_KV.get(EDGE_PREFIX+spec.key,options);return raw}catch(e){readFailed=true;throw e}
 }}};
 try{
  const response=await deliver(new Request(url.origin+'/data/feed.json',{method:spec.head?'HEAD':'GET'}),fakeEnv,now);
  const cache=spec.status===200&&id!=='missing'?'public, max-age=60':'no-store';
  const shape=reads===1&&(spec.key?typeof raw==='string'&&raw.length===spec.bytes&&!readFailed:id==='missing'?raw===null&&!readFailed:readFailed);
  const bodyOk=spec.head?response.body===null:spec.status===503?(await response.text())==='':id==='missing'?(await response.text())===JSON.stringify({updatedAt:null,items:[],sources:[],archive:[]}):(await response.text())===raw;
  const ok=shape&&bodyOk&&response.status===spec.status&&response.headers.get('Cache-Control')===cache&&response.headers.get('X-Content-Type-Options')==='nosniff'&&response.headers.get('Referrer-Policy')==='no-referrer'&&response.headers.get('Content-Type')==='application/json; charset=utf-8';
  return json(ok?200:422,{ok,case:id,expectedStatus:spec.status,actualStatus:response.status,fixtureLength:typeof raw==='string'?raw.length:null,reads,bodyOk});
 }catch{return error(422,'diagnostic_failed')}
}
