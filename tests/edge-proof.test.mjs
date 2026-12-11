import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {edgeProof,EDGE_CASE_IDS,EDGE_PATH,EDGE_PREFIX,EDGE_CLAIM_SQL} from '../scripts/edge-proof.mjs';
import {buildEdgeFixtures} from '../scripts/edge-proof-fixtures.mjs';
import {publicFeedResponse} from '../scripts/public-feed.mjs';
import {FEED_MAX_BYTES,decodeStoredFeed} from '../scripts/stored-feed.mjs';
const now=Date.parse('2026-12-11T00:00:00Z'),origin='https://test.invalid';
const fixtures=new Map(buildEdgeFixtures().map(x=>[x.key,x.value]));
const req=(id,method='POST',host=origin)=>new Request(origin+EDGE_PATH+(id===null?'':'?case='+id),{method,headers:method==='POST'?{Origin:host}:{}});
const deps={access:async()=> 'access_verified',deliver:publicFeedResponse,maxBytes:FEED_MAX_BYTES,now};
function setup(){
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../migrations/0007_edge_proof.sql',import.meta.url),'utf8'));
 const reads=[];
 const env={RELEASE_APPROVED:'false',WEBSUB_ENABLED:'false',DISCOVERY_ENABLED:'false',PSR_EDGE_PROOF_UNTIL:new Date(now+600000).toISOString(),STATE_DB:{prepare(sql){assert.equal(sql,EDGE_CLAIM_SQL);return {bind(id){return {async run(){return {success:true,meta:{changes:Number(db.prepare(sql).run(id).changes)}}}}}}}},FEED_KV:{async get(key,options){assert.ok(key.startsWith(EDGE_PREFIX));assert.deepEqual(options,{cacheTtl:60});reads.push(key);return fixtures.get(key)??null}}};
 return {env,db,reads};
}
test('synthetic fixtures: exact UTF-8 bytes, 26000 distinct archive timestamps, accepted and rejected by original decoder',()=>{
 for(const [key,value] of fixtures){const name=key.slice(EDGE_PREFIX.length);assert.equal(Buffer.byteLength(value),value.length);assert.equal(decodeStoredFeed(value,now).status,['oversize','corrupt'].includes(name)?'invalid':'valid');if(name.startsWith('max-'))assert.equal(value.length,FEED_MAX_BYTES);if(name==='oversize')assert.equal(value.length,FEED_MAX_BYTES+1)}
 const x=JSON.parse(fixtures.get(EDGE_PREFIX+'max-unique'));assert.equal(x.items.length,300);assert.equal(new Set(x.archive.map(a=>a.lastSeen)).size,26000);
});
test('eight fixed cases invoke original delivery, no raw feed leaves diagnostic, SQLite claims each once',async()=>{
 const {env,db,reads}=setup();
 for(const id of EDGE_CASE_IDS){const r=await edgeProof(req(id),env,deps);assert.equal(r.status,200,id);assert.equal(r.headers.get('Cache-Control'),'no-store');assert.equal(r.headers.get('X-Robots-Tag'),'noindex, nofollow');const b=await r.json();assert.equal(b.ok,true,id);assert.equal(b.reads,1);assert.equal(b.bodyOk,true);assert.ok(!Object.hasOwn(b,'items'));assert.equal((await edgeProof(req(id),env,deps)).status,429,id)}
 assert.equal(db.prepare('SELECT count(*) AS n FROM edge_proof_v1').get().n,8);assert.equal(reads.length,6);assert.equal(Number(db.prepare(EDGE_CLAIM_SQL).run('unknown').changes),0);db.close();
});
test('disabled, expired, wrong cap, release or other collection flag fail before access or storage',async()=>{
 const {env,db,reads}=setup();let auth=0;const d={...deps,access:async()=>{auth++;return 'access_verified'}};
 for(const override of [{PSR_EDGE_PROOF_UNTIL:undefined},{PSR_EDGE_PROOF_UNTIL:new Date(now).toISOString()},{PSR_EDGE_PROOF_UNTIL:new Date(now+1800001).toISOString()},{RELEASE_APPROVED:'true'},{WEBSUB_ENABLED:'true'},{DISCOVERY_ENABLED:'true'}])assert.equal((await edgeProof(req('small'),{...env,...override},d)).status,404);
 assert.equal((await edgeProof(req('small'),env,{...d,maxBytes:1})).status,404);assert.equal(auth,0);assert.equal(reads.length,0);assert.equal(db.prepare('SELECT count(*) AS n FROM edge_proof_v1').get().n,0);db.close();
});
test('origin, method, access and case guards reject before any admission',async()=>{
 const {env,db,reads}=setup();assert.equal((await edgeProof(req('small','POST','https://foreign.invalid'),env,deps)).status,403);assert.equal((await edgeProof(req('small','PUT'),env,deps)).status,405);assert.equal((await edgeProof(req('small'),env,{...deps,access:async()=> 'access_signature_invalid'})).status,403);assert.equal((await edgeProof(req('small'),env,{...deps,access:async()=>{throw Error()}})).status,403);
 for(const id of ['unknown','small&case=head','small&extra=1',null])assert.equal((await edgeProof(req(id),env,deps)).status,400);
 const page=await edgeProof(req(null,'GET'),env,deps);assert.equal(page.status,200);assert.equal((await page.text()).match(/<form /g).length,8);assert.equal(reads.length,0);assert.equal(db.prepare('SELECT count(*) AS n FROM edge_proof_v1').get().n,0);db.close();
});
test('ambiguous D1 response, missing fixture and real KV exception cannot yield a false pass',async()=>{
 const {env,db}=setup();let reads=0;const kv={async get(){reads++;throw Error('real failure')}};
 for(const claim of [{success:false,meta:{changes:1}},{success:true,meta:{changes:2}},undefined]){const bad={...env,FEED_KV:kv,STATE_DB:{prepare(){return {bind(){return {run:async()=>claim}}}}}};assert.equal((await edgeProof(req('small'),bad,deps)).status,503)}assert.equal(reads,0);
 assert.equal((await edgeProof(req('corrupt'),{...env,FEED_KV:{get:async()=>null}},deps)).status,422);assert.equal((await edgeProof(req('oversize'),{...env,FEED_KV:kv},deps)).status,422);assert.equal(reads,1);db.close();
});
test('parallel duplicate claim admits just one expensive invocation',async()=>{
 const {env,db,reads}=setup();const results=await Promise.all(Array.from({length:12},()=>edgeProof(req('small'),env,deps)));assert.equal(results.filter(r=>r.status===200).length,1);assert.equal(results.filter(r=>r.status===429).length,11);assert.equal(reads.length,1);db.close();
});
