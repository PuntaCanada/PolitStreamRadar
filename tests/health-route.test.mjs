import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.mjs';
const origin='https://fixture.invalid';
const config=[{id:'UC'+'a'.repeat(22),platform:'youtube',name:'Fixture',creator:'fixture',language:'de',enabled:true,url:'https://www.youtube.com/channel/UC'+'a'.repeat(22),evidence:'https://example.invalid/',verifiedAt:'2026-12-11'}];
function fixture({registry=config,registryOK=true,stored,fail=false}={}){
 const stamp=new Date().toISOString(),calls=[];
 const data={updatedAt:stamp,items:[],archive:[],sources:config.map(c=>({platform:c.platform,channelId:c.id,status:'ok',checkedAt:stamp})),apiConfiguration:{youtube:'configured'},liveCheck:{failed:0,checkedAt:stamp}};
 const env={RELEASE_APPROVED:'true',ASSETS:{fetch:async url=>{calls.push(['asset',url]);return {ok:registryOK,json:async()=>registry}}},FEED_KV:{get:async(...a)=>{calls.push(['kv',...a]);if(fail)throw Error('secret-fixture');return stored===undefined?JSON.stringify(data):stored}}};
 return {env,calls};
}
test('future approved health compares current registry and uses only two internal reads',async()=>{const f=fixture();const r=await worker.fetch(new Request(origin+'/healthz'),f.env);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');const report=await r.json();assert.equal(report.coverage.expected,1);assert.equal(report.status,'ok');assert.deepEqual(f.calls,[['asset','https://assets.invalid/data/channels.json'],['kv','feed']]);const head=await worker.fetch(new Request(origin+'/healthz',{method:'HEAD'}),f.env);assert.equal(head.status,200);assert.equal(await head.text(),'')});
test('future health rejects missing data and unavailable/invalid registries without raw errors',async()=>{for(const opts of [{stored:null},{registry:[]},{registry:[null]},{registryOK:false},{fail:true}]){const f=fixture(opts);const r=await worker.fetch(new Request(origin+'/healthz'),f.env);assert.equal(r.status,503);assert.doesNotMatch(await r.text(),/secret-fixture|channelId|fixture.invalid/) }});
test('health remains gated and unsupported methods never touch bindings',async()=>{const f=fixture();assert.equal((await worker.fetch(new Request(origin+'/healthz'),{...f.env,RELEASE_APPROVED:'false'})).status,503);assert.equal((await worker.fetch(new Request(origin+'/healthz',{method:'POST'}),f.env)).status,405);assert.deepEqual(f.calls,[])});
