import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeStoredFeed,encodeStoredFeed,FEED_MAX_BYTES} from '../scripts/stored-feed.mjs';
const now=Date.parse('2026-12-11T00:00:00Z'),iso=t=>new Date(t).toISOString(),stamp=iso(now);
const source={platform:'youtube',channelId:'UC'+'a'.repeat(22),status:'ok',checkedAt:stamp,lastSuccessAt:stamp};
const make=()=>({updatedAt:stamp,sources:[source],items:[],archive:Array.from({length:600},(_,i)=>({id:'youtube-'+String(i).padStart(11,'0'),lastSeen:iso(now-i*1000)}))});
test('bounded timestamp memoization does not bypass validation after saturation',()=>{
 const raw=make();assert.equal(decodeStoredFeed(JSON.stringify(raw),now).status,'valid');
 for(const value of [[stamp],{},null,'2026-02-31T00:00:00Z',iso(now+1)]){const x=make();x.archive[599].lastSeen=value;assert.equal(decodeStoredFeed(JSON.stringify(x),now).status,'invalid')}
});
test('timestamp cache is local to each decode and cannot bypass a changed clock',()=>{
 const raw=JSON.stringify(make());assert.equal(decodeStoredFeed(raw,now).status,'valid');assert.equal(decodeStoredFeed(raw,now-60001).status,'invalid');assert.equal(decodeStoredFeed(raw,now).status,'valid');
});
test('ASCII and UTF-8 byte paths agree with exact byte ceiling including surrogate pairs',()=>{
 for(const unit of ['x','é','界','😀','\ud800']){const empty={updatedAt:stamp,sources:[],items:[],archive:[],padding:''};const remaining=FEED_MAX_BYTES-Buffer.byteLength(JSON.stringify(empty));const unitBytes=Buffer.byteLength(JSON.stringify(unit))-2;const data={...empty,padding:unit.repeat(Math.floor(remaining/unitBytes))+'x'.repeat(remaining%unitBytes)};const raw=JSON.stringify(data);assert.equal(Buffer.byteLength(raw),FEED_MAX_BYTES);assert.equal(decodeStoredFeed(raw,now).status,'valid');assert.equal(encodeStoredFeed(data).body,raw);data.padding+='x';assert.equal(decodeStoredFeed(JSON.stringify(data),now).status,'invalid');assert.throws(()=>encodeStoredFeed(data),/size limit/)}
});
