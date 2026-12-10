import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {chooseBatch,mergeBatch,sourceHealth,quotaEstimate} from '../public/scheduler.mjs';
import {validChannels,displayItems} from '../public/feed-state.mjs';
function phase5checks(config){
 const now="2026-12-10T00:00:00Z",b=chooseBatch(config,{sources:[]}),c=b[0],d=config.find(x=>x.platform==="youtube"&&!b.includes(x));
 const prior={items:[{id:"keep",platform:d.platform,sourceId:d.id,checkedAt:now,state:"video"},{id:"drop",platform:c.platform,sourceId:c.id,checkedAt:now,state:"live"}],sources:[{platform:d.platform,channelId:d.id,checkedAt:now,status:"ok"}],archive:[]};
 const fresh={items:[],sources:[{platform:c.platform,channelId:c.id,checkedAt:now,status:"error"}],archive:[],youtubeUnits:12};
 const m=mergeBatch(config,prior,fresh,now),q=quotaEstimate(27,5,1),seen=new Set(),timestamps=[];let state={sources:[]};
 for(let i=0;i<8;i++){const batch=chooseBatch(config,state),at=new Date(Date.parse(now)+i*300000).toISOString();for(const x of batch){seen.add(x.platform+":"+x.id);const s={platform:x.platform,channelId:x.id,checkedAt:at};const j=timestamps.findIndex(y=>y.platform===s.platform&&y.channelId===s.channelId);if(j>=0)timestamps[j]=s;else timestamps.push(s)}state={sources:[...timestamps]}}
 const cases=[["Registry valid",validChannels(config).length===81],["Caps respected",b.filter(x=>x.platform==="youtube").length===8&&b.filter(x=>x.platform==="twitch").length===5&&b.filter(x=>x.platform==="kick").length===3],["All selected",seen.size===config.length],["Unselected retained",m.sources.find(s=>s.channelId===d.id).checkedAt===now&&m.items.some(x=>x.id==="keep")],["Failed source cleared",!m.items.some(x=>x.id==="drop")],["Pending visible",m.sources.some(s=>s.status==="pending")],["Deleted channel removed",!mergeBatch(config.filter(x=>x.id!==d.id),prior,fresh,now).items.some(x=>x.id==="keep")],["Expired metadata removed",!mergeBatch(config,prior,fresh,"2026-12-12T00:00:00Z").items.length],["Stale status",sourceHealth({status:"ok",checkedAt:now},Date.parse(now)+61*60000)==="stale"],["Pending status",sourceHealth({status:"pending",checkedAt:null},Date.parse(now))==="pending"],["Quota bound",q.youtubePerRun===12&&q.youtubePerDay===3456&&q.externalWorst===38&&q.kvWritesPerDay===288],["Stale live hidden",displayItems({items:[prior.items[1]]},Date.parse(now)+16*60000).length===0],["Stale VOD hidden",displayItems({items:[prior.items[0]]},Date.parse(now)+25*3600000).length===0]];
 for(const [name,ok] of cases)if(!ok)throw Error(name);
 return cases.map(x=>x[0]);
}
test('Staggered refresh and freshness safeguards',async()=>phase5checks(JSON.parse(await readFile(new URL('../config/channels.json',import.meta.url),'utf8'))));
