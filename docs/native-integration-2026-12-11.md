# Native Offline-Integration – 11.12.2026

Basis: 11d04bb7693ae9e591386b3523f354bcbbfe3fd8. Direkter Git-Transport scheiterte weiterhin an DNS. Über GitHub-Dateizugriffe wurden die Originaldateien lokal übertragen und anhand der Git-Blob-SHA geprüft. Der transitive Worker-Importgraph ist vollständig, ohne Import-Stubs; beide Registry-Dateien entsprechen Blob af061ef5 (78 Einträge, 75 aktiviert), sechs originale SQL-Migrationen liegen vor.

## Ausführung

Node 22.16.0, native node:test; globalThis.fetch wurde für den Lauf durch eine stets ablehnende Funktion ersetzt, explizite Test-Fetcher verwenden ausschließlich lokale Fixtures. Keine Provider-, Hub-, Produktions-, Access- oder Cloudflare-Abfrage; keine Runner. Der gemeinsame Lauf `node --import ./no-network.mjs --test test/*.test.mjs tests/*.test.mjs` im rekonstruierten lokalen Teilbaum ergab 132/132 bestanden, 0 fehlgeschlagen, 0 übersprungen (4555 ms). Die lokale no-network.mjs enthält `globalThis.fetch = async () => { throw new Error('network disabled'); };` bzw. die gleichwertige sperrende Funktion. Das ist keine Betriebssystem-Netzwerksandbox. 39 Testdateien ausgeführt: 38 von 59 vorher vorhandenen Dateien sowie eine neue. Nicht als vollständige Repository-Suite werten.

Abgedeckt: echte Worker-Importe und private Routing-/Freigabesperren, Health, Feed-Recovery, gespeicherte Feeds, Access-RSA/JWT und HMAC, Twitch-Identität/Batch, Collector-Budgets, Discovery-Retention, Cron-Lock, Replay/Hinweise, Snapshot-Zeitstempel und Größenlimits, Lean-Quota (einschließlich 30-Tage-Simulation), SQLite-Speicherpfade, Lean-Browserlogik im Node-VM/DOM-Modell, Registry- und Audit-Abgleich. Positive authentifizierte Vorschau-Handler und übrige direkte Routentests sind noch nicht vollständig abgedeckt. Keine echten verteilten D1/KV- oder Browser-E2E-Nachweise.

## Nachgewiesene WebSub-Fehler

Vier neue native Tests in tests/websub-d1.test.mjs: Originalstand 1 bestanden, 3 fehlgeschlagen; korrigiert 4 bestanden. Challenge-Bestätigung verlangt success === true und exakt 0/1 Änderungen (unklar: 503, 0: 404, 1: 200). Verlängerung verlangt erfolgreiche D1-Liste als Array sowie bestätigte einzelne Zulassung vor dem Hub-Aufruf. Fehlgeschlagene Receipt-Speicherung liefert 503 statt 204; erfolgreiche idempotente Duplikate bleiben erlaubt. Tatsächliche SQLite-Migrationen, signierte Nachricht, Replay und einmaliger Hinweisverbrauch separat erfolgreich geprüft. Keine zusätzlichen D1-Operationen, keine Änderung der Budgets, keine Aktivierung. Keine weitere Performance-Änderung.

Getestete korrigierte Blobs: scripts/websub.mjs 25784787bcbf3981b4c3e4fa144a2ec326570daf; tests/websub-d1.test.mjs 658cdd309331fbb9dd3e6670bfcebcc01b840ac4.

## Noch nicht ausgeführte ursprüngliche Testdateien (21)

- test/audit-test.test.mjs
- test/combined-test.test.mjs
- test/cpu-sort.test.mjs
- test/deployment-config.test.mjs
- test/feed-design.test.mjs
- test/full-preview.test.mjs
- test/lean-collector.test.mjs
- test/operational-planning.test.mjs
- test/platform-scope.test.mjs
- test/preview-test.test.mjs
- test/preview-ui.test.mjs
- test/storage-resilience.test.mjs
- test/twitch-test.test.mjs
- test/youtube-test.test.mjs
- tests/channel-view.test.mjs
- tests/directory.test.mjs
- tests/phase2.test.mjs
- tests/phase3.test.mjs
- tests/phase4.test.mjs
- tests/readiness.test.mjs
- tests/release-shell.test.mjs

## Freigabeblocker

Vollständige native Suite/Preflight und Default-Fixture-Export, echte HTTP-/Access-/Edge-/D1-/KV-Integration, historische Routing-/CSP-Fragen, reale CPU-/Speicher-/TTL-/Lastmessung, kontoübergreifende Reserven und gemeinsames Tagesbudget nichtpersistenter Testpfade, vollständige WCAG-/Screenreader-Prüfung, zentrale WEBSITE-STANDARDS.md (nicht im Repository), rechtliche/redaktionelle/SEO-/Plattformfreigaben bleiben offen. Lokale Tests schließen diese nicht. Wrangler-Konfiguration unverändert: RELEASE_APPROVED, DISCOVERY_ENABLED, WEBSUB_ENABLED false; crons und routes leer, preview_urls false, PSR_LEAN_KV_ENABLED true. Kein Deployment, keine öffentliche Freigabe, keine automatische Sammlung. Keine manuelle Betreiberaufgabe in dieser Runde.
