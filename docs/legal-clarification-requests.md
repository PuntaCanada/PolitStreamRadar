# Schriftliche Klärungsanfragen — 11.12.2026

Basis 1dc5effda75a4c4554ff84dfec9ad913795943eb. Betreiberangaben werden laut Betreiber später nachgereicht; keine erneute Abfrage, keine persönlichen Angaben übernommen. Drei Entwürfe, nicht versendet. Keine API-Aufrufe, keine öffentliche Freigabe, keine Sammlung, keine Beauftragung kostenpflichtiger Verfahren.

## Kontaktwege (offizielle Seiten geprüft)

- YouTube: https://developers.google.com/youtube/terms/developer-policies-guide verweist bei unklarer Zulässigkeit auf ein Compliance-Audit: https://support.google.com/youtube/contact/yt_api_form?hl=en . Am 11.12.2026 bietet das Formular nur Audit für zusätzliche Quote oder angefordertes Re-Audit an; verlangt u. a. Identität, Anschrift, Projekt- und Privacy-URL. Kein zusätzlicher Quotenbedarf und kein angefordertes Re-Audit behaupten. Keine falsche Auswahl, keine private Freigabe oder echten Zugangsdaten für die Prüfung. Zunächst offiziellen passenden Weg klären; https://developers.google.com/youtube/resources nennt den öffentlichen Issue Tracker als technischen Kontakt, höchstens neutrale Routing-Frage dort, kein Compliance-Antrag oder vertrauliche Projektdaten im öffentlichen Tracker. Richtlinien: https://developers.google.com/youtube/terms/developer-policies .
- Twitch: https://help.twitch.tv/s/contactsupport?language=en_US ist der offizielle private allgemeine Supportweg. Weiterleitung an Developer Relations/Compliance erbitten; kein speziell zuständiges privates Compliance-Postfach verifiziert. https://dev.twitch.tv/support/ nennt das öffentliche Entwicklerforum (nur allgemeine Routing-Frage, keine vertraulichen Daten); https://legal.twitch.com/legal/developer-agreement ist die Vertragsquelle. Keine verbindliche Zustimmung durch allgemeine Community-Antwort unterstellen.
- Medienanstalt Berlin-Brandenburg (mabb): mail@mabb.de, bestätigt auf https://www.mabb.de/uber-die-mabb/kontakt ; dort auch Kontaktformular. Anfrage zunächst ohne Gebührenbeauftragung. Die Zuständigkeit ist anhand des Berliner Betreibersitzes plausibel; die Behörde soll sie bestätigen.

## Status und Abschluss

| Stelle | Status | Abschluss |
|---|---|---|
| YouTube | Entwurf fertig, geeigneter Auditweg offen | Schriftliche projektspezifische Klärung; Einschränkungen dokumentieren und umsetzen |
| Twitch | Entwurf fertig, privater allgemeiner Supportweg | Schriftliche zuständige Antwort zu Anzeige, Cache und Weitergabe |
| mabb | Entwurf fertig, E-Mail/Formular verifiziert | Schriftliche Einordnung/weiteres Verfahren und Pflichten klären |

Keine Antwort oder automatische Bestätigung gilt als Genehmigung. Tatsächliche Versanddaten, Aktenzeichen und Antworten erst bei belegter Übermittlung dokumentieren; vertrauliche Korrespondenz und Personendaten nicht im öffentlichen GitHub ablegen. Keine weiteren allgemeinen Qualitätsrunden. Andere rechtliche Freigabepunkte aus docs/legal-release.md bleiben offen.

## YouTube (Englisch)

Subject: Pre-launch compliance clarification — PolitStreamRadar

Dear YouTube API Services Team,

I am developing PolitStreamRadar, a free, German-language directory of political and public-affairs streams and videos. It is not publicly available yet; only protected manual tests have taken place. No additional quota or paid service is requested.

The planned website lists publicly available metadata from 64 YouTube channels and 11 active Twitch profiles. It displays each item's platform, title, source, timestamp, confirmed status where available and direct link to the original. It does not host, download or embed video, use viewer OAuth, infer political affiliations or calculate combined audience metrics. Users can filter by platform and date. The current design uses server-side caching and a public JSON feed for the browser; this feed may contain normalized metadata and technical archive identifiers. Live status expires after 15 minutes in the interface, other items after 24 hours, and archive identifiers are intended to be pruned after 30 days. Physical deletion during outages is not yet guaranteed and will be addressed before launch.

Could you please clarify in writing:
1. Is a combined, clearly source-labelled YouTube/Twitch directory of independent creators permitted under the API data aggregation and independent-value rules, or must the platforms or creators be separated?
2. Which fields may be displayed and cached, for how long, and is the proposed public JSON feed permitted? If not, would a restricted data response or server-rendered display be acceptable?
3. What YouTube branding, user agreement/consent, privacy, refresh and deletion measures are required for an anonymous read-only directory?
4. Is a pre-launch compliance review available without requesting additional quota, and which route should I use? The audit form currently appears to offer only quota increases or requested re-audits.

I will keep public access and automatic collection disabled pending clarification. I can supply a description or a synthetic-data demonstration privately if needed. No credentials or access tokens will be provided.

Thank you for your guidance.

## Twitch (Englisch)

Subject: Pre-launch clarification of Twitch API data display and redistribution — PolitStreamRadar

Dear Twitch Support / Developer Relations Team,

I am developing PolitStreamRadar, a free German-language directory of political and public-affairs livestreams and videos. Please forward this enquiry to the team responsible for the Twitch Developer Services Agreement and API data compliance.

The service is not public yet. It plans to display public metadata from 11 active Twitch profiles and 64 YouTube channels, with platform labels, confirmed live status, titles, timestamps and direct links to the original content. Twitch data is obtained through Helix users, streams and videos endpoints with an app access token. No viewer login, video copying, embedding, audience tracking, paid access or additional quota is planned.

Could you please confirm in writing:
1. Is a shared, clearly source-labelled feed of Twitch and YouTube content permitted for this use case?
2. May the service cache and display the relevant Twitch profile and content metadata? What refresh, retention and deletion limits apply?
3. May normalized metadata be delivered through a public JSON endpoint used by the browser, or must data delivery be restricted or rendered server-side?
4. Are additional creator permissions, attribution, branding or other contractual steps required?
5. Is prior approval needed, and is there a private, free contact or review process for this request?

Public access and automated collection will remain disabled until these questions are resolved. I would be happy to supply a private technical description or synthetic demonstration. No additional quota or paid service is requested.

Thank you for forwarding this to the appropriate team.

## mabb (Deutsch)

Betreff: Medienrechtliche Einordnung eines geplanten Stream-Verzeichnisses – PolitStreamRadar

Sehr geehrte Damen und Herren,

ich entwickle ein kostenloses deutschsprachiges Online-Verzeichnis namens PolitStreamRadar, das öffentlich verfügbare politische und gesellschaftliche Livestreams und Videos von YouTube und Twitch auffindbar machen soll. Der Betreiber sitzt in Berlin. Das Angebot ist noch nicht öffentlich freigegeben.

Geplant ist eine redaktionell zusammengestellte Auswahl von derzeit 75 aktiven Plattformprofilen. Die Website zeigt öffentlich verfügbare Metadaten wie Titel, Kanal, Plattform, Zeitangaben und bestätigten Live-Status und verlinkt auf die Originalquellen. Es werden keine Videos übernommen, eingebettet oder selbst ausgestrahlt. Die Standardreihenfolge richtet sich nach Live-Status und Datum; Suche, Filter und lokale Favoriten sind vorgesehen. Es gibt keine politischen Bewertungen, keine bezahlte Platzierung, keine Nutzer-Uploads oder Kommentare und keine geplante Monetarisierung.

Vor Veröffentlichung möchte ich die medienrechtlichen Anforderungen klären:
1. Ist das beschriebene Angebot als Medienintermediär, Medienplattform, Benutzeroberfläche oder sonstiges Telemedienangebot nach dem MStV einzuordnen?
2. Bestehen Anzeige-, Zulassungs-, Benennungs-, Transparenz- oder sonstige besondere Pflichten?
3. Welche Anforderungen gelten insbesondere an die redaktionelle Verantwortlichkeit nach § 18 Abs. 2 MStV, die Aufnahmekriterien, Sortierung, journalistische Sorgfalt, den Meldeweg und gegebenenfalls den Jugendmedienschutz?
4. Welche konkreten Unterlagen oder Schritte empfehlen Sie vor der Freigabe?

Ich bitte zunächst um eine schriftliche, möglichst kostenfreie Orientierung. Falls eine förmliche Prüfung oder ein gebührenpflichtiges Verfahren erforderlich sein sollte, teilen Sie mir dies bitte vorab mit. Mit dieser Anfrage soll noch kein kostenpflichtiges Verfahren beauftragt werden.

Vielen Dank für Ihre Unterstützung.

Mit freundlichen Grüßen

## Aktueller Versandstatus — 11.12.2026 (ersetzt früheren Entwurfsstatus für mabb)

- mabb: Betreiber hat den Versand ausdrücklich genehmigt. Vorbereitete Anfrage per Gmail an mail@mabb.de erfolgreich versendet (Versandbestätigung SENT; keine Empfangsbestätigung oder Antwort). Nur Namensunterschrift ergänzt. Kostenfreie schriftliche Orientierung erbeten, kein gebührenpflichtiges Verfahren beauftragt. Keine privaten Mail-IDs, Anschriften oder Korrespondenz im Repo.
- YouTube: offizieller Richtlinienleitfaden empfiehlt bei Unklarheit Compliance-Audit; Formular weiterhin nur mit Optionen zusätzliche Quote oder angefordertes Re-Audit. Keine dieser Optionen auf Verdacht auswählen. Kostenloser nächster Weg: neutrale Frage nach korrektem Kontaktweg über den offiziellen technischen Issue Tracker (https://issuetracker.google.com/issues?q=componentid:186600), ohne vertrauliche Projektdaten oder Antrag. Nicht gepostet. Kein geeigneter privater Auditweg bestätigt.
- Twitch: allgemeiner privater Supportweg unverändert (https://help.twitch.tv/s/contactsupport?language=en_US); öffentliches Developer Forum als Rückfall nur für neutrale Kontaktwegfrage. Offizielle Developer-Supportseite bestätigt das Forum, das private Formular war bei der Web-Prüfung nicht vollständig renderbar. Vorbereitete Anfrage unverändert, nicht versendet.
- Keine Provider-API-Abfragen, keine zusätzliche Quote, keine öffentliche Freigabe/Sammlung, keine Kosten beauftragt. Rechtliche Antworten und übrige Freigabepunkte bleiben offen. Frühere Abschnitte dokumentieren den ursprünglichen Entwurfsstand.
