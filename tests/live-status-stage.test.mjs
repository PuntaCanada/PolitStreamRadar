import test from 'node:test';
import assert from 'node:assert/strict';
import {refreshLiveStatus,priorObservations,liveStageExpiration} from '../scripts/live-status-stage.mjs';
const now=Date.parse('2026-12-14T00:00:00Z'),stamp=new Date(now).toISOString();
const y={platform:'youtube',id:'UC'+'a'.repeat(22),creator:'y',name:'Y',language:'de',enabled:true,evidence:'https://example.invalid/y',verifiedAt:'2026-12-14',url:'https://www.youtube.com/channel/UC'+'a'.repeat(22)};
const t={platform:'twitch',id:'fixture',creator:'t',name:'T',language:'de',enabled:true,evidence:'https://example.invalid/t',verifiedAt:'2026-12-14',url:'https://www.twitch.tv/fixture',platformAccountId:'123'};
function fixture({live=true,mismatch=false,old=null}={}){
 const calls=[],writes=[];
 const env={YOUTUBE_API_KEY:'fake',TWITCH_CLIENT_ID:'fake',TWITCH_CLIENT_SECRET:'fake',ASSETS:{fetch:async()=>({ok:true,json:async()=>[y,t]})},FEED_KV:{get:async()=>old,put:async(...a)=>writes.push(a)}};
 const fetcher=async url=>{
  calls.push(url);let payload;
  if(url.includes('/youtube/v3/channels?'))payload={items:[{id:y.id,contentDetails:{relatedPlaylists:{uploads:'UU'+'a'.repeat(22)}}}]};
  else if(url.includes('/playlistItems?'))payload={items:[{contentDetails:{videoId:'ABCDEFGHIJK'}}]};
  else if(url.includes('/youtube/v3/videos?'))payload={items:[{id:'ABCDEFGHIJK',snippet:{channelId:y.id,liveBroadcastContent:live?'live':'none',title:'DO_NOT_STORE'},status:{privacyStatus:'public'}}]};
  else if(url.includes('/oauth2/token'))payload={access_token:'fake'};
  else if(url.includes('/helix/users?'))payload={data:[{id:mismatch?'456':'123',login:'fixture',description:'DO_NOT_STORE'}]};
  else if(url.includes('/helix/streams?'))payload={data:live?[{user_id:'123',type:'live',title:'DO_NOT_STORE',id:'999'}]:[],pagination:{}};
  else throw Error('unexpected_request');
  return {ok:true,json:async()=>payload};
 };
 return {env,fetcher,calls,writes};
}
test('only latest channel status persisted; no titles requested from YouTube or stored from Twitch',async()=>{
 const f=fixture();const data=await refreshLiveStatus(f.env,f.fetcher,stamp,{clock:()=>now});
 assert.equal(f.calls.length,6);assert.equal(f.writes.length,1);assert.deepEqual(Object.keys(data).sort(),['sources','updatedAt','version']);
 assert.deepEqual(data.sources.map(s=>s.state),['live','live']);
 for(const s of data.sources)assert.deepEqual(Object.keys(s).sort(),['channelId','checkedAt','platform','state','status']);
 assert.ok(!f.writes[0][1].includes('DO_NOT_STORE'));assert.ok(!f.writes[0][1].includes('ABCDEFGHIJK'));assert.ok(!f.calls.some(u=>u.includes('title')||u.includes('/helix/videos')));
 assert.equal(f.writes[0][2].expiration,now/1000+3600);
});
test('YouTube absence unknown, Twitch verified offline',async()=>{
 const f=fixture({live:false});const d=await refreshLiveStatus(f.env,f.fetcher,stamp,{clock:()=>now});assert.deepEqual(d.sources.map(s=>s.state),['unknown','offline']);
});
test('Twitch identity mismatch stops before write',async()=>{
 const f=fixture({mismatch:true});await assert.rejects(refreshLiveStatus(f.env,f.fetcher,stamp,{clock:()=>now}));assert.equal(f.writes.length,0);
});
test('exclusion before fetch and old media schema not carried forward',async()=>{
 const f=fixture({old:JSON.stringify({items:[{title:'DO_NOT_STORE'}]})});const d=await refreshLiveStatus(f.env,f.fetcher,stamp,{clock:()=>now,excluded:['t']});assert.equal(d.sources.length,1);assert.equal(f.calls.length,3);assert.ok(!f.writes[0][1].includes('DO_NOT_STORE'));
});
test('stale status becomes unknown and absolute expiration is not extended',()=>{
 const old=new Date(now-3000000).toISOString(),data={version:2,updatedAt:old,sources:[{platform:'youtube',channelId:y.id,state:'live',checkedAt:old,title:'DO_NOT_STORE'}]};
 const rows=priorObservations(JSON.stringify(data),[y],now);assert.equal(rows[0].state,'unknown');assert.ok(!Object.hasOwn(rows[0],'title'));assert.equal(liveStageExpiration(rows,now),(now+600000)/1000);
 assert.equal(priorObservations(JSON.stringify(data),[y],now+600000).length,0);
});
