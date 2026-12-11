// Local synthetic fixture only: never launch a server or contact a provider.
import assert from 'node:assert/strict';
import {previewConnectionTest} from '../scripts/preview-test.mjs';

const origin='https://fixture.invalid',issuer='https://fixture.cloudflareaccess.com',aud='local-fixture';
const originalFetch=globalThis.fetch;
globalThis.fetch=async()=>{throw Error('Network disabled for fixture')};
try{
 const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'local-fixture',alg:'RS256'};
 const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 const signed=encode({alg:'RS256',kid:jwk.kid})+'.'+encode({iss:issuer,aud:[aud],email:'fixture@example.invalid',exp:Math.floor(Date.now()/1000)+600});
 const token=signed+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(signed))).toString('base64url');
 const env={RELEASE_APPROVED:'false',PSR_TEST_ACCESS_ISSUER:issuer,PSR_TEST_ACCESS_AUD:aud,PSR_LEAN_KV_ENABLED:'true',
  get ASSETS(){throw Error('No assets access expected')},get FEED_KV(){throw Error('No KV access expected')},get STATE_DB(){throw Error('No D1 access expected')}};
 const calls=[];
 const response=await previewConnectionTest(new Request(origin+'/_test/preview?batch=lean&persist=1',{headers:{'Cf-Access-Jwt-Assertion':token}}),env,async url=>{
  calls.push(String(url));assert.equal(String(url),issuer+'/cdn-cgi/access/certs');return Response.json({keys:[jwk]});
 },()=>{throw Error('No collector access expected')});
 assert.equal(response.status,200);
 assert.deepEqual(calls,[issuer+'/cdn-cgi/access/certs']);
 const html=await response.text();
 assert.match(html,/id="full-load"/);
 assert.match(html,/id="full-admin"/);
 assert.match(response.headers.get('Content-Security-Policy'),/font-src 'none'/);
 console.log(JSON.stringify({html,headers:Object.fromEntries(response.headers),status:response.status}));
}finally{globalThis.fetch=originalFetch}
