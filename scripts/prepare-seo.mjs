import {writeFile,readdir,readFile} from 'node:fs/promises';
import {buildSeoReview} from './seo-review.mjs';
import {analyticsReview,ANALYTICS_ORIGIN} from './analytics-review.mjs';
import {validChannels} from '../public/feed-state.mjs';
// All outputs stay outside public/ and are ignored by Git. No release switch.
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const config=JSON.parse(await read('wrangler.jsonc'));
if(config.vars?.RELEASE_APPROVED!=='false'||config.triggers?.crons?.length!==0||config.vars?.DISCOVERY_ENABLED!=='false'||config.vars?.WEBSUB_ENABLED!=='false'||!/^User-agent: \*\s+Disallow: \/\s*$/.test(await read('public/robots.txt')))throw Error('Private release safeguards required');
if(config.assets?.html_handling!==undefined&&config.assets.html_handling!=='auto-trailing-slash')throw Error('Review canonical routing assumption changed');
const registry=validChannels(JSON.parse(await read('config/channels.json')));
const files=await readdir(new URL('../public/channels/',import.meta.url));
const {sitemap,robots,plan}=buildSeoReview(process.env.PUBLIC_ORIGIN,registry,files);
const htmlByFile=new Map();
for(const p of [...plan.pages,...plan.excluded]){
 const html=await read(p.file);
 if(!html.includes('content="noindex,nofollow"'))throw Error('Missing private noindex: '+p.file);
 htmlByFile.set(p.file,html);
}
const analytics=plan.origin===ANALYTICS_ORIGIN?analyticsReview(plan,htmlByFile,await read('public/_headers')):{reviewOnly:true,active:false,origin:plan.origin,pages:[],reason:'origin_not_configured'};
await writeFile(new URL('../sitemap.review.xml',import.meta.url),sitemap);
await writeFile(new URL('../robots.review.txt',import.meta.url),robots);
await writeFile(new URL('../seo.review.json',import.meta.url),JSON.stringify(plan,null,2)+'\n');
await writeFile(new URL('../analytics.review.json',import.meta.url),JSON.stringify(analytics,null,2)+'\n');
console.log('Private review only: '+plan.pages.length+' sitemap URLs, '+plan.excluded.length+' inactive creator pages excluded. Public assets unchanged.');
