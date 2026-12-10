import test from 'node:test';
import {discoveryChannel,discover,leaseDue,leaseSeconds} from '../scripts/discovery.mjs';
async function phase7checks(){
 const now="2026-12-10T00:00:00Z",c={id:"UCKGMHVipEvuZudhHD05FOYA",platform:"youtube",creator:"example",enabled:true},data={items:[]};
 const v={id:"abcdefghijk",snippet:{channelId:c.id,title:"Fixture",liveBroadcastContent:"live",publishedAt:now}};
 const search=async()=>({items:[{id:{videoId:v.id},snippet:{channelId:c.id}}]}),norm=x=>({id:"youtube-"+x.id,state:x.snippet.liveBroadcastContent==="live"?"live":"unknown",platform:"youtube"});
 const good=await discover([c],data,now,async()=>true,search,async()=>({items:[v]}),norm);
 const bad=await discover([c],data,now,async()=>true,search,async()=>({items:[{...v,snippet:{...v.snippet,channelId:"wrong"}}]}),norm);
 const denied=await discover([c],data,now,async()=>false,()=>{throw Error("called")},null,norm);
 const result=[["Discovery even slot",discoveryChannel([c],Date.parse(now))===c],["Odd slot skipped",discoveryChannel([c],Date.parse(now)+600000)===null],["Verified live added",good.items.length===1&&good.items[0].sourceId===c.id],["Wrong channel rejected",bad.items.length===0],["Duplicate slot skipped",denied===data],["Lease due",leaseDue(null,0)&&leaseDue({expires_at:1000},0)],["Active lease not due",!leaseDue({expires_at:172800000},0)],["Pending lease not due",!leaseDue({pending_until:600000},0)],["Retry backoff",!leaseDue({retry_after:3600000},0)],["Lease duration bounded",leaseSeconds("864000")===864000&&leaseSeconds("-1")===null&&leaseSeconds("99999999")===null]];
 for(const [name,ok] of result)if(!ok)throw Error(name);return result.map(x=>x[0])
}
test('Discovery and lease rules',async()=>phase7checks());
