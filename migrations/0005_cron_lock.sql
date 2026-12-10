CREATE TABLE IF NOT EXISTS cron_state (id INTEGER PRIMARY KEY CHECK(id=1),last_slot INTEGER NOT NULL,lease_until INTEGER NOT NULL);
INSERT OR IGNORE INTO cron_state(id,last_slot,lease_until) VALUES(1,-1,0);
