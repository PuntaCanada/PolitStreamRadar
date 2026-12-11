// Offline synthetic benchmark. Optional baseline module must be a local file.
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {decodeStoredFeed,FEED_MAX_BYTES} from './stored-feed.mjs';
const now=Date.parse('2026-12-11T00:00:00Z'),iso=t=>new Date(t).toISOString(),stamp=iso(now);
const source={platform:'youtube',channelId:'UC'+'a'.repeat(22),status:'ok',checkedAt:stamp,lastSuccessAt:stamp};
function make(n,unique,unicode=false){return {updatedAt:stamp,sources:[source],items:Array.from({length:Math.min(300,n)},(_,i)=>({platform:'youtube',sourceId:source.channelId,id:'youtube-'+String(i).padStart(11,'0'),title:unicode?'Fixture 😀 Übertragung 漢字':'Fixture title',state:'video',date:iso(now-i*1000),checkedAt:stamp,url:'https://www.youtube.com/watch?v='+String(i).padStart(11,'0')})),archive:Array.from({length:n},(_,i)=>({id:'youtube-'+String(i+300).padStart(11,'0'),lastSeen:iso(now-(unique?i:i%48)*1000)}))};}
function cap(data){let raw=JSON.stringify(data);while(Buffer.byteLength(raw)>FEED_MAX_BYTES){data.archive.length-=100;raw=JSON.stringify(data)}const empty=JSON.stringify({...data,padding:''});if(Buffer.byteLength(empty)<=FEED_MAX_BYTES)raw=JSON.stringify({...data,padding:'x'.repeat(FEED_MAX_BYTES-Buffer.byteLength(empty))});return raw;}
const cases=[['small',JSON.stringify(make(100,false))],['medium',JSON.stringify(make(5000,false))],['cap repeated',cap(make(29000,false))],['cap unique',cap(make(29000,true))],['cap unicode',cap(make(29000,false,true))]];
const modules=[['current',decodeStoredFeed]];
if(process.argv[2])modules.unshift(['baseline',(await import(pathToFileURL(resolve(process.argv[2])).href)).decodeStoredFeed]);
function measure(fn,raw,n){for(let i=0;i<5;i++)if(fn(raw,now).status!=='valid')throw Error('invalid fixture');const samples=[],cpu=[];for(let i=0;i<n;i++){const c=process.cpuUsage(),t=performance.now();const result=fn(raw,now);samples.push(performance.now()-t);const d=process.cpuUsage(c);cpu.push((d.user+d.system)/1000);if(result.status!=='valid')throw Error('invalid benchmark');}samples.sort((a,b)=>a-b);cpu.sort((a,b)=>a-b);const memory=[];if(globalThis.gc){for(let i=0;i<5;i++){globalThis.gc();const b=process.memoryUsage(),result=fn(raw,now),a=process.memoryUsage();if(result.status!=='valid')throw Error('invalid memory sample');memory.push({heapDelta:a.heapUsed-b.heapUsed,arrayBufferDelta:a.arrayBuffers-b.arrayBuffers});}}return {medianMs:samples[Math.floor(n/2)],p90Ms:samples[Math.floor(n*.9)],cpuMedianMs:cpu[Math.floor(n/2)],memory};}
for(const [label,raw] of cases){const n=label==='small'?100:30;for(const [version,fn] of modules)console.log(JSON.stringify({label,version,bytes:Buffer.byteLength(raw),samples:n,...measure(fn,raw,n)}));}
