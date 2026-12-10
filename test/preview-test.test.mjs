import test from 'node:test';
import assert from 'node:assert/strict';
import {previewConnectionTest} from '../scripts/preview-test.mjs';
const issuer='https://example.cloudflareaccess.com',aud='test-audience',url='https://worker.example/_test/preview';
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'k',alg:'RS256'};
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const signed=encode({alg:'RS256',kid:'k'})+'.'+encode({iss:issuer,aud:[aud],email:'test@example.com',exp:Math.floor(Date.now()/1000)+600});
const token=signed+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(signed))).toString('base64url');
const channel=(platform,id)=>({platform,id,name:id,creator:id.toLowerCase(),language:'de',enabled:true,evidence:'https://example.invalid/',verifiedAt:'2026-12-10',url:(platform==='youtube'?'https://www.youtube.com/channel/':'https://www.twitch.tv/')+id});
const registry=[...['A','B','C'].map(c=>channel('youtube','UC'+c.repeat(22))),...['one','two','three'].map((c,i)=>({...channel('twitch',c),platformAccountId:String(i+1)}))];
const request=(method='POST',origin='https://worker.example',jwt=token)=>new Request(url,{method,headers:{Origin:origin,...(jwt?{'Cf-Access-Jwt-Assertion':jwt}:{})}});
const env={RELEASE_APPROVED:'false',PSR_TEST_ACCESS_ISSUER:issuer,PSR_TEST_ACCESS_AUD:aud,YOUTUBE_API_KEY:'fake-youtube',TWITCH_CLIENT_ID:'fake-client',TWITCH_CLIENT_SECRET:'fake-secret',ASSETS:{fetch:async()=>Response.json(registry)},get FEED_KV(){throw Error('storage accessed')},get STATE_DB(){throw Error('storage accessed')}};
function fixture(mode='ok'){
 const calls=[];
 return {calls,fetcher:async u=>{calls.push(String(u));return Response.json({keys:[jwk]})},collector:async (config,old,credentials)=>{
  assert.equal(config.length,4);assert.deepEqual(old,{items:[],sources:[],archive:[]});assert.deepEqual(Object.keys(credentials).sort(),['TWITCH_CLIENT_ID','TWITCH_CLIENT_SECRET','YOUTUBE_API_KEY']);
  const c=config[0];return {sources:config.map((x,i)=>({platform:x.platform,channelId:x.id,status:mode==='partial'&&i===0?'partial':'ok'})),items:mode==='empty'?[]:[{id:'youtube-abcdefghijk',platform:'youtube',sourceId:c.id,channelId:c.id,title:'<script>alert("x")</script>',state:mode==='partial'?'unknown':'video',date:'2026-12-10T00:00:00Z',url:mode==='bad'?'https://evil.invalid/':'https://www.youtube.com/watch?v=abcdefghijk'}]};
 }};
}
for(const [name,req,settings,expected] of [['release blocked',request(),{RELEASE_APPROVED:'true'},404],['wrong origin',request('POST','null'),env,403],['no JWT',request('POST','https://worker.example',''),env,403],['invalid signature',request('POST','https://worker.example',signed+'.AAAA'),env,403],['bad method',request('PUT'),env,405],['missing credentials',request(),{RELEASE_APPROVED:'false',PSR_TEST_ACCESS_ISSUER:issuer,PSR_TEST_ACCESS_AUD:aud},503]])test(name,async()=>{const f=fixture();assert.equal((await previewConnectionTest(req,settings,f.fetcher,()=>{throw Error('collector called')})).status,expected);assert.ok(f.calls.length<=1)});
test('GET form only, no collection',async()=>{const f=fixture();const r=await previewConnectionTest(request('GET'),env,f.fetcher,()=>{throw Error('collector called')});assert.equal(r.status,200);assert.match(await r.text(),/method="post"/);assert.equal(f.calls.length,1)});
test('protected rendered content escaped and direct link safe',async()=>{const f=fixture();const r=await previewConnectionTest(request(),env,f.fetcher,f.collector);assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');const html=await r.text();assert.match(html,/preview_connected/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>|fake-secret|fake-youtube/);assert.match(html,/https:\/\/www\.youtube\.com\/watch\?v=abcdefghijk/)});
test('unsafe URL rejected',async()=>{const f=fixture('bad');const r=await previewConnectionTest(request(),env,f.fetcher,f.collector);assert.equal(r.status,502);assert.doesNotMatch(await r.text(),/evil\.invalid/)});
test('partial source not advertised as success',async()=>{const f=fixture('partial');const r=await previewConnectionTest(request(),env,f.fetcher,f.collector);assert.equal(r.status,502);assert.match(await r.text(),/preview_incomplete/)});
test('empty result is not global offline claim',async()=>{const f=fixture('empty');const r=await previewConnectionTest(request(),env,f.fetcher,f.collector);assert.equal(r.status,200);assert.match(await r.text(),/Kein Nachweis/)});
test('request budget bounded and exception redacted',async()=>{const f=fixture();const r=await previewConnectionTest(request(),env,f.fetcher,async(c,o,e,fetcher)=>{for(let i=0;i<17;i++)await fetcher('https://example.invalid');throw Error('fake-secret')});assert.equal(r.status,502);assert.equal(f.calls.length,17);assert.doesNotMatch(await r.text(),/fake-secret/)});
