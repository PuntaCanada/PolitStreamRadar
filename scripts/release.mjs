export function releaseApproved(env){return env?.RELEASE_APPROVED==="true"}

export function cronAllowed(env,scheduledTime,now){return collectionApproved(env)&&Number.isSafeInteger(scheduledTime)&&scheduledTime<=now+60000&&scheduledTime>=now-300000}

export async function claimCron(db,slot,now){
 const result=await db.prepare("UPDATE cron_state SET last_slot=?,lease_until=? WHERE id=1 AND last_slot<? AND lease_until<=?").bind(slot,now+960000,slot,now).run();
 if(result?.success!==true||![0,1].includes(result?.meta?.changes))throw Error('cron_admission_unavailable');
 return result.meta.changes===1;
}

export async function releaseCron(db,slot){await db.prepare("UPDATE cron_state SET lease_until=0 WHERE id=1 AND last_slot=?").bind(slot).run()}

// Website-only approval never authorizes scheduled collection or stored-feed delivery.
export function websiteReleaseApproved(env){return env?.WEBSITE_RELEASE_APPROVED==='true'}

// Independent approval: collecting does not publish the feed. A public mode must already be approved.
export function collectionApproved(env){return env?.COLLECTION_APPROVED==='true'&&(websiteReleaseApproved(env)||releaseApproved(env))}
