import test from 'node:test';
import assert from 'node:assert/strict';
import {collect} from '../scripts/collect.mjs';
import {selectFullBatch,selectLeanBatch} from '../scripts/full-preview.mjs';
import {budgetedFetch} from '../public/media.mjs';
const date='2026-12-10T12:00:00Z',secrets={YOUTUBE_API_KEY:'fake-youtube',TWITCH_CLIENT_ID:'fake-client',TWITCH_CLIENT_SECRET:'fake-secret'};
const channel=(platform,id,account)=>({platform,id,name:id,creator:id.toLowerCase(),language:'de',enabled:true,evidence:'https://example.invalid/',verifiedAt:'2026-12-10',url:(platform==='youtube'?'https://www.youtube.com/channel/':'https://www.twitch.tv/')+id,...(account?{platformAccountId:account}:{})});
const registry=[...Array.from({length:64},(_,i)=>channel('youtube','UC'+String(i).padStart(22,'0'))),...Array.from({length:11},(_,i)=>channel('twitch','t'+i,String(i+1)))];
function provider(){
 const calls=[];
 const fetcher=async raw=>{const u=new URL(raw),p=u.pathname,q=u.searchParams;calls.push(p);
  if(p==='/youtube/v3/channels')return Response.json({items:q.get('id').split(',').map(id=>({id,contentDetails:{relatedPlaylists:{uploads:id}}}))});
  if(p==='/youtube/v3/playlistItems'){const n=Number(q.get('playlistId').slice(2));return Response.json({items:Array.from({length:15},(_,j)=>({contentDetails:{videoId:String(n*15+j).padStart(11,'0')}}))})}
  if(p==='/youtube/v3/videos')return Response.json({items:q.get('id').split(',').map(id=>({id,status:{privacyStatus:'public'},snippet:{title:'Video '+id,channelId:registry[Math.floor(Number(id)/15)].id,publishedAt:date,liveBroadcastContent:'none'},contentDetails:{duration:'PT1M'}}))});
  if(p==='/oauth2/token')return Response.json({access_token:'fixture-token'});
  if(p==='/helix/users')return Response.json({data:q.getAll('login').map(login=>({login,id:String(Number(login.slice(1))+1),display_name:login}))});
  if(p==='/helix/streams')return Response.json(q.has('after')?{data:[],pagination:{}}:{data:q.getAll('user_id').map(id=>({id:String(100000+Number(id)),user_id:id,title:'Live '+id,started_at:date})),pagination:{cursor:'next'}});
  if(p==='/helix/videos'){const id=q.get('user_id');return Response.json({data:Array.from({length:50},(_,j)=>({id:String(200000+Number(id)*100+j),user_id:id,title:'Archive '+id+'-'+j,created_at:date,type:'archive'})),pagination:{cursor:'more'}})}
  throw Error('unexpected request');
 };return {fetcher,calls};
}
test('lean and legacy collectors deliver identical maximum fixtures; provider costs are bounded',async()=>{
 const run=async(lean)=>{const items=[],sources=[],paths=[];for(let g=1;g<=(lean?20:8);g++){const config=(lean?selectLeanBatch:selectFullBatch)(registry,g),f=provider();const data=await collect(config,{items:[],sources:[],archive:[]},secrets,budgetedFetch(f.fetcher,lean?12:32),date,{order:'browser'});assert.ok(data.sources.every(s=>s.status==='ok'));if(lean){assert.ok(f.calls.length<=(g<=16?7:7));assert.ok(f.calls.every(p=>g<=16?p.startsWith('/youtube/'):!p.startsWith('/youtube/')))}items.push(...data.items);sources.push(...data.sources);paths.push(...f.calls)}return {items:items.sort((a,b)=>a.id.localeCompare(b.id)),sources:sources.sort((a,b)=>a.channelId.localeCompare(b.channelId)),yt:paths.filter(p=>p.startsWith('/youtube/')).length,tw:paths.filter(p=>!p.startsWith('/youtube/')).length}};
 const legacy=await run(false),lean=await run(true);assert.equal(lean.sources.length,75);assert.equal(lean.items.length,1521);assert.deepEqual(lean.items,legacy.items);assert.deepEqual(lean.sources,legacy.sources);assert.equal(legacy.yt,96);assert.equal(lean.yt,112);assert.equal(legacy.tw,23);assert.equal(lean.tw,27);
});
