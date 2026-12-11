import test from 'node:test';
import assert from 'node:assert/strict';
import {collectionApproved,cronAllowed,releaseApproved,websiteReleaseApproved} from '../scripts/release.mjs';
test('all eight exact flag combinations independently gate collection and publishing',()=>{
 const n=Date.parse('2026-12-11T00:00:00Z');
 for(const site of [false,true])for(const feed of [false,true])for(const collection of [false,true]){
  const env={WEBSITE_RELEASE_APPROVED:String(site),RELEASE_APPROVED:String(feed),COLLECTION_APPROVED:String(collection)};
  assert.equal(websiteReleaseApproved(env),site);
  assert.equal(releaseApproved(env),feed);
  assert.equal(collectionApproved(env),collection&&(site||feed));
  assert.equal(cronAllowed(env,n,n),collection&&(site||feed));
 }
});
test('collection requires exact approval and fresh scheduled time',()=>{
 const n=Date.parse('2026-12-11T00:00:00Z'),env={WEBSITE_RELEASE_APPROVED:'true',COLLECTION_APPROVED:'true'};
 for(const v of [undefined,false,true,'false','TRUE',' true','1'])assert.equal(collectionApproved({...env,COLLECTION_APPROVED:v}),false);
 for(const t of [NaN,Infinity,n-300001,n+60001])assert.equal(cronAllowed(env,t,n),false);
 assert.equal(cronAllowed(env,n-300000,n),true);
 assert.equal(cronAllowed(env,n+60000,n),true);
});
