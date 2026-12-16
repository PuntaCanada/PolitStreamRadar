// Full application only. The public directory has a separate restrictive route allowlist.
const CACHE='psr-shell-v12';
const OFFLINE=['/offline.html','/style.css'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(OFFLINE.map(path=>new Request(path,{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('psr-shell-')&&key!==CACHE).map(key=>caches.delete(key))))));
self.addEventListener('message',event=>{if(event.data?.type==='PSR_ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting())});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/data/'))return;
 // Never replay cached HTML, private routes, or stale executable modules.
 if(request.mode==='navigate'){
  event.respondWith(fetch(request,{cache:'no-store'}).catch(()=>caches.match('/offline.html',{cacheName:CACHE}).then(response=>response||Response.error())));
  return;
 }
 if(url.pathname==='/style.css')event.respondWith(fetch(request,{cache:'no-cache'}).catch(()=>caches.match('/style.css',{cacheName:CACHE}).then(response=>response||Response.error())));
});
