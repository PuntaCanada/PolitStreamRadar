import test from 'node:test';
import {readFile,readdir} from 'node:fs/promises';
import {channelPath,filterRows} from '../public/channel-view.mjs';
function uiChecks(html,pages,app){
 const now=Date.parse("2026-12-10T00:00:00Z");
 const rows=[{creator:"a",date:"2026-12-09T12:00:00Z"},{creator:"b",date:"2026-12-09T12:00:00Z"},{creator:"a",date:"2026-12-01T00:00:00Z"}];
 const checks=[["Filter by creator and period",filterRows(rows,{creator:"a",days:"1",now}).length===1],["Unrestricted date",filterRows(rows,{creator:"a",now}).length===2],["Unsafe route rejected",channelPath("../x")===null],["Valid route",channelPath("basta-berlin")==="/channels/basta-berlin.html"],["All pages noindex",Object.values(pages).every(p=>p.includes('content="noindex,nofollow"')&&p.includes('data-creator='))],["Filters present",html.includes('id="creator"')&&html.includes('id="days"')&&app.includes("filterRows(sortFeed")],["Health indicator",html.includes('id="live-health"')&&app.includes("lc.attempted")],["Channel count",Object.keys(pages).length===44]];
 for(const [name,ok] of checks)if(!ok)throw Error(name);return checks.map(x=>x[0]);
}
test('Channel pages, filters and release guard',async()=>{const base=new URL('../public/',import.meta.url);const pages=Object.fromEntries(await Promise.all((await readdir(new URL('channels/',base))).map(async p=>[p,await readFile(new URL('channels/'+p,base),'utf8')])));uiChecks(await readFile(new URL('index.html',base),'utf8'),pages,await readFile(new URL('app.mjs',base),'utf8'))});
