CREATE TABLE IF NOT EXISTS websub_receipts (
 digest TEXT PRIMARY KEY, slot INTEGER NOT NULL, channel_id TEXT NOT NULL, video_id TEXT NOT NULL, received_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS websub_receipts_received_at ON websub_receipts(received_at);
INSERT OR IGNORE INTO websub_receipts(digest,slot,channel_id,video_id,received_at) SELECT digest,slot,channel_id,video_id,received_at FROM websub_events;
CREATE TRIGGER IF NOT EXISTS websub_receipt_queue AFTER INSERT ON websub_receipts BEGIN
 INSERT OR IGNORE INTO websub_events(digest,slot,channel_id,video_id,received_at)
 VALUES(NEW.digest,NEW.slot,NEW.channel_id,NEW.video_id,NEW.received_at);
END;
