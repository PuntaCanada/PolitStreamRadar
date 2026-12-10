import test from 'node:test';
import {readFile} from 'node:fs/promises';
function uiChecks(html,app,sw,manifest){
 const m=JSON.parse(manifest),check=[["Noindex retained",html.includes('content="noindex,nofollow"')],["Manifest attached",html.includes('href="/manifest.webmanifest"')&&m.start_url==="/"&&m.icons[0].src==="/icon.svg"],["Feed never cached by service worker",sw.includes("u.pathname.startsWith('/data/')")&&!sw.includes("'/data/feed.json'")],["Offline page",sw.includes("caches.match('/offline.html')")],["Visibility refresh",app.includes("if(!document.hidden)refresh()")],["Source health",html.includes('id="health"')&&app.includes('sourceHealth(s,Date.now())')]];
 for(const [name,ok] of check)if(!ok)throw Error(name);
 return check.map(x=>x[0]);
}
test('PWA shell and release guard',async()=>{const files=await Promise.all(['index.html','app.mjs','sw.js','manifest.webmanifest'].map(p=>readFile(new URL('../public/'+p,import.meta.url),'utf8')));uiChecks(...files)});
