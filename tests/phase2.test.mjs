import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validChannels,chunks,estimatedYoutubeUnits,reconcile,displayItems} from '../public/feed-state.mjs';
function phase2checks(){
 const now="2026-12-10T00:00:00Z",c={platform:"twitch",id:"example",name:"Example",creator:"example"},live={id:"twitch-stream-42",platform:"twitch",sourceId:"example",state:"live",checkedAt:now,url:"https://www.twitch.tv/example"};
 const before={items:[live],sources:[{platform:"twitch",channelId:"example",lastSuccessAt:now}],archive:[],updatedAt:now},failed=reconcile(before,[{channel:c,rows:[],status:"error"}],now),vod={...live,state:"vod",url:"https://www.twitch.tv/videos/99"},restored=reconcile(failed,[{channel:c,rows:[vod],status:"ok"}],now);
 const checks=[["Batch limit",chunks(Array.from({length:101},(_,i)=>i),50).map(x=>x.length).join(",")==="50,50,1"],["Quota",estimatedYoutubeUnits(8)===17],["No stale live",failed.items.length===0&&failed.archive[0].id===live.id&&!failed.archive[0].url],["Last success",failed.sources[0].lastSuccessAt===now],["VOD restores ID",restored.items[0].id===live.id&&restored.archive.length===0],["Browser expiry",displayItems(before,Date.parse(now)+16*60000).length===0],["Archive expiry",reconcile({...failed,archive:[{id:"old",lastSeen:"2026-10-01T00:00:00Z"}]},[],now).archive.length===0],["No stale VOD",reconcile(restored,[{channel:c,rows:[],status:"error"}],now).items.length===0]];
 for(const [name,ok] of checks)if(!ok)throw Error(name);
 return checks.map(x=>x[0]);
}
test('Feed state regressions',()=>phase2checks());
test('Registry',async()=>{const c=JSON.parse(await readFile(new URL('../config/channels.json',import.meta.url)));assert.deepEqual(validChannels(c),c);assert.throws(()=>validChannels([...c,c[0]]));assert.deepEqual(JSON.parse(await readFile(new URL('../public/data/channels.json',import.meta.url))),c)});
