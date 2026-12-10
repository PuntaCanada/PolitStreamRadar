// Fixed-size D1 table, atomic admission before any provider or KV operation.
export const LEAN_QUOTA_SQL="UPDATE private_lean_quota SET used=CASE WHEN day=?1 THEN used+1 ELSE 1 END, day=?1, last_at=?2 WHERE group_id=?3 AND kind=?4 AND day<=?1 AND (day<?1 OR used<?5) AND last_at<=?6";
export async function claimLeanQuota(db,group,kind,now=Date.now()){
 if(!Number.isInteger(group)||group<1||group>20||!['read','write'].includes(kind)||!Number.isSafeInteger(now)||now<300000)throw Error('invalid_quota_request');
 const write=kind==='write',day=Math.floor(now/86400000);
 const r=await db.prepare(LEAN_QUOTA_SQL).bind(day,now,group,kind,write?5:50,now-(write?300000:0)).run();
 if(r?.success!==true||![0,1].includes(r?.meta?.changes))throw Error('quota_unavailable');
 return r.meta.changes===1;
}
