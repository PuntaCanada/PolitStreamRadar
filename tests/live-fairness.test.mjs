import test from 'node:test';
import {recheckYoutube,selectLiveCandidates} from '../scripts/live-check.mjs';
import {monitorHealthy} from '../scripts/health.mjs';
async function liveAndMonitorChecks(){
 const now="2026-12-10T00:00:00Z",n=Date.parse(now),c={platform:"youtube",id:"UCexample",enabled:true};
 const rows=Array.from({length:101},(_,i)=>({id:"youtube-"+String(i).padStart(11,"0"),sourceId:c.id,platform:"youtube",state:"unknown",checkedAt:new Date(n-60000).toISOString()}));
 const failed=await recheckYoutube([c],{items:rows},async()=>{throw Error("fixture")},()=>null,now);
 const next=selectLiveCandidates([c],failed,n);
 const report={status:"ok",updatedAt:now,counts:{ok:1,partial:0,error:0,pending:0,stale:0,disabled:0},liveFailures:0,missingApis:0,staleLive:0};
 const cases=[["Failure remains unknown",failed.items.length===101],["Failed attempts do not starve other IDs",next[0].id===rows[100].id],["Future metadata rejected",selectLiveCandidates([c],{items:[{...rows[0],checkedAt:new Date(n+60001).toISOString()}]},n).length===0],["Fresh health accepted",monitorHealthy(report,200,n)],["Stale health rejected even on 200",!monitorHealthy(report,200,n+26*60000)],["Future health rejected",!monitorHealthy(report,200,n-60001)]];
 for(const [name,ok] of cases)if(!ok)throw Error(name);return cases.map(x=>x[0])
}
test('Live candidate fairness and independent monitor freshness',async()=>liveAndMonitorChecks());
