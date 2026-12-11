// Review only: these functions never publish, enable analytics, or change assets.
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const xmlEscape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function reviewOrigin(value){
 if(typeof value!=='string')throw Error('PUBLIC_ORIGIN fehlt');
 const u=new URL(value);
 if(u.protocol!=='https:'||u.origin!==value||u.username||u.password||!u.hostname.includes('.')||/\.(invalid|localhost|test|local)$/.test(u.hostname)||u.port)throw Error('Echte HTTPS-Origin ohne Pfad erforderlich');
 return u.origin;
}
export function buildSeoReview(origin,registry,files){
 origin=reviewOrigin(origin);
 if(!Array.isArray(registry)||!registry.length||!Array.isArray(files))throw Error('Invalid registry or file list');
 const creators=new Map();
 for(const c of registry){
  if(!c||typeof c.creator!=='string'||!slug.test(c.creator)||typeof c.enabled!=='boolean')throw Error('Invalid creator');
  creators.set(c.creator,(creators.get(c.creator)||false)||c.enabled);
 }
 const expected=[...creators.keys()].map(id=>id+'.html').sort();
 if(files.length!==expected.length||JSON.stringify([...files].sort())!==JSON.stringify(expected))throw Error('Creator files do not match registry');
 const page=(file,path)=>({file:'public/'+file,path,canonical:origin+path});
 const pages=[page('index.html','/'),page('criteria.html','/criteria')];
 const excluded=[];
 for(const id of [...creators.keys()].sort()){
  const p=page('channels/'+id+'.html','/channels/'+id);
  if(creators.get(id))pages.push(p);else excluded.push({...p,reason:'no_enabled_profile'});
 }
 const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(p=>'  <url><loc>'+xmlEscape(p.canonical)+'</loc></url>').join('\n')+'\n</urlset>\n';
 const robots='User-agent: *\nDisallow: /_test/\nDisallow: /websub/\nDisallow: /data/\nDisallow: /healthz\nDisallow: /offline\nSitemap: '+origin+'/sitemap.xml\n';
 const plan={reviewOnly:true,origin,pages,excluded,searchConsole:{propertyType:'URL-prefix',property:origin+'/',sitemap:'sitemap.xml'},analytics:{installation:'manual',publicPagesOnly:true,script:'https://static.cloudflareinsights.com/beacon.min.js',connect:'https://cloudflareinsights.com',enabled:false}};
 return {sitemap,robots,plan};
}
