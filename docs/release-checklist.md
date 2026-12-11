# Freigabecheck – Veröffentlichung gesperrt
- [x] Stabile Medien-IDs, Originalquellen, Fehlerstatus, 15-Minuten-Live-Frische, 24-Stunden-Metadaten-Frische bei Rotation
- [x] Mobile Basis, Tastaturfokus, reduzierte Bewegung, Sprunglink, PWA-Manifest und Offline-Hinweis (keine Offline-Live-Daten)
- [x] Titel, Beschreibung, OG-Metadaten; sitemap review generator (PUBLIC_ORIGIN; npm run seo:review)
- [ ] Echte Domain/Origin prüfen, canonical, OG-Bild, robots und Sitemap erst bei ausdrücklicher Freigabe aktivieren
- [ ] Betreiberangaben, Impressum, Datenschutz, Meldeweg, Anbieterbedingungen und medienrechtliche Einordnung
- [ ] Zentrale WEBSITE-STANDARDS.md des Netzwerks beschaffen und abgleichen (bislang nicht zugänglich)
- [ ] Cloudflare Free, KV, Secrets, CPU/Wall-Time, echte API-Antworten, Browser und PWA testen
- [ ] Monitoring-Automation und Alarmweg einrichten; Quellenstatus im Feed vorhanden
- [ ] Vollständige Node-Testausführung und öffentliche Freigabe ausdrücklich bestätigen
Kein Produktivdeployment, keine bezahlten Dienste, keine zusätzlichen Runner. Die PWA enthält keine Push-Zustellung; Service Worker speichert keine Feeds oder fremden Videos. Indexierungssperre bleibt erhalten.

## Historische Phase 6
- [x] Statische Kanalansichten mit eigener URL, Titel und noindex; Kanal- und Zeitfilter
- [x] Separater Abgleich bekannter YouTube-Live-/Upcoming-/Atom-IDs; maximal 100 IDs in zwei Anfragen
- [x] WebSub-Callback vorbereitet, standardmäßig deaktiviert; Authentizität und Body-Limit geprüft
- [ ] WebSub mit echtem Google-Hub, Secret-Signatur, Abonnements und Lease-Verlängerung testen; Rate-Limit/Replay-Risiko unter realer Last prüfen
- [ ] Echte API- und Cloudflare-CPU-Tests, vollständige Browserprüfung und Betreiberangaben vor Aktivierung

## Historische Phase 7
- [x] D1-Schema, begrenzte Live-Suche, Lease-Erneuerungslogik, atomare Replay-Deduplizierung und Verzeichnissuche vorbereitet
- [ ] D1-Migration im tatsächlichen Free-Konto und Quoten prüfen; Hub-Challenge, HMAC, Abbestellen, Secret-Rotation, Replay- und Überlasttests ausführen
- [ ] Echte Datenabrufe aller Quellen, CPU-Limits, vollständiger Node- und Browser-Test; Freigabesperre bleibt bestehen

## Historische Phase 8
- [x] 50 recherchierte Profile, Twitch-Live-Abgleich, WebSub-Abmeldelogik, semantische Replay-Deduplizierung
- [x] Lokaler Preflight, Health-Endpunkt, Monitoring-Skript und Free-Einrichtungsanleitung vorbereitet
- [ ] Vollständige Sicherheitsprüfung, API-/Hub-/D1-/CPU-/Browser-Tests und vollständiger Node-Lauf; tatsächliche Standardsdatei, rechtliche Pflichtseiten, Monitoring und Freigabe offen

## Historische Phase 9
- [x] 60 recherchierte Profile, Replay-Receipt-Migration, 5-Minuten-Cron vorbereitet, rechtliche Entwürfe, lokale Standards-Prüfliste
- [x] Beispielkonfiguration deaktiviert workers.dev und Preview-URLs; WebSub/Discovery false; keine aktive Konfiguration
- [ ] Betreiberangaben/Meldeadresse/Rechtsprüfung, zentrale Standardsdatei, vollständige Node-Testsuite, D1-Migrations-/Hub-/API-/CPU-/Browser-Tests, accountweite Quoten und ausdrückliche Freigabe

- [x] Migration 0004 und Regressionstest zur einmaligen Verarbeitung eines Hinweises ergänzt; echte D1-Ausführung weiterhin offen.

## Historische Phase 10
- [x] 75 belegte Plattformzuordnungen; Teil-Revalidierung dokumentiert
- [x] Worker-Freigabesicherung, Cron-Lease, Monitor-Frischeprüfung und Regressionstests ergänzt
- [ ] Alle Altprofile über offizielle APIs prüfen; vollständige Testsuite, echte Worker-/D1-/CPU-/Browser-/Hub-Tests, rechtliche Freigabe, zentralen Website-Standard, externe Überwachung und ausdrückliche Produktivfreigabe abschließen

## Historische Phase 11
- [x] 81 belegte Profile, API-Audit und explizite YouTube-Seitengröße, getrennte Twitch-Live-Abfrage ohne redundante Stream-Abfrage im Worker-Import, API-Konfigurationsstatus in Health
- [ ] Audit mit echten Zugangsdaten für alle Profile, Identitätsabweichungen redaktionell prüfen, reale CPU-/D1-/Browser-/Hub-Tests, zentrale Standardsdatei, Rechtsprüfung und externe Überwachung vor Freigabe. Keine Produktionsaktivierung.

## Aktueller Freigabestand
- [x] 78 Plattformprofile (64 YouTube, 14 Twitch), 73 Creators; Filter und Registry bereinigt.
- [x] D1-Migrationen und geschützte Einzeltests für YouTube/Twitch laut Betreiber erfolgreich.
- [x] Geschützter gemeinsamer echter Stichprobenabruf laut Betreiber am 10.12.2026 erfolgreich: 4/4 Profile, 58 Inhalte, 0 Fehler.
- [x] Geschütztes vollständiges Identitätsaudit vorbereitet.
- [ ] Geschütztes vollständiges Audit tatsächlich ausführen, alle Quellenidentitäten und redaktionelle Eignung prüfen; offengelegten Deploy-Hook absichern.
- [ ] Vollständige Node-/Browser-/CPU-/Kontingentprüfung, rechtliche Freigabe und ausdrückliche öffentliche Freigabe. Automatische Abrufe bleiben deaktiviert.

## Nachprüfung vom 10.12.2026
- [x] Echter geschützter Identitätsaudit: 78 Profile, 68 resolved, 7 name_review, 3 not_returned; vier Provider-Requests.
- [x] Sieben API-Namen angeglichen, elf stabile Twitch-Account-IDs hinterlegt, drei nicht aufgelöste Twitch-Profile deaktiviert (75 aktive Profile).
- [x] Erste Ressourcenstichprobe dokumentiert (Median 1,89 ms, null Fehler); keine vollständige Lastprüfung.
- [x] Erneutes geschütztes Audit aller 75 aktiven Profile laut Betreiber erfolgreich: 64 YouTube, 11 Twitch, null review/failed, vier Provider-Anfragen.
- [x] Manuelle private Feed-Vorschau vorbereitet.
- [ ] Echte geschützte Feed-Vorschau, Browser-/CPU-/Wall-Time-Prüfung. Nicht aufgelöste Profile vor eventueller Reaktivierung separat verifizieren. Redaktionelle Eignung, Last-/Kontingentprüfung, Hook-Rotation und Freigabe bleiben offen.

## Private Vorschau – 10.12.2026
- [x] Echte erste Feed-Vorschau laut Betreiber: preview_connected, 58 Inhalte, 4/4 Quellen.
- [x] Kompakte Karten, deutsche Zeit, Plattformkennzeichen, lokale Filter und begrenzte manuelle Gruppen implementiert.
- [ ] Neue Darstellung im echten Browser prüfen, Original-Linkziele stichprobenartig öffnen, erweiterte Gruppe und Ressourcen messen.
- [ ] Hook-Rotation, redaktionelle Eignung, vollständige Testsuite und Last-/Kontingentprüfung, ausdrückliche Freigabe. workers_dev=false und preview_urls=false bleiben unverändert.

## Erweiterter Abruf – 10.12.2026
- [x] Erweiterte Darstellung und YouTube 8/8 laut Betreiber; Twitch 0/5, 119 Inhalte; Ressourcenstichprobe dokumentiert.
- [x] Live-/Archiv-Entkopplung, begrenzte Pagination und sichere Twitch-Diagnosen implementiert.
- [ ] Erneuter echter geschützter Gruppenabruf und isolierte CPU-/Wall-Time-Messung, vollständige Testsuite und Freigabe offen.

## Erfolgreicher Wiederholungstest und gemeinsamer Feed
- [x] Gruppe 1 nach Twitch-Reparatur echt erfolgreich: 13/13, 195 Inhalte, ein Live-Treffer, 20/20 Twitch-Diagnosen ok.
- [x] Gemeinsame geschützte Vorschau mit acht disjunkten manuellen Gruppen und lokalen Filtern vorbereitet.
- [ ] Echte Gruppen 2–8, neuer Ressourcencheck, geschützter Gesamtfeed-Browsertest und accountweite Kontingente. Vollständige Testsuite, rechtliche/redaktionelle Prüfung und Freigabe bleiben offen.

## Gesamtfeed und CPU
- [x] Echter Gesamtfeed 75/75, 8/8, 1063 Inhalte, 0 Fehler.
- [x] CPU-Optimierung und manuelle Ein-Klick-Aktualisierung vorbereitet; private KV-Speicherung hinter deaktiviertem Flag.
- [ ] Echter CPU-Test nach Optimierung (vorher Median 11,83 ms), KV-Restkontingent und private Speicherprüfung, vollständige Testsuite und Freigabe.

## Zweite CPU-Optimierung
- [x] Median 8,87 ms (b4ec38a6) und aggregierte Ressourcenmessung dokumentiert.
- [x] Browser-Sortierung für JSON-Gruppen, lazy HTML-Zeitformatter und leere Historie optimiert.
- [ ] Neuer vollständiger Ein-Klick-Echttest, isolierte CPU-Verteilung (Median möglichst <5 ms, Spitzen prüfen); KV bleibt deaktiviert.

## CPU-schonender Vergleichsmodus
- [x] 8a7f2768 Median 8,61 ms und Ressourcenmessung dokumentiert.
- [x] 20 providerreine Gruppen, Ein-Klick-Abruf und KV-Ausschluss vorbereitet.
- [ ] Echtprüfung 20/20, 75/75, CPU-Median möglichst <5 ms, Spitzen und Laufzeit, accountweite Quoten. KV und öffentliche Freigabe bleiben deaktiviert.

## Lean-Persistenz
- [x] Echter Lean-Abruf 20/20, 75/75, 1063 Inhalte, Median 5,57 ms, 0 Fehler dokumentiert.
- [x] Versionierte Snapshots und atomare Quotenbegrenzung vorbereitet, separates Flag standardmäßig aus.
- [ ] Migration 0006 auf bestehender D1 separat freigeben/anwenden, Kontoquoten und CPU-Spitzen prüfen, kontrollierten echten Schreib-/Lesetest durchführen. Keine automatische Sammlung oder öffentliche Freigabe.

## Aktueller Stand – kontrollierte Lean-KV-Echtprüfung (10.12.2026)
Dieser Abschnitt aktualisiert die vorherigen historischen offenen Punkte zur Lean-Persistenz.
- [x] Deployment 11eefcca Ready, manuelle D1-Migration 0006 und 40 initialisierte Zähler bestätigt.
- [x] Accountweite Worker-/KV-/D1-Free-Kontingente vor Test ausreichend; Access-All-traffic und persönliche Allow-Regel in Dashboard bestätigt.
- [x] Separate geschützte KV-Aktivierung laut Betreiber, Deployment 866e1e91.
- [x] Echter Speicher- und Wiederherstellungstest jeweils 20/20 Gruppen, 75/75 Profile, 1063 Inhalte, 0 Fehler.
- [x] D1-Zähler read/write jeweils 20 Gruppen, Summe 20, Min/Max 1 laut Betreiber; accountweite KV-Reads +20, Writes +23 (3 nicht zugeordnet).
- [x] CPU-Median 6,39 ms nach Speichern und 4,28 ms gemischt nach Laden dokumentiert; Versionsaufrufe 20→40, 0 % Fehlerrate.
- [ ] Isolierten Provider-Nullabruf beim Laden, operationstypische CPU-Verteilung/p95/max und realen Ablaufzeit-Test bestätigen; keine unnötigen Provider-Abrufe.
- [ ] Vollständige native Testsuite, unabhängiger Access-Negativtest, Hook-Rotation falls noch offen, rechtliche/redaktionelle Prüfung sowie ausdrückliche Freigabe.
- [ ] Vor jeder Automatisierung gesonderte Kapazitäts-/Kontingentprüfung und explizite Genehmigung. Keine automatische Sammlung oder öffentliche Freigabe.

## KV-Ladediagnose
- [x] Fünf isolierte GETs vermessen, CPU 3/6/4/3/4 ms, Median 4, max 6; ursprüngliche Ladefehler dokumentiert.
- [x] Gezieltes KV-Nachladen, differenzierte Diagnose, einmalige begrenzte Wiederholung und Wrangler-Logs vorbereitet.
- [x] Geschützte Echtprüfung der verbesserten Wiederherstellung (a386b197): 20/20 HTTP 200, 75/75 Profile, 1054 Inhalte, keine Retries; Host-Statistik nur Access. Details unten.

## Aktueller Stand – Recovery-Echttest a386b197 (10.12.2026)
Aktualisiert die historischen offenen Punkte zur reinen KV-Ladeprüfung und den beiden Access-Routen.
- [x] Deployment, KV-Flag, Freigabe-/Discovery-/WebSub-Flags und dauerhafte Observability bestätigt.
- [x] Vollständige Wiederherstellung, alle 20 HTTP 200 beim ersten Versuch, alle 75 Quellen, 1054 Inhalte, keine Fehler.
- [x] Isolierte Laderunde: CPU min 1, median 2, mean 2,35, p95 3 (nearest rank), max 6 ms; n=20. Kein Lasttest.
- [x] Versionsbezogene Host-Statistik: 22 Invocations, 42 Subrequests, 22 Access, keine Google-/Twitch-/OAuth-Einträge, 0 Fehler, 2,8 ms Median.
- [x] Unangemeldete Vorschau und Snapshot-GET HTTP 302 zum Access-Host bestätigt (Snapshot laut Betreiber).
- [ ] Echter Retry-/Nachladefall, exakter Ablauf-/ID-Diff, Lastprüfung inkl. Provider-Refresh-Spitzen und aktuelle accountweite Quoten; ursprüngliche Ladefehlerursache offen.
- [ ] Vollständige native Node-/Browser-/JWT-Tests, weitere Sicherheitsprüfung, Hook-Rotation falls offen, rechtliche/redaktionelle Prüfung.
- [ ] Gesonderte ausdrückliche Genehmigung vor Automatisierung oder öffentlicher Freigabe; beide bleiben deaktiviert. Keine zusätzlichen Runner oder Kosten.

## Private UI – erste Designphase
- [x] Nativer SQLite-Kontingenttest unter Node 22: 1/1 bestanden, drei Quelldateien hashverifiziert.
- [x] Responsive private Vorschau, System/Hell/Dunkel, Sprung-/Nach-oben-Link, Feed-Kennzahlen und klare KV-Bedienung umgesetzt.
- [x] 49 gezielte simulierte JS-Regressionstests und HTML-/Script-Integrationsprüfung bestanden.
- [ ] Echter geschützter Browser-Test (mobil/desktop, Tastatur, Theme, Kontrast, Screenreader), CPU- und Ressourcenprüfung, vollständige native Node-/JWT-Tests.
- [ ] Zentrale WEBSITE-STANDARDS.md, Rechts-/Providerbedingungen und ausdrückliche Freigabe. Keine externen Thumbnails/Einbettungen, automatische Sammlung oder öffentliche Freigabe aktiviert.

## Deploymentfeste private Lean-KV-Aktivierung
- [x] Fehler private_storage_disabled nach Design-Deployment auf fehlendes Laufzeitflag eingegrenzt; Betreiber hat Dashboard-Flag wiederhergestellt.
- [x] Genehmigte private Lean-Aktivierung explizit in wrangler.jsonc hinterlegt; Runtime-Fail-closed, Beispielkonfiguration, Freigabe-/Sammlungssperren, Access-Logik und Quoten unverändert.
- [x] Regressionstests für Produktionskonfiguration, Sperren, Bindings, Observability und Secrets-Trennung ergänzt.
- [ ] Nächstes geschütztes Deployment und Flag-Persistenz real bestätigen, Access-Negativtest und Browserprüfung durchführen; nur gültige vorhandene Snapshots laden. Kein automatischer oder öffentlicher Betrieb.

## Design-Echttest und Phase 2
- [x] Designversion f76c297f: 20/20 HTTP 200, 75/75 Quellen, 1054 Inhalte, null Wiederholungen/Fehler.
- [x] Desktop-Karten, Hellmodus, dunkle Systemdarstellung und mobile Chrome-Grunddarstellung bestätigt; Betreiber hat mobile Karten betrachtet.
- [x] Versionsmedian 2,28 ms; Aggregat über zwei Versionen 23 Invocations, 43 Subrequests, 23 Access, 0 Fehler, 103 ms Wall Time, 100 % Asset-Cache-Hit; keine Provider-Hosts sichtbar.
- [x] Phase 2: standardmäßig eingeklappte technische Verwaltung, sichtbarer KV-Ladebutton, Schnellfilter und Reset, Plattformkennzeichen, deutsche Zahlen und ausgerichtete Karten.
- [x] 45 gezielte simulierte JS-Testcallbacks einschließlich 3 neuer Tests und HTML-/Script-Integration bestanden.
- [ ] Dauerhafte Wrangler-Flag-Persistenz nach Code-Deployment, Access-Negativtest der neuen Version, Phase-2-Browserprüfung und isolierte CPU-Spitzen.
- [ ] Manuelle Tastatur-/Such-/Plattform-/Kanal-/Leerzustands-/Reset-Tests, vollständige WCAG-/Screenreader-/Kontrastprüfung, echter Smartphone-Test, vollständige native Node-/JWT-Suite und rechtliche Freigabe.
- [ ] Automatische Sammlung und öffentliche Freigabe bleiben gesperrt; keine zusätzlichen Runner oder Kosten.

## Design 2.0 – Echttest 11.12.2026
Aktualisiert die bisherigen offenen Punkte nur in dem hier bestätigten Umfang.
- [x] Reguläres Code-Deployment mit dauerhaftem PSR_LEAN_KV_ENABLED=true; übrige drei Flags false, fünf Secrets vorhanden.
- [x] Access-Konfiguration laut Betreiber bestätigt; nach Routingfehler 1042 und erneuter Production-Aktivierung beide unangemeldeten GET-Routen HTTP 302 zur Access-Anmeldung laut Betreiber.
- [x] 20/20 Gruppen, 75/75 Quellen, 1.054 Inhalte, keine angezeigten Ladefehler; einzelne HTTP-/Retry-Werte nicht separat sichtbar.
- [x] Kompakte Desktop-Ansicht und mobile Grundansicht 390 x 844 in Chrome, rote/violette Plattformkennzeichen, deutsche Zahlen, Linkausrichtung und standardmäßig geschlossene Verwaltung sichtbar.
- [x] Aufzeichnungen 245 Treffer und Kombination Twitch 102 Treffer; Gesamtbestand erhalten.
- [x] Aktive Version 07fd8780: Median 1,82 ms, 83 ms Wall, 21 Invocations, 41 Subrequests, 21 Access, 0 Worker-Fehler, 100 % Asset-Cache-Hit, keine Provider-Hosts im sichtbaren Zeitfenster.
- [ ] Dauerhafte Routingursache 1042 und CSP-Initiator (blockierte Fonts/Stylesheet), CSP unverändert; einzelne CPU-Spitzen und aktuelle accountweite Quoten.
- [ ] Weitere Schnellfilter, Suche, Kanal, Reset, Pagination, Tastatur, Hell-/Dunkelwechsel der neuen Version, mobile Karten, echte Geräte, WCAG/Screenreader/Kontrast und vollständige native Node-/JWT-/Browser-Tests.
- [ ] Rechtliche/redaktionelle Freigabe, zentrale Standards, weitere technische Nachweise gemäß Audit; automatische Sammlung und öffentliche Freigabe bleiben gesperrt.

## Routing/CSP – sichere private Erreichbarkeit
- [x] Dokumentierter Konflikt workers_dev=false vs. bestehende private Production-Adresse identifiziert; aktive Konfiguration auf true gesetzt, Beispielkonfiguration false, Preview-URLs und Freigabe-/Sammlungssperren unverändert.
- [x] 9 isolierte Routing-/HTML-/CSP-/Konfigurationsprüfungen, 4 native RSA/JWT-Prüfungen bestanden.
- [x] Explizites font-src 'none' ohne Lockerung; in geprüften Vorschauvarianten keine externen Font-/Stylesheet-Abhängigkeiten.
- [ ] Vor geschütztem Deployment Access All traffic und persönliche Allow-Regel prüfen; nur bei Bestätigung deployen. Nach Ready beide GET-Negativtests (302 zum erwarteten Access-Host) bestätigen, keine Feed-Abrufe. Bei Abweichung Adresse deaktivieren, Flag dauerhaft auf false zurücksetzen.
- [ ] Reale dauerhafte Routing-Persistenz, genaue Ursache Dashboard-/Edge-Abweichung, CSP-Initiator im erweiterungsfreien Browser, vollständige native Suite und übrige Freigabeblocker bleiben offen.

## Routing-Echttest 11.12.2026
- [x] Geschütztes Deployment 55403532: Access-Konfiguration erhalten, Production-Adresse und KV-Flag erhalten, beide unangemeldeten GETs laut Betreiber ohne manuelle Reaktivierung HTTP 302 zum erwarteten Access-Host.
- [x] Erneute statische Prüfung von sieben relevanten Quell-/Assetdateien ohne externe Font-Verweise; CSP unverändert streng.
- [ ] Browser-Initiator der historischen CSP-Meldungen: auf Betreiberwunsch zurückgestellt, kein Blocker für weitere private Entwicklung; vor öffentlicher Freigabe erneut beurteilen. Historische Edge-Abweichung, vollständige Testsuite, weitere technische und rechtliche Freigabeprüfungen weiterhin offen.

## Lokale Qualitätsrunde 11.12.2026
- [x] Unnötiges Minuten-Neurendern/Fokusverlust, Reset bei Leerzeichen, Tastatur-Pagination und unterscheidbare Linknamen verbessert; kontrollierte Bedienrahmen und aktiver Schnellfilter optisch deutlicher.
- [x] 61 unterschiedliche gezielte simulierte JS-Callbacks inkl. 4 neuer Tests; 4 Offline-Chromium-DOM-/Tastaturszenarien mit exakten Funktionsauszügen und minimaler Fixture; 1 nativer SQLite-Test mit Git-Hash-Abgleich bestanden.
- [x] Worker-/JWT-/CSP-/Wrangler-/Quota-/Storage-Module und Provider-Retry-Pfad unverändert; keine externen Abfragen, kein Deployment.
- [ ] Vollständiger nativer Checkout/npm test/Preflight (DNS-Blockade in Sandbox), komplette lokale Vollseiten-Browser-Fixture, WCAG/Screenreader, weitere Status-/TTL-/Lastprüfungen, reale CPU-Spitzen und übrige technische/rechtliche Freigabeblocker.
- [ ] Öffentliche Freigabe und automatische Sammlung bleiben gesperrt.

## Vollseiten-Browser-Fixture 11.12.2026
- [x] Fehlende/abgelaufene Gruppen korrekt zählen, abgelaufene Erfolgsbeschriftung korrigieren, lokale Freshness beim Sichtbarwerden, ungültige Payloads vor Anzeige verwerfen.
- [x] 70 gezielte simulierte JS-Callbacks inkl. 5 neuer Fälle und unveränderter Routing-/Konfigurationsregressionen, 1 nativer SQLite-Test bestanden.
- [x] 7 reale Chromium-Vollseiten-Szenarien mit vollständigem Original-HTML/CSS/JS, synthetischen Daten, virtueller Uhr, gemocktem Fetch und Meta-CSP; 15 Theme-/Viewport-Kombinationen ohne horizontalen Überlauf; Filter/Skip-Link/Tastatur/Pagination/Ablauf und Retry abgedeckt.
- [x] Reproduzierbare lokale Testdateien und Anleitung hinzugefügt; tatsächlich ausgeführte Python-Testdatei per Git-Blob verifiziert.
- [ ] Vollständige native Suite und Default-Fixture-Export (bisher Syntaxprüfung; Browsertest mit exakt übertragener --fixture-Datei), echtes HTTP-/Access-/KV-/D1-E2E, vollständige WCAG-/Screenreader-/Profilpersistenzprüfung, reale CPU-Spitzen und TTL-/Lastmessung, übrige rechtliche/redaktionelle Freigabeblocker. CSP-Historie weiterhin offen.
- [ ] Öffentliche Freigabe und automatische Sammlung bleiben gesperrt. Kein weiterer manueller Betreibertest für diese lokale Runde erforderlich.

## Betriebsstabilität und Ressourcenplanung 11.12.2026
- [x] Health-Abgleich gegen aktuelle Registry, fehlende/doppelte/fremde Quellen und unklare Live-/API-Metriken fail closed; Monitor verlangt konsistente Coverage.
- [x] Begrenzte unabhängige Discovery-Slot-Bereinigung für künftigen Betrieb, kein neuer Provider-Aufruf; reale lokale SQLite-Prüfung.
- [x] Aktive private Wrangler-Konfiguration im Preflight, Migration 0006 und Offline-Browserwerkzeuge, 78 Registry-/73 Creator-Seiten lokal überprüft.
- [x] 17 native Tests und 11 isolierte Worker-/Gate-/Routing-Prüfungen bestanden; 19 neue permanente Testfälle; reproduzierbare Ressourcenplanung getrennt nach privatem und künftigem Szenario.
- [ ] Zentrale WEBSITE-STANDARDS.md nicht im Repository; vollständiger Abgleich offen. Vollständige native Suite/Default-Exporter, echte Edge-/KV-/D1-/CPU-Spitzen-/Lastprüfung, aktuelle accountweite Reserven und sichere Strategie für nichtpersistente Testpfade, WCAG/Screenreader sowie rechtliche/redaktionelle/SEO-/Plattformfreigaben bleiben offen.
- [ ] Keine öffentliche Freigabe, keine automatische Sammlung, keine neuen Runner oder Kosten; keine Betreiberaufgabe zur lokalen Runde nötig. Details in docs/operational-readiness.md.

## Speicherresilienz 11.12.2026
- [x] Strikte Snapshot-/Inhaltszeitstempel und Identitätsfelder, UTF-8-Leselimit beider privaten Formate, korrekte Invalid-Diagnose statt Transportfehler.
- [x] Künftige Feed-Aktualisierung kann beschädigte/weit zukunftsdatierte Daten sicher neu aufbauen; UTF-8-Bytegrenze, Archiv-Metadaten bei Größe priorisiert, aktive Daten nicht abgeschnitten; Fehler ersetzen keine alten Bytes im lokalen Modell.
- [x] 16 native Node-Tests inkl. 2 SQLite-Prüfungen, 4 isolierte Worker-Callbacks, 11 neue permanente Tests; 30 simulierte UTC-Tage/37200 Hauptlauf-Zulassungsversuche/40 feste Zeilen.
- [x] Nichtpersistente Pro-Aufruf-Budgets geprüft; keine Funktion abgeschaltet und keine Limits erhöht.
- [ ] Gemeinsame Tageskontingente nichtpersistenter Testpfade, tatsächliche kontoübergreifende Reserven/CPU-/D1-/KV-Last, vollständige native Suite/Browser-/HTTP-E2E, Validierung der künftigen öffentlichen Feed-Auslieferung, zentrale Standards/WCAG/Rechts-/Plattformfreigabe offen.
- [ ] Keine öffentliche Freigabe, automatische Sammlung oder weitere Deployments; keine zusätzlichen Runner.
