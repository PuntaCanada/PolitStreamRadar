import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
test('Atomic hint consumption retains occupied slot and replay receipt',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  for(const name of ['0001_state.sql','0002_subscription_mode.sql','0003_replay_receipts.sql','0004_hint_consumption.sql'])db.exec(await readFile(new URL('../migrations/'+name,import.meta.url),'utf8'));
  const put=(d,s,t)=>db.prepare('INSERT OR IGNORE INTO websub_receipts VALUES (?,?,?,?,?)').run(d,s,'c','v',t);
  const claim=(now)=>db.prepare("UPDATE websub_events SET consumed_at=? WHERE digest=(SELECT digest FROM websub_events WHERE slot>=? AND slot<=? AND received_at>? AND received_at<=? AND consumed_at=0 ORDER BY slot DESC LIMIT 1) AND consumed_at=0 RETURNING channel_id,video_id,received_at").get(now,Math.floor(now/600000)-1,Math.floor(now/600000),now-600000,now);
  put('first',2,1200001);assert.equal(claim(1500000).video_id,'v');
  assert.equal(claim(1799999),undefined);
  put('other',2,1550000);assert.equal(claim(1600000),undefined);
  put('other',3,1800001);assert.equal(claim(1850000),undefined);
  put('new',3,1850001);assert.equal(claim(1900000).video_id,'v');
  assert.equal(claim(1950000),undefined);
  assert.equal(db.prepare('SELECT count(*) AS n FROM websub_receipts').get().n,3);
  assert.equal(db.prepare('SELECT count(*) AS n FROM websub_events').get().n,2);
 }finally{db.close()}
});
