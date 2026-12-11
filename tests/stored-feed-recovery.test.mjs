import test from 'node:test';
import assert from 'node:assert/strict';
import {refreshStored} from '../worker.mjs';
import {decodeStoredFeed} from '../scripts/stored-feed.mjs';
const now='2026-12-11T12:00:00.000Z',stamp=Date.parse(now);
const c={id:'UC'+'a'.repeat(22),platform:'youtube',name:'Fixture',creator:'fixture',language:'de',enabled:true,url:'https://www.youtube.com/channel/UC'+'a'.repeat(22),evidence:'https://example.invalid/',verifiedAt:'2026-12-11'};
const good=(status='ok')=>({updatedAt:now,items:[],sources:[{platform:c.platform,channelId:c.id,name:c.name,status,checkedAt:now,lastSuccessAt:status==='ok'?now:null}],archive:[]});
function fixture(raw,{readFail=false,writeFail=false,registryOK=true}={}){
 const calls=[];let value=raw;
 const env={FEED_KV:{get:async(...a)=>{calls.push(['get',...a]);if(readFail)throw Error('offline');return value},put:async(k,v)=>{calls.push(['put',k]);if(writeFail)throw Error('offline');value=v}},ASSETS:{fetch:async()=>{calls.push(['registry']);return {ok:registryOK,json:async()=>[c]}}}};
 return {env,calls,value:()=>value};
}
const deny=()=>{throw Error('unexpected provider')};
test('future refresh can recover corrupt or far-future stored feeds without retaining unsafe data',async()=>{
 for(const raw of ['{',JSON.stringify({...good(),updatedAt:'2099-01-01T00:00:00Z'}),JSON.stringify({...good(),archive:{}})]){
  const f=fixture(raw);let calls=0;
  const data=await refreshStored(f.env,async(config,prior)=>{calls++;assert.deepEqual(prior,{items:[],sources:[],archive:[]});assert.equal(config.length,1);return good()},deny,now);
  assert.equal(calls,1);assert.equal(data.updatedAt,now);assert.equal(decodeStoredFeed(f.value(),stamp).status,'valid');assert.deepEqual(f.calls,[['get','feed'],['registry'],['put','feed']]);
 }
});
test('failed recovery, transport failure, bad registry and oversized active feed never overwrite prior bytes',async()=>{
 for(const [options,collector] of [[{},async()=>good('error')],[{},async()=>{throw Error('collector failed')}],[{readFail:true},deny],[{registryOK:false},deny],[{},async()=>({...good(),items:[{id:'youtube-abcdefghijk',platform:'youtube',sourceId:c.id,date:now,checkedAt:now,title:'界'.repeat(700000),state:'video',url:'https://www.youtube.com/watch?v=abcdefghijk'}]})]]){
  const f=fixture('{',options);await assert.rejects(()=>refreshStored(f.env,collector,deny,now));assert.equal(f.value(),'{');assert.ok(!f.calls.some(x=>x[0]==='put'));
 }
 const f=fixture('{',{writeFail:true});await assert.rejects(()=>refreshStored(f.env,async()=>good(),deny,now));assert.equal(f.value(),'{');assert.equal(f.calls.filter(x=>x[0]==='put').length,1);
});
test('valid same-slot snapshot is not recollected; later success replaces it exactly once',async()=>{
 const raw=JSON.stringify(good()),f=fixture(raw);
 assert.equal((await refreshStored(f.env,deny,deny,now)).updatedAt,now);assert.deepEqual(f.calls,[['get','feed']]);
 const later='2026-12-11T12:05:00.000Z';await refreshStored(f.env,async(config,prior)=>{assert.equal(prior.updatedAt,now);return {...good(),updatedAt:later,sources:good().sources.map(s=>({...s,checkedAt:later,lastSuccessAt:later}))}},deny,later);
 assert.equal(JSON.parse(f.value()).updatedAt,later);assert.equal(f.calls.filter(x=>x[0]==='put').length,1);
});
