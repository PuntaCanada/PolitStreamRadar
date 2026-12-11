import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSeoReview,reviewOrigin} from '../scripts/seo-review.mjs';
const origin='https://example.com';
const registry=[{creator:'alpha',enabled:false},{creator:'alpha',enabled:true},{creator:'beta',enabled:true},{creator:'inactive',enabled:false}];
const files=['inactive.html','beta.html','alpha.html'];
test('canonical URLs match default Workers asset routing and include each active creator once',()=>{
 const {sitemap,plan}=buildSeoReview(origin,registry,files);
 assert.deepEqual(plan.pages.map(p=>p.canonical),[origin+'/',origin+'/criteria',origin+'/channels/alpha',origin+'/channels/beta']);
 assert.equal((sitemap.match(/<loc>/g)||[]).length,4);
 assert.deepEqual(plan.excluded.map(p=>p.path),['/channels/inactive']);
 assert.doesNotMatch(sitemap,/\.html|inactive|impressum|datenschutz|melden|offline|_test/);
 assert.equal(plan.reviewOnly,true);
});
test('reject incomplete, extra, duplicate or unsafe creator files',()=>{
 for(const list of [[],[...files,'extra.html'],['alpha.html','alpha.html','beta.html'],['../alpha.html','beta.html','inactive.html']])assert.throws(()=>buildSeoReview(origin,registry,list));
 for(const creator of ['../foo','a/b','a?b','<script>','A'])assert.throws(()=>buildSeoReview(origin,[{creator,enabled:true}],[]));
 assert.throws(()=>buildSeoReview(origin,[{creator:'alpha',enabled:'true'}],['alpha.html']));
});
test('origin rejects path, credentials, query, unsafe schemes and placeholder hosts',()=>{
 for(const value of [undefined,'http://example.com','https://example.com/','https://example.com/x','https://example.com?q=x','https://user@example.com','https://example.invalid','https://localhost','https://example.com:8443'])assert.throws(()=>reviewOrigin(value));
 assert.equal(reviewOrigin(origin),origin);
});
test('review robots and analytics plan do not include private routes in sitemap or enable tracking',()=>{
 const {robots,plan}=buildSeoReview(origin,registry,files);
 for(const path of ['/_test/','/websub/','/data/','/healthz','/offline'])assert.ok(robots.includes('Disallow: '+path+'\n'));
 assert.ok(robots.endsWith('Sitemap: '+origin+'/sitemap.xml\n'));
 assert.equal(plan.analytics.enabled,false);
 assert.equal(plan.analytics.publicPagesOnly,true);
 assert.deepEqual(plan.searchConsole,{propertyType:'URL-prefix',property:origin+'/',sitemap:'sitemap.xml'});
});
