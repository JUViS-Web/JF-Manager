# JF Manager

JF Manager ist die verwaltungsorientierte Oberfläche für die Organisation und Leitung der Kinder- und Jugendfeuerwehr.

## Zielbild

- **JF-Digital:** nutzerorientierte Funktionen für Mitglieder und Eltern.
- **JF Manager:** Verwaltungsoberfläche für Leitung und Betreuende – insbesondere für Planung, Statusübersichten, Tabellen, Anwesenheit, Auswertungen und Organisation.
- **Gemeinsame Datenbasis:** Beide Oberflächen verwenden dieselben Datensätze im bestehenden Supabase-Projekt **JF Digital**. Es werden keine parallelen Mitglieder- oder Terminstammdaten angelegt.

## Technischer Stand

Dieses Repository enthält das responsive PWA-Grundgerüst. Die Oberfläche ist für Windows/Desktop ausgelegt und auf Tablets sowie Smartphones nutzbar.

JF Manager ist mit dem bestehenden JF Digital-Supabase-Projekt verbunden:
- Anmeldung über einen persönlichen Zugangscode (4–12 Buchstaben und/oder Zahlen), der serverseitig einem bestehenden JF Digital-Konto zugeordnet wird. Nach erfolgreicher Prüfung wird eine echte Supabase-Auth-Sitzung für dieses Konto erstellt.
- Administratoren vergeben, ändern und entziehen persönliche Zugangscodes im Bereich Admin → Accounts. Zugangscodes werden mit bcrypt gehasht gespeichert, sind eindeutig und werden durch eine serverseitige Versuchssperre geschützt.
- Die bestehende JF Digital-Rolle wird nach der Anmeldung aus `profiles.role` geladen; die spätere differenzierte Rechteverwaltung bleibt davon getrennt.
- Verwaltungszugriff wird anhand des bestehenden Profils und der JF Digital-Rolle geprüft.
- Dashboard, Mitglieder, Termine, Anwesenheit, Auszeichnungen, Dienstgruppen, Spinde, Spindprüfungen, Ausrüstung, Übungsvorlagen, Dienstbuch und Dienstjahre lesen direkt aus den vorhandenen JF Digital-Tabellen.
- Auswertungen werden aus den bereits geladenen JF Digital-Datensätzen berechnet.
- Wartungsstatus wird aus `app_settings` gelesen; die Umschaltung ist ausschließlich für die Admin-Rolle vorgesehen und wird zusätzlich durch JF Digital-RLS geschützt.
- Accounts und Rollen zeigen ausschließlich Profile, die das bestehende JF Digital-Berechtigungsmodell freigibt. Rollen selbst werden nicht in JF Manager verändert.
- Der Chat nutzt dieselben JF Digital-Tabellen und RPCs wie JF Digital für Einzel- und Gruppenunterhaltungen. Nachrichten, Lesestatus und Live-Aktualisierungen werden gemeinsam genutzt; sichtbar sind nur Unterhaltungen, an denen das angemeldete Konto beteiligt ist.
- Der Browser verwendet ausschließlich den öffentlichen Supabase Publishable Key. Der Zugriff auf Datensätze wird durch bestehende Row-Level-Security-Policies begrenzt.
- Die Support-Tickets liegen im geschützten Schema `support_private` und werden nicht direkt aus dem Browser angesprochen. Dafür ist eine sichere Serverfunktion erforderlich.
- Es werden keine neuen Datenbanktabellen angelegt und keine Bestandsdaten kopiert.
- Es werden keine neuen Datenbanktabellen angelegt und keine Bestandsdaten kopiert.

Die Supabase-JavaScript-Bibliothek ist versionsgebunden in app.js eingebunden.

## Lokal testen

Die Dateien über einen lokalen Webserver bereitstellen oder über GitHub Pages veröffentlichen. Für PWA-Installation und Service Worker ist HTTPS erforderlich (GitHub Pages stellt HTTPS bereit).

## Projektstruktur

- index.html – Einstiegspunkt und Zugangscode-Anmeldung
- styles.css – Verwaltungsoberfläche und Anmeldeseite
- app.js – Navigation, Supabase-Client und Datenabrufe
- manifest.webmanifest – PWA-Metadaten
- service-worker.js – Offline-Caching der App-Oberfläche
- assets/ – App-Symbol und Logo

## Nächste Schritte

1. Anmeldung mit einem berechtigten JF Digital-Konto im Browser testen.
2. Die neu angebundenen Ansichten mit einem berechtigten JF Digital-Konto auf tatsächliche RLS-Sichtbarkeit prüfen.
3. Schreibfunktionen für die jeweils vorhandenen JF Digital-Rollen gezielt ergänzen.
4. Für Support-Tickets eine abgesicherte Serverfunktion verwenden.
5. GitHub-Pages-Veröffentlichung und PWA-Installation testen.
