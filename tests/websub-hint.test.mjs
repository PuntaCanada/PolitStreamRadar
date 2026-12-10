import test from 'node:test';
import {resolveHint} from '../scripts/discovery.mjs';
import {freshNotification} from '../scripts/websub.mjs';
async function hintChecks(){
 const now="2026-12-10T00:00:00Z",c={id:"UCKGMHVipEvuZudhHD05FOYA",enabled:true,creator:"example",platform:"youtube"},hint={channelId:c.id,videoId:"abcdefghijk",receivedAt:now},d={items:[]};
 const v={id:hint.videoId,snippet:{channelId:c.id}},normalize=v=>({id:"youtube-"+v.id,state:"live"});
 const a=await resolveHint([c],d,hint,async()=>({items:[v]}),normalize,now),b=await resolveHint([c],d,hint,async()=>({items:[{...v,snippet:{channelId:"wrong"}}]}),normalize,now);
 const xml='<feed><updated>'+now+'</updated><entry></entry></feed>';
 const cases=[["Hint direct verification",a.items.length===1&&a.items[0].creator===c.creator],["Hint cross-channel rejection",b===d],["Expired hint ignored",await resolveHint([c],d,{...hint,receivedAt:"2026-12-09T23:00:00Z"},()=>{throw Error("called")},normalize,now)===d],["Notification timestamp accepted",freshNotification(xml,Date.parse(now))],["Stale notification ignored",!freshNotification(xml,Date.parse(now)+3600001)],["Missing timestamp ignored",!freshNotification("<feed/>",Date.parse(now))],["Future timestamp ignored",!freshNotification(xml,Date.parse(now)-120001)]];
 for(const [name,ok] of cases)if(!ok)throw Error(name);return cases.map(x=>x[0])
}
test('Fresh signed notification and direct video lookup rules',async()=>hintChecks());
