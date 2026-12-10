import {test} from 'node:test';
import assert from 'node:assert/strict';
import {youtubeConnectionTest} from '../scripts/youtube-test.mjs';
const issuer='https://example.cloudflareaccess.com',aud='test-audience',url='https://worker.example/_test/youtube';
const env={RELEASE_APPROVED:'false',PSR_TEST_ACCESS_ISSUER:issuer,PSR_TEST_ACCESS_AUD:aud,YOUTUBE_API_KEY:'fake-secret'};
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'k',alg:'RS256'};
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
async function token(overrides={},head={}){const data=encode({alg:'RS256',kid:'k',...head})+'.'+encode({iss:issuer,aud:[aud],email:'test@example.com',exp:Math.floor(Date.now()/1000)+60,...overrides});return data+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(data))).toString('base64url')}
const valid=await token();
function req(method='POST',jwt=valid,origin='https://worker.example'){return new Request(url,{method,headers:{Origin:origin,...(jwt?{'Cf-Access-Jwt-Assertion':jwt}:{})}})}
function mock(status=200,body={items:[{id:'UCK8sQmJBp8GCxrOtXWBpyEA'}]}){const calls=[];return {calls,fetcher:async u=>{calls.push(String(u));return String(u).startsWith(issuer)?Response.json({keys:[jwk]}):Response.json(body,{status})}}}
for(const [name,request,settings,expected] of [
 ['disabled without configuration',req(),{...env,PSR_TEST_ACCESS_AUD:''},404],['disabled after release',req(),{...env,RELEASE_APPROVED:'true'},404],['missing token',req('POST',''),env,403],['wrong origin',req('POST',valid,'https://evil.example'),env,403],['wrong audience',req('POST',await token({aud:['other']})),env,403],['wrong issuer',req('POST',await token({iss:'https://other.cloudflareaccess.com'})),env,403],['expired token',req('POST',await token({exp:1})),env,403],['wrong algorithm',req('POST',await token({}, {alg:'none'})),env,403],['tampered signature',req('POST',valid.split('.').slice(0,2).join('.')+'.AAAA'),env,403],['unsupported method',req('PUT'),env,405],['missing key',req(),{...env,YOUTUBE_API_KEY:''},503]
])test(name,async()=>{const m=mock();const r=await youtubeConnectionTest(request,settings,m.fetcher);assert.equal(r.status,expected);assert.ok(!m.calls.some(u=>u.includes('googleapis.com')))});
test('GET renders form and never calls YouTube',async()=>{const m=mock();const r=await youtubeConnectionTest(req('GET'),env,m.fetcher);assert.equal(r.status,200);assert.match(await r.text(),/method="post"/);assert.equal(m.calls.length,1)});
test('POST calls YouTube exactly once, returns only status and never writes storage',async()=>{const m=mock();const guarded={...env,get FEED_KV(){throw Error('storage accessed')},get STATE_DB(){throw Error('storage accessed')}};const r=await youtubeConnectionTest(req(),guarded,m.fetcher);assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');assert.deepEqual(await r.json(),{ok:true,code:'youtube_connected'});assert.equal(m.calls.length,2);assert.equal(new URL(m.calls[1]).pathname,'/youtube/v3/channels')});
test('provider errors are sanitized',async()=>{const m=mock(403,{error:'fake-secret'});const r=await youtubeConnectionTest(req(),env,m.fetcher);assert.equal(r.status,502);assert.deepEqual(await r.json(),{ok:false,code:'youtube_http_403'})});
test('unexpected provider response is rejected',async()=>{const m=mock(200,{items:[]});const r=await youtubeConnectionTest(req(),env,m.fetcher);assert.equal(r.status,502)});
