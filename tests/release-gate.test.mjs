import test from 'node:test';
import assert from 'node:assert/strict';
import {releaseApproved,cronAllowed} from '../scripts/release.mjs';
import worker from '../worker.mjs';
function gateChecks(){
 const n=Date.parse("2026-12-10T00:00:00Z");
 const cases=[["Missing flag denied",!releaseApproved({})],["False flag denied",!releaseApproved({RELEASE_APPROVED:"false"})],["Only exact true flag",!releaseApproved({RELEASE_APPROVED:true})&&releaseApproved({RELEASE_APPROVED:"true"})],["Cron gated",!cronAllowed({},n,n)],["Fresh cron permitted",cronAllowed({RELEASE_APPROVED:"true",COLLECTION_APPROVED:"true"},n,n)],["Old cron denied",!cronAllowed({RELEASE_APPROVED:"true",COLLECTION_APPROVED:"true"},n-300001,n)],["Future cron denied",!cronAllowed({RELEASE_APPROVED:"true",COLLECTION_APPROVED:"true"},n+60001,n)]];
 for(const [name,ok] of cases)if(!ok)throw Error(name);return cases.map(x=>x[0])
}
test('Explicit release gate',()=>gateChecks());
test('Unapproved Worker denies assets, feed, health and webhooks',async()=>{for(const path of ['/','/style.css','/data/feed.json','/healthz','/websub/youtube/test']){const r=await worker.fetch(new Request('https://example.invalid'+path),{});assert.equal(r.status,503);assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow')}});
test('Unapproved cron does not run',async()=>{await worker.scheduled({scheduledTime:Date.now()},{},{waitUntil(){throw Error('must not run')}})});
