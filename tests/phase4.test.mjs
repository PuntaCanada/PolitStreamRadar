import test from 'node:test';
import {atomEntries,durationSeconds,twitchDuration,durationLabel,thumbnail,budgetedFetch} from '../public/media.mjs';
import {reconcile} from '../public/feed-state.mjs';
import {refreshStored} from '../worker.mjs';
function check(ok,msg){if(!ok)throw Error(msg);return msg}
async function phase4checks(){
 const c={id:"UCv1WDP5EiipMQ__C4Cg6aow",name:"Example"};
 const xml='<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015"><yt:channelId>'+c.id+'</yt:channelId><entry><yt:videoId>abcdefghijk</yt:videoId><yt:channelId>'+c.id+'</yt:channelId><title>A &amp; B</title><published>2026-12-10T00:00:00Z</published></entry></feed>';
 const rows=atomEntries(xml,c),results=[];
 const expectThrow=(fn)=>{try{fn();return false}catch{return true}};
 results.push(check(rows.length===1&&rows[0].state==="unknown"&&rows[0].title==="A & B","Atom unknown status and decoding"));
 results.push(check(expectThrow(()=>atomEntries(xml.replace(c.id,"wrong"),c)),"Reject wrong feed channel"));
 results.push(check(expectThrow(()=>atomEntries("<!DOCTYPE feed>"+xml,c)),"Reject DTD"));
 results.push(check(expectThrow(()=>atomEntries(xml.replace("abcdefghijk","wrong"),c)),"Reject bad video ID"));
 results.push(check(durationSeconds("PT1H2M3S")===3723&&twitchDuration("1h2m3s")===3723&&durationLabel(3723)==="1:02:03","Duration normalization"));
 results.push(check(durationSeconds("PT")===null&&twitchDuration("bad")===null,"Missing duration"));
 results.push(check(thumbnail(rows[0])==="https://i.ytimg.com/vi/abcdefghijk/mqdefault.jpg"&&!thumbnail({...rows[0],url:"https://evil.invalid"}),"Thumbnail allowlist"));
 const limited=budgetedFetch(async()=>1,2);await limited();await limited();let denied=false;try{await limited()}catch{denied=true}results.push(check(denied,"Hard subrequest limit"));
 const partial=reconcile({items:[],sources:[]},[{channel:{...c,platform:"youtube",creator:"example"},rows,status:"partial"}],"2026-12-10T00:00:00Z");
 results.push(check(partial.items[0].state==="unknown"&&partial.sources[0].status==="partial","Partial source preserved"));
 const calls=[];const env={FEED_KV:{get:async()=>null,put:async(k,v)=>calls.push([k,JSON.parse(v)])},ASSETS:{fetch:async()=>({ok:true,json:async()=>[{...c,platform:'youtube',creator:'example',url:'https://www.youtube.com/channel/'+c.id,evidence:'https://www.youtube.com/channel/'+c.id,verifiedAt:'2026-12-10',language:'de',enabled:true}]})}};
 await refreshStored(env,async(config,old)=>({items:[],sources:config.map(c=>({platform:c.platform,channelId:c.id,status:'ok',checkedAt:'2026-12-10T00:00:00Z'})),archive:[]}),null,"2026-12-10T00:00:00Z");
 results.push(check(calls.length===1&&calls[0][0]==="feed"&&calls[0][1].sources.length===1,"Worker single snapshot write"));
 return results;
}
test('Phase 4: Atom, media and Worker storage',async()=>phase4checks());
