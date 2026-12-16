import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');
test('SW caches offline assets only, uses fresh navigation and never intercepts current data',async()=>{
const events={},added=[],removed=[],fetched=[];let fail=false;const self={location:{origin:'https://x.invalid'},addEventListener:(k,v)=>events[k]=v,skipWaiting:async()=>{}};
vm.runInNewContext(source,{self,URL,Request:class{constructor(path,opt){this.path=path;this.cache=opt.cache}},Response,caches:{open:async()=>({addAll:async x=>added.push(...x)}),keys:async()=>['psr-shell-v11','psr-shell-v12','unrelated'],delete:async k=>removed.push(k),match:async(p,opt)=>({p,cache:opt.cacheName})},fetch:async(r,o)=>{fetched.push(o.cache);if(fail)throw Error('offline');return {ok:true}}});
async function fire(k,e={}){let p;events[k]({...e,waitUntil:v=>p=v,respondWith:v=>p=v});return await p}
await fire('install');assert.equal(added.map(x=>x.path).join(','),'/offline.html,/style.css');assert.ok(added.every(x=>x.cache==='reload'));await fire('activate');assert.deepEqual(removed,['psr-shell-v11']);
const req=(p,mode='navigate')=>({method:'GET',url:'https://x.invalid'+p,mode});assert.equal((await fire('fetch',{request:req('/')})).ok,true);assert.equal(fetched.at(-1),'no-store');fail=true;assert.equal((await fire('fetch',{request:req('/')})).p,'/offline.html');assert.equal(await fire('fetch',{request:req('/data/feed.json')}),undefined);assert.equal(await fire('fetch',{request:req('/app.mjs','cors')}),undefined);
});
