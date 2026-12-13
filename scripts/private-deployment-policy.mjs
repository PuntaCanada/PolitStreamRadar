// Versioned release baseline. Private by default; pass websiteApproved=true only for the already authorized static directory. No runtime/edge assurance.
export function privateDeploymentIssues(config,{websiteApproved=false,collectionApproved=false}={}){
 const errors=[],check=(ok,code)=>{if(!ok)errors.push(code)};
 check(config?.name==='politstreamradar'&&config?.main==='worker.mjs','identity');
 check(config?.workers_dev===true&&config?.preview_urls===false&&Array.isArray(config?.routes)&&config.routes.length===0,'routing');
 check(config?.assets?.binding==='ASSETS'&&config.assets.directory==='./public'&&config.assets.run_worker_first===true,'worker_first');
 const cron=config?.triggers?.crons;
 check(Array.isArray(cron)&& (collectionApproved===true?websiteApproved===true&&cron.length===1&&cron[0]==='*/5 * * * *':cron.length===0)&&Object.keys(config.triggers).every(k=>k==='crons'),'cron_disabled');
 check(!config?.env||Object.keys(config.env).length===0,'environment_overrides');
 const vars=config?.vars||{};
 check(['RELEASE_APPROVED','WEBSUB_ENABLED','DISCOVERY_ENABLED'].every(k=>vars[k]==='false')&&vars.COLLECTION_APPROVED===String(collectionApproved===true)&&(!collectionApproved||websiteApproved===true)&&vars.WEBSITE_RELEASE_APPROVED===String(websiteApproved===true)&&vars.PSR_LEAN_KV_ENABLED==='true','release_flags');
 check(Object.keys(vars).sort().join(',')==='COLLECTION_APPROVED,DISCOVERY_ENABLED,PSR_LEAN_KV_ENABLED,RELEASE_APPROVED,WEBSITE_RELEASE_APPROVED,WEBSUB_ENABLED'&&config?.keep_vars!==true,'runtime_vars');
 const kv=config?.kv_namespaces,d1=config?.d1_databases;
 check(Array.isArray(kv)&&kv.length===1&&kv[0]?.binding==='FEED_KV'&&/^[a-f0-9]{32}$/.test(kv[0]?.id||''),'kv_binding');
 check(Array.isArray(d1)&&d1.length===1&&d1[0]?.binding==='STATE_DB'&&d1[0]?.database_name==='politstreamradar-state'&&d1[0]?.migrations_dir==='migrations'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(d1[0]?.database_id||''),'d1_binding');
 const o=config?.observability,l=o?.logs;
 check(l?.enabled===true&&l.head_sampling_rate===1&&l.invocation_logs===true&&l.persist===true&&Array.isArray(l.destinations)&&l.destinations.length===0&&o.traces?.enabled===false&&o.issues?.enabled===false&&config?.logpush===false,'observability');
 check(config?.compatibility_flags?.includes('fetch_redirect_error')===true,'redirect_error');
 return errors;
}
