# PolitStreamRadar

Alle Streams. Alle Plattformen. Ein Feed.

Unveröffentlichte Grundversion eines deutschsprachigen Verzeichnisses politischer Streams und Videos. Ausschließlich Original-Direktlinks, keine Kopien fremder Medien. Konservative, rechte und andere politische Positionen nicht pauschal gleichsetzen; öffentlich nachvollziehbare Aufnahmekriterien, keine rechtswidrigen Inhalte. Keine Beispielinhalte im produktiven Feed.

## Betrieb
Node.js 22+; npm test; npm run update; Verzeichnis public/ statisch bereitstellen. Keine npm-Abhängigkeiten.
config/channels.json enthält redaktionell freigegebene Kanäle als {platform,id,name}, mit YouTube-Kanal-ID oder numerischer Twitch-Nutzer-ID.
YouTube Data API v3: channels.list, playlistItems.list (Uploads), videos.list. YOUTUBE_API_KEY erforderlich. Beschränkte Abdeckung der jüngsten 50 Playlist-Einträge; geplante/live Videos, die dort noch nicht gelistet sind, fehlen.
Twitch Helix: users, streams, videos (Archive). TWITCH_CLIENT_ID und TWITCH_CLIENT_SECRET erforderlich.
Kick: https://docs.kick.com/ – ältere Livestream-API veraltet; noch nicht aktiviert, VOD-Unterstützung offen.
Keine Zugangsdaten einchecken. Fehler pro Quelle ohne Geheimnisse anzeigen; keine Live-Anzeige aus fehlerhaftem Abruf. Keine unkontrollierten Scraper.

## Freigabestatus
Noch keine freigegebenen Kanäle, keine API-Zugangsdaten, kein Zeitplan, keine Cloudflare-Veröffentlichung. Vor Veröffentlichung rechtliche Pflichtseiten mit tatsächlichen Betreiberdaten ergänzen, Nutzungsbedingungen und API-Kontingente prüfen, Datenschutz und Meldeverfahren umsetzen. Keine heuristische Zusammenführung unterschiedlicher Plattformen ohne eindeutige Zuordnung. IDs bleiben beim Wechsel Live/Archiv gleich, sofern Plattform-ID vorhanden; archivierte/verfallene Direktlinks benötigen noch eine dauerhafte Historie.

## Standards
Budget 0 Euro, mobil, Dark/Light, Nach-oben, Sicherheitsheader, Tests ohne Zusatzpakete, keine neuen Runner. Zentrale WEBSITE-STANDARDS.md bisher nicht abrufbar; Abgleich vor Veröffentlichung. Kein produktiver Rollout ohne Tests, Quellenprüfung und Betreiberangaben.
