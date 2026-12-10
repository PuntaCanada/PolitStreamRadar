# PolitStreamRadar

Alle Streams. Alle Plattformen. Ein Feed.

Unveröffentlichte Grundversion eines deutschsprachigen Verzeichnisses politischer Streams und Videos. Ausschließlich Original-Direktlinks, keine Kopien fremder Medien. Konservative, rechte und andere politische Positionen nicht pauschal gleichsetzen; öffentlich nachvollziehbare Aufnahmekriterien, keine rechtswidrigen Inhalte. Keine Beispielinhalte im produktiven Feed.

## Betrieb
Node.js 22+; npm test; npm run update; Verzeichnis public/ statisch bereitstellen. Keine npm-Abhängigkeiten.
config/channels.json enthält recherchierte Kanäle mit YouTube-ID bzw. Twitch-Login, Creator-Zuordnung, Beleg, Prüfdatum und Aktivierungsstatus. public/data/channels.json ist der öffentliche Spiegel. Kriterien: public/criteria.html.
YouTube Data API v3: channels.list, playlistItems.list (Uploads), videos.list. YOUTUBE_API_KEY für bestätigten Live-Status erforderlich; offizieller Atom-Feed als Fallback ohne Schlüssel. Beschränkte Abdeckung der jüngsten 15 Playlist-Einträge; geplante/live Videos, die dort noch nicht gelistet sind, fehlen.
Twitch Helix: users, streams, videos (Archive). TWITCH_CLIENT_ID und TWITCH_CLIENT_SECRET erforderlich.
Kick: offizieller v2-Livestream-Endpunkt dokumentiert (https://github.com/KickEngineering/KickDevDocs/blob/main/apis/livestreams.md); Adapter für Live-Abruf mit UUID und begrenzter Cursor-Paginierung implementiert; Live-Test mit App-Token steht aus. Kein inoffizieller VOD-Scraper.
Keine Zugangsdaten einchecken. Fehler pro Quelle ohne Geheimnisse anzeigen; keine Live-Anzeige aus fehlerhaftem Abruf. Keine unkontrollierten Scraper.

## Freigabestatus
44 recherchierte Plattformprofile, davon 44 für Abrufe konfiguriert; keine API-Zugangsdaten, kein Zeitplan, keine Cloudflare-Veröffentlichung. Vor Veröffentlichung rechtliche Pflichtseiten mit tatsächlichen Betreiberdaten ergänzen, Nutzungsbedingungen und API-Kontingente prüfen, Datenschutz und Meldeverfahren umsetzen. Keine heuristische Zusammenführung unterschiedlicher Plattformen ohne eindeutige Zuordnung. IDs bleiben beim Wechsel Live/Archiv gleich, sofern Plattform-ID vorhanden; nicht mehr verfügbare Inhalte werden nicht umgeleitet. Technische ID-Tombstones werden bis zu 30 Tage gehalten; eine dauerhaft verfügbare Historie ist nicht garantiert.

## Standards
Budget 0 Euro, mobil, Dark/Light, Nach-oben, Sicherheitsheader, Tests ohne Zusatzpakete, keine neuen Runner. Zentrale WEBSITE-STANDARDS.md bisher nicht abrufbar; Abgleich vor Veröffentlichung. Kein produktiver Rollout ohne Tests, Quellenprüfung und Betreiberangaben.

## Kontingente und Fehler
YouTube: channels.list und videos.list in 50er-Batches, Upload-Playlist je Kanal; geschätzt maximal 23 Einheiten pro vollständigem Lauf bei elf YouTube-Kanälen (max. 100 pro Lauf, kein search.list). Bei einem Lauf alle zehn Minuten maximal 3312 Einheiten/Tag, ohne andere Projektzugriffe oder Fehlerwiederholungen. Tatsächliches Tagesbudget und API-Regeln prüfen: https://developers.google.com/youtube/data/determine_quota_cost. Der Updater ist nicht geplant. Twitch: users/streams bis 100 Nutzer gebündelt, Videoabruf pro Nutzer; Token je Lauf. Fehlerhafte Quellen zeigen keine alten Live- oder Video-Einträge; Zeit des letzten erfolgreichen Abrufs bleibt erhalten. Frontend unterdrückt Live/Geplant ab 15 Minuten ohne neuen Abruf. Kein dauerhafter API-Datenspeicher ohne Prüfung der Plattformbedingungen.

## Phase 3
Lokale Favoriten, explizit bestätigte Multistream-Gruppen (anfangs leer), Kick-Live-Adapter und regelmäßiges Neuladen des vorhandenen JSON im Browser. Automatisierungsplan: docs/automation.md. Noch kein Cloudflare-Deployment oder laufender Quellenabruf.

## Phase 4
Worker mit statischen Assets, KV und Cron vorbereitet (wrangler.example.jsonc, keine Deployment-Automatik). Gemeinsamer Import für CLI und Worker, 44 externe Abrufe je Lauf maximal; Atom-Fallback kennzeichnet Uploads ohne Live-Prüfung. YouTube-Vorschaubilder nur nach Aktivierung, Videodauer nur wenn API-Daten vorliegen. Favoriten zwischen Tabs derselben Origin synchronisiert. Die ältere Kontingentschätzung für elf Kanäle ist historisch; aktuell 17 YouTube-Kanäle, 24 Einheiten je voller API-Abfrage, bei 10 Minuten 3456/Tag ohne Wiederholungen. Details: docs/automation.md.

## Phase 5
Gestaffelter Worker-Abruf (8 YouTube/5 Twitch/1 Kick pro 10 Minuten), Quellenstatus, PWA-Basis, SEO-Prüfgenerator, Freigabecheck. Aktuell 27 YouTube-Kanäle. Keine Live-Garantie zwischen Abrufen. Siehe docs/automation.md, docs/platforms.md und docs/release-checklist.md. Historische Kontingentangaben der Phase 4 gelten nicht mehr für die vollständige Liste. Keine Veröffentlichung.

## Phase 6
38 Profile / 34 Anbieter. Separate Nachprüfung bekannter YouTube-IDs, deaktivierter signierter WebSub-Callback, individuelle Kanalansichten und weitere Filter. Cron weiterhin 10 Minuten; neue Live-Starts können verzögert entdeckt werden. Details und Freigabeblocker in docs/automation.md und docs/release-checklist.md.

## Phase 7
44 Plattformprofile / 39 Anbieter. Separate, auf D1-Slots begrenzte YouTube-Live-Suche, WebSub-Lease-Verwaltung und Replay-Deduplizierung in D1, Verzeichnissuche und Favoritenfilter. Beide neuen Backend-Funktionen sind standardmäßig deaktiviert. Details: docs/automation.md. Keine Produktivfreigabe.

## Phase 8
50 Plattformprofile (37 YouTube, 11 Twitch, 2 Kick), 44 Anbieter. Getrennter Twitch-Live-Abgleich, WebSub-Abmeldungen mit Intent-Bestätigung, semantische Replay-Deduplizierung, /healthz, lokaler Freigabecheck und kostenlose Betriebsanleitung. Kein Deployment, keine neuen Runner. Siehe docs/security-review.md, docs/free-setup.md und docs/monitoring.md.

## Phase 9
60 Profile (43 YouTube, 14 Twitch, 3 Kick), 54 Anbieter. Fünf-Minuten-Cron vorbereitet, Replay-Quittungen auch für verworfene Hinweise, rechtliche Entwürfe und verschärfte Preview-Konfiguration. Keine Veröffentlichung. Siehe docs/legal-release.md und docs/standards-review.md.

## Phase 10
75 Plattformprofile (58 YouTube, 14 Twitch, 3 Kick), 69 Anbieter. Freigabeflag wird nun tatsächlich für Worker-HTTP-Routen und Cron erzwungen; atomare D1-Cron-Sperre (Migration 0005), fairere Nachprüfung unbekannter YouTube-IDs bei Fehlern und unabhängige Frischeprüfung im Monitoring. Teil-Revalidierung dokumentiert. Nicht veröffentlicht.

## Phase 11
81 Plattformprofile (64 YouTube, 14 Twitch, 3 Kick), 75 Anbieter. Schreibgeschütztes API-Audit npm run audit:sources, explizite YouTube-Batchgröße, weniger redundante Twitch-Aufrufe und Health-Konfigurationsstatus. Noch keine Produktivfreigabe.
