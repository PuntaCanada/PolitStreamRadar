# PolitStreamRadar

Alle Streams. Zwei Plattformen. Ein Feed.

Unveröffentlichtes deutschsprachiges Verzeichnis politischer Livestreams und Videos von YouTube und Twitch. Ausschließlich Original-Direktlinks, keine Kopien fremder Medien. Aufnahmekriterien: public/criteria.html. Keine politische Bewertung oder Empfehlung, keine Beispielinhalte im produktiven Feed.

## Betrieb und Datenquellen
Node.js 22+; npm test; npm run preflight; npm run audit:sources. Keine npm-Abhängigkeiten.
config/channels.json enthält 78 registrierte Plattformprofile von 73 Creators (64 YouTube, 14 Twitch; 75 aktiv, drei Twitch-Profile nach Audit deaktiviert), mit Creator-Zuordnung, Beleg, Prüfdatum und Aktivierungsstatus. public/data/channels.json ist der öffentliche Spiegel. Identitäten und Eignung vor Freigabe über offizielle APIs und redaktionell nachprüfen.
YouTube Data API v3: channels.list, playlistItems.list (bis 15 Uploads), videos.list. YOUTUBE_API_KEY für bestätigte Live-Daten erforderlich. Offizieller Atom-Feed als Fallback ohne bestätigten Live-Status. Neue Live-Starts außerhalb der Upload-Rotation können fehlen.
Twitch Helix: users, streams, videos (Archive), App-Token per Client Credentials. TWITCH_CLIENT_ID und TWITCH_CLIENT_SECRET ausschließlich als Worker-Secrets.
Keine Zugangsdaten einchecken. Fehler sichtbar machen; keine ungeprüfte Offline-Aussage. Keine unkontrollierten Scraper.

## Freigabestatus
Cloudflare Worker, KV und D1 sind eingerichtet; Migrationen 0001–0005 wurden laut Betreiber angewendet. Der Betreiber hat am 10.12.2026 erfolgreiche echte, geschützte Einzelverbindungstests für YouTube und Twitch bestätigt. Keine öffentliche Freigabe; RELEASE_APPROVED, WEBSUB_ENABLED und DISCOVERY_ENABLED bleiben false, Cron und öffentliche URLs bleiben in Wrangler deaktiviert. Geschützter gemeinsamer Stichprobentest: /_test/combined, nur mit gültigem Access-JWT und Same-Origin-POST, ohne Speicherung und ohne Feed-Veröffentlichung. Der Betreiber bestätigte am 10.12.2026 den echten kombinierten Abruf: combined_connected, YouTube 2/2 Profile und 30 Inhalte, Twitch 2/2 Profile und 28 Inhalte, keine Teilfehler oder Fehler, keine Live-Inhalte in der Stichprobe. Geschütztes Identitätsaudit /_test/audit am 10.12.2026 laut Betreiber ausgeführt: 78 geprüft, 68 resolved, 7 name_review, 3 not_returned, vier Provider-Anfragen. Sieben Namen korrigiert, elf API-bestätigte Twitch-IDs hinterlegt, drei nicht aufgelöste Twitch-Profile deaktiviert. Zweites geschütztes Audit am 10.12.2026 laut Betreiber erfolgreich: audit_resolved, 75/75 (64 YouTube, 11 Twitch), null Namensabweichungen, null Fehler, vier Provider-Anfragen. Geschützte manuelle Feed-Vorschau /_test/preview vorbereitet (je zwei aktive Profile, kein Speichern oder Cron); tatsächlicher Abruf, Browser- und Last-/Kontingentprüfung offen. Erste Ressourcenmessung: Median-CPU des aktiven Deployments 1,89 ms, 23 Aufrufe und 21 Subrequests über alle Versionen in einer Stunde, null Fehler. Details: docs/audit-2026-12-10.md. Die Anleitung steht in docs/free-setup.md.

## Kontingente und Verhalten
Vorgesehene Rotation: bis acht YouTube- und fünf Twitch-Profile je Lauf, zusätzlich gebündelte Twitch-Live-Prüfung aller aktiven Twitch-Profile. Fünf-Minuten-Cron ist nicht aktiviert. Details und Grenzen in docs/automation.md; accountweite Cloudflare- und API-Quoten sowie echte CPU-/Laufzeittests bleiben Freigabeblocker. Fehler und Frische pro Quelle getrennt; Live/Geplant ab 15 Minuten ohne Bestätigung ausgeblendet. Nicht-Live-Einträge maximal 24 Stunden sichtbar; technische ID-Tombstones bis 30 Tage. Keine garantierte Echtzeit-Abdeckung. Keine heuristische Multistream-Zuordnung.

## Standards und Freigabe
Budget 0 Euro, mobil, Dark/Light, Nach-oben, PWA, Sicherheitsheader, noindex bis Freigabe, Regressionstests ohne Zusatzpakete, keine neuen Runner. Zentrale WEBSITE-STANDARDS.md bisher nicht abrufbar. Betreiberangaben, Datenschutz, Meldeweg, Anbieterbedingungen, vollständige Tests und ausdrückliche Freigabe bleiben erforderlich. Details: docs/release-checklist.md, docs/legal-release.md, docs/monitoring.md und docs/security-review.md. Historische Entwicklungsstände sind in der Git-Historie nachvollziehbar.
