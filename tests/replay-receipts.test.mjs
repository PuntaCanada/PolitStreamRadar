import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
test('Replay receipts preserve dropped notifications across slots',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  for(const name of ['0001_state.sql','0002_subscription_mode.sql'])db.exec(await readFile(new URL('../migrations/'+name,import.meta.url),'utf8'));
  db.prepare('INSERT INTO websub_events VALUES (?,?,?,?,?)').run('old',1,'c','v',100);
  db.exec(await readFile(new URL('../migrations/0003_replay_receipts.sql',import.meta.url),'utf8'));
  const count=t=>db.prepare('SELECT count(*) AS n FROM '+t).get().n;
  const put=(d,s,t)=>db.prepare('INSERT OR IGNORE INTO websub_receipts VALUES (?,?,?,?,?)').run(d,s,'c','v',t);
  assert.equal(count('websub_receipts'),1);
  put('first',2,200);assert.equal(count('websub_events'),2);
  put('discarded',2,201);assert.equal(count('websub_receipts'),3);assert.equal(count('websub_events'),2);
  put('discarded',3,300);assert.equal(count('websub_events'),2);
  put('first',4,400);assert.equal(count('websub_events'),2);
  put('new',4,400);assert.equal(count('websub_events'),3);
  put('old',5,500);assert.equal(count('websub_events'),3);
  db.prepare('DELETE FROM websub_receipts WHERE digest IN (SELECT digest FROM websub_receipts WHERE received_at<? ORDER BY received_at LIMIT 100)').run(250);
  assert.equal(count('websub_receipts'),1);
  db.prepare('DELETE FROM websub_events WHERE slot<?').run(3);
  assert.equal(count('websub_events'),1);assert.equal(db.prepare('SELECT digest FROM websub_receipts').get().digest,'new');
 }finally{db.close()}
});
