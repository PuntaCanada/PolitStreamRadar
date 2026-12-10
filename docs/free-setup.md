# Cloudflare-Free-Einrichtung – nicht ausgeführt
1. Im bestehenden Cloudflare-Konto Free-Plan und accountweite freie Kontingente für Workers, KV und D1 bestätigen; keine Paid-Option aktivieren.
2. KV-Namespace für Feed und D1-Datenbank für Zustandsverwaltung anlegen. IDs aus dem Dashboard übernehmen. Beispielkonfiguration wrangler.example.jsonc lokal kopieren, Platzhalter ersetzen. Beide Feature-Flags zunächst false lassen. Keine Secrets committen.
3. D1-Migrationen 0001, 0002 und 0003 in Reihenfolge in einer isolierten Testdatenbank anwenden. Erst dann echte Umgebung erwägen. Nur die benötigten offiziellen API-Zugangsdaten als Worker-Secrets konfigurieren.
4. Lokal npm test, npm run preflight, npm run seo:review mit echter Ziel-Origin ausführen. Echte API-Schema- und CPU-Tests unter Free durchführen; 10-ms-CPU-Grenze nicht als durch diese Tests garantiert ansehen.
5. Keine öffentliche Bereitstellung vor Betreiberangaben, Datenschutz, Meldeweg, rechtlicher Prüfung und ausdrücklicher Freigabe. noindex/robots sind keine Zugriffssperre; für private Vorschau lokale Umgebung oder echte Zugriffsbeschränkung verwenden.
6. Erst nach Freigabe eine getrennte, beschränkte Testumgebung für Cron, WebSub und D1 aktivieren. Vor Freigabe der Flags Google-Hub-Challenges, Abbestellen, Secret-Rotation, Replay, Überlast, Quoten und tatsächliche Laufzeit prüfen. Bei Fehlern deaktivieren, niemals Paid hochstufen.
Quellen: https://developers.cloudflare.com/workers/platform/limits/ ; https://developers.cloudflare.com/d1/platform/limits/ ; https://developers.cloudflare.com/kv/platform/limits/ .

Phase 9: Beispielkonfiguration workers_dev=false, preview_urls=false, RELEASE_APPROVED=false; kein aktives Deployment und keine Route. Das Flag dokumentiert die Freigabe, es ist keine eigenständige Zugriffskontrolle. Eine tatsächliche Test-/Produktivfreigabe erfordert gesonderte Konfiguration und Zustimmung. Fünf-Minuten-Cron erst nach Konto- und Lastprüfung aktivieren.
