// Offline synthetic benchmark; no network, external data or hard timing assertions.
import {performance,PerformanceObserver} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {decodeStoredFeed,encodeStoredFeed,FEED_MAX_BYTES} from './stored-feed.mjs';
const now=Date.parse('2026-12-11T00:00:00Z'),iso=t=>new Date(t).toISOString();
const source={platform:'youtube',channelId:'UC'+'a'.repeat(22),status:'ok',checkedAt:iso(now),lastSuccessAt:iso(now)};
function make(n){return {updatedAt:iso(now),sources:[source],items:[],archive:Array.from({length:n},(_,i)=>({id:'youtube-'+String(i).padStart(11,'0'),lastSeen:iso(now-(n-i)*1000)}))};}
const large=make(45000),raw=JSON.stringify(large);
let capped=make(29000);while(Buffer.byteLength(JSON.stringify(capped))>FEED_MAX_BYTES)capped.archive.length-=100;
const empty=JSON.stringify({...capped,padding:''});const input=JSON.stringify({...capped,padding:'x'.repeat(FEED_MAX_BYTES-Buffer.byteLength(empty))});
const modules=[['current',{decodeStoredFeed,encodeStoredFeed}]];
if(process.argv[2])modules.unshift(['baseline',await import(pathToFileURL(resolve(process.argv[2])).href)]);
const tick=()=>new Promise(r=>setImmediate(r));
async function measure(label,fn,validate){
 for(let i=0;i<5;i++)validate(fn());
 if(globalThis.gc)globalThis.gc();await tick();await tick();
 const events=[];const observer=new PerformanceObserver(list=>{events.push(...list.getEntries())});observer.observe({entryTypes:['gc']});
 const times=[],cpu=[],n=30,start=performance.now();
 for(let i=0;i<n;i++){const c=process.cpuUsage(),t=performance.now(),result=fn();times.push(performance.now()-t);const d=process.cpuUsage(c);cpu.push((d.user+d.system)/1000);validate(result);}
 const end=performance.now();await tick();await tick();observer.disconnect();
 const inside=events.filter(e=>e.startTime>=start&&e.startTime<=end);times.sort((a,b)=>a-b);cpu.sort((a,b)=>a-b);
 return {label,samples:n,medianMs:times[15],p90Ms:times[27],cpuMedianMs:cpu[15],gcEvents:inside.length,gcMs:inside.reduce((s,e)=>s+e.duration,0)};
}
for(const [version,m] of modules){
 console.log(JSON.stringify({version,bytes:Buffer.byteLength(input),...await measure('decode unique at cap',()=>m.decodeStoredFeed(input,now),r=>{if(r.status!=='valid')throw Error('invalid fixture')})}));
 console.log(JSON.stringify({version,bytes:Buffer.byteLength(raw),...await measure('encode oversized archive',()=>m.encodeStoredFeed(large),r=>{if(Buffer.byteLength(r.body)>FEED_MAX_BYTES||r.data.archive.length>=large.archive.length||r.data.archive[0].id!==large.archive.at(-1).id)throw Error('invalid trim')})}));
}
