import test from 'node:test';
import assert from 'node:assert/strict';
import {analyticsReview,ANALYTICS_ORIGIN} from '../scripts/analytics-review.mjs';
const plan={reviewOnly:true,origin:ANALYTICS_ORIGIN,analytics:{enabled:false},pages:[{file:'public/index.html'},{file:'public/criteria.html'},{file:'public/channels/alpha.html'}],excluded:[{file:'public/channels/inactive.html'}]};
const html='<html><head><meta name="robots" content="noindex,nofollow"></head><body>Fixture</body></html>';
const files=new Map([...plan.pages,...plan.excluded,{file:'public/offline.html'},{file:'public/impressum.html'}].map(p=>[p.file,html]));
const headers="/*\n  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'\n  X-Frame-Options: DENY\n";
test('review inserts one exact beacon only into selected public HTML and preserves noindex',()=>{
 const result=analyticsReview(plan,files,headers);
 assert.equal(result.active,false);assert.equal(result.reviewOnly,true);
 assert.deepEqual(result.pages.map(p=>p.file),plan.pages.map(p=>p.file));
 for(const p of result.pages){assert.equal((p.html.match(/data-cf-beacon/g)||[]).length,1);assert.match(p.html,/type='module' src='https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js'/);assert.match(p.html,/fdf1990374b74cc3b6d09f6413617d9d/);assert.match(p.html,/noindex,nofollow/)}
 assert.ok([...files.values()].every(s=>s===html));
});
test('reject unexpected host, active state, excluded/duplicate/private targets',()=>{
 for(const p of [{...plan,origin:'https://example.com'},{...plan,reviewOnly:false},{...plan,analytics:{enabled:true}},{...plan,pages:[...plan.pages,plan.pages[0]]},{...plan,pages:[...plan.excluded]},{...plan,pages:[{file:'public/_test/preview.html'}]},{...plan,pages:[{file:'public/offline.html'}]}])assert.throws(()=>analyticsReview(p,files,headers));
});
test('reject missing body, duplicate beacon or absent noindex',()=>{
 for(const value of [undefined,html.replace('</body>',''),html.replace('</body>','</body></body>'),html.replace('noindex,nofollow','index,follow'),html.replace('</body>','<script data-cf-beacon></script></body>')]){
  const bad=new Map(files);bad.set(plan.pages[0].file,value);assert.throws(()=>analyticsReview(plan,bad,headers));
 }
});
test('only the two exact CSP directives change and unexpected policy fails closed',()=>{
 const result=analyticsReview(plan,files,headers).headers.content;
 assert.equal(result.replace(' https://static.cloudflareinsights.com/beacon.min.js','').replace(' https://cloudflareinsights.com',''),headers);
 for(const bad of ['',headers+headers,headers.replace("script-src 'self';","script-src 'none';"),headers.replace("connect-src 'self';",''),result])assert.throws(()=>analyticsReview(plan,files,bad));
});
