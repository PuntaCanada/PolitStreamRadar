# Rechtliche Freigabe — Entwürfe und konkrete Entscheidungen (11.12.2026)

Basis 28735660c09c14db336b2644a110cffe51133afe. Die drei Rechtsseiten bleiben klar gekennzeichnete Entwürfe mit noindex,nofollow. Kein Deployment, keine öffentliche Freigabe. Keine Betreiberinformationen aus fremden Repositories übernommen. Diese Dokumentation ist keine anwaltliche Prüfung.

## 1. Minimaler Betreiber-Datensatz (nicht in öffentlichem GitHub erfragen oder speichern, bis ausdrücklich autorisiert)
- Vollständiger Name oder Firma einschließlich Rechtsform; ladungsfähige Anschrift; veröffentlichbare, regelmäßig betreute E-Mail; weitere unmittelbar erreichbare Kontaktmöglichkeit soweit erforderlich.
- Verantwortliche Person für redaktionelle Inhalte, wenn § 18 Abs. 2 MStV greift (gegebenenfalls identisch, Name und Anschrift bestätigen).
- Falls einschlägig: Vertretungsberechtigte, Register/Nummer, vorhandene USt-IdNr./W-IdNr. Keine persönliche Steuer-ID oder Zugangsdaten.
- Betreiber bestätigt, wer Meldungen bearbeitet, ob eine geschäftliche Aktivität vorliegt und welche Daten ausdrücklich öffentlich erscheinen dürfen. E-Mail-Anbieter und tatsächliche Löschpraxis bestätigen. Keine echte Anschrift erfunden.
- Zentrale WEBSITE-STANDARDS.md als Datei oder Inhalt bereitstellen; nicht in anderen Repositories suchen ohne geänderten Auftrag.

## 2. Dateninventar und Entscheidungen
| Bereich | Aktuelle Code-Evidenz | Vor Freigabe festlegen |
|---|---|---|
| Cloudflare | Workers/Assets/KV/D1; Invocation-Logs aktiviert, Sampling 1, keine Logpush-Ziele; private Access-Authentifizierung | tatsächlicher Vertrags-/DPA-Partner, Subprozessoren, Übermittlungsgrundlagen, tatsächliche Retention (Free-Logs laut Dokumentation 3 Tage), private Access-Logs separat |
| Browser | theme, psr-favorites, statischer PWA-Cache; keine serverseitigen Besucher-Konten; Vorschaubilder standardmäßig aus | § 25 TDDDG pro Funktion; nur unbedingt nötige Speicherung ohne Einwilligung, sonst echte Wahl vor Zugriff; dokumentierte Rechtsgrundlage |
| Creator-Daten | öffentliches Register und Git-Historie, API-/Atom-Metadaten, öffentliche URLs und IDs; keine politischen Labels | Art. 6 Abwägung und mögliche Art. 9-Betroffenheit (auch öffentlich sichtbare politische Äußerungen sind nicht pauschal frei verarbeitbar); Art. 14 Unterrichtung, ggf. belegte Ausnahme; Korrektur-/Löschprozess |
| Feed/Snapshots | Browser zeigt Live/Geplant 15 min, übrige Inhalte 24 h; private KV-Gruppen TTL 24 h; Archivbereinigung 30 Tage bei erfolgreicher Rotation | physische Löschung auch bei Ausfall, keine unnötige öffentliche Archiv-/Diagnosedatenausgabe; public-feed.mjs gibt bisher den validierten Rohsnapshot aus, FEED_KV.put("feed",...) ohne TTL; statische API-bestätigte Registerdaten und Git-Historie in Revalidierungs-/Löschkonzept einbeziehen |
| D1 | feste Quota-Zähler pro Gruppe/Art, Cron-Lock, deaktivierte Discovery/WebSub; letztere begrenzte Prune-Pfade | Datenminimierung, TTL-/Bereinigung bei deaktivierter Sammlung, keine garantierte Löschung aus Anzeigegrenzen ableiten |
| Analytics | Dashboard eingerichtet, Review-Code nicht aktiv | Zweck, Datentypen, Empfänger, Retention, Drittland und §§/DSGVO prüfen; bei verbleibender Unsicherheit deaktiviert lassen; keine politischen Besucherprofile |
| Meldungen | kein aktives Formular, Kontakt fehlt | E-Mail-Anbieter, Zugriff, Aufbewahrung, sichere Löschung, tatsächliche Zuständigkeit; vorgeschlagener Prozess unten |

## 3. Medienrecht und Plattformbedingungen
- § 5 DDG, § 18 MStV: konkrete Anbieter-/redaktionelle Pflichtangaben klären. Bei politischem redaktionellen Verzeichnis nicht von privatem Hobby auf Befreiung schließen.
- Medienintermediär/Medienplattform und DSA-Vermittlungsdienst/Hosting sind unterschiedliche Einordnungen. Eigene redaktionelle Links, keine Uploads oder Kommentare Dritter; trotzdem fachlich prüfen. Falls Art. 16 DSA gilt, reicht ein bloßer E-Mail-Entwurf nicht automatisch; ein tatsächliches leicht zugängliches elektronisches Verfahren samt Rückmeldung und ggf. Begründung sicherstellen. Keine Einordnung als abschließend behauptet.
- YouTube Developer Policies III.A: Link auf YouTube Terms, Google-Datenschutz, Datenschutzinformation und erforderliche Zustimmung vor API-Funktionen. Links in Entwürfen ergänzt. Vor Start tatsächlichen Zustimmungsablauf und Nutzungsbedingungen passend zum Dienst umsetzen/klären. Zustimmung zu Datenschutzhinweisen nicht mit datenschutzrechtlicher Einwilligung für sämtliche Verarbeitungen gleichsetzen.
- YouTube III.E.2, E.4 und III.I: Aggregationsbeschränkungen, Speicherung/Refresh (nicht autorisierte API-Daten höchstens 30 Tage), Löschung bei Anfragen, Quellenbranding, keine nachgeahmte Kernfunktion ohne hinreichenden Mehrwert und keine unzulässigen abgeleiteten Metriken. Zusammenführung mehrerer Creator in einem öffentlichen Feed und öffentlicher Roh-JSON-Endpunkt benötigen konkrete schriftliche Klärung, keine Annahme aus einem erfolgreichen API-Test. YouTube-Quellenangabe und Branding, Umfang öffentlicher Daten, Rechte und Löschpflichten prüfen. Keine Videokopien, keine Besucher-OAuth-Anmeldung, keine Monetarisierung vorgesehen.
- Twitch Developer Services Agreement: Nutzung, Anzeige, Weitergabe und Speicherung der API-Daten, insbesondere öffentliche JSON-Ausgabe, zulässige Cache-Dauer und Rechte, konkret bestätigen. Der aktuelle Volltext war über die abgerufene Legal-Seite nicht zuverlässig vollständig extrahierbar; keine verbindliche Auslegung historischer Fassungen. Die öffentliche Zusammenführung und Rohdatenweitergabe bleiben bis zur Klärung gesperrt.
- Der Datenbestand ist nicht politisch vollständig. Kein ideologisches Label oder Ranking nach Meinung, keine Werbung oder Profilbildung auf Basis politischer Interessen. Eine Quellenaufnahme ist keine rechtliche Billigung ihrer einzelnen Inhalte.

## 4. Vorgeschlagener Meldeprozess (noch nicht in Betrieb)
1. Bestätigte betreute E-Mail bzw. bei Anwendbarkeit erforderliches elektronisches Meldesystem. Eingangsbestätigung, Ziel intern möglichst innerhalb von zwei Werktagen; dringende Risiken unverzüglich priorisieren. Keine Garantie, bevor der Betreiber den Prozess bestätigt.
2. Erforderlichen Inhalt erfassen: genaue URL, Plattform, Beanstandung, Begründung, erforderlichenfalls Rückkontakt; keine illegalen Inhalte als Anhänge oder unnötige sensible Daten. Nicht in öffentliche GitHub-Issues kopieren.
3. Sachverhalt prüfen; falsche Zuordnung korrigieren, rechtswidrige Verweise soweit erforderlich entfernen. Bei nötiger sofortiger Unterbindung vor technischer Nacharbeit Zugriff/Quelle wirksam sperren. Sicherstellen, dass eine erneute Rotation die entfernten Inhalte nicht erneut veröffentlicht. Kein automatischer Eingriff allein aufgrund unsubstantiierter Beschwerden.
4. Entscheidung/Begründung, gegebenenfalls gesetzlich erforderliche Mitteilung und erneute Prüfung anbieten; Datenschutzanfragen getrennt behandeln. DSGVO Art. 12 Fristen (in der Regel ein Monat) und anwendbare strengere Plattformfristen beachten.
5. Vorschlag: normale abgeschlossene Korrespondenz nach 90 Tagen löschen, sofern keine begründete längere gesetzliche Aufbewahrung/Anspruchssicherung nötig ist. Betreiber muss Frist, Mailanbieter, Berechtigung und tatsächliche Löschung bestätigen. Keine personenbezogenen Meldungen im öffentlichen Repo.

## 5. Endliche Abschlusskriterien
Betreiberangaben bestätigt und für beabsichtigte Veröffentlichung autorisiert; Datenschutzerklärung mit tatsächlichen Datenflüssen, Rechtsgrundlagen, Kontakten, Fristen und Verträgen; Plattform-/Medienrechtsklärung und rechtliche Entscheidung; erforderliche Zustimmungs-/Lösch-/Meldeverfahren umgesetzt und einmal gezielt geprüft; zentraler Standards-Abgleich oder explizit dokumentierte fehlende Datei. Keine Entwurfsmarker entfernen und keine Freigabeschalter ändern, solange diese Voraussetzungen fehlen. Keine weitere allgemeine Qualitätsrunde.

## Quellen (offizielle Texte und Anbieter-Dokumentation, geprüft 11.12.2026)
- https://www.gesetze-im-internet.de/ddg/__5.html
- https://www.gesetze-im-internet.de/ttdsg/__25.html
- https://www.die-medienanstalten.de/service/merkblaetter-und-leitfaeden/leitfaden-impressumspflicht-im-internet/
- https://www.die-medienanstalten.de/service/merkblaetter-und-leitfaeden/merkblatt-zur-abgrenzung-von-medienintermediaeren-und-medienplattformen/
- https://eur-lex.europa.eu/eli/reg/2016/679/oj
- https://eur-lex.europa.eu/eli/reg/2022/2065/oj/deu
- https://developers.google.com/youtube/terms/developer-policies
- https://developers.google.com/youtube/terms/api-services-terms-of-service-emea-de
- https://legal.twitch.com/en/legal/developer-agreement/
- https://www.cloudflare.com/cloudflare-customer-dpa/
- https://developers.cloudflare.com/workers/platform/pricing/
- https://developers.cloudflare.com/web-analytics/faq/
- https://www.datenschutz-berlin.de/buergerinnen-und-buerger/rechte/beschwerderecht/

## Update: Schriftliche Klärungsanfragen (11.12.2026)
Betreiberangaben werden nachgereicht. Drei nicht versendete Entwürfe und verifizierte Kontaktwege: [legal-clarification-requests.md](legal-clarification-requests.md). YouTube-Auditformular derzeit ohne passende ausdrückliche Auswahl für eine erstmalige Klärung ohne Quotenänderung. Keine falschen Angaben. Twitch allgemeiner privater Support mit Weiterleitungsbitte; mabb schriftliche Orientierung ohne Gebührenauftrag. Keine Genehmigungen vorliegend.
