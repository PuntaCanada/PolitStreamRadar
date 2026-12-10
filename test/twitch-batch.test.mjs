import test from 'node:test';
import assert from 'node:assert/strict';
import {collect} from '../scripts/collect.mjs';
import {readTwitchStreams,twitchDiagnosticText} from '../scripts/twitch-batch.mjs';
const now='2026-12-10T11:39:00Z';
const env={YOUTUBE_API_KEY:'fixture-key',TWITCH_CLIENT_ID:'fixture-client',TWITCH_CLIENT_SECRET:'fixture-secret'};
const y=Array.from({length:8},(_,i)=>({platform:'youtube',id:'UC'+String(i).padStart(22,'0'),creator:'y'+i,name:'Y'+i,enabled:true,language:'de',verifiedAt:'2026-12-10',evidence:'https://example.invalid/',url:'https://www.youtube.com/channel/UC'+String(i).padStart(22,'0')}));
const t=Array.from({length:5},(_,i)=>({platform:'twitch',id:'t'+i,platformAccountId:String(100+i),creator:'t'+i,name:'T'+i,enabled:true,language:'de',verifiedAt:'2026-12-10',evidence:'https://example.invalid/',url:'https://www.twitch.tv/t'+i}));
const live=id=>({id:'9'+id,user_id:id,title:'Live',started_at:now});
const archive=id=>({id:'8'+id,stream_id:'7'+id,user_id:id,title:'Archive',created_at:now,type:'archive'});
function fixture(mode='ok'){
 const calls=[];
 const fetcher=async (raw,options)=>{const u=new URL(raw),p=u.pathname,q=u.searchParams;calls.push({p,q});
  if(p==='/youtube/v3/channels')return Response.json({items:y.map(c=>({id:c.id,contentDetails:{relatedPlaylists:{uploads:c.id}}}))});
  if(p==='/youtube/v3/playlistItems')return Response.json({items:[]});
  if(p==='/oauth2/token'){assert.equal(options.headers['Content-Type'],'application/x-www-form-urlencoded');return mode==='oauth'?new Response('fixture-secret',{status:401}):Response.json({access_token:'fixture-token'})}
  if(p==='/helix/users'){assert.deepEqual(q.getAll('login'),t.map(c=>c.id));return Response.json({data:t.map((c,i)=>({login:c.id,id:mode==='identity'&&i===0?'999':c.platformAccountId,display_name:c.name}))})}
  if(p==='/helix/streams'){assert.equal(q.get('first'),'100');assert.deepEqual(q.getAll('user_id'),t.slice(mode==='identity'?1:0).map(c=>c.platformAccountId));if(mode==='live_http')return new Response('fixture-secret',{status:429});if(mode==='cursor')return Response.json({data:[],pagination:{cursor:'loop'}});if(mode==='page'&&!q.has('after'))return Response.json({data:[live('100')],pagination:{cursor:'next'}});if(mode==='page')assert.equal(q.get('after'),'next');return Response.json({data:mode==='page'?[]:q.getAll('user_id').map(live),pagination:{}})}
  if(p==='/helix/videos'){const id=q.get('user_id');assert.equal(q.get('type'),'archive');assert.equal(q.get('first'),'50');if(mode==='archive'&&id==='100')return new Response('fixture-secret',{status:503});return Response.json({data:[archive(id)],pagination:{cursor:'more'}})}
  throw Error('unexpected fixture-secret');
 };return {calls,fetcher};
}
async function run(mode,settings=env){const f=fixture(mode);const data=await collect([...y,...t],{items:[],sources:[],archive:[]},settings,f.fetcher,now);return {...f,data,tw:data.sources.filter(s=>s.platform==='twitch')}}
test('expanded 8+5 succeeds with repeated parameters and bounded archive first pages',async()=>{const r=await run('ok');assert.equal(r.data.sources.length,13);assert.ok(r.data.sources.every(s=>s.status==='ok'));assert.equal(r.data.items.length,10);assert.ok(r.calls.length<=32)});
test('cursor followed once including an empty final page',async()=>{const r=await run('page');assert.ok(r.tw.every(s=>s.status==='ok'));assert.equal(r.calls.filter(c=>c.p==='/helix/streams').length,2);assert.equal(r.data.items.filter(x=>x.state==='live').length,1)});
test('repeated cursor bounded; all archives retained with partial status',async()=>{const r=await run('cursor');assert.ok(r.tw.every(s=>s.status==='partial'&&s.twitchDiagnostics.live==='pagination_incomplete'&&s.twitchDiagnostics.archive==='ok'));assert.equal(r.data.items.length,5);assert.ok(r.data.items.every(x=>x.state==='vod'));assert.equal(r.calls.filter(c=>c.p==='/helix/streams').length,2)});
test('live HTTP failure does not suppress archives',async()=>{const r=await run('live_http');assert.ok(r.tw.every(s=>s.status==='partial'&&s.twitchDiagnostics.live==='http_429'));assert.equal(r.data.items.length,5);assert.doesNotMatch(JSON.stringify(r.data),/fixture-secret|fixture-token/)});
test('one archive failure does not suppress verified live or other archives',async()=>{const r=await run('archive');assert.equal(r.tw[0].status,'partial');assert.equal(r.tw[0].twitchDiagnostics.archive,'http_5xx');assert.equal(r.data.items.filter(x=>x.state==='live').length,5);assert.equal(r.tw.filter(s=>s.status==='ok').length,4)});
test('pinned identity mismatch fails closed before content fetch',async()=>{const r=await run('identity');assert.equal(r.tw[0].status,'error');assert.equal(r.tw[0].twitchDiagnostics.identity,'identity_mismatch');assert.ok(r.data.items.every(x=>x.sourceId!=='t0'));assert.ok(!r.calls.some(c=>c.p==='/helix/videos'&&c.q.get('user_id')==='999'))});
test('OAuth failure reported without secrets or downstream calls',async()=>{const r=await run('oauth');assert.ok(r.tw.every(s=>s.status==='error'&&s.twitchDiagnostics.oauth==='http_401'));assert.ok(!r.calls.some(c=>c.p.startsWith('/helix/')));assert.doesNotMatch(JSON.stringify(r.data),/fixture-secret|fixture-token/)});
test('separate live mode keeps archive-only semantics',async()=>{const r=await run('ok',{...env,PSR_SEPARATE_TWITCH_LIVE:true});assert.ok(r.tw.every(s=>s.status==='ok'&&s.twitchDiagnostics.live==='separate'));assert.equal(r.data.items.length,5);assert.ok(!r.calls.some(c=>c.p==='/helix/streams'))});
test('unexpected user or conflicting stream IDs fail closed',async()=>{for(const data of [[live('999')],[live('100'),{...live('100'),id:'222'}]])await assert.rejects(()=>readTwitchStreams(['100'],async()=>({data})),e=>e.code==='invalid_response')});
test('diagnostic display only emits allowed fixed codes',()=>{assert.match(twitchDiagnosticText({oauth:'ok',identity:'ok',live:'http_429',archive:'ok'}),/Live: http_429/);assert.doesNotMatch(twitchDiagnosticText({oauth:'secret-token',live:'<script>'}),/secret-token|<script>/)});
test('browser order mode preserves sources and content winners without server sorting',async()=>{const f=fixture(),standard=await collect([...y,...t],{items:[],sources:[],archive:[]},env,f.fetcher,now),g=fixture(),transport=await collect([...y,...t],{items:[],sources:[],archive:[]},env,g.fetcher,now,{order:'browser'});assert.deepEqual(transport.sources,standard.sources);assert.deepEqual([...transport.items].sort((a,b)=>a.id.localeCompare(b.id)),[...standard.items].sort((a,b)=>a.id.localeCompare(b.id)));assert.deepEqual(transport.items.map(x=>x.state),Array.from({length:5},()=>['live','vod']).flat());assert.equal(f.calls.length,g.calls.length)});
