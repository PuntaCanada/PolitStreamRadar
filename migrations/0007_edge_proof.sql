-- Dedicated one-shot evidence ledger; never reset or reuse automatically.
CREATE TABLE IF NOT EXISTS edge_proof_v1 (
 case_id TEXT PRIMARY KEY NOT NULL CHECK(case_id IN ('small','max-repeat','max-unique','oversize','corrupt','head','missing','kv-failure'))
) WITHOUT ROWID;
