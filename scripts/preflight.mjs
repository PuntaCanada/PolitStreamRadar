import assert from 'node:assert/strict';
import {readFile,readdir,access} from 'node:fs/promises';
import {validChannels} from '../public/feed-state.mjs';
import {channelPath} from '../public/channel-view.mjs';
import {privateDeploymentIssues} from './private-deployment-policy.mjs';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const registry=validChannels(JSON.parse(await read('config/channels.json')));
assert.deepEqual(registry,JSON.parse(await read('public/data/channels.json')));
assert.equal(registry.length,78);assert.equal(registry.filter(c=>c.platform==='youtube').length,64);assert.equal(registry.filter(c=>c.platform==='twitch').length,14);
const enabled=registry.filter(c=>c.enabled);assert.equal(enabled.length,75);assert.equal(enabled.filter(c=>c.platform==='youtube').length,64);assert.equal(enabled.filter(c=>c.platform==='twitch'&&c.platformAccountId).length,11);assert.equal(registry.filter(c=>!c.enabled&&c.auditStatus==='not_returned').length,3);
const creators=new Set(registry.map(c=>c.creator));assert.equal(creators.size,73);
const pages=await readdir(new URL('../public/channels/',import.meta.url));assert.equal(pages.length,creators.size);
for(const id of creators){const html=await read('public'+channelPath(id));assert.ok(html.includes('data-creator="'+id+'"'));assert.ok(html.includes('content="noindex,nofollow"'));assert.ok(!html.includes('<option value="kick">'))}
assert.match(await read('public/index.html'),/noindex,nofollow/);assert.ok(!(await read('public/index.html')).includes('<option value="kick">'));
assert.match(await read('public/robots.txt'),/Disallow: \/\s*$/);
const cfg=JSON.parse(await read('wrangler.example.jsonc'));
assert.deepEqual(privateDeploymentIssues(JSON.parse(await read('wrangler.jsonc')),{websiteApproved:true,collectionApproved:true}),[],'Explicit collection release safeguards');
assert.ok(cfg.compatibility_flags?.includes('fetch_redirect_error'),'Cloudflare must support redirect:error before 2026-12-22');
assert.equal(cfg.workers_dev,false);assert.equal(cfg.preview_urls,false);assert.equal(cfg.vars.RELEASE_APPROVED,'false');assert.equal(cfg.vars.COLLECTION_APPROVED,'false');assert.equal(cfg.vars.WEBSITE_RELEASE_APPROVED,'false');
assert.equal(cfg.vars.WEBSUB_ENABLED,'false');assert.equal(cfg.vars.DISCOVERY_ENABLED,'false');
assert.equal(cfg.assets.run_worker_first,true);
assert.match(cfg.kv_namespaces[0].id,/^REPLACE_/);assert.match(cfg.d1_databases[0].database_id,/^REPLACE_/);
assert.equal(cfg.triggers.crons[0],'*/5 * * * *');
assert.match(await read('public/_headers'),/Content-Security-Policy:/);
for(const p of ['migrations/0001_state.sql','migrations/0002_subscription_mode.sql','migrations/0003_replay_receipts.sql','migrations/0004_hint_consumption.sql','migrations/0005_cron_lock.sql','migrations/0006_private_lean_quota.sql','migrations/0008_collection_pilot.sql','migrations/0009_collection_daily.sql','tools/preview-browser-fixture.mjs','tools/preview-browser-regression.py','docs/local-browser-tests.md','docs/release-checklist.md','docs/free-setup.md','docs/monitoring.md'])await access(new URL('../'+p,import.meta.url));
for(const p of ['impressum.html','datenschutz.html','melden.html']){const html=await read('public/'+p);assert.match(html,/noindex,nofollow/);assert.match(html,/Unvollständiger Entwurf/)}
console.log('Preflight: '+registry.length+' profiles, '+creators.size+' channel pages, preview safeguards intact. NOT a production approval.');
