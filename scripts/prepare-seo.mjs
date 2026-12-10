import {writeFile,readdir} from 'node:fs/promises';
const origin=process.env.PUBLIC_ORIGIN;if(!origin)throw Error('PUBLIC_ORIGIN fehlt');const u=new URL(origin);if(u.protocol!=='https:'||u.origin!==origin||u.username||u.password||u.hostname.endsWith('.invalid'))throw Error('Echte HTTPS-Origin erforderlich');
// Generate only a private review artifact; never change public robots or release flags.
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const paths=['/','/criteria.html',...(await readdir(new URL('../public/channels/',import.meta.url))).filter(x=>/^[a-z0-9-]+\.html$/.test(x)).map(x=>'/channels/'+x)];
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+escape(origin+p)+'</loc></url>').join('')+'</urlset>\n';
await writeFile(new URL('../sitemap.review.xml',import.meta.url),xml);console.log('Review sitemap written; noindex unchanged');
