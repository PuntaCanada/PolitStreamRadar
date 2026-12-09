import test from 'node:test';
import {youtube,twitch,sortFeed,safeLink} from '../public/core.mjs';
function verify(){
 const date="2026-12-09T12:00:00Z",v={id:"abcdefghijk",status:{privacyStatus:"public"},snippet:{title:"Test",channelId:"UC_test",publishedAt:date,liveBroadcastContent:"live"},liveStreamingDetails:{actualStartTime:date}},a=youtube(v),b=youtube({...v,liveStreamingDetails:{actualStartTime:date,actualEndTime:date}}),c={id:"1",login:"example"},t=twitch({id:"42",title:"Test",started_at:date},c,true),vod=twitch({id:"99",stream_id:"42",title:"Test",created_at:date,type:"archive"},c);
 const checks=[["YouTube stable ID",a.id===b.id&&a.state==="live"&&b.state==="vod"],["Private excluded",youtube({...v,status:{privacyStatus:"private"}})===null],["Invalid date",youtube({...v,snippet:{...v.snippet,publishedAt:"bad"},liveStreamingDetails:{}})===null],["Twitch archive stable ID",t.id===vod.id&&vod.url.endsWith("/99")],["Live first and deduplication",sortFeed([vod,b,t]).length===2&&sortFeed([vod,b,t])[0].state==="live"],["Safe URLs",safeLink(a)&&safeLink(vod)&&!safeLink({...a,url:"https://www.youtube.com.evil.example/watch?v=abcdefghijk"})&&!safeLink({...a,url:"javascript:alert(1)"})]];
 for(const [name,ok] of checks)if(!ok)throw Error(name);
 return checks.map(([name])=>name);
}
test('Normalisierung, stabile IDs, Sortierung und sichere Links',()=>{verify()});
