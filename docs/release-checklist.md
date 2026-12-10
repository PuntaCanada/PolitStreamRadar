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
