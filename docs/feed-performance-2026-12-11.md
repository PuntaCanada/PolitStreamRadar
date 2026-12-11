# Offline feed CPU and memory audit — 2026-12-11

Base f36f8691fbef2c7619a8ce74484a4134f7b9c6c8. Node 22.16.0, native local execution. No provider, production or Cloudflare requests, deployment, scheduled collection or additional Actions runners.

## Changes

Previously, a timestamp could be parsed three or more times per row. Parse it once, reuse strictly validated strings in a per-decode cache capped at 256 entries, and compare all child timestamps against the already validated snapshot timestamp. Since the snapshot timestamp is itself bounded by now+60s, this preserves the previous upper bounds and chronology checks. Non-string and invalid timestamps remain rejected even after the cache is full; no global or cross-request cache. ASCII byte count equals string length; non-ASCII still uses the original UTF-8 encoder. The strict canonical timestamp round-trip is retained, with a fast path for standard 24-character UTC strings. No changed size, quota, cache TTL or release flag.

## Local measurements

Five warm-ups, 100 small / 30 other samples per version. Baseline modules verified against Git blobs 97444d9d0c40966e603168515ba53b156f741a2f and 17e35ce357b77d55acbc709cc5af6617fd4a636f; baseline copy imports its own original parser. Final measurement, elapsed median and p90 plus process CPU median in milliseconds (not Cloudflare accounting):

| Workload | Bytes | Elapsed median before / after | p90 before / after | CPU median before / after |
|---|---:|---:|---:|---:|
| Small | 32232 | 1.07 / 0.32 | 1.65 / 0.64 | 1.07 / 0.33 |
| Medium | 411132 | 21.42 / 2.16 | 26.38 / 2.70 | 22.17 / 2.16 |
| Cap, repeated timestamps | 2000000 | 112.99 / 11.62 | 120.06 / 14.88 | 116.53 / 14.90 |
| Cap, distinct timestamps | 2000000 | 112.55 / 32.04 | 117.54 / 36.31 | 119.73 / 36.15 |
| Cap, Unicode titles | 2000000 | 114.96 / 12.15 | 120.45 / 14.39 | 118.28 / 12.16 |

Memory: five samples per case after explicit GC before one decode, measuring heap-used delta immediately after the decode (not peak, allocation total or retained size; GC timing varies). Median deltas in MiB approximate: small 0.44 -> 0.16; medium 9.01 -> 1.25; cap repeated 7.52 -> 5.41; cap distinct 7.53 -> 11.54; cap Unicode 7.40 -> 5.42. The distinct-timestamp heap sample worsened, so no universal memory improvement is claimed. ASCII avoids the TextEncoder allocation by construction; observed ArrayBuffer deltas are noisy for large inputs and Unicode still needs encoding.

Run current benchmark locally with node --expose-gc scripts/benchmark-feed.mjs. For comparison, extract both base blobs into separate same-directory files scripts/stored-feed-baseline.mjs and scripts/snapshot-time-baseline.mjs using git show on the base commit, change only the baseline storage copy's parser import to ./snapshot-time-baseline.mjs, then pass scripts/stored-feed-baseline.mjs as the optional argument. Do not commit the temporary baseline copies. Synthetic data only. No fixed runtime threshold is asserted.

## Tests and limitations

44 passing native Node test cases across 13 files, in three distinct groups:
- 25 tests: 21 previously verified feed/core/health/fairness cases plus 4 new tests. New coverage: per-call cache saturation, clock changes, exact 2,000,000-byte cap with ASCII, accented, CJK, emoji and escaped lone surrogate strings, and 11,760 calendar/fraction combinations compared against the old parser plus eight malformed values.
- 9 tests in unchanged health-route, stored-feed-recovery and release-gate files. The exact original worker blob 1e9a0eee1683ebd8960a5d3eeec7da4aeaf3a001 and actual feed, scheduler, core, readiness and release modules were used. The missing private route/collector/operations/discovery/WebSub import modules were replaced locally with throwing stubs, except the disabled WebSub predicate stub returns false and throws when enabled. The tested paths use injected collectors and mock KV/assets, without credentials or enabled WebSub. This is native partial integration, not the complete unmodified import graph. Stubs were not committed.
- 10 existing native resilience-local and cron-lock cases in the verified prior local files, with the updated strict parser, real in-memory SQLite and mock storage.

Network fetch denied in test processes. Git transport failed DNS resolution, so a full checkout and repository-wide native suite remain unavailable. Unchanged files were checked against Git blob hashes where transferred; changed tested modules and tests matched the committed tree. No distributed KV/D1 proof, no actual Cloudflare CPU or memory profile. Large inputs, particularly distinct timestamps, remain a release blocker. No changes to private test permissions, provider budgets or scheduled/public gates.
