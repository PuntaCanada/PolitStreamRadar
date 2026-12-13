import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const prod=read('wrangler.jsonc'),example=read('wrangler.example.jsonc');

test('approved private Lean KV flag survives normal deployments as an exact string',()=>{
 assert.equal(prod.name,'politstreamradar');
 assert.equal(prod.vars.PSR_LEAN_KV_ENABLED,'true');
 assert.equal(Object.hasOwn(prod.vars,'PSR_PRIVATE_KV_ENABLED'),false);
 assert.notEqual(prod.keep_vars,true);
 assert.notEqual(example.vars.PSR_LEAN_KV_ENABLED,'true');
});

test('feed remains disabled and collection is paired with the versioned cron',()=>{
 for(const key of ['RELEASE_APPROVED','WEBSUB_ENABLED','DISCOVERY_ENABLED'])assert.equal(prod.vars[key],'false');
 assert.equal(prod.vars.COLLECTION_APPROVED,'true');
 assert.deepEqual(prod.triggers.crons,['*/5 * * * *']);
 assert.equal(prod.workers_dev,true); // Authorized static directory only.
 assert.equal(prod.vars.WEBSITE_RELEASE_APPROVED,'true');assert.equal(example.vars.WEBSITE_RELEASE_APPROVED,'false');assert.equal(example.vars.COLLECTION_APPROVED,'false');
 assert.equal(example.workers_dev,false);
 assert.equal(example.preview_urls,false);
 assert.equal(prod.preview_urls,false);
 assert.deepEqual(prod.routes,[]);
 assert.equal(prod.assets.run_worker_first,true);
});

test('private storage bindings and bounded observability remain configured',()=>{
 assert.equal(prod.kv_namespaces.length,1);
 assert.equal(prod.kv_namespaces[0].binding,'FEED_KV');
 assert.match(prod.kv_namespaces[0].id,/^[a-f0-9]{32}$/);
 assert.equal(prod.d1_databases.length,1);
 assert.equal(prod.d1_databases[0].binding,'STATE_DB');
 assert.equal(prod.d1_databases[0].database_name,'politstreamradar-state');
 assert.equal(prod.d1_databases[0].migrations_dir,'migrations');
 assert.deepEqual(prod.observability.logs,{enabled:true,head_sampling_rate:1,invocation_logs:true,persist:true,destinations:[]});
 assert.equal(prod.observability.traces.enabled,false);
 assert.equal(prod.observability.issues.enabled,false);
 assert.equal(prod.logpush,false);
 assert.ok(prod.compatibility_flags.includes('fetch_redirect_error'));
});

test('runtime credentials are not declared as plain-text variables',()=>{
 assert.deepEqual(Object.keys(prod.vars).sort(),['COLLECTION_APPROVED','DISCOVERY_ENABLED','PSR_LEAN_KV_ENABLED','RELEASE_APPROVED','WEBSITE_RELEASE_APPROVED','WEBSUB_ENABLED'].sort());
});
