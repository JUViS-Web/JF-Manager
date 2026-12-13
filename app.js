import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";

const SUPABASE_URL = "https://qtoggqoxggzcxvkocoap.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_fPiwo7_vH1pv1j6UJYuVdQ_Hqi-1IkG";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const shell = document.querySelector(".desktop-app");
const authGate = document.querySelector("#authGate");
const authForm = document.querySelector("#authForm");
const authMessage = document.querySelector("#authMessage");
const content = document.querySelector("#appContent");
const breadcrumb = document.querySelector("#breadcrumbCurrent");
const navButtons = [...document.querySelectorAll(".nav-item[data-view]")];
const sessionLabel = document.querySelector("#sessionLabel");
const signOutButton = document.querySelector("#signOutButton");

const allowedRoles = ["admin", "leader", "jf_wart", "jf_stellvertreter", "betreuer", "jugendsprecher", "stv_jugendsprecher"];
const titles = {
  dashboard: "Start", members: "Stammdaten", planning: "Dienstplanung", attendance: "Anwesenheit",
  equipment: "Material & Ausrüstung", reports: "Auswertungen", settings: "Einstellungen",
  dienstverwaltung: "Dienstverwaltung", organisation: "Organisation", support: "Support",
  admin: "Admin", modules: "Module", chat: "Chat"
};
const sectionMenus = {
  dashboard: [],
  members: [["members", "Mitglieder"], ["awards", "Auszeichnungen"], ["masterServices", "Dienste"], ["groups", "Dienstgruppen"], ["lockers", "Spind"]],
  dienstverwaltung: [["planning", "Dienstplan"], ["serviceList", "Dienste"], ["serviceGroups", "Dienstgruppen"]],
  organisation: [["equipment", "Material & Ausrüstung"], ["documents", "Dokumente"], ["reports", "Auswertungen"]],
  support: [["tickets", "Support-Tickets"], ["supportHome", "Support aufrufen"]],
  admin: [["roles", "Rechte & Rollen"], ["maintenance", "Wartungsmodus"], ["accounts", "Accounts"]],
  settings: [["settings", "Einstellungen"]],
  modules: [["modulesHome", "Modulübersicht"]],
  chat: [["chatHome", "Chat"]]
};
const moduleNames = {
  members: "Mitglieder", awards: "Auszeichnungen", masterServices: "Dienste", groups: "Dienstgruppen",
  lockers: "Spind", planning: "Dienstplan", serviceList: "Dienste", serviceGroups: "Dienstgruppen",
  equipment: "Material & Ausrüstung", documents: "Dokumente", reports: "Auswertungen", tickets: "Support-Tickets",
  supportHome: "Support", roles: "Rechte & Rollen", maintenance: "Wartungsmodus",
  accounts: "Accounts", settings: "Einstellungen", modulesHome: "Modulübersicht", chatHome: "Chat"
};

let currentSection = "dashboard";
let currentUser = null;
let currentProfile = null;
let members = [];
let events = [];
let attendanceRows = [];
let attendanceCount = 0;
let upcomingCount = 0;
let activeUserId = null;
let awards = [];
let serviceGroups = [];
let serviceGroupMembers = [];
let lockers = [];
let exercises = [];
let allEvents = [];
let serviceBookEntries = [];
let clothingItems = [];
let clothingMovements = [];
let documents = [];
let lockerInspections = [];
let lockerFindings = [];
let serviceYears = [];
let appSettings = null;
let profiles = [];
let pinAssignments = [];
let conversations = [];
let calendarDate = new Date();
let supportTickets = [];
let activeMaintenancePeriod = null;

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}
function safeExternalUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}
function formatDate(value, options = { day: "2-digit", month: "2-digit", year: "numeric" }) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("de-DE", options).format(date);
}
function formatTime(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}
function calculateAge(value) {
  if (!value) return "—";
  const birth = new Date(value);
  if (Number.isNaN(birth.getTime())) return "—";
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
  return age >= 0 ? age + " Jahre" : "—";
}
function showAuth(message = null) {
  if (shell) shell.hidden = true;
  authGate.hidden = false;
  // Ohne neue Meldung den vorhandenen Status behalten. Andernfalls kann ein
  // paralleles INITIAL_SESSION-Ereignis die konkrete Login-Fehlermeldung löschen.
  if (message !== null && message !== undefined && message !== "") {
    authMessage.textContent = message;
  } else if (!authMessage.textContent.trim()) {
    authMessage.textContent = "Bitte gib deinen persönlichen Zugangscode ein.";
  }
  if (sessionLabel) sessionLabel.textContent = "Nicht angemeldet";
}
function showApp() {
  authGate.hidden = true;
  shell.hidden = false;
}
function stat(label, value, note, symbol) {
  return '<article class="stat-card"><div class="stat-top"><span>' + label + '</span><span class="stat-symbol">' + symbol + '</span></div><div class="stat-value">' + value + '</div><div class="stat-note">' + note + '</div></article>';
}
function badge(label, tone = "gray") {
  return '<span class="status ' + tone + '">' + escapeHtml(label) + '</span>';
}
function memberRows(list) {
  if (!list.length) return '<tr><td colspan="5">Keine Mitglieder für diese Auswahl gefunden.</td></tr>';
  return list.map(m => {
    const name = [m.first_name, m.last_name].filter(Boolean).join(" ");
    const initials = [m.first_name, m.last_name].filter(Boolean).map(part => part[0]).join("").toUpperCase();
    const active = !m.leave_date;
    return '<tr><td><div class="person"><span class="person-avatar">' + escapeHtml(initials || "JF") + '</span><span><strong>' + escapeHtml(name) + '</strong><small>Mitglied</small></span></div></td><td>' + escapeHtml(m.known_position || "—") + '</td><td>' + calculateAge(m.birth_date) + '</td><td>' + badge(active ? "Aktiv" : "Ausgeschieden", active ? "green" : "gray") + '</td><td>' + formatDate(m.join_date, { year: "numeric" }) + '</td></tr>';
  }).join("");
}
function eventMeta(event) {
  const time = formatTime(event.starts_at) + (event.ends_at ? "–" + formatTime(event.ends_at) : "");
  return [formatDate(event.starts_at, { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }), time, event.location].filter(Boolean).join(" · ");
}
function eventCards(list) {
  if (!list.length) return '<div class="empty-note">Keine anstehenden Dienste oder Veranstaltungen vorhanden.</div>';
  return list.map(event => {
    const date = new Date(event.starts_at);
    return '<div class="event"><div class="event-date"><strong>' + formatDate(event.starts_at, { day: "2-digit" }) + '</strong><small>' + formatDate(event.starts_at, { month: "short" }) + '</small></div><div class="event-info"><strong>' + escapeHtml(event.title) + '</strong><small>' + escapeHtml(eventMeta(event)) + '</small></div></div>';
  }).join("");
}
function heading(kicker, title, description, action = "") {
  return '<div class="page-heading"><div><div class="eyebrow">' + kicker + '</div><h1>' + title + '</h1><p>' + description + '</p></div>' + action + '</div>';
}

function dashboard() {
  const active = members.filter(member => !member.leave_date).length;
  return heading("ÜBERSICHT", "Dashboard", "Aktuelle Daten aus der gemeinsamen JUViS-Datenbank.") +
    '<div class="stats-grid">' +
    stat("Mitglieder gesamt", members.length, "Datensätze aus JUViS", "♙") +
    stat("Aktive Mitglieder", active, "Ohne Austrittsdatum", "✓") +
    stat("Anstehende Dienste", upcomingCount, "Nicht abgesagte Termine", "▤") +
    stat("Anwesenheitseinträge", attendanceCount, "Gespeicherte Teilnahmen", "◷") +
    '</div><div class="dashboard-grid"><div><section class="panel"><div class="panel-header"><h2>Mitgliederübersicht</h2><button class="subtle-link" data-go="members">Alle Mitglieder →</button></div><div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>FUNKTION</th><th>ALTER</th><th>STATUS</th><th>SEIT</th></tr></thead><tbody>' +
    memberRows(members.slice(0, 5)) +
    '</tbody></table></div></section><section class="panel"><div class="panel-header"><h2>Direktzugriff</h2></div><div class="quick-grid"><button class="quick-action" data-go="attendance"><b>Anwesenheit ansehen</b><small>Gespeicherte Teilnahmen aufrufen</small></button><button class="quick-action" data-go="planning"><b>Dienstplanung öffnen</b><small>Bestehende Termine anzeigen</small></button><button class="quick-action" data-go="members"><b>Mitglieder verwalten</b><small>Gemeinsame Stammdaten aufrufen</small></button><button class="quick-action" data-go="reports"><b>Auswertungen ansehen</b><small>Auswertungsbereich öffnen</small></button></div></section></div>' +
    '<div><section class="panel"><div class="panel-header"><h2>Anstehende Termine</h2><button class="subtle-link" data-go="planning">Alle Termine →</button></div><div class="event-list">' + eventCards(events.slice(0, 5)) + '</div></section><section class="panel"><div class="panel-header"><h2>Datenverbindung</h2></div><div class="notice notice-success">Verbunden mit dem bestehenden JUViS-Projekt. JF Manager liest dieselben Mitglieds- und Termindatensätze; es werden keine Kopien angelegt.</div></section></div></div>';
}
function membersView() {
  return heading("STAMMDATEN", "Mitglieder", "Mitgliederstammdaten direkt aus JUViS – Änderungen wirken künftig auf dieselben Datensätze.", '<button class="primary-btn" id="addMember" disabled title="Bearbeitungsfunktion folgt nach Rechte- und Formularprüfung">＋ Mitglied hinzufügen</button>') +
    '<section class="panel"><div class="toolbar"><input class="search-input" id="memberSearch" placeholder="Mitglied suchen …" aria-label="Mitglied suchen"><select class="filter-select" id="positionFilter"><option value="">Alle Funktionen</option>' +
    [...new Set(members.map(m => m.known_position).filter(Boolean))].sort().map(position => '<option value="' + escapeHtml(position) + '">' + escapeHtml(position) + '</option>').join("") +
    '</select><select class="filter-select" id="statusFilter"><option value="">Alle Status</option><option value="active">Aktiv</option><option value="left">Ausgeschieden</option></select></div><div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>FUNKTION</th><th>ALTER</th><th>STATUS</th><th>BEITRITT</th></tr></thead><tbody id="memberTable">' +
    memberRows(members) + '</tbody></table></div><div class="stat-note" style="margin:10px">Live-Daten aus public.members · Lesezugriff gemäß JUViS-Berechtigungen</div></section>';
}
function planningView() {
  const d = calendarDate;
  const year = d.getFullYear(), month = d.getMonth();
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - ((first.getDay() + 6) % 7));
  const days = Array.from({length:42}, (_,n) => new Date(start.getFullYear(), start.getMonth(), start.getDate()+n));
  const monthEvents = allEvents.filter(e => {
    const x = new Date(e.starts_at); return x.getFullYear() === year && x.getMonth() === month;
  });
  const cells = days.map(day => {
    const dayEvents = monthEvents.filter(e => new Date(e.starts_at).toDateString() === day.toDateString());
    return '<div class="calendar-day ' + (day.getMonth()===month?'':'outside-month') + (day.toDateString()===new Date().toDateString()?' today':'') + '">' +
      '<div class="calendar-day-number">' + day.getDate() + '</div>' +
      dayEvents.map(e => '<div class="calendar-event" title="' + escapeHtml(e.title) + ' · ' + formatTime(e.starts_at) + '"><strong>' + escapeHtml(e.title) + '</strong><small>' + formatTime(e.starts_at) + (e.location ? ' · '+escapeHtml(e.location) : '') + '</small></div>').join('') +
      '</div>';
  }).join('');
  const canCreate = ['admin','jf_wart','jf_stellvertreter','jugendsprecher','stv_jugendsprecher'].includes(currentProfile?.role);
  return heading("DIENSTVERWALTUNG", "Grafischer Dienstplan", "Monatsübersicht aller geplanten Dienste aus der gemeinsamen JUViS-Terminverwaltung.",
    (canCreate ? '<button class="primary-btn" id="toggleEventForm">＋ Dienst anlegen</button>' : '')) +
    '<section class="panel calendar-panel"><div class="calendar-toolbar"><button class="secondary-btn" id="calendarPrev">‹</button><strong>' +
    new Intl.DateTimeFormat("de-DE",{month:"long",year:"numeric"}).format(d) +
    '</strong><button class="secondary-btn" id="calendarNext">›</button><button class="subtle-link" id="calendarToday">Heute</button></div>' +
    '<div class="calendar-grid calendar-weekdays">' + ['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>'<div>'+x+'</div>').join('') + '</div>' +
    '<div class="calendar-grid">' + cells + '</div></section>' +
    (canCreate ? '<section class="panel event-create-panel" id="eventCreatePanel" hidden><div class="panel-header"><h2>Neuen Dienst erstellen</h2></div>' +
      '<form id="eventCreateForm" class="event-form">' +
      '<label>Bezeichnung<input name="title" required maxlength="160" placeholder="z. B. Übungsdienst"></label>' +
      '<label>Datum<input name="date" type="date" required value="' + year+'-'+String(month+1).padStart(2,'0')+'-01"></label>' +
      '<label>Beginn<input name="start" type="time" required value="18:00"></label>' +
      '<label>Ende<input name="end" type="time"></label>' +
      '<label>Ort<input name="location" maxlength="160" placeholder="Feuerwehrhaus"></label>' +
      '<label class="event-form-wide">Beschreibung<textarea name="description" rows="3" maxlength="4000" placeholder="Weitere Informationen zum Dienst"></textarea></label>' +
      '<div class="event-form-wide"><button class="primary-btn" type="submit" id="saveEventButton">Dienst speichern</button> <span id="eventFormMessage" class="stat-note" role="status"></span></div></form></section>' : '') +
    '<section class="panel"><div class="panel-header"><h2>Dienste im ausgewählten Monat</h2><span class="status gray">'+monthEvents.length+' Termine</span></div>' +
    '<div class="event-list">' + eventCards(monthEvents.sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at))) + '</div></section>';
}
function attendanceView() {
  const rows = attendanceRows.length ? attendanceRows.map(row => {
    const member = row.members ? [row.members.first_name, row.members.last_name].filter(Boolean).join(" ") : "—";
    const event = row.events ? row.events.title : "—";
    const status = row.status || "—";
    const tone = status === "present" ? "green" : status === "excused" ? "amber" : "gray";
    const labels = { present: "Anwesend", absent: "Abwesend", excused: "Entschuldigt", late: "Verspätet" };
    return '<tr><td>' + formatDate(row.created_at) + '</td><td>' + escapeHtml(event) + '</td><td>' + escapeHtml(member) + '</td><td>' + badge(labels[status] || status, tone) + '</td></tr>';
  }).join("") : '<tr><td colspan="4">Keine Anwesenheitseinträge verfügbar.</td></tr>';
  return heading("DIENSTDOKUMENTATION", "Anwesenheit", "Zuletzt gespeicherte Anwesenheitseinträge aus JUViS.") +
    '<section class="panel"><div class="panel-header"><h2>Letzte Einträge</h2><span class="status gray">Nur Anzeige</span></div><div class="table-wrap"><table><thead><tr><th>ERFASST</th><th>DIENST</th><th>MITGLIED</th><th>STATUS</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>';
}

function tablePanel(title, headers, rows, empty = "Keine Datensätze vorhanden.") {
  return '<section class="panel"><div class="panel-header"><h2>' + escapeHtml(title) + '</h2><span class="status gray">JUViS · Live</span></div><div class="table-wrap"><table><thead><tr>' + headers.map(h => '<th>' + escapeHtml(h) + '</th>').join("") + '</tr></thead><tbody>' +
    (rows.length ? rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join("") + '</tr>').join("") : '<tr><td colspan="' + headers.length + '">' + escapeHtml(empty) + '</td></tr>') +
    '</tbody></table></div></section>';
}
function awardsView() {
  const rows = awards.map(a => [[a.members?.first_name, a.members?.last_name].filter(Boolean).join(" ") || "—", a.title, formatDate(a.awarded_on), a.notes || "—"].map(escapeHtml));
  return heading("STAMMDATEN", "Auszeichnungen", "Ehrungen und Auszeichnungen aus public.member_awards.") + tablePanel("Vergebene Auszeichnungen", ["MITGLIED", "AUSZEICHNUNG", "DATUM", "BEMERKUNG"], rows);
}
function groupsView() {
  const rows = serviceGroups.map(g => {
    const linked = serviceGroupMembers.filter(x => x.group_id === g.id);
    return [escapeHtml(g.name), escapeHtml(g.description || "—"), escapeHtml(linked.map(x => [x.members?.first_name,x.members?.last_name].filter(Boolean).join(" ")).filter(Boolean).join(", ") || "—"), badge(g.is_active ? "Aktiv" : "Inaktiv", g.is_active ? "green" : "gray")];
  });
  return heading("STAMMDATEN", "Dienstgruppen", "Bestehende JUViS-Dienstgruppen inklusive Mitgliederzuordnung.") + tablePanel("Dienstgruppen", ["GRUPPE", "BESCHREIBUNG", "MITGLIEDER", "STATUS"], rows);
}
function lockersView() {
  const rows = lockers.map(l => {
    const assigned = members.filter(m => m.locker_number === l.locker_number).map(m => [m.first_name,m.last_name].filter(Boolean).join(" ")).join(", ");
    const items = clothingItems.filter(x => x.locker_number === l.locker_number).map(x => x.item).join(", ");
    return [escapeHtml(l.locker_number), escapeHtml(assigned || "Nicht zugeordnet"), escapeHtml(items || "—"), badge(l.is_active ? "Aktiv" : "Inaktiv", l.is_active ? "green" : "gray"), escapeHtml(l.notes || "—")];
  });
  const findings = lockerFindings.map(x => [escapeHtml(x.locker_number || "—"), escapeHtml(x.finding_type || "—"), escapeHtml(x.description || "—"), escapeHtml(x.status || "—"), formatDate(x.created_at)]);
  const inspections = lockerInspections.map(x => [formatDate(x.inspected_at), escapeHtml(x.status || "—"), formatDate(x.completed_at), escapeHtml(x.notes || "—")]);
  return heading("STAMMDATEN", "Spindverwaltung", "Spinde, Mitgliedszuordnungen, Ausrüstung und Prüffeststellungen aus JUViS.") +
    tablePanel("Spindbestand", ["SPIND", "MITGLIED", "AUSRÜSTUNG", "STATUS", "HINWEIS"], rows) +
    tablePanel("Prüffeststellungen", ["SPIND", "ART", "BESCHREIBUNG", "STATUS", "ERFASST"], findings) +
    tablePanel("Spindprüfungen", ["PRÜFDATUM", "STATUS", "ABGESCHLOSSEN", "HINWEISE"], inspections);
}
function masterServicesView() {
  const upcoming = allEvents.filter(e => !e.cancelled_at && new Date(e.starts_at) >= new Date()).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at));
  const rows = upcoming.map(e => [formatDate(e.starts_at), escapeHtml(e.title), escapeHtml(formatTime(e.starts_at)+(e.ends_at?'–'+formatTime(e.ends_at):'')), escapeHtml(e.location||'—'), badge('Geplant','green')]);
  const canCreate = ['admin','jf_wart','jf_stellvertreter','jugendsprecher','stv_jugendsprecher'].includes(currentProfile?.role);
  return heading("STAMMDATEN", "Dienste", "Anstehende Dienste und Termine aus JUViS. Neue Dienste werden in derselben gemeinsamen Terminliste gespeichert.",
    (canCreate ? '<button class="primary-btn" data-open-planning>＋ Neuen Dienst erstellen</button>' : '')) +
    tablePanel("Anstehende Dienste", ["DATUM","DIENST","ZEIT","ORT","STATUS"], rows, "Keine anstehenden Dienste vorhanden.") +
    '<div class="stat-note">Die Dienstanlage und der grafische Kalender befinden sich zentral unter Dienstverwaltung → Dienstplan.</div>';
}
function serviceListView() {
  const rows = allEvents.map(e => [formatDate(e.starts_at), escapeHtml(e.title), escapeHtml(formatTime(e.starts_at) + (e.ends_at ? "–" + formatTime(e.ends_at) : "")), escapeHtml(e.location || "—"), e.cancelled_at ? badge("Abgesagt", "amber") : badge("Geplant", "green")]);
  const bookRows = serviceBookEntries.map(x => [formatDate(x.created_at), escapeHtml(x.events?.title || "—"), escapeHtml(x.entry || "—")]);
  const yearRows = serviceYears.map(x => [escapeHtml(x.title || String(x.year)), x.year, badge(x.is_archived ? "Archiviert" : "Aktiv", x.is_archived ? "gray" : "green")]);
  return heading("DIENSTVERWALTUNG", "Dienste", "Termine aus events, Dienstjahre und Dokumentation aus dem digitalen Dienstbuch.") +
    tablePanel("Dienst- und Veranstaltungstermine", ["DATUM", "BEZEICHNUNG", "ZEIT", "ORT", "STATUS"], rows) +
    tablePanel("Dienstbuch-Einträge", ["ERFASST", "TERMIN", "DOKUMENTATION"], bookRows) +
    tablePanel("Dienstjahre", ["BEZEICHNUNG", "JAHR", "STATUS"], yearRows);
}
function equipmentView() {
  const rows = clothingItems.map(x => [escapeHtml(x.item), escapeHtml(x.size || "—"), escapeHtml(x.locker_number || "—"), escapeHtml(x.members ? [x.members.first_name,x.members.last_name].filter(Boolean).join(" ") : "—"), escapeHtml(x.status || "—"), escapeHtml(x.qr_code || "—")]);
  const movementRows = clothingMovements.map(x => [formatDate(x.created_at), escapeHtml(x.clothing_item || "—"), escapeHtml(x.action || "—"), escapeHtml(x.previous_locker_number || "—"), escapeHtml(x.new_locker_number || "—"), escapeHtml(x.performed_by_label || "—")]);
  return heading("ORGANISATION", "Material & Ausrüstung", "Ausrüstungsbestand und Bewegungsverlauf aus den bestehenden JUViS-Tabellen.") +
    tablePanel("Ausrüstungsbestand", ["GEGENSTAND", "GRÖSSE", "SPIND", "MITGLIED", "STATUS", "QR-CODE"], rows) +
    tablePanel("Materialbewegungen", ["DATUM", "GEGENSTAND", "VORGANG", "VORHERIGER SPIND", "NEUER SPIND", "ERFASST VON"], movementRows);
}

function documentsView() {
  const rows = documents.map(d => {
    const url = safeExternalUrl(d.url);
    return [escapeHtml(d.title), escapeHtml(d.description || "—"), escapeHtml(d.audience || "—"), formatDate(d.created_at), url ? '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">Öffnen</a>' : "—"];
  });
  return heading("ORGANISATION", "Dokumente", "Dokumente aus public.documents. Die Sichtbarkeit richtet sich nach der in JUViS hinterlegten Zielgruppe.") +
    tablePanel("Dokumentenablage", ["TITEL", "BESCHREIBUNG", "ZIELGRUPPE", "ERSTELLT", "LINK"], rows);
}
function reportsView() {
  const counts = attendanceRows.reduce((acc, r) => { acc[r.status || "unknown"] = (acc[r.status || "unknown"] || 0) + 1; return acc; }, {});
  const rows = Object.entries(counts).map(([k,v]) => [escapeHtml(({present:"Anwesend",absent:"Abwesend",excused:"Entschuldigt",late:"Verspätet"}[k] || k)), String(v)]);
  const activeMembers = members.filter(m => !m.leave_date).length;
  return heading("AUSWERTUNGEN", "Auswertungen", "Kennzahlen werden aus vorhandenen JUViS-Datensätzen berechnet; die Anwesenheitsaufstellung umfasst die zuletzt geladenen 30 Einträge.") +
    '<div class="stats-grid">' + stat("Aktive Mitglieder", activeMembers, "Ohne Austrittsdatum", "✓") + stat("Termine gesamt", allEvents.length, "In JUViS gespeicherte Termine", "▤") + stat("Auszeichnungen", awards.length, "Vergebene Ehrungen", "★") + stat("Ausrüstungspositionen", clothingItems.length, "Materialdatensätze", "▣") + '</div>' +
    tablePanel("Anwesenheit · letzte 30 Einträge", ["STATUS", "ANZAHL"], rows);
}
function maintenanceView() {
  const s = appSettings || {};
  const isAdmin = currentProfile?.role === "admin";
  const action = isAdmin ? '<button class="primary-btn" id="toggleMaintenance">' + (s.maintenance_mode ? "Wartungsmodus deaktivieren" : "Wartungsmodus aktivieren") + '</button>' : "";
  return heading("ADMINISTRATION", "Wartungsmodus", "Wartungszeiträume planen und den Anmeldestopp für reguläre Konten steuern.", action) +
    '<section class="panel"><div class="panel-header"><h2>Systemstatus</h2></div><div class="notice">' +
    ((s.maintenance_mode || activeMaintenancePeriod) ? "Wartungsmodus ist aktiv. Normale Konten werden bei der Anmeldung blockiert; Administratoren behalten Zugriff." : "Wartungsmodus ist derzeit nicht aktiv.") +
    '<br>' + escapeHtml(activeMaintenancePeriod?.message || s.maintenance_message || "Keine Wartungsmeldung hinterlegt.") + '</div></section>' +
    (isAdmin ? '<section class="panel"><div class="panel-header"><h2>Wartungszeitraum erstellen</h2></div><form id="maintenancePeriodForm" class="event-form">' +
      '<label>Bezeichnung<input name="title" required maxlength="120" placeholder="z. B. Systemupdate"></label>' +
      '<label>Beginn<input name="starts_at" type="datetime-local" required></label>' +
      '<label>Ende<input name="ends_at" type="datetime-local" required></label>' +
      '<label class="event-form-wide">Hinweis<input name="message" maxlength="500" placeholder="Währenddessen ist die Anmeldung für reguläre Konten gesperrt."></label>' +
      '<div class="event-form-wide"><button class="primary-btn" type="submit">Zeitraum speichern</button> <span id="maintenancePeriodMessage" class="stat-note" role="status"></span></div></form></section>' +
      '<section class="panel"><div class="panel-header"><h2>Geplante Wartungszeiträume</h2></div><div class="table-wrap"><table><thead><tr><th>ZEITRAUM</th><th>BEGINN</th><th>ENDE</th><th>HINWEIS</th></tr></thead><tbody id="maintenancePeriodsTable"><tr><td colspan="4">Wartungszeiträume werden geladen …</td></tr></tbody></table></div></section>' : '');
}
function accountsView() {
  if (currentProfile?.role !== "admin") {
    return heading("ADMINISTRATION", "Accounts", "Die Verwaltung persönlicher Zugangscodes ist Administratoren vorbehalten.") +
      '<section class="panel"><div class="notice">Keine Berechtigung für die Zugangscodeverwaltung.</div></section>';
  }
  const eligible = profiles.filter(p => allowedRoles.includes(p.role));
  const options = eligible.map(p => '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.display_name || p.username || p.id) + ' · ' + escapeHtml(p.role) + '</option>').join("");
  return heading("ADMINISTRATION", "Accounts & Zugangscodes", "Persönliche Zugangscodes für bestehende JUViS-Konten vergeben. Die Rolle wird weiterhin automatisch aus JUViS übernommen.") +
    '<section class="panel"><div class="panel-header"><h2>Zugangscode vergeben oder ändern</h2><span class="status gray">Nur Admin</span></div>' +
    '<form id="pinAssignmentForm" class="toolbar" style="align-items:end;flex-wrap:wrap">' +
    '<label style="display:grid;gap:6px;min-width:220px;flex:1">Benutzerkonto<select id="pinUser" class="filter-select" required>' + options + '</select></label>' +
    '<label style="display:grid;gap:6px;min-width:180px;flex:1">Neuer Zugangscode<input id="pinValue" class="search-input" type="password" minlength="4" maxlength="12" autocomplete="new-password"  required placeholder="4–12 Zeichen"></label>' +
    '<button class="primary-btn" id="savePinButton" type="submit">Zugangscode speichern</button></form>' +
    '<p id="pinAdminMessage" class="stat-note" role="status">Zugangscodes werden geschützt gespeichert. Der Code wird nach dem Speichern nicht mehr angezeigt.</p></section>' +
    '<section class="panel"><div class="panel-header"><h2>Freigeschaltete Konten</h2><span class="status gray">JUViS-Rollen</span></div>' +
    '<div class="table-wrap"><table><thead><tr><th>BENUTZER</th><th>ROLLE</th><th>ZUGANG</th><th>AKTION</th></tr></thead><tbody id="pinAssignmentsTable"><tr><td colspan="4">Zugangscodes werden geladen …</td></tr></tbody></table></div></section>';
}
async function refreshPinAssignments() {
  const table = document.querySelector("#pinAssignmentsTable");
  if (!table || currentProfile?.role !== "admin") return;
  const { data, error } = await supabase.functions.invoke("jf-manager-pin-auth", { body: { action: "list" } });
  if (error) {
    table.innerHTML = '<tr><td colspan="4">Zugangscodes konnten nicht geladen werden: ' + escapeHtml(error.message) + '</td></tr>';
    return;
  }
  pinAssignments = data?.assignments || [];
  const eligible = profiles.filter(p => allowedRoles.includes(p.role));
  table.innerHTML = eligible.map(p => {
    const assigned = pinAssignments.some(a => a.user_id === p.id);
    return '<tr><td>' + escapeHtml(p.display_name || p.username || "—") + '</td><td>' + escapeHtml(p.role) + '</td><td>' + badge(assigned ? "Freigeschaltet" : "Kein Zugang", assigned ? "green" : "gray") + '</td><td>' +
      (assigned ? '<button class="subtle-link" type="button" data-remove-pin="' + escapeHtml(p.id) + '">Zugang entfernen</button>' : '<span class="stat-note">Nicht eingerichtet</span>') + '</td></tr>';
  }).join("") || '<tr><td colspan="4">Keine freigegebenen JUViS-Konten gefunden.</td></tr>';
  table.querySelectorAll("[data-remove-pin]").forEach(button => button.addEventListener("click", async () => {
    if (!confirm("Den JF-Manager-Zugang für dieses Konto wirklich entfernen?")) return;
    button.disabled = true;
    const { error: removeError } = await supabase.functions.invoke("jf-manager-pin-auth", { body: { action: "remove_pin", user_id: button.dataset.removePin } });
    const message = document.querySelector("#pinAdminMessage");
    if (removeError) message.textContent = "Zugang konnte nicht entfernt werden: " + removeError.message;
    else { message.textContent = "Der Zugang wurde entfernt."; await refreshPinAssignments(); }
  }));
}
function wirePinManagement() {
  const form = document.querySelector("#pinAssignmentForm");
  if (!form) return;
  refreshPinAssignments();
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const userId = document.querySelector("#pinUser").value;
    const pinInput = document.querySelector("#pinValue");
    const pin = pinInput.value;
    const button = document.querySelector("#savePinButton");
    const message = document.querySelector("#pinAdminMessage");
    if (!/^[\p{L}\p{N}]{4,12}$/u.test(pin)) {
      message.textContent = "Der Zugangscode muss 4 bis 12 Buchstaben und/oder Zahlen enthalten.";
      return;
    }
    button.disabled = true;
    message.textContent = "Zugangscode wird sicher gespeichert …";
    try {
      const { error } = await supabase.functions.invoke("jf-manager-pin-auth", { body: { action: "set_pin", user_id: userId, pin } });
      if (error) throw error;
      pinInput.value = "";
      message.textContent = "Zugangscode wurde vergeben. Die Anmeldung erfolgt ab sofort mit diesem Code.";
      await refreshPinAssignments();
    } catch (error) {
      message.textContent = "Speichern fehlgeschlagen: " + (error.message || "Unbekannter Fehler");
    } finally {
      button.disabled = false;
    }
  });
}
function rolesView() {
  return heading("ADMINISTRATION", "Rechte & Rollen", "Die Rollensteuerung bleibt zentral in JUViS. JF Manager übernimmt die dort hinterlegte Rolle.") +
    tablePanel("Aktuelle Sitzung", ["ANMELDUNG", "ROLLE"], [[escapeHtml(currentProfile?.display_name || currentUser?.email || "—"), escapeHtml(currentProfile?.role || "—")]]) +
    '<div class="notice">Rollenänderungen werden hier bewusst nicht angeboten: Die bestehenden JUViS-Richtlinien erlauben keine allgemeine Rollenverwaltung über diese Oberfläche.</div>';
}
function chatView() {
  const rows = conversations.map(c => {
    const otherId = c.user_one === activeUserId ? c.user_two : c.user_one;
    return [escapeHtml(otherId), formatDate(c.created_at), escapeHtml(c.chat_messages?.[0]?.body || "Noch keine Nachricht")];
  });
  return heading("KOMMUNIKATION", "Chat", "Direktunterhaltungen aus JUViS. Es werden nur Gespräche angezeigt, an denen das angemeldete Konto beteiligt ist.") +
    tablePanel("Unterhaltungen", ["GESPRÄCHSPARTNER-ID", "ERSTELLT", "LETZTE NACHRICHT"], rows);
}
function supportView() {
  return heading("SUPPORT", "Support-Tickets", "Tickets aus JF Digital. Status und Zuständigkeit können hier zentral eingesehen und verwaltet werden.") +
    '<section class="panel"><div class="toolbar"><select id="ticketStatusFilter" class="filter-select"><option value="">Alle Tickets</option><option value="eingegangen">Eingegangen</option><option value="in_bearbeitung">In Bearbeitung</option><option value="wartet_auf_rueckmeldung">Wartet auf Rückmeldung</option><option value="geloest">Gelöst</option><option value="geschlossen">Geschlossen</option></select><button class="secondary-btn" id="refreshTickets">Aktualisieren</button><span id="ticketMessage" class="stat-note" role="status"></span></div>' +
    '<div class="table-wrap"><table><thead><tr><th>TICKET</th><th>BETREFF</th><th>KATEGORIE</th><th>ERSTELLT</th><th>STATUS</th><th>AKTION</th></tr></thead><tbody id="supportTicketsTable"><tr><td colspan="6">Tickets werden geladen …</td></tr></tbody></table></div></section>';
}
async function loadSupportTickets(status = "") {
  const table = document.querySelector("#supportTicketsTable");
  const message = document.querySelector("#ticketMessage");
  if (!table) return;
  table.innerHTML = '<tr><td colspan="6">Tickets werden geladen …</td></tr>';
  const {data,error} = await supabase.functions.invoke("support-admin",{body:{action:"list",status:status||null}});
  if(error || !data?.success) {
    table.innerHTML = '<tr><td colspan="6">Tickets konnten nicht geladen werden: '+escapeHtml(data?.error||error?.message||"Unbekannter Fehler")+'</td></tr>';
    return;
  }
  supportTickets = Array.isArray(data.tickets) ? data.tickets : [];
  table.innerHTML = supportTickets.length ? supportTickets.map(t => {
    const id = escapeHtml(t.id || "");
    const code = escapeHtml(t.ticket_code || t.ticket_number || (t.id||"").slice(0,8));
    const statusValue = t.status || "eingegangen";
    return '<tr><td>'+code+'</td><td><strong>'+escapeHtml(t.subject||"—")+'</strong><small class="ticket-subline">'+escapeHtml(t.submitter_name||t.member_name_snapshot||"")+'</small></td><td>'+escapeHtml(t.category||"—")+'</td><td>'+formatDate(t.created_at)+'</td><td>'+badge(statusValue.replaceAll("_"," "),statusValue==="geloest"||statusValue==="geschlossen"?"green":"amber")+'</td><td><button class="subtle-link" data-ticket-detail="'+id+'">Details</button></td></tr>';
  }).join("") : '<tr><td colspan="6">Keine Support-Tickets vorhanden.</td></tr>';
  if(message) message.textContent = supportTickets.length+" Ticket(s) geladen.";
  table.querySelectorAll("[data-ticket-detail]").forEach(b=>b.addEventListener("click",()=>showTicketDetail(b.dataset.ticketDetail)));
}
async function showTicketDetail(ticketId) {
  const {data,error}=await supabase.functions.invoke("support-admin",{body:{action:"detail",ticket_id:ticketId}});
  if(error||!data?.success){alert("Ticketdetails konnten nicht geladen werden: "+(data?.error||error?.message||"Unbekannter Fehler"));return;}
  const t=data.ticket;
  const detail = Array.isArray(t) ? t[0] : t;
  if(!detail){alert("Keine Ticketdetails erhalten.");return;}
  alert("Betreff: "+(detail.subject||"—")+"\nKategorie: "+(detail.category||"—")+"\nStatus: "+(detail.status||"—")+"\nErstellt: "+formatDate(detail.created_at)+"\n\n"+(detail.description||"Keine Beschreibung"));
  const status = detail.status || "eingegangen";
  const next = prompt("Ticketstatus eingeben (eingegangen, in_bearbeitung, wartet_auf_rueckmeldung, geloest, geschlossen):",status);
  if(next===null)return;
  const valid=["eingegangen","in_bearbeitung","wartet_auf_rueckmeldung","geloest","geschlossen"];
  if(!valid.includes(next)){alert("Ungültiger Ticketstatus.");return;}
  const {error:updateError,data:updateData}=await supabase.functions.invoke("support-admin",{body:{action:"update",ticket_id:ticketId,status:next}});
  if(updateError||!updateData?.success){alert("Status konnte nicht geändert werden: "+(updateData?.error||updateError?.message||"Unbekannter Fehler"));return;}
  await loadSupportTickets(document.querySelector("#ticketStatusFilter")?.value||"");
}
function supportHomeView() {
  return heading("SUPPORT", "Support aufrufen", "Dieser Bereich bleibt vorerst leer.") +
    '<section class="panel"><div class="empty-note">Der Bereich ist noch nicht aktiviert.</div></section>';
}
function simpleView(view) {
  const defaults = {
    equipment: ["ORGANISATION", "Material & Ausrüstung", "Materialbestand, Prüfungen und Ausgaben."],
    reports: ["AUSWERTUNGEN", "Auswertungen", "Kennzahlen, Dienstbeteiligung und Übersichten."],
    settings: ["KONFIGURATION", "Einstellungen", "Einstellungen für den JF Manager."]
  };
  const data = defaults[view] || ["BEREICH", titles[view] || view, "Dieser Bereich wird schrittweise an die gemeinsame Datenbasis angeschlossen."];
  return heading(data[0], data[1], data[2]) + '<section class="panel"><div class="empty-note">Das Modul ist vorbereitet. Die Datenanbindung erfolgt auf Basis der bereits vorhandenen JUViS-Tabellen – ohne parallele Datenspeicherung.</div></section>';
}
function organisationView() {
  return heading("ORGANISATION", "Organisation", "Material, Auswertungen und organisatorische Ressourcen.") +
    '<div class="quick-grid"><button class="quick-action" data-go="equipment"><b>Material & Ausrüstung</b><small>Bestände, Prüfungen und Ausgaben</small></button><button class="quick-action" data-go="reports"><b>Auswertungen</b><small>Kennzahlen und Übersichten</small></button></div>';
}
function moduleView(view) {
  const descriptions = {
    awards: "Auszeichnungen und Ehrungen der Mitglieder dokumentieren.",
    masterServices: "Dienstarten und wiederverwendbare Dienstvorlagen pflegen.",
    groups: "Dienstgruppen der Kinder- und Jugendfeuerwehr verwalten.",
    lockers: "Spinde, Zuordnungen und Belegungen verwalten.",
    serviceList: "Geplante und durchgeführte Dienste verwalten.",
    serviceGroups: "Dienstgruppen für die Dienstplanung organisieren.",
    tickets: "Supportanfragen erstellen, verfolgen und bearbeiten.",
    supportHome: "Support und Hilfestellungen aufrufen.",
    roles: "Benutzerrechte und Rollen zentral festlegen.",
    maintenance: "Wartungsmodus für geplante Arbeiten steuern.",
    accounts: "Benutzerkonten und Zugänge organisieren.",
    modulesHome: "Weitere Module des JF Manager.",
    settings: "Programmweite Einstellungen und persönliche Vorgaben."
  };
  const title = moduleNames[view] || titles[view] || view;
  return heading("JF MANAGER · " + (titles[currentSection] || "BEREICH").toUpperCase(), title, descriptions[view] || "Dieser Bereich wird vorbereitet.") +
    '<section class="panel"><div class="panel-header"><h2>' + escapeHtml(title) + '</h2><span class="status gray">Modul vorbereitet</span></div><div class="empty-note">Die Datenstruktur wird vor der Aktivierung mit den bestehenden JUViS-Tabellen und Berechtigungen abgeglichen.</div></section>';
}
function renderSectionNav(section, selected) {
  const host = document.querySelector("#sectionNav");
  const items = sectionMenus[section] || [];
  host.innerHTML = items.length ? items.map(([key, label]) => '<button class="subnav-item ' + (key === selected ? "active" : "") + '" data-module="' + key + '">' + label + '</button>').join("") :
    '<span class="subnav-empty">' + (section === "dashboard" ? "Dashboard" : "Keine Unterbereiche in diesem Abschnitt") + '</span>';
  host.querySelectorAll("[data-module]").forEach(button => button.addEventListener("click", () => renderModule(button.dataset.module)));
}
function renderModule(view) {
  renderSectionNav(currentSection, view);
  breadcrumb.textContent = (titles[currentSection] || "") + (moduleNames[view] ? " › " + moduleNames[view] : "");
  const views = { awards: awardsView, masterServices: masterServicesView, groups: groupsView, serviceGroups: groupsView, lockers: lockersView, serviceList: serviceListView, equipment: equipmentView, documents: documentsView, reports: reportsView, tickets: supportView, supportHome: supportHomeView, roles: rolesView, maintenance: maintenanceView, accounts: accountsView, chatHome: chatView };
  content.innerHTML = view === "members" ? membersView() : view === "planning" ? planningView() : views[view] ? views[view]() : moduleView(view);
  wireView();
  if (view === "accounts") wirePinManagement();
  if (view === "tickets") loadSupportTickets();
  if (view === "maintenance") wireMaintenancePeriods();
  wireCalendar();
  const toggle = document.querySelector("#toggleMaintenance");
  if (toggle) toggle.addEventListener("click", async () => {
    toggle.disabled = true;
    const { error } = await supabase.from("app_settings").update({ maintenance_mode: !appSettings?.maintenance_mode, updated_by: activeUserId }).eq("id", true);
    if (error) alert("Änderung nicht möglich: " + error.message);
    else { await loadData(); renderModule("maintenance"); }
    toggle.disabled = false;
  });
}
function render(view = "dashboard") {
  currentSection = view;
  breadcrumb.textContent = titles[view] || view;
  navButtons.forEach(button => button.classList.toggle("active", button.dataset.view === view));
  const selected = view === "members" ? "members" : view === "planning" || view === "dienstverwaltung" ? "planning" :
    view === "equipment" || view === "documents" || view === "reports" ? view : view === "settings" ? "settings" :
    view === "chat" ? "chatHome" : view === "support" ? "tickets" :
    view === "admin" ? "roles" : view === "modules" ? "modulesHome" : null;
  renderSectionNav(view, selected);
  content.innerHTML = view === "dashboard" ? dashboard() : view === "members" ? membersView() :
    view === "planning" || view === "dienstverwaltung" ? planningView() : view === "attendance" ? attendanceView() :
    view === "organisation" ? organisationView() : view === "admin" ? rolesView() :
    view === "support" ? supportView() : view === "settings" ? moduleView("settings") :
    view === "modules" ? moduleView("modulesHome") : view === "chat" ? chatView() : simpleView(view);
  wireView();
  wireCalendar();
  if (view === "support") loadSupportTickets();
}
function wireCalendar() {
  const prev=document.querySelector("#calendarPrev"),next=document.querySelector("#calendarNext");
  const today=document.querySelector("#calendarToday"),open=document.querySelector("#toggleEventForm");
  if(prev)prev.addEventListener("click",()=>{calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()-1,1);renderModule("planning");});
  if(next)next.addEventListener("click",()=>{calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()+1,1);renderModule("planning");});
  if(today)today.addEventListener("click",()=>{calendarDate=new Date();renderModule("planning");});
  if(open)open.addEventListener("click",()=>{const p=document.querySelector("#eventCreatePanel");if(p)p.hidden=!p.hidden;});
  const form=document.querySelector("#eventCreateForm");
  if(form)form.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(form),msg=document.querySelector("#eventFormMessage"),btn=document.querySelector("#saveEventButton");
    const date=f.get("date"),start=f.get("start"),end=f.get("end");
    const starts_at=new Date(date+"T"+start).toISOString(),ends_at=end?new Date(date+"T"+end).toISOString():null;
    if(ends_at && new Date(ends_at)<=new Date(starts_at)){msg.textContent="Das Ende muss nach dem Beginn liegen.";return;}
    btn.disabled=true;msg.textContent="Dienst wird gespeichert …";
    const {error}=await supabase.from("events").insert({title:String(f.get("title")).trim(),starts_at,ends_at,location:String(f.get("location")||"").trim()||null,description:String(f.get("description")||"").trim()||null,created_by:activeUserId});
    if(error)msg.textContent="Speichern fehlgeschlagen: "+error.message;
    else{await loadData();renderModule("planning");}
    btn.disabled=false;
  });
}
async function wireMaintenancePeriods() {
  const table=document.querySelector("#maintenancePeriodsTable"),form=document.querySelector("#maintenancePeriodForm");
  if(table){
    const {data,error}=await supabase.from("jf_manager_maintenance_periods").select("id,title,starts_at,ends_at,message").order("starts_at",{ascending:false});
    table.innerHTML=error?'<tr><td colspan="4">Zeiträume konnten nicht geladen werden: '+escapeHtml(error.message)+'</td></tr>':
      (data||[]).map(p=>'<tr><td>'+escapeHtml(p.title)+'</td><td>'+formatDate(p.starts_at,{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})+'</td><td>'+formatDate(p.ends_at,{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})+'</td><td>'+escapeHtml(p.message||"—")+'</td></tr>').join("")||'<tr><td colspan="4">Noch keine Wartungszeiträume geplant.</td></tr>';
  }
  if(form)form.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(form),msg=document.querySelector("#maintenancePeriodMessage");
    const starts_at=new Date(f.get("starts_at")).toISOString(),ends_at=new Date(f.get("ends_at")).toISOString();
    if(new Date(ends_at)<=new Date(starts_at)){msg.textContent="Das Ende muss nach dem Beginn liegen.";return;}
    const {error}=await supabase.from("jf_manager_maintenance_periods").insert({title:String(f.get("title")).trim(),starts_at,ends_at,message:String(f.get("message")||"").trim()||null,created_by:activeUserId});
    if(error)msg.textContent="Speichern fehlgeschlagen: "+error.message;else{form.reset();await wireMaintenancePeriods();}
  });
}
function wireView() {
  content.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => render(button.dataset.go)));
  const search = document.querySelector("#memberSearch");
  if (search) {
    const update = () => {
      const query = search.value.toLocaleLowerCase("de");
      const position = document.querySelector("#positionFilter").value;
      const status = document.querySelector("#statusFilter").value;
      const filtered = members.filter(member => {
        const name = [member.first_name, member.last_name].join(" ").toLocaleLowerCase("de");
        const active = !member.leave_date;
        return (name.includes(query) || (member.email || "").toLocaleLowerCase("de").includes(query)) &&
          (!position || member.known_position === position) &&
          (!status || (status === "active" ? active : !active));
      });
      document.querySelector("#memberTable").innerHTML = memberRows(filtered);
    };
    search.addEventListener("input", update);
    document.querySelector("#positionFilter").addEventListener("change", update);
    document.querySelector("#statusFilter").addEventListener("change", update);
  }
}
async function loadData() {
  const now = new Date().toISOString();
  const results = await Promise.all([
    supabase.from("members").select("id,first_name,last_name,email,birth_date,join_date,leave_date,known_position,locker_number,phone").order("last_name", { ascending: true }),
    supabase.from("events").select("id,title,starts_at,ends_at,location,description,cancelled_at").gte("starts_at", now).is("cancelled_at", null).order("starts_at", { ascending: true }).limit(8),
    supabase.from("attendance").select("id", { count: "exact", head: true }),
    supabase.from("events").select("id", { count: "exact", head: true }).gte("starts_at", now).is("cancelled_at", null),
    supabase.from("attendance").select("id,status,created_at,events(title,starts_at),members(first_name,last_name)").order("created_at", { ascending: false }).limit(30),
    supabase.from("member_awards").select("id,member_id,title,awarded_on,notes,members(first_name,last_name)").order("awarded_on", { ascending: false }),
    supabase.from("service_groups").select("id,name,description,is_active").order("name"),
    supabase.from("service_group_members").select("id,group_id,member_id,members(first_name,last_name)"),
    supabase.from("lockers").select("id,locker_number,qr_code,notes,is_active").order("locker_number"),
    supabase.from("exercises").select("id,title,notes,planned_date").order("planned_date", { ascending: false }),
    supabase.from("events").select("id,title,starts_at,ends_at,location,description,cancelled_at").order("starts_at", { ascending: true }).limit(500),
    supabase.from("service_book_entries").select("id,entry,created_at,events(title,starts_at)").order("created_at", { ascending: false }).limit(100),
    supabase.from("clothing").select("id,item,size,locker_number,qr_code,status,member_id,members(first_name,last_name)").order("item"),
    supabase.from("clothing_movements").select("id,clothing_item,action,previous_locker_number,new_locker_number,performed_by_label,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("documents").select("id,title,url,description,audience,created_at").order("created_at", { ascending: false }),
    supabase.from("locker_inspections").select("id,status,inspected_at,completed_at,notes").order("inspected_at", { ascending: false }).limit(50),
    supabase.from("locker_findings").select("id,locker_number,finding_type,description,status,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("service_years").select("id,year,title,is_archived").order("year", { ascending: false }),
    supabase.from("app_settings").select("id,maintenance_mode,maintenance_message,updated_at,updated_by").limit(1),
    supabase.from("profiles").select("id,display_name,username,role,phone").order("display_name"),
    supabase.from("chat_conversations").select("id,user_one,user_two,created_at,chat_messages(body,created_at)").or("user_one.eq." + activeUserId + ",user_two.eq." + activeUserId).order("created_at", { ascending: false })
  ]);
  const [mr,er,ac,uc,ar,awr,sgr,sgmr,lr,xr,aer,sber,cr,cmr,dr,lir,lfr,syr,sr,pr,chr] = results;
  for (const result of [mr,er,ac,uc]) if (result.error) throw result.error;
  members = mr.data || []; events = er.data || []; attendanceCount = ac.count || 0; upcomingCount = uc.count || 0;
  attendanceRows = ar.error ? [] : (ar.data || []);
  awards = awr.error ? [] : (awr.data || []);
  serviceGroups = sgr.error ? [] : (sgr.data || []);
  serviceGroupMembers = sgmr.error ? [] : (sgmr.data || []);
  lockers = lr.error ? [] : (lr.data || []);
  exercises = xr.error ? [] : (xr.data || []);
  allEvents = aer.error ? [] : (aer.data || []);
  serviceBookEntries = sber.error ? [] : (sber.data || []);
  clothingItems = cr.error ? [] : (cr.data || []);
  clothingMovements = cmr.error ? [] : (cmr.data || []);
  documents = dr.error ? [] : (dr.data || []);
  lockerInspections = lir.error ? [] : (lir.data || []);
  lockerFindings = lfr.error ? [] : (lfr.data || []);
  serviceYears = syr.error ? [] : (syr.data || []);
  appSettings = sr.error ? null : (sr.data || [])[0] || null;
  profiles = pr.error ? [] : (pr.data || []);
  conversations = chr.error ? [] : (chr.data || []);
}
async function initializeSession(session) {
  if (!session) {
    activeUserId = null;
    currentUser = null;
    currentProfile = null;
    showAuth();
    return;
  }
  if (activeUserId === session.user.id) return;
  activeUserId = session.user.id;
  currentUser = session.user;
  authMessage.textContent = "Daten werden geladen …";
  try {
    const { data: profile, error } = await supabase.from("profiles").select("display_name,role,username").eq("id", session.user.id).maybeSingle();
    if (error) throw error;
    if (!profile || !allowedRoles.includes(profile.role)) {
      await supabase.auth.signOut();
      activeUserId = null;
      showAuth("Für dieses Konto ist kein Verwaltungszugriff im JF Manager freigeschaltet.");
      return;
    }
    currentProfile = profile;
    const now = new Date().toISOString();
    const [{data: maintenance}, {data: periods}] = await Promise.all([
      supabase.from("app_settings").select("maintenance_mode,maintenance_message").eq("id",true).maybeSingle(),
      supabase.from("jf_manager_maintenance_periods").select("title,message").lte("starts_at",now).gt("ends_at",now).limit(1)
    ]);
    activeMaintenancePeriod = periods?.[0] || null;
    if ((maintenance?.maintenance_mode || activeMaintenancePeriod) && profile.role !== "admin") {
      const message = activeMaintenancePeriod?.message || maintenance?.maintenance_message || "Der JF Manager befindet sich derzeit im Wartungsmodus. Bitte versuche es später erneut.";
      await supabase.auth.signOut(); activeUserId=null; currentUser=null; currentProfile=null;
      showAuth(message); return;
    }
    await loadData();
    showApp();
    if (sessionLabel) sessionLabel.textContent = (profile.display_name || profile.username || session.user.email || "Angemeldet") + " · " + profile.role;
    render("dashboard");
  } catch (error) {
    activeUserId = null;
    showAuth("Verbindung fehlgeschlagen: " + (error.message || "Unbekannter Fehler"));
  }
}

authForm.addEventListener("submit", async event => {
  event.preventDefault();
  const pin = document.querySelector("#loginPin").value;
  const submit = document.querySelector("#loginSubmit");
  submit.disabled = true;
  authMessage.textContent = "Zugangscode wird geprüft …";
  try {
    const { data, error } = await supabase.functions.invoke("jf-manager-pin-auth", { body: { action: "login", pin } });
    if (error || !data?.session?.access_token || !data?.session?.refresh_token) {
      let detail = data?.error || "";
      if (!detail && error?.context) {
        try {
          const response = error.context;
          const body = typeof response.json === "function" ? await response.clone().json() : null;
          detail = body?.error || body?.message || "";
        } catch {}
      }
      authMessage.textContent = detail || error?.message || "Der Zugangscode ist nicht korrekt oder nicht freigeschaltet.";
      return;
    }
    const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token
    });
    if (sessionError || !sessionData.session) {
      authMessage.textContent = "Supabase hat die Sitzung abgelehnt: " + (sessionError?.message || "Keine gültige Sitzung erhalten.");
      return;
    }
    document.querySelector("#loginPin").value = "";
    await initializeSession(sessionData.session);
  } catch (error) {
    authMessage.textContent = "Verbindungsfehler bei der Anmeldung: " + (error.message || "Bitte Verbindung prüfen.");
  } finally {
    submit.disabled = false;
  }
});
// Kennzeichnet, dass das Anmeldemodul vollständig initialisiert und der Submit-Handler registriert ist.
window.__jfManagerAppReady = true;
const adminRecoveryForm = document.querySelector("#adminRecoveryForm");
adminRecoveryForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const code = document.querySelector("#adminRecoveryCode").value.trim();
  const button = document.querySelector("#adminRecoverySubmit");
  button.disabled = true;
  authMessage.textContent = "Admin-Erstzugang wird geprüft …";
  try {
    const { data, error } = await supabase.functions.invoke("jf-manager-admin-recovery", { body: { code } });
    if (error || !data?.token_hash) {
      authMessage.textContent = data?.error || error?.message || "Erstzugang konnte nicht bestätigt werden.";
      return;
    }
    const { data: sessionData, error: sessionError } = await supabase.auth.verifyOtp({ token_hash: data.token_hash, type: data.type || "magiclink" });
    if (sessionError || !sessionData.session) {
      authMessage.textContent = "Admin-Sitzung konnte nicht hergestellt werden.";
      return;
    }
    document.querySelector("#adminRecoveryCode").value = "";
    authMessage.textContent = "Admin-Sitzung hergestellt.";
    await initializeSession(sessionData.session);
  } catch (error) {
    authMessage.textContent = "Erstzugang fehlgeschlagen: " + (error.message || "Unbekannter Fehler");
  } finally {
    button.disabled = false;
  }
});
signOutButton.addEventListener("click", async () => {
  signOutButton.disabled = true;
  const { error } = await supabase.auth.signOut();
  signOutButton.disabled = false;
  if (error) authMessage.textContent = "Abmeldung fehlgeschlagen: " + error.message;
});
navButtons.forEach(button => button.addEventListener("click", () => render(button.dataset.view)));
document.querySelectorAll(".ribbon-button[data-go], .quick-access button[data-go]").forEach(button => button.addEventListener("click", () => render(button.dataset.go)));

supabase.auth.onAuthStateChange((_event, session) => {
  queueMicrotask(() => initializeSession(session));
});
const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
if (sessionError) showAuth("Anmeldestatus konnte nicht geladen werden: " + sessionError.message);
else await initializeSession(sessionData.session);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js", { scope: "./" }).catch(() => {}));
}
