const CACHE='psr-shell-v10';const SHELL=['/','/style.css','/app.mjs','/core.mjs','/features.mjs','/feed-state.mjs','/media.mjs','/scheduler.mjs','/channel-view.mjs','/icon.svg','/manifest.webmanifest','/criteria.html','/offline.html'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('psr-shell-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/data/'))return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match('/offline.html')));return}
 if(SHELL.includes(u.pathname))e.respondWith(fetch(r).catch(()=>caches.match(u.pathname)));
});
