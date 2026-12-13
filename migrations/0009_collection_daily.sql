-- One persistent ledger; in_flight is a fail-closed latch, including across UTC days.
CREATE TABLE IF NOT EXISTS collection_daily_v1 (
 id INTEGER PRIMARY KEY CHECK(id=1),
 day INTEGER NOT NULL CHECK(day>=-1),
 attempts INTEGER NOT NULL CHECK(attempts BETWEEN 0 AND 288),
 completed INTEGER NOT NULL CHECK(completed BETWEEN 0 AND attempts),
 last_slot INTEGER NOT NULL,
 in_flight INTEGER NOT NULL CHECK(in_flight IN (0,1))
);
INSERT OR IGNORE INTO collection_daily_v1(id,day,attempts,completed,last_slot,in_flight) VALUES(1,-1,0,0,-1,0);
