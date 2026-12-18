import {renderDirectoryLive} from './directory-live.mjs';
// Narrow allowlist: no full application, registry JSON, feed, KV, D1, health, test or webhook routes.
const fixed=new Map([['/','/directory-launch/home'],['/index.html','/directory-launch/home'],['/criteria','/directory-launch/criteria'],['/criteria.html','/directory-launch/criteria'],['/impressum','/directory-launch/impressum'],['/impressum.html','/directory-launch/impressum'],['/datenschutz','/directory-launch/datenschutz'],['/datenschutz.html','/directory-launch/datenschutz'],['/melden','/directory-launch/melden'],['/melden.html','/directory-launch/melden'],['/style.css','/style.css'],['/icon.svg','/icon.svg'],['/directory.mjs','/directory-launch/directory.mjs'],['/robots.txt','/directory-launch/robots.txt'],['/sitemap.xml','/directory-launch/sitemap.xml']]);
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
export function directoryAssetPath(path){
 if(fixed.has(path))return fixed.get(path);
 const m=/^\/channels\/([a-z0-9-]{1,100})(?:\.html|\/)?$/.exec(path);
 return m?'/directory-launch/channels/'+m[1]:null;
}
export async function directoryResponse(request,env){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,Allow:'GET, HEAD'}});
 const url=new URL(request.url),asset=directoryAssetPath(url.pathname);
 if(!asset)return new Response(null,{status:404,headers});
 url.pathname=asset;url.search='';
 try{
  const result=await env.ASSETS.fetch(new Request(url,{method:request.method,redirect:'manual'}));
  if(result.status!==200)return new Response(null,{status:result.status===404?404:503,headers});
  const h=new Headers(result.headers);for(const [k,v] of Object.entries(headers))h.set(k,v);
  h.delete('set-cookie');h.delete('location');
  // Index only successfully served public editorial content; never index unavailable or private resources.
  if(asset==='/directory-launch/home'||asset==='/directory-launch/criteria'||asset.startsWith('/directory-launch/channels/'))h.set('X-Robots-Tag','index, follow');
  const response=new Response(request.method==='HEAD'?null:result.body,{status:200,headers:h});
  if(request.method==='GET'&&env.COLLECTION_APPROVED==='true'&&(asset==='/directory-launch/home'||asset.startsWith('/directory-launch/channels/'))){
   h.delete('content-length');h.delete('etag');
   return renderDirectoryLive(new Response(response.body,{status:200,headers:h}),env);
  }
  return response;
 }catch{return new Response(null,{status:503,headers})}
}
