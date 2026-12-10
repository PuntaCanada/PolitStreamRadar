import test from 'node:test';
import {subscriptionAction,notificationStamp,eventIdentity,twitchLiveSnapshot,applyTwitchSnapshot} from '../scripts/operations.mjs';
async function checks(){
 const now=Date.parse("2026-12-10T00:00:00Z"),iso=new Date(now).toISOString(),r={channel_id:"a",expires_at:now+172800000,pending_until:0,retry_after:0,pending_mode:""};
 const list=[{id:"one",platform:"twitch",creator:"one",enabled:true},{id:"two",platform:"twitch",creator:"two",enabled:true}];
 const snap=await twitchLiveSnapshot(list,async p=>p==="users"?{data:[{id:"1",login:"one"},{id:"2",login:"two"}]}:{data:[{user_id:"1",id:"9"}]},(v,c)=>({id:"twitch-stream-"+v.id,platform:"twitch",state:"live"}),iso);
 const merged=applyTwitchSnapshot({items:[{id:"old",platform:"twitch",sourceId:"two",state:"live"},{id:"archive",platform:"twitch",sourceId:"two",state:"vod"}]},snap);
 const failure=await twitchLiveSnapshot(list,async()=>{throw Error("fixture")},null,iso);
 const stamp=notificationStamp("<feed><entry><updated>"+iso+"</updated></entry></feed>",now);
 const cases=[["Removed lease unsubscribed",subscriptionAction([r],[],now)?.mode==="unsubscribe"],["Existing lease stays active",subscriptionAction([r],["a"],now)===null],["Missing lease subscribed",subscriptionAction([],["a"],now)?.mode==="subscribe"],["Retry backoff",subscriptionAction([{...r,expires_at:0,pending_mode:"unsubscribe",retry_after:now+1}],[],now)===null],["Entry timestamp",stamp===now],["Old replay ignored",notificationStamp("<feed><entry><updated>"+iso+"</updated></entry></feed>",now+3600001)===null],["Canonical replay identity",eventIdentity({channelId:"a",videoId:"b"},stamp)==="a:b:"+now],["All Twitch checked",snap.checked.length===2&&snap.rows.length===1],["Offline live removed, VOD preserved",merged.items.some(x=>x.id==="archive")&&!merged.items.some(x=>x.id==="old")],["Twitch failure not offline",failure.failed.length===2&&failure.checked.length===0]];
 for(const [name,ok] of cases)if(!ok)throw Error(name);return cases.map(x=>x[0])
}
test('Subscription lifecycle, canonical replay identity and Twitch snapshots',async()=>checks());
