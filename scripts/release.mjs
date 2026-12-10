export function releaseApproved(env){return env?.RELEASE_APPROVED==="true"}

export function cronAllowed(env,scheduledTime,now){return releaseApproved(env)&&Number.isSafeInteger(scheduledTime)&&scheduledTime<=now+60000&&scheduledTime>=now-300000}

export async function claimCron(db,slot,now){
 const result=await db.prepare("UPDATE cron_state SET last_slot=?,lease_until=? WHERE id=1 AND last_slot<? AND lease_until<=?").bind(slot,now+960000,slot,now).run();
 return result.meta.changes===1;
}

export async function releaseCron(db,slot){await db.prepare("UPDATE cron_state SET lease_until=0 WHERE id=1 AND last_slot=?").bind(slot).run()}
