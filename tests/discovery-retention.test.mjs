import test from 'node:test';
import assert from 'node:assert/strict';
import {claimDiscoverySlot,discover} from '../scripts/discovery.mjs';
function mock({changes=1,pruned=3,bad=false}={}){
 const calls=[];
 const db={prepare(sql){return {bind(slot){return {sql,slot,run:async()=>{calls.push(['run',sql,slot]);return {success:!bad,meta:{changes}}}}}}},async batch(stmts){calls.push(['batch',...stmts.map(s=>[s.sql,s.slot])]);return [{success:!bad,meta:{changes}},{success:!bad,meta:{changes:pruned}}]}};
 return {db,calls};
}
test('hourly slot claim prunes bounded two-day history even without WebSub',async()=>{const f=mock();assert.equal(await claimDiscoverySlot(f.db,300),true);assert.equal(f.calls.length,1);const [mode,insert,prune]=f.calls[0];assert.equal(mode,'batch');assert.equal(insert[1],300);assert.equal(prune[1],156);assert.match(prune[0],/ORDER BY slot LIMIT 100/);const other=mock();assert.equal(await claimDiscoverySlot(other.db,301),true);assert.equal(other.calls[0][0],'run')});
test('duplicate slot denied and ambiguous database replies fail closed',async()=>{assert.equal(await claimDiscoverySlot(mock({changes:0}).db,300),false);for(const opts of [{changes:2},{pruned:101},{bad:true}])await assert.rejects(()=>claimDiscoverySlot(mock(opts).db,300));await assert.rejects(()=>claimDiscoverySlot(mock().db,-1))});
test('a failed or duplicate discovery claim never calls search or lookup',async()=>{const c={id:'fixture',enabled:true,platform:'youtube'},data={items:[]},now='2026-12-11T00:00:00Z';let calls=0;const deny=()=>{calls++;throw Error('unexpected provider')};assert.equal(await discover([c],data,now,()=>claimDiscoverySlot(mock({changes:0}).db,300),deny,deny,deny),data);await assert.rejects(()=>discover([c],data,now,()=>claimDiscoverySlot(mock({bad:true}).db,300),deny,deny,deny));assert.equal(calls,0)});
