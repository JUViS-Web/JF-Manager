<p align="center">
  <img
    src="assets/IMG_5573.jpeg"
    alt="JF Manager Logo"
    width="600"
  >
</p>

<h1 align="center">JF Manager</h1>

<p align="center">
  Verwaltungssoftware für die Jugendfeuerwehr
</p>

# JF Manager

JF Manager ist die verwaltungsorientierte Software für die Organisation und Leitung der Jugendfeuerwehr.

## Aufbau 

- JF Manager ist die Zentrale Plattform.
- JF Digital ist ein Zusatzmodul. Dieses Modul ermöglicht die Kommunikation zwischen allen Beteiligten.  

## Technischer Stand

Dieses Repository enthält das responsive PWA-Grundgerüst. Die Oberfläche ist für Windows/Desktop ausgelegt und auf Tablets sowie Smartphones nutzbar.

Die Datenbank liegt verschlossen bei Supabase. 

## Projektstruktur

- index.html – Einstiegspunkt und Zugangscode-Anmeldung
- styles.css – Verwaltungsoberfläche und Anmeldeseite
- app.js – Navigation, Supabase-Client und Datenabrufe
- manifest.webmanifest – PWA-Metadaten
- service-worker.js – Offline-Caching der App-Oberfläche
- assets/ – App-Symbol und Logos

**Wichtig:** Das Organisationsregister und die URL-Routen sind vorbereitet. Weitere Jugendfeuerwehren dürfen noch nicht produktiv freigeschaltet werden: Vorher müssen die 53 bestehenden Datenbanktabellen und ihre Zugriffsrichtlinien mandantenfähig gemacht und Admin-Konten eindeutig einer Organisation zugeordnet werden. Bis dahin blockiert die Anwendung Zugriffe über Organisations-Links, die nicht zur aktuell eingerichteten Jugendfeuerwehr gehören.

Die Freischaltung einer Jugendfeuerwehren erfolgt über die Einrichtung eines ersten Administrators. Dieser erhält eine eigene Mitgliedschaft, einen eigenen PIN-Zugang, eigene Einstellungen und kopierte Standardberechtigungen. Die Organisation wird erst danach auf aktiv gesetzt.

Weitere Infos unter: https://juvis-web.github.io/JF-Projekte/#manager

<p align="center">
  JF-Manager - Verwaltungssoftware für die Jugendfeuerwehr
  Open-Source Projekt
  Kein Unternehmensprojekt
  weitere Infos unter: https://juvis-web.github.io/JF-Projekte/#manager
</p>
