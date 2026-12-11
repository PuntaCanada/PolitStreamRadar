import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,access} from 'node:fs/promises';
import {channelPath,channelHref} from '../public/channel-view.mjs';
import {buildSeoReview} from '../scripts/seo-review.mjs';
import {ANALYTICS_ORIGIN as origin} from '../scripts/analytics-review.mjs';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
async function review(){return buildSeoReview(origin,JSON.parse(await read('config/channels.json')),await readdir(new URL('../public/channels/',import.meta.url)))}
test('canonical browser links preserve the existing file path helper',()=>{
 assert.equal(channelPath('basta-berlin'),'/channels/basta-berlin.html');
 assert.equal(channelHref('basta-berlin'),'/channels/basta-berlin');
 for(const value of [null,undefined,'','../x','x/y','x.html','x?y'])assert.equal(channelHref(value),null);
});
test('staged sitemap and robots are exact registry-derived artifacts',async()=>{
 const {sitemap,robots,plan}=await review();
 assert.equal(await read('docs/seo-launch/sitemap.xml'),sitemap);
 assert.equal(await read('docs/seo-launch/robots.txt'),robots);
 assert.equal(new Set(plan.pages.map(p=>p.canonical)).size,plan.pages.length);
 assert.ok(plan.excluded.every(p=>!sitemap.includes('<loc>'+p.canonical+'</loc>')));
});
test('every intended HTML page has unique metadata and matching canonical and Open Graph URLs',async()=>{
 const {plan}=await review(),titles=new Set(),descriptions=new Set();
 for(const p of [...plan.pages,...plan.excluded]){
  const html=await read(p.file);
  const title=[...html.matchAll(/<title>([^<]+)<\/title>/g)],description=[...html.matchAll(/<meta name="description" content="([^"]+)">/g)];
  assert.equal(title.length,1,p.file);assert.equal(description.length,1,p.file);
  assert.ok(!titles.has(title[0][1]),p.file);assert.ok(!descriptions.has(description[0][1]),p.file);
  titles.add(title[0][1]);descriptions.add(description[0][1]);
  assert.equal((html.match(/rel="canonical"/g)||[]).length,1,p.file);
  assert.ok(html.includes('<link rel="canonical" href="'+p.canonical+'">'),p.file);
  assert.ok(html.includes('<meta property="og:url" content="'+p.canonical+'">'),p.file);
  assert.ok(html.includes('<meta property="og:title" content="'+title[0][1]+'">'),p.file);
  assert.ok(html.includes('<meta property="og:description" content="'+description[0][1]+'">'),p.file);
  assert.ok(html.includes('<meta property="og:image" content="'+origin+'/social.png">'),p.file);
  assert.ok(html.includes('content="noindex,nofollow"'),p.file);
  assert.doesNotMatch(html,/data-cf-beacon|cloudflareinsights\.com/);
 }
 const home=await read('public/index.html');
 for(const p of plan.pages.filter(p=>p.path.startsWith('/channels/')))assert.ok(home.includes('href="'+p.path+'"'),p.path);
 for(const p of plan.excluded)assert.ok(!home.includes('href="'+p.path+'"'),p.path);
});
test('social image has the declared PNG dimensions and public indexation remains blocked',async()=>{
 const png=await readFile(new URL('../public/social.png',import.meta.url));
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
 assert.match(await read('public/robots.txt'),/^User-agent: \*\s+Disallow: \/\s*$/);
 await assert.rejects(access(new URL('../public/sitemap.xml',import.meta.url)),{code:'ENOENT'});
});
