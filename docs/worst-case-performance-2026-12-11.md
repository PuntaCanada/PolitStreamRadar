# Worst-case timestamp and archive performance — 2026-12-11

Base 7a15926711e844f400e994a2b058748326d62add. Native Node 22.16.0, local synthetic data, fetch denied. Git transport still fails DNS; existing local baseline files verified against Git blobs 185c398655dbfbcf6fa17aa9248141f487e02a41, 6473073aabd144f0cb678d19e1213490c51ba705 and 7f2c9f0ead82e6f75cdf2ad0adfceea6ca9ce149 before modification. Baseline storage copy imports the original parser.

Only production change: checkedTime uses fixed-width ASCII decimal fields, explicit Gregorian date/leap-year and time validation, and Date.UTC (400-year shift for years 0000..0099). No temporary Date object or round-trip canonical string. Noncanonical syntax, impossible dates, leap seconds, non-ASCII digits and non-string values remain rejected. contentTime, requireClock, archive sorting/truncation, 256-entry per-call cache, size and admission limits, storage/route/security flags unchanged. No new dependencies.

## Benchmark results

Existing benchmark-feed.mjs: five warm-ups, 100 small / 30 other samples per version. Median elapsed ms, p90 elapsed ms, median process CPU ms, median immediate post-decode heap delta MiB (five GC-preceded samples, not peak or retained memory).

| Workload / bytes | Median before / after | p90 before / after | CPU before / after | Heap delta before / after |
|---|---:|---:|---:|---:|
| Small / 32232 | 0.33 / 0.30 | 0.52 / 0.47 | 0.34 / 0.30 | 0.16 / 0.15 |
| Medium / 411132 | 2.35 / 2.13 | 2.91 / 2.87 | 2.35 / 2.14 | 1.25 / 1.24 |
| Cap repeated / 2000000 | 11.37 / 11.46 | 13.34 / 13.41 | 12.44 / 15.55 | 5.41 / 5.40 |
| Cap unique / 2000000 | 35.85 / 14.95 | 44.33 / 16.43 | 39.91 / 18.05 | 11.54 / 5.85 |
| Cap Unicode / 2000000 | 13.36 / 13.73 | 15.36 / 16.55 | 18.05 / 17.52 | 5.42 / 5.41 |

New benchmark-archive-gc.mjs: five warm-ups, explicit GC before measurement, 30 measured synchronous operations per version; PerformanceObserver GC entries within the measurement interval. Process-level observations depend on allocation, order and runtime GC; not deterministic performance assertions.

| Workload / bytes | Median before / after ms | p90 before / after ms | CPU median before / after ms | GC events before / after | GC total ms before / after |
|---|---:|---:|---:|---:|---:|
| Decode unique / 2000000 | 30.87 / 15.06 | 33.45 / 16.52 | 36.49 / 16.56 | 28 / 14 | 65.86 / 45.06 |
| Encode oversized archive / 3015233 | 51.83 / 26.90 | 64.84 / 28.24 | 54.51 / 30.01 | 33 / 21 | 29.46 / 54.58 |

Oversized input contains 45000 archive rows; output must fit existing cap and preserve newest entry. No extra archive algorithm change justified by this round; total GC duration for encoding worsened despite fewer events. Repeated and Unicode workloads do not show consistent improvements. No Cloudflare CPU/memory guarantee.

Reproduction: extract baseline storage and parser as scripts/stored-feed-baseline.mjs and scripts/snapshot-time-baseline.mjs via git show on the base, change only baseline storage parser import to ./snapshot-time-baseline.mjs. Run node --expose-gc scripts/benchmark-feed.mjs scripts/stored-feed-baseline.mjs and node --expose-gc scripts/benchmark-archive-gc.mjs scripts/stored-feed-baseline.mjs. Do not commit baseline copies.

## Tests

36/36 native tests in 12 test files in the local offline tree; 34 existing and 2 new. New differential suite: 120000 comparisons over every Gregorian year 0000..9999 and four fraction precisions (Jan 1, Feb 29, Dec 31), 360 field mutations, eight non-string/coercion cases. Existing 11760 calendar/fraction comparisons and feed byte-cap, corruption, retention, health, core, fairness and partial worker recovery/gate tests passed. The nine worker-level cases still use the previously documented local throwing stubs for unused provider/WebSub imports; not full unmodified worker integration. No repository-wide test count claimed. Changed parser, benchmark and new test matched native local Git blob hashes before commit.

## Remaining release blockers

Checked current wrangler.jsonc, docs/release-checklist.md and docs/operational-readiness.md. RELEASE_APPROVED, DISCOVERY_ENABLED and WEBSUB_ENABLED remain false; crons and custom routes empty, preview URLs false, private Lean flag preserved. Actual account-wide quotas, common manual-path daily budget decision, deployed CPU peaks (especially max-size unique inputs), real distributed KV/D1/Access and recovery, full native suite without stubs, browser default exporter, accessibility/Screenreader, central WEBSITE-STANDARDS.md and legal/editorial/SEO/platform approval remain open. No provider or production requests, deployments, additional runners, automatic collection or public release in this round.
