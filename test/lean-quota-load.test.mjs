import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {claimLeanQuota} from '../scripts/private-lean-quota.mjs';

test('30 simulated UTC days, simultaneous claims, saturation, rollback and recovery retain exactly 40 rows',async()=>{
 const sql=new DatabaseSync(':memory:');
 try{
  sql.exec(readFileSync(new URL('../migrations/0006_private_lean_quota.sql',import.meta.url),'utf8'));
  let fail=false;
  const db={prepare(q){return {bind(day,now,g,k,limit,cutoff){return {run:async()=>{
   if(fail)throw Error('offline');
   return {success:true,meta:sql.prepare(q).run({'?1':day,'?2':now,'?3':g,'?4':k,'?5':limit,'?6':cutoff})};
  }}}}}};
  let accepted=0,denied=0;
  for(let d=0;d<30;d++){
   const t=(20000+d)*86400000+300000;
   for(let g=1;g<=20;g++){
    const reads=await Promise.all(Array.from({length:55},()=>claimLeanQuota(db,g,'read',t)));
    assert.equal(reads.filter(Boolean).length,50);accepted+=50;denied+=5;
    for(let i=0;i<6;i++){const yes=await claimLeanQuota(db,g,'write',t+i*300000);assert.equal(yes,i<5);accepted+=Number(yes);denied+=Number(!yes)}
    assert.equal(await claimLeanQuota(db,g,'read',t-86400000),false);denied++;
   }
  }
  assert.equal(accepted,33000);assert.equal(denied,4200);
  assert.equal(sql.prepare('SELECT count(*) n FROM private_lean_quota').get().n,40);
  const t=20030*86400000+300000;fail=true;await assert.rejects(()=>claimLeanQuota(db,1,'write',t),/offline/);fail=false;
  const attempts=await Promise.all(Array.from({length:20},()=>claimLeanQuota(db,1,'write',t)));assert.equal(attempts.filter(Boolean).length,1);
  assert.equal(await claimLeanQuota(db,1,'write',t+299999),false);assert.equal(await claimLeanQuota(db,1,'write',t+300000),true);
 }finally{sql.close()}
});
