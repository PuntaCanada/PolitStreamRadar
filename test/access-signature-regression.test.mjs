import test from 'node:test';
import assert from 'node:assert/strict';
import {accessDiagnosis} from '../scripts/youtube-test.mjs';
const issuer='https://example.cloudflareaccess.com',aud='fixture',now=Date.parse('2026-12-11T00:00:00Z');
const env={PSR_TEST_ACCESS_ISSUER:issuer,PSR_TEST_ACCESS_AUD:aud};
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'fixture-key',alg:'RS256'};
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
async function token(overrides={}){const data=encode({alg:'RS256',kid:jwk.kid})+'.'+encode({iss:issuer,aud:[aud],email:'fixture@example.invalid',exp:now/1000+60,...overrides});return data+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(data))).toString('base64url')}
const request=t=>new Request('https://worker.example/_test/preview',{headers:{'Cf-Access-Jwt-Assertion':t}});
const fixture=()=>{const calls=[];return {calls,fetcher:async url=>{calls.push(url);assert.equal(url,issuer+'/cdn-cgi/access/certs');return Response.json({keys:[jwk]})}}};
test('valid local RSA signature and audience verified with mocked JWKS',async()=>{const f=fixture();assert.equal(await accessDiagnosis(request(await token()),env,f.fetcher,now),'access_verified');assert.equal(f.calls.length,1)});
test('tampered signed token rejected even with matching issuer and audience',async()=>{const f=fixture(),parts=(await token()).split('.');const bytes=Buffer.from(parts[2],'base64url');bytes[0]^=1;parts[2]=bytes.toString('base64url');assert.equal(await accessDiagnosis(request(parts.join('.')),env,f.fetcher,now),'access_signature_invalid');assert.equal(f.calls.length,1)});
test('wrong audience and expired token rejected before JWKS access',async()=>{const f=fixture();assert.equal(await accessDiagnosis(request(await token({aud:['other']})),env,f.fetcher,now),'access_audience_mismatch');assert.equal(await accessDiagnosis(request(await token({exp:now/1000})),env,f.fetcher,now),'access_token_time_invalid');assert.equal(f.calls.length,0)});
test('unavailable JWKS denies rather than allowing access',async()=>{assert.equal(await accessDiagnosis(request(await token()),env,async()=>Response.json({}, {status:503}),now),'access_jwks_unavailable')});
