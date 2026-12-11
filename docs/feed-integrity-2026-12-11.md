# Offline feed integrity — 2026-12-11

Base: d1098dbceeb802d526d0ff8a920502dcb4477885. No provider requests, deployment, scheduled collection or additional Actions runners.

## Findings and changes

- The public GET/HEAD feed path previously returned raw KV bytes without the storage decoder. Both methods now validate the raw string; corruption, oversize and transport errors return uncached 503 without raw error bodies. A missing key yields the explicit empty placeholder, not an arbitrary asset. Valid bytes and the existing 60-second cache policy are preserved.
- The health endpoint now reads the same raw storage format and applies the same byte and structural validation before health evaluation. The registry check remains; no additional KV reads. The release guard remains in the worker.
- The decoder rejects source, item and archive checks later than the snapshot, last success after a source check, and mismatched YouTube video / Twitch live-channel links. Health and monitor use the existing strict timestamp parser. Newly serialized refresh candidates are checked before KV put; an invalid candidate cannot replace the prior value.
- The stale live-fairness test supplied a two-field health report that the existing strict monitor intentionally rejects. Use a complete valid fixture; production health requirements remain unchanged.

## Actual local results

Node v22.16.0, native node:test, outbound fetch replaced by a throwing function. Original source and existing-test Git blob hashes checked against the base. Three newly added consistency tests reproduced failures against unchanged baseline modules. The existing live-fairness test also failed on its incomplete health fixture and passed after the fixture correction.

21 passing test cases in six test files: 11 new cases (feed consistency and public-feed resilience), 10 existing cases (core, health, health coverage, live fairness). The 60-day synthetic workload submitted 72,000 archive rows using the actual mergeBatch and storage encoder; every resulting snapshot stayed within 2,000,000 UTF-8 bytes and retained all current items and sources. Exact byte boundary, GET/HEAD, corruption, missing key, failed read, invalid fresh candidate, invalid timestamps and health agreement tested. KV and registry are in-memory mocks, not Cloudflare services.

A full native checkout could not be obtained in the isolated runtime (Git transport unavailable); individual source/test files were retrieved with the GitHub connection and transferred with blob verification. The complete repository-wide suite, full worker import graph and existing worker-level recovery/health-route integration tests were not run in this round. The existing health-route fixture is updated for the raw KV contract. No claim of production CPU measurements, distributed behavior or actual quota headroom.

Limits and release flags unchanged. Valid but stale snapshots retain their existing delivery semantics, with independent health freshness checks; no general arbitrary-field redaction is claimed. Full-size validation adds CPU work per feed/health read; actual Cloudflare CPU peaks remain a release blocker. Provider and collection permissions remain unchanged.
