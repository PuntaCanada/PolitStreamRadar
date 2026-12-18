import test from 'node:test';
import assert from 'node:assert/strict';
import {directoryResponse,directoryAssetPath} from '../scripts/directory-release.mjs';
import {websiteReleaseApproved,cronAllowed} from '../scripts/release.mjs';
test('website-only flag does not enable cron',()=>{const e={WEBSITE_RELEASE_APPROVED:'true',RELEASE_APPROVED:'false'};assert.equal(websiteReleaseApproved(e),true);assert.equal(websiteReleaseApproved({WEBSITE_RELEASE_APPROVED:true}),false);assert.equal(cronAllowed(e,Date.now(),Date.now()),false)});
test('directory only serves narrow static allowlist',async()=>{let calls=0;const env={ASSETS:{fetch:async r=>{calls++;assert.equal(new URL(r.url).search,'');return new Response('asset')}},get FEED_KV(){throw Error('KV')},get STATE_DB(){throw Error('D1')}};for(const p of ['/data/feed.json','/data/channels.json','/data/multistreams.json','/healthz','/_test/combined','/websub/youtube/a','/app.mjs','/sw.js','/directory-launch/home','/channels/%2f'])assert.equal((await directoryResponse(new Request('https://x.invalid'+p),env)).status,404);assert.equal(calls,0);assert.equal(directoryAssetPath('/channels/apollo-news'),'/directory-launch/channels/apollo-news');const a=await directoryResponse(new Request('https://x.invalid/?q=1'),env);assert.equal(a.status,200);assert.equal(a.headers.get('x-robots-tag'),'index, follow');assert.equal(await (await directoryResponse(new Request('https://x.invalid/',{method:'HEAD'}),env)).text(),'');assert.equal((await directoryResponse(new Request('https://x.invalid/',{method:'POST'}),env)).status,405);assert.equal(calls,2)});
test('asset redirects fail closed',async()=>{const a=await directoryResponse(new Request('https://x.invalid/'),{ASSETS:{fetch:async()=>Response.redirect('https://x.invalid/directory-launch/home',302)}});assert.equal(a.status,503);assert.equal(a.headers.get('location'),null)});
test('public directory SEO is narrow and consistent with the actual public assets',async()=>{
 const {readFile,readdir}=await import('node:fs/promises');
 const origin='https://politstreamradar.marc-rosemann1.workers.dev';
 const dir=new URL('../public/directory-launch/',import.meta.url);
 const read=p=>readFile(new URL(p,dir),'utf8');
 const raw=await read('home.html'), sitemap=await read('sitemap.xml'), robots=await read('robots.txt');
 const slugs=[...raw.matchAll(/<article class="item" data-slug="([a-z0-9-]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(slugs).size,72);
 assert.deepEqual(new Set(slugs),new Set((await readdir(new URL('channels/',dir))).map(s=>s.replace(/\.html$/,''))));
 const paths=['/','/criteria',...slugs.map(s=>'/channels/'+s)];
 assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]),paths.map(p=>origin+p));
 assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'));
 assert.match(raw,/name="google-site-verification"/);
 assert.match(raw,/href="https:\/\/demoradar\.pages\.dev\/heute\/"/);
 const env={ASSETS:{fetch:async r=>{
  const asset=new URL(r.url).pathname.replace('/directory-launch/','');
  try{return new Response(await read(asset.endsWith('.txt')||asset.endsWith('.xml')?asset:asset+'.html'))}catch{return new Response(null,{status:404})}
 }}};
 for(const path of paths){
  const res=await directoryResponse(new Request(origin+path),env);
  assert.equal(res.status,200,path);
  assert.equal(res.headers.get('x-robots-tag'),'index, follow',path);
  const html=await res.text();
  assert.ok(html.includes('<link rel="canonical" href="'+origin+path+'">'),path);
  assert.match(html,/name="robots" content="index,follow"/);
 }
 for(const path of ['/impressum','/datenschutz','/melden','/channels/not-real','/data/feed.json','/_test/combined','/directory-launch/home']){
  const res=await directoryResponse(new Request(origin+path),env);
  assert.equal(res.headers.get('x-robots-tag'),'noindex, nofollow',path);
  if(!['/impressum','/datenschutz','/melden'].includes(path))assert.equal(res.status,404,path);
 }
 assert.equal(await (await directoryResponse(new Request(origin+'/robots.txt'),env)).text(),robots);
 assert.equal(await (await directoryResponse(new Request(origin+'/sitemap.xml'),env)).text(),sitemap);
});
