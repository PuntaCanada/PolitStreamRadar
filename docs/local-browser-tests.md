# Lokale Offline-Browser-Regression

Zweck: vollständige private Lean-Vorschau (HTML, CSS, JS) mit 20 synthetischen Gruppen, 75 Quellen und 1.054 Inhalten prüfen, ohne Cloudflare, YouTube oder Twitch aufzurufen. Keine CI-Integration, keine zusätzlichen Runner, keine Produktivdaten.

## Ausführung

Voraussetzungen: vorhandener Repository-Checkout, Node.js >=22, Python 3 mit bereits installiertem Playwright und lokal installiertem Chromium. Keine Installation oder Browser-Downloads durch die Skripte. Vom Repository-Wurzelverzeichnis:

```sh
python tools/preview-browser-regression.py
```

Optional explizites vorhandenes Chromium:

```sh
python tools/preview-browser-regression.py --chromium /usr/bin/chromium
```

Alternativ zunächst eine lokale Datei erzeugen und diese verwenden:

```sh
node tools/preview-browser-fixture.mjs > /tmp/psr-preview-fixture.json
python tools/preview-browser-regression.py --fixture /tmp/psr-preview-fixture.json
```

Nur selbst erzeugte, vertrauenswürdige lokale Fixture-Dateien verwenden. Nicht mit Produktionsantworten oder Zugangsdaten arbeiten. Kein Server nötig. Der Generator verwendet die echte GET-Vorschau, einen frisch lokal erzeugten RSA-Schlüssel und ausschließlich gemocktes JWKS; globaler Fetch ist gesperrt, Collector/Assets/KV/D1 würden bei Zugriff fehlschlagen. Der Browsertest rendert die generierte Seite mit set_content, setzt eine Meta-CSP aus den Response-Direktiven (ohne header-only frame-ancestors), kontrolliert Date.now und den lokalen Minuten-Callback, erlaubt ausschließlich simulierte GET-Snapshots im Fetch-Mock und blockiert jeden realen Seitenrequest. Kein Produktiv-Fetch und kein POST.

## Abdeckung

- Initialzustand, eingeklappte Verwaltung, Skip-Link, keine automatischen Abrufe.
- 20 explizite simulierte Snapshot-GETs, 75 Quellen, 1.054 Inhalte, sichere Textausgabe.
- Schnellfilter, Plattform/Kanal/Suche, unbekannter Status, leere Trefferliste und Reset.
- Hell, Dunkel, System (dunkles System) bei 1440/1024/768/390/320 px; Spalten und horizontaler Überlauf.
- Tastatur-Pagination, Fokus, 15-Minuten-/24-Stunden-Grenzen, Tab-Wiederanzeige und lokale Ablaufbeschriftung, manuelle Erholung nach 404.
- Ungültige Link-/Quellen-/Statusdaten, einmaliger simulierte KV-Retry nach 503, kein externer Request.

## Nachweis und Einschränkungen (11.12.2026)

Die Python-Testdatei wurde tatsächlich auf Chromium 144.0.7559.96 ausgeführt: sieben Szenarien bestanden, 27 gemockte GETs, keine echten Seitenrequests und keine Page-Errors. Vollständiges Original-HTML aus den Produktionsgeneratoren mit originaler reply-Funktion und festem Testnonce wurde hashverifiziert in die Sandbox übertragen; --fixture-Modus ausgeführt. Git-Blob der ausgeführten Python-Datei a91ca8e13ae81726f44cc329c1bd469f3edcca4f. Native Syntaxprüfung des Exporters erfolgreich, vollständige Default-Ausführung über alle Repository-Imports noch nicht belegt (kein vollständiger nativer Checkout in der Sandbox). Keine echte Browsernavigation oder HTTP-Header-Durchsetzung über einen Server, kein tatsächlicher Access-/KV-/D1-Transport, keine Profilpersistenzmessung oder vollständige WCAG-Konformitätsprüfung. Historische Font-CSP-Meldungen in der Betreiberumgebung bleiben separat offen. Die Tests sind ausschließlich lokal; sie autorisieren keine Veröffentlichung oder automatische Sammlung.
