import test from 'node:test';
import {healthSnapshot,monitorHealthy} from '../scripts/health.mjs';
function checks(){
 const now=Date.parse("2026-12-10T00:00:00Z"),iso=new Date(now).toISOString(),data={updatedAt:iso,items:[],sources:[{status:"ok",checkedAt:iso}]};
 const cases=[["Healthy empty feed",healthSnapshot(data,now).status==="ok"],["Missing feed fails",healthSnapshot(null,now).status==="unavailable"],["Stale feed fails",healthSnapshot(data,now+26*60000).status==="unavailable"],["Partial feed degraded",healthSnapshot({...data,sources:[{status:"partial",checkedAt:iso}]},now).status==="degraded"],["Source failure degraded",healthSnapshot({...data,sources:[...data.sources,{status:"error",checkedAt:iso}]},now).status==="degraded"],["Live failure degraded",healthSnapshot({...data,twitchLive:{failed:1}},now).status==="degraded"],["No secrets in report",!JSON.stringify(healthSnapshot({...data,secret:"fixture-secret"},now)).includes("fixture-secret")],["Monitor requires 200 and ok",monitorHealthy(healthSnapshot(data,now),200,now)&&!monitorHealthy(healthSnapshot(data,now),503,now)]];
 for(const [name,ok] of cases)if(!ok)throw Error(name);return cases.map(x=>x[0])
}
test('Health and monitor status',()=>checks());
