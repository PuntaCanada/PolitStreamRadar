CREATE TABLE IF NOT EXISTS private_lean_quota (
 group_id INTEGER NOT NULL CHECK(group_id BETWEEN 1 AND 20),
 kind TEXT NOT NULL CHECK(kind IN ('read','write')),
 day INTEGER NOT NULL DEFAULT -1,
 used INTEGER NOT NULL DEFAULT 0 CHECK(used BETWEEN 0 AND 50),
 last_at INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(group_id,kind)
);
WITH RECURSIVE groups(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM groups WHERE n<20)
INSERT OR IGNORE INTO private_lean_quota(group_id,kind)
SELECT n,'read' FROM groups UNION ALL SELECT n,'write' FROM groups;
