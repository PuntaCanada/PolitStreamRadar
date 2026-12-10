import test from 'node:test';
import assert from 'node:assert/strict';
import {auditConnectionTest} from '../scripts/audit-test.mjs';
const issuer='https://example.cloudflareaccess.com',aud='test-audience',url='https://worker.example/_test/audit';
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'k',alg:'RS256'};
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const signed=encode({alg:'RS256',kid:'k'})+'.'+encode({iss:issuer,aud:[aud],email:'test@example.com',exp:Math.floor(Date.now()/1000)+600});
const token=signed+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(signed))).toString('base64url');
const channel=(platform,id)=>({platform,id,name:id,creator:id.toLowerCase(),language:'de',enabled:true,evidence:'https://example.invalid/',verifiedAt:'2026-12-10',url:(platform==='youtube'?'https://www.youtube.com/channel/':'https://www.twitch.tv/')+id});
const registry=[...Array.from({length:64},(_,i)=>channel('youtube','UC'+String(i).padStart(22,'0'))),...Array.from({length:14},(_,i)=>channel('twitch','user'+i))];
const request=(method='POST',origin='https://worker.example',jwt=token)=>new Request(url,{method,headers:{Origin:origin,...(jwt?{'Cf-Access-Jwt-Assertion':jwt}:{})}});
const env={RELEASE_APPROVED:'false',PSR_TEST_ACCESS_ISSUER:issuer,PSR_TEST_ACCESS_AUD:aud,YOUTUBE_API_KEY:'fake-youtube',TWITCH_CLIENT_ID:'fake-client',TWITCH_CLIENT_SECRET:'fake-secret',ASSETS:{fetch:async()=>Response.json(registry)},get FEED_KV(){throw Error('storage accessed')},get STATE_DB(){throw Error('storage accessed')}};
function fixture(mode='ok'){
 const calls=[];
 return {calls,fetcher:async raw=>{const u=new URL(raw);calls.push(u.hostname+u.pathname);
  if(u.origin===issuer)return Response.json({keys:[jwk]});
  if(u.hostname==='www.googleapis.com'){
   const ids=u.searchParams.get('id').split(',');assert.ok(ids.length<=50);
   if(mode==='error')throw Error('fake-secret');
   return Response.json({items:ids.map((id,i)=>({id,snippet:{title:mode==='review'&&i===0?'Other':mode==='missing'&&i===0?undefined:id}}))});
  }
  if(u.hostname==='id.twitch.tv')return Response.json({access_token:'fixture-token'});
  if(u.hostname==='api.twitch.tv')return Response.json({data:u.searchParams.getAll('login').map((login,i)=>({id:String(i+1),login,display_name:login}))});
  throw Error('unexpected provider');
 }};
}
for(const [name,req,settings,expected] of [['release blocked',request(),{RELEASE_APPROVED:'true'},404],['wrong origin',request('POST','null'),env,403],['no JWT',request('POST','https://worker.example',''),env,403],['invalid signature',request('POST','https://worker.example',signed+'.AAAA'),env,403],['bad method',request('PUT'),env,405],['missing credentials',request(),{RELEASE_APPROVED:'false',PSR_TEST_ACCESS_ISSUER:issuer,PSR_TEST_ACCESS_AUD:aud},503]])test(name,async()=>{const f=fixture();assert.equal((await auditConnectionTest(req,settings,f.fetcher)).status,expected);assert.ok(f.calls.length<=1)});
test('GET only verifies access',async()=>{const f=fixture();const r=await auditConnectionTest(request('GET'),env,f.fetcher);assert.equal(r.status,200);assert.match(await r.text(),/method="post"/);assert.equal(f.calls.length,1)});
test('all 78 profiles in four provider requests without persistent storage',async()=>{const f=fixture();const r=await auditConnectionTest(request(),env,f.fetcher);assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');const b=await r.json();assert.equal(b.code,'audit_resolved');assert.equal(b.requests,4);assert.equal(f.calls.length,5);assert.equal(b.rows.length,78);assert.deepEqual(b.summary,{youtube:{checked:64,resolved:64,review:0,failed:0},twitch:{checked:14,resolved:14,review:0,failed:0}});assert.doesNotMatch(JSON.stringify(b),/fake-secret|fixture-token|fake-youtube/)});
for(const [mode,status,code] of [['review',409,'audit_review_required'],['missing',502,'audit_incomplete'],['error',502,'audit_incomplete']])test(mode+' cannot report success',async()=>{const f=fixture(mode);const r=await auditConnectionTest(request(),env,f.fetcher);assert.equal(r.status,status);const b=await r.json();assert.equal(b.code,code);assert.equal(b.rows.length,78);assert.doesNotMatch(JSON.stringify(b),/fake-secret|fixture-token|fake-youtube/)});
test('registry above platform cap is rejected before provider calls',async()=>{const f=fixture();const settings=Object.create(env);Object.defineProperty(settings,'ASSETS',{value:{fetch:async()=>Response.json([...registry,...Array.from({length:37},(_,i)=>channel('youtube','UC'+String(i+64).padStart(22,'0')))])}});const r=await auditConnectionTest(request(),settings,f.fetcher);assert.equal((await r.json()).code,'registry_out_of_bounds');assert.equal(f.calls.length,1)});
