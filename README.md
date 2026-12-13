# JF Manager

JF Manager ist die verwaltungsorientierte Oberfläche für die Organisation und Leitung der Kinder- und Jugendfeuerwehr.

## Zielbild

- **JF-Digital:** nutzerorientierte Funktionen für Mitglieder und Eltern.
- **JF Manager:** Verwaltungsoberfläche für Leitung und Betreuende – insbesondere für Planung, Statusübersichten, Tabellen, Anwesenheit, Auswertungen und Organisation.
- **Gemeinsame Datenbasis:** Beide Oberflächen verwenden dieselben Datensätze im bestehenden Supabase-Projekt **JUViS**. Es werden keine parallelen Mitglieder- oder Terminstammdaten angelegt.

## Technischer Stand

Dieses Repository enthält das responsive PWA-Grundgerüst. Die Oberfläche ist für Windows/Desktop ausgelegt und auf Tablets sowie Smartphones nutzbar.

JF Manager ist mit dem bestehenden JUViS-Supabase-Projekt verbunden:
- Anmeldung über ein vorhandenes JUViS-Konto (Supabase Auth).
- Verwaltungszugriff wird anhand des bestehenden Profils und der JUViS-Rolle geprüft.
- Dashboard, Mitgliederübersicht, anstehende Termine und zuletzt erfasste Anwesenheiten lesen direkt aus den bestehenden Tabellen.
- Der Browser verwendet ausschließlich den öffentlichen Supabase Publishable Key. Der Zugriff auf Datensätze wird durch bestehende Row-Level-Security-Policies begrenzt.
- Die angebundenen Ansichten sind zunächst lesend. Schreibfunktionen werden erst nach Prüfung der jeweiligen Tabellen, Rollen und Formulare freigeschaltet.
- Es werden keine neuen Datenbanktabellen angelegt und keine Bestandsdaten kopiert.

Die Supabase-JavaScript-Bibliothek ist versionsgebunden in app.js eingebunden.

## Lokal testen

Die Dateien über einen lokalen Webserver bereitstellen oder über GitHub Pages veröffentlichen. Für PWA-Installation und Service Worker ist HTTPS erforderlich (GitHub Pages stellt HTTPS bereit).

## Projektstruktur

- index.html – Einstiegspunkt und JUViS-Anmeldung
- styles.css – Verwaltungsoberfläche und Anmeldeseite
- app.js – Navigation, Supabase-Client und Datenabrufe
- manifest.webmanifest – PWA-Metadaten
- service-worker.js – Offline-Caching der App-Oberfläche
- assets/ – App-Symbol und Logo

## Nächste Schritte

1. Anmeldung mit einem berechtigten JUViS-Konto im Browser testen.
2. Gemeinsame Stammdatenmodule wie Auszeichnungen, Dienstgruppen und Spinde an die vorhandenen Tabellen anschließen.
3. Schreibfunktionen mit den bestehenden JUViS-Rollen und RLS-Policies umsetzen.
4. Dienstplanung und Anwesenheit um kontrollierte Bearbeitungsfunktionen ergänzen.
5. GitHub-Pages-Veröffentlichung und PWA-Installation testen.
