# JF Manager

JF Manager ist die verwaltungsorientierte Oberfläche für die Organisation und Leitung der Kinder- und Jugendfeuerwehr.

## Zielbild

- **JF-Digital:** nutzerorientierte Funktionen für Mitglieder und Eltern.
- **JF Manager:** Verwaltungsoberfläche für Leitung und Betreuende – insbesondere für Planung, Statusübersichten, Tabellen, Anwesenheit, Auswertungen und Organisation.
- **Gemeinsame Datenbasis:** Beide Oberflächen sollen dieselben Daten verwenden. Die Anwendungen unterscheiden sich in Bedienkonzept, Darstellung und gegebenenfalls einzelnen exklusiven Funktionen.

## Technischer Stand

Dieses Repository enthält das responsive PWA-Grundgerüst. Die Oberfläche ist für Windows/Desktop ausgelegt und auf Tablets sowie Smartphones nutzbar. Die Pfade sind relativ gehalten, damit die Anwendung auch unter einer GitHub-Pages-Projektadresse funktioniert.

Aktuell werden Beispieldaten angezeigt. Es besteht **noch keine Verbindung zu einer produktiven Datenbank oder zu JF-Digital**. Die gemeinsame Datenbank, Anmeldung, Rollen- und Rechteverwaltung sowie Datenschutz- und Sicherheitskonzept werden vor der Verarbeitung echter Mitgliederdaten festgelegt.

## Lokal testen

Die Dateien über einen lokalen Webserver bereitstellen oder über GitHub Pages veröffentlichen. Für PWA-Installation und Service Worker ist HTTPS erforderlich (GitHub Pages stellt HTTPS bereit).

## Projektstruktur

- `index.html` – Einstiegspunkt
- `styles.css` – responsives Verwaltungsdesign
- `app.js` – Navigation und Demoansichten
- `manifest.webmanifest` – PWA-Metadaten
- `service-worker.js` – Offline-Caching der App-Oberfläche
- `assets/` – App-Symbol

## Nächste Schritte

1. Datenmodell und gemeinsame Datenbank-Schnittstelle mit JF-Digital abstimmen.
2. Anmeldeverfahren sowie Rollen und Berechtigungen definieren.
3. Mitglieder- und Stammdatenverwaltung implementieren.
4. Dienstplanung und Anwesenheit mit der Datenbasis verbinden.
5. GitHub-Pages-Veröffentlichung und PWA-Installation testen.
