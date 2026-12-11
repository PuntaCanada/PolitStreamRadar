import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {claimDiscoverySlot} from '../scripts/discovery.mjs';

test('SQLite retention prunes at most 100 old slots and never deletes the current two-day window',async()=>{
 const sql=new DatabaseSync(':memory:');
 try{
  sql.exec(readFileSync(new URL('../migrations/0001_state.sql',import.meta.url),'utf8'));
  const insert=sql.prepare('INSERT INTO discovery_slots(slot) VALUES(?)');
  for(let i=0;i<300;i++)insert.run(i);
  const db={prepare(q){return {bind(slot){return {run:async()=>({success:true,meta:sql.prepare(q).run(slot)}),execute:()=>({success:true,meta:sql.prepare(q).run(slot)})}}}},async batch(stmts){sql.exec('BEGIN');try{const results=stmts.map(s=>s.execute());sql.exec('COMMIT');return results}catch(e){sql.exec('ROLLBACK');throw e}}};
  const count=()=>sql.prepare('SELECT count(*) n FROM discovery_slots').get().n;
  assert.equal(await claimDiscoverySlot(db,300),true);assert.equal(count(),201);
  assert.equal(sql.prepare('SELECT min(slot) n FROM discovery_slots').get().n,100);
  assert.equal(await claimDiscoverySlot(db,300),false);assert.equal(count(),145);
  assert.equal(sql.prepare('SELECT min(slot) n FROM discovery_slots').get().n,156);
  assert.equal(await claimDiscoverySlot(db,301),true);assert.equal(count(),146);
  assert.equal(await claimDiscoverySlot(db,303),true);assert.equal(count(),144);
  assert.equal(sql.prepare('SELECT min(slot) n FROM discovery_slots').get().n,159);
 }finally{sql.close()}
});
