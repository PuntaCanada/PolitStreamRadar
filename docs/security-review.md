# Phase 8 – gezielte Codeprüfung
Geprüft: Importadapter, stabile IDs und sichere Linkmuster, Rotation, Freshness, WebSub, D1-Zustände, öffentliche Worker-Routen, Verzeichnis, PWA-/SEO-Freigabesperre.
Behoben: Twitch-Live-Erkennung unabhängig von VOD-Rotation; fehlende oder unvollständige Twitch-API-Antworten nicht als bestätigtes Offline interpretieren; WebSub-Intent subscribe/unsubscribe an Pending-Modus gebunden, Abmeldung erst nach Challenge, lokale Annahme ab Abmeldeversuch gesperrt; Replay-Schlüssel aus Kanal-ID, Video-ID, Ereigniszeit statt XML-Rohformat; entry.updated bevorzugt; aggregierter Gesundheitsstatus und Preflight.
Rest: API-Datenformate, echte Plattform-Identitäten bei Login-Umbenennungen, WebSub-Hub-Interoperabilität, Replay von noch nicht angenommenen Nachrichten im Frischefenster, accountweite D1-Read-/Write-Limits, Speicherung/Retention, reale CPU- und Browser-Laufzeit. Noch keine vollständige Sicherheitsprüfung oder Produktionsfreigabe. Kein Scraping und keine neuen Runner.
Zentrale WEBSITE-STANDARDS.md bisher nicht abrufbar; folgende bekannte Anforderungen dokumentiert: 0-Euro-Ziel, mobile UI, Dark/Light, Nach-oben, stabile IDs, Quellenstatus, PWA, SEO-Prüfgenerator, Sicherheitsheader, noindex bis Freigabe, Regressionstests ohne Zusatzbibliotheken. Pflichtseiten, zentrale Standards, CI (Artefakte 3 Tage, sofern später eingerichtet) und echte Veröffentlichung offen.

## Phase 9
Behoben: Replay verworfener Slot-Nachrichten innerhalb des Frischefensters, abgelaufene Pending-Subscriptions entfernter Kanäle, 20-Minuten-Suchslot bei 5-Minuten-Cron. Zusätzlich Preview-URLs und workers.dev in Beispielkonfiguration deaktiviert. Reale Hub- und D1-Kompatibilität/Last, API-Verifikation, Kontoquoten und Secret-Rotation offen. Alte historische Einträge können vor Migration verworfene Replays nicht rückwirkend erkennen. Keine vollständige Sicherheitsfreigabe.

Zusätzlich: atomare einmalige Verarbeitung je WebSub-Hinweis, ohne Freigabe des Slot-Unique-Constraints.

## Phase 10
Behoben: Freigabeflag war bislang rein deklarativ; jetzt Worker-first für alle Routen und tatsächliche 503-Sperre sowie Cron-Sperre. Atomare SQL-Sperre gegen doppelte/überlappende Cron-Läufe. Überfällige und zukünftige Monitor-Zeitstempel sowie zukünftige Live-Metadaten abgewiesen. Teil-Revalidierung siehe docs/source-revalidation.md. Cloudflare-/D1-/Browser-/Live-API-Tests und vollständiger Checkout weiterhin erforderlich. Statische Dritt-Deployments sind nicht durch die Worker-Sperre geschützt.

## Aktuelle geschützte Testphase
Manuelle Tests für YouTube, Twitch und gemeinsamen Import verwenden gültig signiertes Access-JWT (Issuer, Audience, Ablauf, Identität), strikte Same-Origin-POST-Prüfung, keine Weiterleitungen bei Provider-Fetches und no-store. Nur aggregierte Statuscodes/Zahlen, keine Token-/Rohdaten-Speicherung. Normale Freigabesperre, Cron und Feature-Flags unverändert. Einzeltests live erfolgreich laut Betreiber; kombinierter Test sowie vollständige Sicherheitsprüfung offen.
