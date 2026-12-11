-- One singleton ledger, never reset or rearm automatically.
CREATE TABLE IF NOT EXISTS collection_pilot_v1 (
 id INTEGER PRIMARY KEY CHECK(id=1),
 start_ms INTEGER CHECK(start_ms IS NULL OR (start_ms>=0 AND start_ms%300000=0)),
 attempts INTEGER NOT NULL CHECK(attempts BETWEEN 0 AND 9),
 completed INTEGER NOT NULL CHECK(completed BETWEEN 0 AND attempts),
 last_slot INTEGER NOT NULL,
 in_flight INTEGER NOT NULL CHECK(in_flight IN (0,1))
);
INSERT OR IGNORE INTO collection_pilot_v1(id,start_ms,attempts,completed,last_slot,in_flight) VALUES(1,NULL,0,0,-1,0);
