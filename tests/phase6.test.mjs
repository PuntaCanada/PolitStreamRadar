import test from 'node:test';
import {youtube} from '../public/core.mjs';
import {selectLiveCandidates,recheckYoutube} from '../scripts/live-check.mjs';
import {parseWebSubHint,validateChallenge,webSubEnabled,chooseHint,verifySignature} from '../scripts/websub.mjs';
import {createHmac,webcrypto} from 'node:crypto';
async function phase6checks(){
 const now="2026-12-10T00:00:00Z",c={id:"UCq-b0dwW97YRZWgSCikWQRA",platform:"youtube",enabled:true},x={id:"youtube-abcdefghijk",sourceId:c.id,platform:"youtube",state:"live",checkedAt:now},d={items:[x]};
 const v={id:"abcdefghijk",snippet:{channelId:c.id,title:"Fixture",liveBroadcastContent:"none",publishedAt:now},status:{privacyStatus:"public"},liveStreamingDetails:{actualStartTime:now}};
 const updated=await recheckYoutube([c],d,async()=>({items:[v]}),youtube,now),failed=await recheckYoutube([c],d,async()=>{throw Error("fixture")},youtube,now),deleted=await recheckYoutube([c],d,async()=>({items:[]}),youtube,now);
 const xml='<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015"><entry><yt:videoId>abcdefghijk</yt:videoId><yt:channelId>'+c.id+'</yt:channelId></entry></feed>';
 const params={get:k=>({"hub.mode":"subscribe","hub.topic":"https://www.youtube.com/xml/feeds/videos.xml?channel_id="+c.id,"hub.challenge":"abc"})[k]};
 const checks=[
 ["Known live candidate",selectLiveCandidates([c],d,Date.parse(now)).length===1],
 ["No false live",updated.items[0].state==="unknown"],
 ["Failure removes live",failed.items.length===0],
 ["Deleted video removed",deleted.items.length===0],
 ["Wrong source rejected",(await recheckYoutube([c],d,async()=>({items:[{...v,snippet:{...v.snippet,channelId:"wrong"}}]}),youtube,now)).items.length===0],
 ["Bounded live candidate list",selectLiveCandidates([c],{items:Array.from({length:150},(_,i)=>({...x,id:"youtube-"+String(i).padStart(11,"0")}))},Date.parse(now)).length===100],
 ["Valid WebSub hint",parseWebSubHint(xml,[c.id]).videoId==="abcdefghijk"],
 ["Unknown channel rejected",parseWebSubHint(xml,[])===null],
 ["DTD rejected",parseWebSubHint("<!DOCTYPE feed>"+xml,[c.id])===null],
 ["Challenge allowlist",validateChallenge(params,[c.id])==="abc"&&validateChallenge(params,[])===null],
 ["Disabled by default",!webSubEnabled({})],
 ["Hint expiration",chooseHint({channelId:c.id,videoId:"abcdefghijk",receivedAt:now},[c.id],Date.parse(now)+600001)===null],
 ["Hint accepted",chooseHint({channelId:c.id,videoId:"abcdefghijk",receivedAt:now},[c.id],Date.parse(now))!==null]
 ];for(const [name,ok] of checks)if(!ok)throw Error(name);return checks.map(x=>x[0]);
}
test('Live recheck and WebSub validation',async()=>phase6checks());
test('HMAC authenticity',async()=>{const secret='fixture-secret',body=new TextEncoder().encode('test'),sig='sha1='+createHmac('sha1',secret).update(body).digest('hex');if(!await verifySignature(body,sig,secret,webcrypto)||await verifySignature(new TextEncoder().encode('tampered'),sig,secret,webcrypto))throw Error('signature regression')});
