import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {claimCron,releaseCron} from '../scripts/release.mjs';
test('SQL-backed cron lock',async()=>{const sql=new DatabaseSync(':memory:');try{sql.exec(await readFile(new URL('../migrations/0005_cron_lock.sql',import.meta.url),'utf8'));const db={prepare(q){return {bind(...args){return {run:async()=>({success:true,meta:sql.prepare(q).run(...args)})}}}}};const n=Date.parse('2026-12-10T00:00:00Z');assert.equal(await claimCron(db,1,n),true);assert.equal(await claimCron(db,1,n),false);assert.equal(await claimCron(db,2,n+300000),false);await releaseCron(db,0);assert.equal(await claimCron(db,2,n+300000),false);await releaseCron(db,1);assert.equal(await claimCron(db,1,n+300000),false);assert.equal(await claimCron(db,2,n+300000),true);assert.equal(await claimCron(db,3,n+1260000),true);await releaseCron(db,2);assert.equal(await claimCron(db,4,n+1260001),false);}finally{sql.close()}});
