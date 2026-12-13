import test from 'node:test';
import assert from 'node:assert/strict';
import {projectStage,collectionRegistry,stageExpiration,RETENTION} from '../scripts/stage-privacy.mjs';
import {decodeStoredFeed} from '../scripts/stored-feed.mjs';
const now=Date.parse('2026-12-13T12:00:00.000Z'),iso=t=>new Date(t).toISOString();
const registry=[{platform:'youtube',id:'UCfixture',creator:'same',enabled:true},{platform:'twitch',id:'fixture',creator:'same',enabled:true},{platform:'youtube',id:'UCother',creator:'other',enabled:true}];
function source(c,t){return {platform:c.platform,channelId:c.id,status:'ok',checkedAt:iso(t),lastSuccessAt:iso(t),name:'unneeded',twitchDiagnostics:{private:'x'}}}
function item(c,t,i=0){return {platform:c.platform,sourceId:c.id,creator:'wrong',id:c.platform==='youtube'?'youtube-'+(i?'abcdefghijk':'ABCDEFGHIJK'):'twitch-stream-123',title:'Title',channel:'Name',state:c.platform==='youtube'?'video':'live',date:iso(now-100000000),url:c.platform==='youtube'?'https://www.youtube.com/watch?v='+(i?'abcdefghijk':'ABCDEFGHIJK'):'https://www.twitch.tv/fixture',checkedAt:iso(t),duration:20,channelId:'987654',description:'remove',raw:{secret:'remove'},liveAttemptAt:iso(t)}}
test('platform-specific expiry and strict positive time margin; no archive or diagnostics',()=>{
 const y=registry[0],t=registry[1],s=now-23*3600000-1;
 const data={updatedAt:iso(now),sources:[source(y,s),source(t,s)],items:[item(y,s),item(t,s)],archive:[{id:'twitch-stream-9',lastSeen:iso(now)}],apiConfiguration:{secret:'remove'}};
 const p=projectStage(data,registry,now);
 assert.equal(p.sources.length,1);assert.equal(p.items.length,1);assert.equal(p.items[0].platform,'youtube');assert.equal(p.items[0].creator,'same');assert.deepEqual(p.archive,[]);
 for(const field of ['raw','description','channelId'])assert.equal(Object.hasOwn(p.items[0],field),false);
 assert.equal(Object.hasOwn(p.sources[0],'twitchDiagnostics'),false);assert.equal(Object.hasOwn(p,'apiConfiguration'),false);
 assert.equal(decodeStoredFeed(JSON.stringify(p),now).status,'valid');
});
test('absolute expiry cannot extend older timestamps when snapshot is rewritten',()=>{
 const c=registry[1],t=now-RETENTION.twitch+600000;
 const data={updatedAt:iso(now),sources:[source(c,t)],items:[item(c,t)]};
 const a=projectStage(data,registry,now);assert.equal(stageExpiration(a,now),(now+600000)/1000);
 const b=projectStage({...a,updatedAt:iso(now+300000)},registry,now+300000);assert.equal(stageExpiration(b,now+300000),(now+600000)/1000);
 const end=now+600000;const expired=projectStage({...b,updatedAt:iso(end)},registry,end);assert.equal(expired.items.length,0);assert.equal(expired.sources.length,0);
 assert.equal(stageExpiration(expired,end),end/1000+3600);
});
test('creator exclusion prevents both platforms and removes existing items and sources',()=>{
 const config=collectionRegistry(registry,['same']);assert.deepEqual(config,[registry[2]]);
 const data={updatedAt:iso(now),sources:registry.map(c=>source(c,now)),items:registry.map((c,i)=>item(c,now,i)),archive:[]};
 const p=projectStage(data,config,now);assert.equal(p.items.length,1);assert.equal(p.items[0].sourceId,'UCother');assert.equal(p.sources.length,1);assert.throws(()=>collectionRegistry(registry,['bad slug']));
});
test('expired last success and future or invalid timestamps are not retained',()=>{
 const c=registry[1],s=source(c,now);s.lastSuccessAt=iso(now-RETENTION.twitch);
 const p=projectStage({updatedAt:iso(now),sources:[s],items:[item(c,now+1),{...item(c,now),checkedAt:'invalid'},item(c,now-RETENTION.twitch+120000)]},registry,now);
 assert.equal(p.sources[0].lastSuccessAt,null);assert.equal(p.items.length,0);
 assert.throws(()=>stageExpiration({items:[{platform:'twitch',checkedAt:'invalid'}],sources:[]},now));
});
