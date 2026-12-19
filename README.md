<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" role="img" aria-label="JF Manager App-Icon">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#092b58"/>
      <stop offset=".52" stop-color="#06172f"/>
      <stop offset="1" stop-color="#020b1c"/>
    </linearGradient>
    <linearGradient id="edge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8bdcff"/>
      <stop offset=".35" stop-color="#1266c5"/>
      <stop offset=".72" stop-color="#06316c"/>
      <stop offset="1" stop-color="#72d8ff"/>
    </linearGradient>
    <linearGradient id="silver" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff"/>
      <stop offset="1" stop-color="#c7d7ec"/>
    </linearGradient>
    <linearGradient id="flame" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ff594e"/>
      <stop offset=".48" stop-color="#f20c13"/>
      <stop offset="1" stop-color="#a9000a"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="248" height="248" rx="43" fill="url(#bg)" stroke="url(#edge)" stroke-width="5"/>
  <path d="M17 65C52 18 115 12 177 20" fill="none" stroke="#1b65b8" stroke-width="10" opacity=".22" stroke-linecap="round"/>
  <path d="M47 111C27 86 41 61 67 42C78 33 83 21 82 12C106 37 102 59 83 77C70 90 61 98 61 112C61 124 69 132 80 136C60 138 47 128 47 111Z" fill="url(#flame)"/>
  <text x="76" y="119" font-family="Arial,Helvetica,sans-serif" font-size="79" font-weight="800" font-style="italic" letter-spacing="-8" fill="url(#silver)">JF</text>
  <path d="M160 53L147 126" stroke="#edf4ff" stroke-width="3.5"/>
  <g fill="url(#silver)" stroke="#dceaff" stroke-width="1.5">
    <circle cx="191" cy="73" r="11"/>
    <circle cx="218" cy="82" r="9"/>
    <circle cx="165" cy="82" r="9"/>
    <path d="M174 116c0-15 8-24 17-24s17 9 17 24v4h-34z"/>
    <path d="M151 119c0-12 6-20 14-20 4 0 7 2 10 5-4 5-6 12-6 19h-18z"/>
    <path d="M207 104c3-3 6-5 11-5 8 0 14 8 14 20v4h-18c0-7-2-14-7-19z"/>
  </g>
  <text x="128" y="174" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="35" font-weight="800" font-style="italic" letter-spacing="-1.8" fill="url(#silver)">Manager</text>
  <path d="M27 187H229" stroke="#ed1018" stroke-width="4" />
  <text x="128" y="207" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="10.5" font-style="italic" fill="#d5e0f0">Verwaltungssoftware</text>
  <text x="128" y="220" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="10.5" font-style="italic" fill="#d5e0f0">für die Jugendfeuerwehr</text>
</svg>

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
- Die zentrale Plattformverwaltung nutzt eigene Tabellen für Jugendfeuerwehr-Metadaten, Registrierungsanfragen, Organisations-Routen und Release Notes. Mitglieder- und Betriebsdaten werden dort nicht abgefragt.
- Veröffentlichte Release Notes sind für alle angemeldeten Konten lesbar; Entwürfe und Verwaltungsfunktionen bleiben dem Systeminhaber vorbehalten.
- Neue Jugendfeuerwehren bleiben zunächst in Vorbereitung. Erst nach Einrichtung eines eigenen Administrators, einer eigenen Einstellungszeile und der organisationsbezogenen Berechtigungen wird der Organisationszugang aktiviert. Der erste Administrator erhält einen einmalig angezeigten Zugangscode.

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


## Zentrale Plattformverwaltung

Der Systembereich ist ausschließlich für den Systeminhaber freigeschaltet. Er verwaltet Organisations-Stammdaten, Registrierungsanfragen, Release Notes und technische Verbindungsprüfungen. Die Plattformverwaltung liest keine Mitglieder-, Anwesenheits-, Dienstbuch- oder sonstigen Betriebsdatensätze anderer Jugendfeuerwehren.

Die Tabellen `jf_platform_organizations`, `jf_platform_organization_routes`, `jf_platform_registration_requests`, `jf_platform_release_notes` und `jf_platform_memberships` sind durch Row Level Security geschützt. Die 49 mandantenfähigen Betriebstabellen besitzen eine `organization_id`, einen restriktiven Tenant-Guard und einen organisationsbezogenen Fremdschlüssel. Neue Einträge erhalten die Organisations-ID serverseitig aus der aktiven Mitgliedschaft. Öffentliche Registrierungsanfragen dürfen nur als offene Anfrage eingereicht werden. Release Notes sind für angemeldete Konten sichtbar, sobald sie veröffentlicht wurden.

**Wichtig:** Das Organisationsregister und die URL-Routen sind vorbereitet. Weitere Jugendfeuerwehren dürfen noch nicht produktiv freigeschaltet werden: Vorher müssen die 53 bestehenden Datenbanktabellen und ihre Zugriffsrichtlinien mandantenfähig gemacht und Admin-Konten eindeutig einer Organisation zugeordnet werden. Bis dahin blockiert die Anwendung Zugriffe über Organisations-Links, die nicht zur aktuell eingerichteten Jugendfeuerwehr gehören.


### Mandantentrennung – technische Umsetzung

- Bestehende Datensätze wurden der Bestandsorganisation Ocholt-Howiek zugeordnet.
- Alle 49 betrieblichen Tabellen besitzen `organization_id`; die Spalte ist überall NOT NULL außer auf `profiles`, weil der Auth-Trigger ein Profil vor der gesicherten Organisationszuordnung erzeugt.
- Eine restriktive RLS-Policy begrenzt SELECT, INSERT, UPDATE und DELETE auf die aktive Mitgliedschaft.
- Die Zuordnung wird aus `jf_platform_memberships` und dem aktiven Profil ermittelt; URL-Parameter sind keine Berechtigungsquelle.
- Die App prüft beim Login, ob Organisations-Slug und Mitgliedschaft zusammenpassen.
- PIN-Anmeldung, Benutzerverwaltung, Kalender, Push-Versand, Dienstplanimport, Umfrage-Link-Erstellung und Support-Mitgliederauswahl wurden auf Organisations-IDs begrenzt.
- Spindkontroll-Fotos werden künftig unter `<organization_id>/<inspection_id>/<finding_id>/...` gespeichert. Alte Dateien bleiben ausschließlich der bisherigen Standardorganisation zugänglich.
- Die bisherigen globalen Eindeutigkeitsregeln für Spinde, QR-Codes, Dienstjahre, Dienstgruppen, Berechtigungen und Anwesenheit wurden organisationsbezogen umgestellt.
- Der Systeminhaber verwaltet Organisations-Metadaten zentral, besitzt aber keine Mitgliedschaft in anderen Jugendfeuerwehren und erhält dadurch keinen Zugriff auf deren Betriebsdaten.

Die Freischaltung weiterer Jugendfeuerwehren erfolgt über die Einrichtung eines ersten Administrators. Dieser erhält eine eigene Mitgliedschaft, einen eigenen PIN-Zugang, eigene Einstellungen und kopierte Standardberechtigungen. Die Organisation wird erst danach auf aktiv gesetzt.


## Zentraler Veranstaltungskalender

Der Dienstplan wird als zentraler Veranstaltungskalender dargestellt. Die Kalenderansicht aggregiert vorhandene Fachdaten, ohne die Datensätze in eine zweite Kalendertabelle zu kopieren:

- `events`: Jugendfeuerwehrdienste und Veranstaltungen. Die Spalte `calendar_category` unterscheidet `service` und `event`; bestehende Termine erhalten den Standardwert `service`.
- `members.birth_date`: jährliche Geburtstage werden zur Anzeige berechnet und nicht dauerhaft dupliziert. Sichtbarkeit folgt der Mitgliederberechtigung.
- `jf_manager_events.starts_at`: Veranstaltungen und Wettbewerbe (Wettbewerbe werden anhand ihrer Kategorie erkannt).
- `jf_manager_events.registration_deadline`: Anmeldeschlüsse; `jf_tasks.due_date`: offene Aufgabenfristen.
- `jf_training_plans.next_review_on`: nächste Ausbildungs-/Wiederholungstermine.

Die Adapter- und Darstellungslogik liegt in `central-calendar.js`. Die Ansicht unterstützt Monat, Woche und Tag, Terminartenfilter, Termindetails sowie ICS-Export und Druck/PDF. Quelldaten werden beim Öffnen und während geöffneter Kalenderansicht regelmäßig aktualisiert. Die Erstellung und Bearbeitung der Fachdaten bleibt in den jeweiligen Modulen.

Noch nicht Teil dieses ersten Umsetzungsschritts: Dokumentenablaufdaten (das Dokumentenarchiv führt derzeit kein Ablaufdatum), Erinnerungs-/Push-Benachrichtigungen und Offline-Fachdaten. Der Kalender kann die lokal gecachte App-Oberfläche anzeigen; die Kalenderdaten selbst benötigen weiterhin eine Online-Verbindung.
