import {monitorHealthy} from './health.mjs';
const origin=process.env.PSR_MONITOR_ORIGIN;
if(!origin)throw Error('PSR_MONITOR_ORIGIN fehlt');
const u=new URL(origin);if(u.protocol!=='https:'||u.origin!==origin||u.username||u.password||u.hostname.endsWith('.invalid'))throw Error('Freigegebene HTTPS-Origin erforderlich');
try{const r=await fetch(origin+'/healthz',{redirect:'error',signal:AbortSignal.timeout(10000),cache:'no-store'});const body=await r.json();const healthy=monitorHealthy(body,r.status,Date.now(),true);console.log(JSON.stringify({http:r.status,healthy}));if(!healthy)process.exitCode=1}catch{console.error('Health endpoint unreachable or invalid');process.exitCode=1}
