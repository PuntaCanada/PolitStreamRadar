# Betriebsplanung und Freigabeblocker (11.12.2026)
Ausschließlich Planungswerte aus dem aktuellen Code; keine aktuelle Provider- oder Accountmessung, keine Genehmigung zur Aktivierung. Betriebliche Kostenfreigabe bleibt 0 EUR.

## A. Aktueller privater Lean-Persistenzpfad
20 Gruppen (16 YouTube, 4 Twitch), 75 aktive Profile. Atomare Zulassung vor KV bzw. Provider: 50 Lese- und 5 Schreibversuche je Gruppe/UTC-Tag; 300000 ms Mindestabstand der Schreibzulassung; 24h Snapshot-TTL, 15min LIVE/Geplant, max. 200 Inhalte und 262144 UTF-8-Bytes pro Snapshot. Die Grenzen sind unverändert.

| Codebasierte Größe | Obergrenze |
|---|---:|
| Zugelassene Leseversuche/UTC-Tag | 1000 |
| Zugelassene Schreibversuche/UTC-Tag | 100 |
| Erfolgreiche atomare Zulassungsupdates/UTC-Tag | 1100 |
| KV-Lese-/Schreiboperationen innerhalb zugelassener Versuche | bis 1000 / 100 |
| Collector-HTTP-Requests aus zugelassenen POSTs (max. 12 pro Gruppe) | 1200 |
| Davon YouTube-Gruppen / Twitch-Gruppen | 960 / 240 |
| Normale vollständige KV-Laderunde / mit allen temporären Retries | 20 / 40 GET-Versuche |
| Vollständige Schreib-/Laderunden bei voller Zulassung | 5 / 50 (25 wenn jede Gruppe zweimal zugelassen) |
| Logischer Snapshot-Bestand | 5242880 Bytes = 5 MiB |

Fehlgeschlagene Versuche verbrauchen ihre Zulassung. Ein GET-Retry ist nur für definierte temporäre Fehler erlaubt und benötigt eine eigene Zulassung. Keine Erneuerung der Snapshot-TTL durch Lesen. Abgelehnte/fehlerhafte Aufrufe können vor oder an der D1-Prüfung weitere Worker-, Asset-, JWKS- und D1-Leseresourcen verbrauchen; 1100 ist keine Gesamt-D1-Row- oder Query-Garantie. Provider-HTTP-Requests sind nicht gleich API-Quota-Units; das Modell zählt auch mögliche Fallbacks. Nichtpersistente und andere manuelle geschützte Testpfade haben eigene Pro-Aufruf-Budgets, jedoch nicht die persistenten Tageszähler. Sie sind kein erlaubter Umgehungsweg: keine weiteren Provider-POSTs ohne ausdrückliche Freigabe und aktuelle Kontingentprüfung. Diese Restlücke ist vor einer späteren erweiterten Nutzung zu beurteilen; bestehende Limits wurden auftragsgemäß nicht geändert.

## B. Nur hypothetischer späterer öffentlicher Cron
Aktive Konfiguration: RELEASE_APPROVED=false, DISCOVERY_ENABLED=false, WEBSUB_ENABLED=false, crons=[]; private Testpfade werden bei Release-Freigabe ihrerseits gesperrt. Die folgenden Werte sind ein getrenntes Szenario, kein laufender Verbrauch.

| Szenario | 24h-Plan |
|---|---:|
| Fünf-Minuten-Rotation, theoretische Läufe | 288 |
| Harter externer HTTP-Deckel je Lauf | 45 |
| Externe HTTP-Anfragen theoretisch | 12960 |
| Feed-KV-Writes theoretisch | 288 |
| Normale YouTube-list-Anfragen (konservative 16 je Lauf inkl. optionaler Details) | 4608 |
| Optionale Discovery-Slots, nur bei eigener Freigabe | 72 |
| 64 YouTube-Profile bei 8 je Lauf | 8 Läufe / 40 min |
| 11 Twitch-Archive bei 5 je Lauf | 3 Läufe / 15 min |

Der theoretische Ablauf unterstellt lückenlose Termine und keine WebSub-Priorisierung; Lease, Fehler, Kontingent und Plattform-Ausfälle können die Rotation verlängern. Bekannte Live-ID-Abgleiche ersetzen keine vollständige Live-Entdeckung. Optionale Search-Quota und tatsächliche Einheitspreise/Reset-Zeiten separat anhand aktueller Anbieterunterlagen prüfen, nicht aus diesem Modell ableiten. Kein fester Kostenrahmen allein aus HTTP-Aufrufzahlen. Discovery-Historie bei hypothetischer Aktivierung: stündlicher atomarer Batch, bis 100 alte Slots je Bereinigung, keine Suche bei fehlgeschlagener/unklarer Zulassung; zusätzliche D1-Operation in der Stundenrunde, bei gleichzeitiger WebSub-Aktivierung deren vorhandene ebenfalls begrenzte Bereinigung. Gesund-Monitoring benötigt nach genehmigter Aktivierung je GET/HEAD Registry-Asset und Feed-KV, keine Provider.

## C. Free-Reserve und Stoppregeln
Zuletzt vom Betreiber bestätigte historische Accountwerte: Free-Grenzen 100000 Worker-Invocations/Tag, KV 100000 Reads/Tag und 1000 Writes/Tag, D1 5 Mio. gelesene bzw. 100000 geschriebene Zeilen/Tag. Keine erneute Bestätigung in dieser Runde. Die maximalen 100 zugelassenen privaten KV-Schreibversuche entsprächen isoliert 10 % der damaligen KV-Schreibgrenze; 1000 zugelassene private Reads entsprächen 1 % der damaligen Lesegrenze. Nicht die aktuelle freie Reserve. Andere Projekte, unerwartete Wiederholungen, zusätzliche D1-/Index- und interne Operationen, Observability und Besuchertraffic müssen berücksichtigt werden. Provider-/Cloudflare-Kontingenttage können unterschiedliche Reset-Zeitpunkte haben. Kein Paid-Upgrade.

Vor irgendeiner weiteren echten Aktivierung: tatsächliche Restkontingente, Laufzeitmaxima und Fehleranteile anhand des Kontos bestätigen; projektbezogenen Anteil und Puffer vereinbaren, keine automatische Umgehung von Quotenfehlern. Bei 429, CPU-/Quota-/Access-Problemen keine automatischen Provider-Retries, Diagnose und Stop. Letzter dokumentierter privater Design-Median 1,82 ms (historische KV-Wiederherstellung), keine Aussage zu Maxima bei Provider-Abrufen oder Dauerlast. Lokale Berechnungen ersetzen diese Nachweise nicht. WebSub/Discovery erst separat nach rechtlicher/technischer Freigabe und Budgetprüfung; keine neuen Cron-Trigger.

## D. Freigabestatus
- Lokal bestätigt: Registry und 73 Seiten, private Konfigurationssperren, Health- und Coverage-Logik, begrenzte Discovery-Bereinigung, persistente Quota-SQLite, lokale Browser-Prüfungen aus voriger Runde.
- Offen: vollständige native Suite und Default-Browser-Fixture-Export; echte Integration, CPU-Maxima/Last, D1-/KV-Ablauf, Accountweite Ressourcen; zentraler WEBSITE-STANDARDS.md-Abgleich (fehlt im Repository); vollständige WCAG/Screenreader; Rechts-/Redaktions-/SEO-Freigabe, Plattformbedingungen und Monitoring-Freigabe.
- Weitere lokale Arbeit zulässig, öffentlicher Release und automatische Sammlung gesperrt.

Reproduzierbare lokale Rechnung (keine Netzwerkoperation):
```sh
node --input-type=module -e "import {resourcePlan} from './scripts/resource-plan.mjs'; console.log(JSON.stringify(resourcePlan(),null,2))"
```

## E. Speicherresilienz und nichtpersistente Testpfade (11.12.2026)
30 simulierte UTC-Tage mit echter lokaler SQLite: 33000 Zulassungen, 4200 erwartete Ablehnungen, 40 Tabellenzeilen. Zusätzlich DB-Ausfall, nachfolgende 20 konkurrierend angeforderte (lokal sequentiell ausgeführte) Schreibzulassungen und Cooldown-Grenzen geprüft. Kein realer D1-/KV-Lastnachweis.

| Manueller geschützter Pfad | Bestehender externer HTTP-Deckel je POST | Vollständige Runde |
|---|---:|---:|
| YouTube | 1 | 1 |
| Twitch | 2 | 2 |
| Audit | 6 | 6 |
| Kombiniert | 16 | 16 |
| Vorschau sample | 16 | 16 |
| Vorschau extended | 32 | bis 256 (8 Gruppen) |
| Vorschau full | 32 | bis 256 (8 Gruppen) |
| Vorschau lean ohne Persistenz | 12 | bis 240 (20 Gruppen) |

Die Zahl ist je Pfad ein Code-Deckel bzw. direkte feste Request-Anzahl, kein API-Einheiten- oder Kostenwert. Access-JWKS, interne Registry-/Worker-/Storage-Operationen kommen ggf. hinzu. Audit kann beim aktuellen Register weniger als sechs Aufrufe verwenden. Persistentes Lean hat eigene unveränderte D1-Zulassung. Andere Pfade, auch Legacy-Persistenz mit eigenem deaktiviertem Flag, haben keinen gemeinsamen Tagesdeckel. Wiederholungen können accountweite Reserven erschöpfen; keine automatische Nutzung/Umgehung. Vorschlag für eine künftige getrennte Budgetentscheidung: sämtliche ausdrücklich manuell erlaubten Provider-Pfade in einem gemeinsamen kontobewussten D1-Tagesbudget berücksichtigen, aber keine Limits/Funktionen ohne separate Freigabe ändern. In dieser Runde weder deaktiviert noch aktiviert.

Künftiger öffentlicher Feed: bestehende numerische Grenze 2000000 nun als UTF-8-Bytes; falls erforderlich nur älteste Archiv-Metadaten kürzen, aktuelle Items/Quellen bleiben ungekürzt. Ist der aktive Feed zu groß, keine Speicherung. Beschädigter bisheriger Bestand wird nicht als gültige Historie fortgeführt; Ersatz erst nach mindestens teilweiser frischer Quellenantwort und erfolgreichem Write. Bei Speichertransportfehler keine Wiederherstellung auf Verdacht. Reale CPU-/Speichergrenzen und sichere Auslieferung von korrupten Beständen bleiben Freigabepunkte. Private Snapshot-Grenzen 262144 Bytes, 24h/15min und 5/50 Zulassungen unverändert.

## F. Cloudflare-Dashboard-Nachweis (11.12.2026)
Betreiber hat fünf Screenshots aus Workers & Pages/Metrics, accountweiter Usage, KV und D1 geliefert. Keine erneuten Requests, API-Abfragen oder Änderungen im Dashboard durch den Agenten. Keine Account-IDs, privaten Hostnamen anderer Projekte oder Screenshots im Repository gespeichert.

| Kennzahl | Beobachteter Wert | Bezugsgrenze/Zeitraum |
|---|---:|---|
| Worker-Invocations accountweit | 523 | 100000/Tag, Today |
| Observability-Ereignisse accountweit | 472 | 200000/Tag, Today |
| PolitStreamRadar Invocations | 67 | letzte 24h, alle Versionen |
| PolitStreamRadar Subrequests | 127 | letzte 24h, alle Versionen |
| Asset-Requests / Cache-Hit-Rate | 58 / 100 % | letzte 24h |
| Worker-Fehler / Asset-4xx / Asset-5xx | 0 / 0 / 0 | letzte 24h |
| CPU P50 / P90 / P99 / P99.9 | 2.61 / 3.16 / 4.16 / 4.16 ms | Diagramm alle Versionen; Free CPU 10 ms |
| Aktiver Deployment-Median CPU | 4.4 ms | Version 38a1bddf, nur ein Aufruf laut Versionsdiagramm |
| Speicher P50 / P90 / P99 / P99.9 | 2.70 / 2.85 / 2.87 / 2.87 MB | Diagramm; Free Isolate 128 MB |
| Wall Time P99 / Request Duration P99 | 122 / 122 ms | Diagramm |
| KV Reads / Writes accountweit | 20 / 194 | 100000 / 1000 pro Tag, 11.12. bisher |
| KV Deletes / Lists / Speicher | 0 / 0 / 327 KB | 11.12. bisher / aktuell |
| D1 Datenbanken | 7 | 10 |
| D1 gelesene / geschriebene Zeilen accountweit | ca. 1150 / 20 | 5 Mio. / 100000 pro Tag, 11.12. bisher |
| D1 Gesamtspeicher | 548.86 KB | 5 GB |
| PolitStreamRadar D1 | 20 Queries, 20 Reads, 20 Writes, 73.73 KB | 11.12. bisher |

Rechnerisch derzeit 99477 Worker-Invocations und 806 KV-Writes frei im angezeigten Kontingenttag. Der vorgesehene (deaktivierte) 5-Minuten-Cron kann maximal 288 reguläre Feed-Writes pro 24h hinzufügen; Momentaufnahme 194 + 288 = 482 bzw. 48.2 % des Tageslimits ist nur ein hypothetischer Vergleich, kein vollständiger Tagesverbrauch oder zugesicherter Puffer. KV-Writes vorrangig beobachten, keine bestehenden Grenzen verändern, keine weitere Datenbank erforderlich. Private Testpfade und künftige öffentliche Sammlung nicht gleichzeitig als zulässig voraussetzen. Provider-Kontingente, Besucherabrufe und sonstige Account-Nutzung sind separat zu berücksichtigen.

Dashboard-Teil abgeschlossen: aktuelle Free-Reserven ausreichend, kein Upgrade angezeigt oder erforderlich anhand dieser Stichprobe. Kein Nachweis von CPU-Maxima, belastbaren Spitzenperzentilen oder Lastfähigkeit: wenige Aufrufe, ältere Deployment-Versionen, keine Zuordnung des aktiven Cloudflare-Deployment-IDs zum aktuellen Git-HEAD, keine maximale Feed-Größe unter Edge-Laufzeit getestet. Prozentwerte gegen das CPU-Limit sind nur ein Vergleich der angezeigten Perzentile, keine Garantie; der Speicherwert ist nicht ein Nachweis des maximalen Isolate-Verbrauchs. Accountweites Access-Opt-in in Übersicht aus; projektspezifische Access-Wirksamkeit daraus weder bestätigt noch widerlegt. Kein öffentlicher Betrieb, keine Sammlung, keine zusätzlichen Runner, kein Deployment.

Nächster technischer Abschluss: genau ein begrenzter geschützter synthetischer Edge-Nachweis für Feed-Auslieferung/CPU-Spitzen, Access- und KV/D1-Fehlerpfade, mit vorheriger ausdrücklicher Deployment-/Testfreigabe und festem Requestbudget, ohne Provider-Aufrufe oder produktive Datenänderung. Falls nicht durchführbar, als Blocker dokumentieren statt allgemeine Qualitätsrunden zu wiederholen. Vollständige native Suite im regulären Checkout bleibt ausstehend; keine neue Testbehauptung in dieser Dokumentationsrunde. Rechtliche Anfragen ausdrücklich unversendet, Betreiberangaben später. Freigabe und Sammlung bleiben gesperrt.

## G. Protected synthetic Edge execution (11.12.2026)

Eight of eight functional cases passed in actual protected Cloudflare execution, including the 2,000,000-byte repeated/unique archive and HEAD cases and safe rejection of oversize/corrupt fixtures. Missing and KV failure are simulated adapter paths. Migration 0007 applied and registered by isolated Wrangler run; five TTL keys uploaded; temporary activation removed as shown by operator. All three release flags remain false. See [detailed execution evidence](edge-proof.md#execution-evidence--11122026-supersedes-prepared-only-status-above). No individual CPU/memory measurements: historical Invocations displayed No events found. Earlier dashboard percentiles are not substitutes. Conservative CPU margin and maximum memory remain unverified; no long-term capacity or real storage outage claim. Second unauthenticated feed result not supplied, exact Git deployment SHA not displayed. No public release, no collection, no extra test or runner. No further general review or test repetitions.
