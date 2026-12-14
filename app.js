import "./messenger-ui.js";
import "./locker-inspection.js";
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

// Einheitliche, zentrale Dialoge für Bestätigungen und Hinweise
function ensureAppDialog() {
  let backdrop = document.getElementById("jfAppDialog");
  if (backdrop) return backdrop;
  backdrop = document.createElement("div");
  backdrop.id = "jfAppDialog";
  backdrop.className = "jf-dialog-backdrop";
  backdrop.hidden = true;
  backdrop.innerHTML = '<section class="jf-dialog" role="dialog" aria-modal="true" aria-labelledby="jfDialogTitle" aria-describedby="jfDialogMessage"><div class="jf-dialog-mark" aria-hidden="true">!</div><h2 id="jfDialogTitle">Bestätigung</h2><p id="jfDialogMessage"></p><div class="jf-dialog-actions"><button type="button" class="secondary-btn" id="jfDialogCancel">Abbrechen</button><button type="button" class="primary-btn" id="jfDialogAccept">Bestätigen</button></div></section>';
  document.body.appendChild(backdrop);
  return backdrop;
}
function showAppDialog(message, options = {}) {
  const backdrop = ensureAppDialog();
  const title = document.getElementById("jfDialogTitle");
  const text = document.getElementById("jfDialogMessage");
  const cancel = document.getElementById("jfDialogCancel");
  const accept = document.getElementById("jfDialogAccept");
  const isConfirm = options.confirm === true;
  title.textContent = options.title || (isConfirm ? "Aktion bestätigen" : "Hinweis");
  text.textContent = String(message ?? "");
  cancel.hidden = !isConfirm;
  accept.textContent = isConfirm ? (options.confirmLabel || "Bestätigen") : "Schließen";
  backdrop.hidden = false;
  document.body.classList.add("jf-dialog-open");
  accept.focus();
  return new Promise(resolve => {
    const finish = value => {
      backdrop.hidden = true;
      document.body.classList.remove("jf-dialog-open");
      accept.removeEventListener("click", onAccept);
      cancel.removeEventListener("click", onCancel);
      backdrop.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onKey);
      resolve(value);
    };
    const onAccept = () => finish(true);
    const onCancel = () => finish(false);
    const onBackdrop = event => { if (event.target === backdrop && isConfirm) finish(false); };
    const onKey = event => {
      if (event.key === "Escape" && isConfirm) finish(false);
      if (event.key === "Enter" && !event.target.matches("button")) finish(true);
    };
    accept.addEventListener("click", onAccept);
    cancel.addEventListener("click", onCancel);
    backdrop.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey);
  });
}
function jfConfirm(message, options = {}) {
  return showAppDialog(message, { ...options, confirm: true });
}
function jfAlert(message, options = {}) {
  return showAppDialog(message, options);
}
// Bestehende alert()-Aufrufe verwenden automatisch den JF-Manager-Dialog.
window.alert = message => { void jfAlert(message); };
window.jfConfirm = jfConfirm;
window.jfAlert = jfAlert;


const allowedRoles = ["admin", "leader", "jf_wart", "jf_stellvertreter", "betreuer", "jugendsprecher", "stv_jugendsprecher"];
const titles = {
  dashboard: "Start", members: "Stammdaten", planning: "Dienstplanung", attendance: "Anwesenheit", serviceBook: "Dienstbuch",
  equipment: "Material & Ausrüstung", reports: "Auswertungen", settings: "Einstellungen",
  dienstverwaltung: "Dienstverwaltung", organisation: "Organisation", support: "Support",
  admin: "Admin", modules: "Module", chat: "Chat"
};
const sectionMenus = {
  dashboard: [],
  members: [["members", "Mitglieder"], ["awards", "Auszeichnungen"], ["masterServices", "Dienste"], ["groups", "Dienstgruppen"], ["lockers", "Spind"]],
  dienstverwaltung: [["planning", "Dienstplan"], ["serviceList", "Dienste"], ["serviceYears", "Dienstjahre"], ["serviceGroups", "Dienstgruppen"]],
  serviceBook: [["serviceBookEntries", "Einträge"], ["serviceBookAttendance", "Anwesenheit"], ["serviceBookAbsences", "Fehlzeiten"], ["serviceBookMemberEntries", "Mitglieder-Einträge"]],
  organisation: [["equipment", "Material & Ausrüstung"], ["documents", "Dokumente"], ["reports", "Auswertungen"]],
  support: [["tickets", "Support-Tickets"], ["supportHome", "Support aufrufen"]],
  admin: [["roles", "Rechte & Rollen"], ["maintenance", "Wartungsmodus"], ["accounts", "Accounts"]],
  settings: [["settings", "Einstellungen"]],
  modules: [["modulesHome", "Modulübersicht"], ["clothing", "Bekleidung"], ["clothingReports", "Bekleidungsanfragen"], ["lockerInspection", "Spindkontrolle"]],
  chat: [["chatHome", "Chat"]]
};
const moduleNames = {
  members: "Mitglieder", awards: "Auszeichnungen", masterServices: "Dienste", groups: "Dienstgruppen",
  lockers: "Spind", planning: "Dienstplan", serviceList: "Dienste", serviceYears: "Dienstjahre", serviceGroups: "Dienstgruppen",
  equipment: "Material & Ausrüstung", documents: "Dokumente", reports: "Auswertungen", tickets: "Support-Tickets",
  supportHome: "Support", roles: "Rechte & Rollen", maintenance: "Wartungsmodus",
  serviceBookEntries: "Einträge", serviceBookAttendance: "Anwesenheit", serviceBookAbsences: "Fehlzeiten", serviceBookMemberEntries: "Mitglieder-Einträge",
  accounts: "Accounts", settings: "Einstellungen", modulesHome: "Modulübersicht", clothing: "Bekleidung", clothingReports: "Bekleidungsanfragen", lockerInspection: "Spindkontrolle", chatHome: "Chat"
};

let currentSection = "dashboard";
let currentModule = null;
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
let serviceBookMemberNotes = [];
let selectedAttendanceEventId = "";
let clothingItems = [];
let clothingMovements = [];
let clothingReports = [];
let documents = [];
let lockerInspections = [];
let lockerFindings = [];
let serviceYears = [];
let appSettings = null;
let profiles = [];
let rolePermissions = [];
let accountRows = [];
let pinAssignments = [];
const managerRoles = ["admin","leader","jf_wart","jf_stellvertreter","betreuer","jugendsprecher","stv_jugendsprecher"];
const managerPermissionDefs = [
  ["dashboard","Startseite"],["members","Stammdaten"],["planning","Dienstverwaltung"],["attendance","Anwesenheit"],["serviceBook","Dienstbuch"],
  ["equipment","Material & Ausrüstung"],["reports","Auswertungen"],["support","Support"],["chat","Chat"],
  ["admin.roles","Rechte & Rollen"],["admin.maintenance","Wartungsmodus"],["admin.accounts","Accounts"]
];
const juvisAccountRoles = [
  ["admin","Administrator"],["leader","Leitung (alt)"],["jf_wart","Jugendfeuerwehrwart"],["jf_stellvertreter","Stellvertreter Jugendfeuerwehrwart"],
  ["betreuer","Betreuer"],["jugendsprecher","Jugendsprecher"],["stv_jugendsprecher","Stellvertreter Jugendsprecher"],
  ["member","Mitglied"],["erziehungsberechtigte","Erziehungsberechtigte"],["sonstige_funktion","Sonstige Funktion"]
];
let conversations = [];
let calendarDate = new Date();
let supportTickets = [];
let activeSupportTicket = null;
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
function memberRows(list, withActions = false) {
  if (!list.length) return '<tr><td colspan="' + (withActions ? 6 : 5) + '">Keine Mitglieder für diese Auswahl gefunden.</td></tr>';
  return list.map(m => {
    const name = [m.first_name, m.last_name].filter(Boolean).join(" ");
    const initials = [m.first_name, m.last_name].filter(Boolean).map(part => part[0]).join("").toUpperCase();
    const active = !m.leave_date;
    return '<tr><td><div class="person"><span class="person-avatar">' + escapeHtml(initials || "JF") + '</span><span><strong>' + escapeHtml(name) + '</strong><small>Mitglied</small></span></div></td><td>' + escapeHtml(m.known_position || "—") + '</td><td>' + calculateAge(m.birth_date) + '</td><td>' + badge(active ? "Aktiv" : "Ausgeschieden", active ? "green" : "gray") + '</td><td>' + formatDate(m.join_date, { year: "numeric" }) + '</td>' + (withActions ? '<td><button class="secondary-btn" data-edit-member="' + m.id + '">Bearbeiten</button></td>' : '') + '</tr>';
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
  const role = currentProfile?.role;
  const canCreate = ['admin','jf_wart','jf_stellvertreter'].includes(role);
  const canEdit = ['admin','leader','jf_wart','jf_stellvertreter','betreuer'].includes(role);
  const action = canCreate ? '<button class="primary-btn" id="addMember">＋ Mitglied hinzufügen</button>' : '';
  return heading("STAMMDATEN", "Mitglieder", "Mitgliederstammdaten direkt aus JUViS. Änderungen werden in den gemeinsamen Datensätzen gespeichert.", action) +
    (canEdit ? '<section class="panel event-create-panel" id="memberEditor" hidden><div class="panel-header"><h2 id="memberEditorTitle">Mitglied anlegen</h2><button class="secondary-btn" type="button" id="cancelMemberEdit">Schließen</button></div><form id="memberForm" class="event-form"><input type="hidden" name="id">' +
    '<label>Vorname<input name="first_name" required maxlength="100"></label><label>Nachname<input name="last_name" required maxlength="100"></label>' +
    '<label>E-Mail<input name="email" type="email" maxlength="255"></label><label>Telefon<input name="phone" type="tel" maxlength="60"></label>' +
    '<label>Geburtsdatum<input name="birth_date" type="date"></label><label>Eintrittsdatum<input name="join_date" type="date"></label>' +
    '<label>Austrittsdatum<input name="leave_date" type="date"></label><label>Funktion<input name="known_position" maxlength="120" placeholder="z. B. Jugendfeuerwehrmitglied"></label>' +
    '<label>Spindnummer<input name="locker_number" maxlength="40"></label><label class="event-form-wide">Bemerkungen<textarea name="notes" rows="3" maxlength="4000"></textarea></label>' +
    '<div class="event-form-wide"><button class="primary-btn" type="submit" id="saveMemberButton">Mitglied speichern</button> <span id="memberFormMessage" class="stat-note" role="status"></span></div></form></section>' : '') +
    '<section class="panel"><div class="toolbar"><input class="search-input" id="memberSearch" placeholder="Mitglied suchen …" aria-label="Mitglied suchen"><select class="filter-select" id="positionFilter"><option value="">Alle Funktionen</option>' +
    [...new Set(members.map(m => m.known_position).filter(Boolean))].sort().map(position => '<option value="' + escapeHtml(position) + '">' + escapeHtml(position) + '</option>').join("") +
    '</select><select class="filter-select" id="statusFilter"><option value="">Alle Status</option><option value="active">Aktiv</option><option value="left">Ausgeschieden</option></select></div><div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>FUNKTION</th><th>ALTER</th><th>STATUS</th><th>BEITRITT</th>' + (canEdit ? '<th>AKTION</th>' : '') + '</tr></thead><tbody id="memberTable">' +
    memberRows(members, canEdit) + '</tbody></table></div><div class="stat-note" style="margin:10px">Live-Daten aus public.members · Bearbeitung gemäß JUViS-Rollenrechten</div></section>';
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
function attendanceRowsMarkup(list = attendanceRows) {
  const labels = { present: "Anwesend", absent: "Abwesend", excused: "Entschuldigt", late: "Verspätet" };
  return list.length ? list.map(row => {
    const member = row.members ? [row.members.first_name, row.members.last_name].filter(Boolean).join(" ") : "—";
    const event = row.events ? row.events.title : "—";
    const status = row.status || "—";
    const tone = status === "present" ? "green" : status === "excused" ? "amber" : "gray";
    return '<tr><td>' + formatDate(row.created_at) + '</td><td>' + escapeHtml(event) + '</td><td>' + escapeHtml(member) + '</td><td>' + badge(labels[status] || status, tone) + '</td></tr>';
  }).join("") : '<tr><td colspan="4">Keine Anwesenheitseinträge verfügbar.</td></tr>';
}
function attendanceView() {
  return heading("DIENSTDOKUMENTATION", "Anwesenheit", "Zuletzt gespeicherte Anwesenheitseinträge aus JUViS.") +
    '<section class="panel"><div class="panel-header"><h2>Letzte Einträge</h2><span class="status gray">Nur Anzeige</span></div><div class="table-wrap"><table><thead><tr><th>ERFASST</th><th>DIENST</th><th>MITGLIED</th><th>STATUS</th></tr></thead><tbody>' + attendanceRowsMarkup() + '</tbody></table></div></section>';
}
function canManageServiceBook() {
  return ["admin","leader","jf_wart","jf_stellvertreter","betreuer"].includes(currentProfile?.role);
}
function serviceEventOptions(selected = "") {
  return '<option value="">Dienst auswählen …</option>' + [...allEvents].sort((a,b)=>new Date(b.starts_at)-new Date(a.starts_at)).map(event =>
    '<option value="' + event.id + '" ' + (event.id===selected?"selected":"") + '>' +
    escapeHtml(formatDate(event.starts_at) + " · " + event.title) + '</option>'
  ).join("");
}
function serviceBookEntriesView() {
  const canEdit = canManageServiceBook();
  const rows = serviceBookEntries.map(entry => [
    formatDate(entry.events?.starts_at || entry.created_at),
    escapeHtml(entry.events?.title || "—"),
    escapeHtml(entry.entry || "—"),
    ...(canEdit ? ['<button class="secondary-btn" data-edit-service-entry="' + entry.id + '">Bearbeiten</button>'] : [])
  ]);
  const editor = canEdit ? '<section class="panel event-create-panel" id="serviceEntryEditor" hidden><div class="panel-header"><h2 id="serviceEntryEditorTitle">Dienstbucheintrag erstellen</h2><button class="secondary-btn" type="button" id="cancelServiceEntry">Schließen</button></div><form id="serviceEntryForm" class="event-form"><input type="hidden" name="id"><label>Dienst<select name="event_id" required>' + serviceEventOptions() + '</select></label><label class="event-form-wide">Eintrag<textarea name="entry" rows="5" maxlength="8000" required placeholder="Was wurde beim Dienst durchgeführt oder besprochen?"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit" id="saveServiceEntry">Eintrag speichern</button> <span id="serviceEntryMessage" class="stat-note" role="status"></span></div></form></section>' : "";
  return heading("DIENSTBUCH", "Einträge", "Dienstbezogene Dokumentation erstellen und nachträglich bearbeiten.", canEdit ? '<button class="primary-btn" id="addServiceEntry">＋ Eintrag erstellen</button>' : '') +
    editor + '<section class="panel"><div class="panel-header"><h2>Dienstbucheinträge</h2><span class="status gray">' + serviceBookEntries.length + ' Einträge</span></div><div class="table-wrap"><table><thead><tr><th>DIENST</th><th>BEZEICHNUNG</th><th>DOKUMENTATION</th>' + (canEdit?'<th>AKTION</th>':'') + '</tr></thead><tbody>' +
    (rows.length?rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="' + (canEdit?4:3) + '">Noch keine Dienstbucheinträge vorhanden.</td></tr>') +
    '</tbody></table></div></section>';
}
function attendanceStatusButtons(memberId, selectedStatus = "") {
  const choices = [["present","Anwesend"],["late","Verspätet"],["absent","Abwesend"],["excused","Entschuldigt"]];
  return '<div class="attendance-choices" role="group" aria-label="Anwesenheitsstatus">' + choices.map(([value,label]) =>
    '<button type="button" class="attendance-choice status-' + value + ' ' + (selectedStatus===value?'is-selected':'') + '" data-set-attendance="' + memberId + '" data-status="' + value + '" aria-pressed="' + String(selectedStatus===value) + '">' + label + '</button>'
  ).join("") + '</div>';
}
function serviceBookAttendanceView() {
  const canEdit=canManageServiceBook();
  const selected = allEvents.find(event=>event.id===selectedAttendanceEventId);
  const selectedRecords = selected ? attendanceRows.filter(row=>row.event_id===selected.id) : [];
  const previousAbsences = selectedRecords.filter(row=>["absent","excused"].includes(row.status));
  const absenceSummary = previousAbsences.length ? '<section class="notice notice-warning" style="margin:12px 0"><strong>Bereits erfasste Fehlzeiten für diesen Dienst ('+previousAbsences.length+')</strong><div style="display:grid;gap:6px;margin-top:8px">'+previousAbsences.map(row=>{
    const name=[row.members?.first_name,row.members?.last_name].filter(Boolean).join(" ")||members.find(m=>m.id===row.member_id)?.first_name||"Unbekanntes Mitglied";
    return '<div><strong>'+escapeHtml(name)+'</strong> · '+(row.status==="excused"?"Entschuldigt":"Abwesend")+(row.excuse_reason?' – '+escapeHtml(row.excuse_reason):'')+'</div>';
  }).join("")+'</div></section>' : '<p class="stat-note">Für diesen Dienst sind bisher keine Fehlzeiten gespeichert.</p>';
  const eventRows = selected && canEdit ? members.filter(member=>!member.leave_date).map(member=>{
    const record=selectedRecords.find(row=>row.member_id===member.id);
    const name=[member.first_name,member.last_name].filter(Boolean).join(" ");
    return '<tr><td><strong>'+escapeHtml(name)+'</strong>'+(record?'<small style="display:block;color:var(--muted)">Bisher: '+escapeHtml(({present:"Anwesend",late:"Verspätet",absent:"Abwesend",excused:"Entschuldigt"}[record.status]||"Erfasst"))+'</small>':'<small style="display:block;color:var(--muted)">Noch nicht erfasst</small>')+'</td><td>'+attendanceStatusButtons(member.id,record?.status||"")+'</td><td><input class="search-input" data-attendance-reason="'+member.id+'" value="'+escapeHtml(record?.excuse_reason||"")+'" placeholder="Entschuldigungsgrund" maxlength="1000"></td><td><input class="search-input" data-attendance-notes="'+member.id+'" value="'+escapeHtml(record?.notes||"")+'" placeholder="Bemerkung" maxlength="2000"></td></tr>';
  }).join("") : "";
  const editor = selected && canEdit ? '<section class="panel"><div class="panel-header"><h2>Anwesenheit für ' + escapeHtml(selected.title) + '</h2><span class="status gray">' + members.filter(m=>!m.leave_date).length + ' aktive Mitglieder</span></div><p class="stat-note">' + escapeHtml(eventMeta(selected)) + '</p>'+absenceSummary+'<form id="serviceAttendanceForm"><div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>STATUS</th><th>ENTSCHULDIGUNGSGRUND</th><th>BEMERKUNG</th></tr></thead><tbody>' + (eventRows||'<tr><td colspan="4">Keine aktiven Mitglieder vorhanden.</td></tr>') + '</tbody></table></div><div class="toolbar" style="justify-content:flex-end;margin-top:14px"><span id="serviceAttendanceMessage" class="stat-note" role="status"></span><button class="primary-btn" type="submit" id="completeAttendance">Anwesenheit speichern und abschließen</button></div></form></section>' : '<section class="panel"><div class="empty-note">Wähle einen Dienst aus, um die Anwesenheit der Mitglieder zu erfassen oder zu korrigieren.</div></section>';
  return heading("DIENSTBUCH", "Anwesenheit", "Wähle einen Dienst und erfasse die Anwesenheit für alle aktiven Mitglieder.") +
    (canEdit ? '<section class="panel"><label class="event-form">Dienst auswählen<select id="attendanceEventSelect">' + serviceEventOptions(selectedAttendanceEventId) + '</select></label></section>' + editor :
    '<section class="panel"><div class="notice">Deine Rolle kann Anwesenheit ansehen, aber nicht bearbeiten.</div><div class="table-wrap"><table><thead><tr><th>ERFASST</th><th>DIENST</th><th>MITGLIED</th><th>STATUS</th></tr></thead><tbody>' + attendanceRowsMarkup() + '</tbody></table></div></section>');
}
function serviceBookAbsencesView() {
  const canEdit=canManageServiceBook();
  const absences=attendanceRows.filter(row=>["absent","excused"].includes(row.status));
  const rows=absences.map(row=>{
    const name=row.members?[row.members.first_name,row.members.last_name].filter(Boolean).join(" "):"—";
    const statusChoices=[["absent","Unentschuldigt"],["excused","Entschuldigt"],["present","Anwesend"],["late","Verspätet"]];
    const quickActions=canEdit?'<div class="attendance-choices">'+statusChoices.map(([value,label])=>'<button type="button" class="attendance-choice status-'+value+' '+(row.status===value?'is-selected':'')+'" data-quick-absence="'+row.id+'" data-status="'+value+'" aria-pressed="'+String(row.status===value)+'">'+label+'</button>').join("")+'</div>':'';
    return '<tr><td>'+formatDate(row.events?.starts_at||row.created_at)+'</td><td>'+escapeHtml(row.events?.title||"—")+'</td><td>'+escapeHtml(name)+'</td><td>'+badge(({absent:"Unentschuldigt",excused:"Entschuldigt",present:"Anwesend",late:"Verspätet"}[row.status]||row.status),row.status==="excused"||row.status==="present"?"green":row.status==="late"?"blue":"amber")+'</td><td>'+escapeHtml(row.excuse_reason||row.notes||"—")+'</td>'+(canEdit?'<td>'+quickActions+' <button class="secondary-btn" data-edit-absence="'+row.id+'">Details</button></td>':'')+'</tr>';
  }).join("")||'<tr><td colspan="'+(canEdit?6:5)+'">Keine Fehlzeiten vorhanden.</td></tr>';
  return heading("DIENSTBUCH","Fehlzeiten","Fehlzeiten, Entschuldigungen und Begründungen bearbeiten.") +
    '<section class="panel"><div class="panel-header"><h2>Erfasste Fehlzeiten</h2><div class="panel-actions"><span class="status gray">'+absences.length+' Einträge</span>'+(canEdit?'<button class="primary-btn" type="button" id="excuseAllAbsences">Alle Fehlzeiten entschuldigen</button>':'')+'</div></div><div class="table-wrap"><table><thead><tr><th>DIENSTDATUM</th><th>DIENST</th><th>MITGLIED</th><th>STATUS</th><th>BEGRÜNDUNG</th>'+(canEdit?'<th>AKTION</th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table></div></section>' +
    (canEdit ? '<section class="panel event-create-panel" id="absenceEditor" hidden><div class="panel-header"><h2>Fehlzeit bearbeiten</h2><button class="secondary-btn" type="button" id="cancelAbsenceEdit">Schließen</button></div><form id="absenceForm" class="event-form"><input type="hidden" name="id"><label>Status<select name="status" required><option value="absent">Abwesend · unentschuldigt</option><option value="excused">Entschuldigt</option><option value="present">Anwesend</option><option value="late">Verspätet</option></select></label><label>Entschuldigungsgrund<input name="excuse_reason" maxlength="1000"></label><label class="event-form-wide">Bemerkung<textarea name="notes" rows="3" maxlength="2000"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit">Fehlzeit speichern</button> <span id="absenceMessage" class="stat-note" role="status"></span></div></form></section>' : '');
}
function serviceBookMemberEntriesView() {
  const canEdit=canManageServiceBook();
  const rows=serviceBookMemberNotes.map(note=>{
    const name=[note.members?.first_name,note.members?.last_name].filter(Boolean).join(" ")||"—";
    const sentiment=note.sentiment==="positive"?"Positiv":note.sentiment==="negative"?"Negativ":"—";
    return '<tr><td>'+escapeHtml(name)+'</td><td>'+escapeHtml(note.events?.title||"—")+'</td><td>'+escapeHtml(note.note)+'</td><td>'+escapeHtml(sentiment)+'</td>'+(canEdit?'<td><button class="secondary-btn" data-edit-member-entry="'+note.id+'">Bearbeiten</button></td>':'')+'</tr>';
  }).join("")||'<tr><td colspan="'+(canEdit?5:4)+'">Noch keine Einträge zu Mitgliedern vorhanden.</td></tr>';
  const editor=canEdit?'<section class="panel event-create-panel" id="memberEntryEditor" hidden><div class="panel-header"><h2 id="memberEntryEditorTitle">Mitgliedereintrag erstellen</h2><button class="secondary-btn" type="button" id="cancelMemberEntry">Schließen</button></div><form id="memberEntryForm" class="event-form"><input type="hidden" name="id"><label>Mitglied<select name="member_id" required><option value="">Mitglied auswählen …</option>'+members.filter(m=>!m.leave_date).map(m=>'<option value="'+m.id+'">'+escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" "))+'</option>').join("")+'</select></label><label>Dienst<select name="event_id" required>'+serviceEventOptions()+'</select></label><label>Bewertung<select name="sentiment"><option value="">Keine Bewertung</option><option value="positive">Positiv</option><option value="negative">Negativ</option></select></label><label class="event-form-wide">Eintrag<textarea name="note" rows="5" maxlength="8000" required placeholder="Beobachtung, Entwicklung oder Rückmeldung zum Mitglied …"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit">Eintrag speichern</button> <span id="memberEntryMessage" class="stat-note" role="status"></span></div></form></section>':'';
  return heading("DIENSTBUCH","Mitglieder-Einträge","Persönliche Einträge zu Mitgliedern ansehen, erstellen und bearbeiten.",canEdit?'<button class="primary-btn" id="addMemberEntry">＋ Mitgliedereintrag erstellen</button>':'')+editor+
    '<section class="panel"><div class="panel-header"><h2>Mitgliedereinträge</h2><span class="status gray">'+serviceBookMemberNotes.length+' Einträge</span></div><div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>DIENST</th><th>EINTRAG</th><th>BEWERTUNG</th>'+(canEdit?'<th>AKTION</th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table></div></section>';
}
function tablePanel(title, headers, rows, empty = "Keine Datensätze vorhanden.") {
  return '<section class="panel"><div class="panel-header"><h2>' + escapeHtml(title) + '</h2><span class="status gray">JUViS · Live</span></div><div class="table-wrap"><table><thead><tr>' + headers.map(h => h === "__CLOTHING_SELECT_ALL__" ? '<th><input type="checkbox" id="clothingSelectAll" aria-label="Alle Bekleidungsstücke auswählen" title="Alle auswählen"></th>' : '<th>' + escapeHtml(h) + '</th>').join("") + '</tr></thead><tbody>' +
    (rows.length ? rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join("") + '</tr>').join("") : '<tr><td colspan="' + headers.length + '">' + escapeHtml(empty) + '</td></tr>') +
    '</tbody></table></div></section>';
}
function awardsView() {
  const canManage = ['admin','jf_wart','jf_stellvertreter'].includes(currentProfile?.role);
  const rows = awards.map(a => {
    const name = [a.members?.first_name, a.members?.last_name].filter(Boolean).join(" ") || "—";
    return [escapeHtml(name), escapeHtml(a.title), formatDate(a.awarded_on), escapeHtml(a.notes || "—"), ...(canManage ? ['<button class="secondary-btn" data-edit-award="' + a.id + '">Bearbeiten</button>'] : [])];
  });
  const options = members.map(m => '<option value="' + m.id + '">' + escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" ")) + '</option>').join("");
  return heading("STAMMDATEN", "Auszeichnungen", "Ehrungen und Auszeichnungen der Mitglieder verwalten.", canManage ? '<button class="primary-btn" id="addAward">＋ Auszeichnung vergeben</button>' : '') +
    (canManage ? '<section class="panel event-create-panel" id="awardEditor" hidden><div class="panel-header"><h2 id="awardEditorTitle">Auszeichnung vergeben</h2><button class="secondary-btn" type="button" id="cancelAwardEdit">Schließen</button></div><form id="awardForm" class="event-form"><input type="hidden" name="id"><label>Mitglied<select name="member_id" required>' + options + '</select></label><label>Auszeichnung<input name="title" required maxlength="180"></label><label>Datum<input name="awarded_on" type="date"></label><label class="event-form-wide">Bemerkung<textarea name="notes" rows="3" maxlength="2000"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit">Speichern</button> <span id="awardFormMessage" class="stat-note" role="status"></span></div></form></section>' : '') +
    tablePanel("Vergebene Auszeichnungen", ["MITGLIED", "AUSZEICHNUNG", "DATUM", "BEMERKUNG", ...(canManage ? ["AKTION"] : [])], rows);
}
function groupsView() {
  const canManage = ['admin','leader','jf_wart','jf_stellvertreter','betreuer'].includes(currentProfile?.role);
  const rows = serviceGroups.map(g => {
    const linked = serviceGroupMembers.filter(x => x.group_id === g.id);
    return [escapeHtml(g.name), escapeHtml(g.description || "—"), escapeHtml(linked.map(x => [x.members?.first_name,x.members?.last_name].filter(Boolean).join(" ")).filter(Boolean).join(", ") || "—"), badge(g.is_active ? "Aktiv" : "Inaktiv", g.is_active ? "green" : "gray"), ...(canManage ? ['<button class="secondary-btn" data-edit-group="' + g.id + '">Bearbeiten</button>'] : [])];
  });
  const memberOptions = members.map(m => '<option value="' + m.id + '">' + escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" ")) + '</option>').join("");
  return heading("STAMMDATEN", "Dienstgruppen", "Dienstgruppen anlegen, bearbeiten und Mitglieder zuordnen.", canManage ? '<button class="primary-btn" id="addGroup">＋ Dienstgruppe erstellen</button>' : '') +
    (canManage ? '<section class="panel event-create-panel" id="groupEditor" hidden><div class="panel-header"><h2 id="groupEditorTitle">Dienstgruppe erstellen</h2><button class="secondary-btn" type="button" id="cancelGroupEdit">Schließen</button></div><form id="groupForm" class="event-form"><input type="hidden" name="id"><label>Gruppenname<input name="name" required maxlength="120"></label><label>Status<select name="is_active"><option value="true">Aktiv</option><option value="false">Inaktiv</option></select></label><label class="event-form-wide">Beschreibung<textarea name="description" rows="2" maxlength="1500"></textarea></label><label class="event-form-wide">Mitglieder zuordnen<select name="member_ids" multiple size="7" style="min-height:150px">' + memberOptions + '</select><small>Mehrfachauswahl mit Strg (Windows) bzw. Cmd (Mac).</small></label><div class="event-form-wide"><button class="primary-btn" type="submit">Dienstgruppe speichern</button> <span id="groupFormMessage" class="stat-note" role="status"></span></div></form></section>' : '') +
    tablePanel("Dienstgruppen", ["GRUPPE", "BESCHREIBUNG", "MITGLIEDER", "STATUS", ...(canManage ? ["AKTION"] : [])], rows);
}
function lockersView() {
  const canManage = ['admin','leader','jf_wart','jugendsprecher','betreuer'].includes(currentProfile?.role);
  const rows = lockers.map(l => {
    const assigned = members.filter(m => m.locker_number === l.locker_number).map(m => [m.first_name,m.last_name].filter(Boolean).join(" ")).join(", ");
    const items = clothingItems.filter(x => x.locker_number === l.locker_number).map(x => x.item).join(", ");
    return [escapeHtml(l.locker_number), escapeHtml(assigned || "Nicht zugeordnet"), escapeHtml(items || "—"), badge(l.is_active ? "Aktiv" : "Inaktiv", l.is_active ? "green" : "gray"), escapeHtml(l.notes || "—"), ...(canManage ? ['<button class="secondary-btn" data-edit-locker="' + l.id + '">Bearbeiten</button>'] : [])];
  });
  const findings = lockerFindings.map(x => [escapeHtml(x.locker_number || "—"), escapeHtml(x.finding_type || "—"), escapeHtml(x.description || "—"), escapeHtml(x.status || "—"), formatDate(x.created_at)]);
  const inspections = lockerInspections.map(x => [formatDate(x.inspected_at), escapeHtml(x.status || "—"), formatDate(x.completed_at), escapeHtml(x.notes || "—")]);
  return heading("STAMMDATEN", "Spindverwaltung", "Spinde, Mitgliedszuordnungen und Belegungen verwalten.", canManage ? '<button class="primary-btn" id="addLocker">＋ Spind anlegen</button>' : '') +
    (canManage ? '<section class="panel event-create-panel" id="lockerEditor" hidden><div class="panel-header"><h2 id="lockerEditorTitle">Spind anlegen</h2><button class="secondary-btn" type="button" id="cancelLockerEdit">Schließen</button></div><form id="lockerForm" class="event-form"><input type="hidden" name="id"><label>Spindnummer<input name="locker_number" required maxlength="40"></label><label>Status<select name="is_active"><option value="true">Aktiv</option><option value="false">Inaktiv</option></select></label><label class="event-form-wide">Hinweise<textarea name="notes" rows="2" maxlength="1500"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit">Spind speichern</button> <span id="lockerFormMessage" class="stat-note" role="status"></span></div></form></section>' : '') +
    tablePanel("Spindbestand", ["SPIND", "MITGLIED", "AUSRÜSTUNG", "STATUS", "HINWEIS", ...(canManage ? ["AKTION"] : [])], rows) +
    tablePanel("Prüffeststellungen", ["SPIND", "ART", "BESCHREIBUNG", "STATUS", "ERFASST"], findings) +
    tablePanel("Spindprüfungen", ["PRÜFDATUM", "STATUS", "ABGESCHLOSSEN", "HINWEISE"], inspections);
}
function masterServicesView() {
  const canManage = ['admin','jf_wart','jf_stellvertreter','jugendsprecher','stv_jugendsprecher'].includes(currentProfile?.role);
  const rows = [...allEvents].sort((a,b)=>new Date(b.starts_at)-new Date(a.starts_at)).map(e => [formatDate(e.starts_at), escapeHtml(e.title), escapeHtml(formatTime(e.starts_at)+(e.ends_at?'–'+formatTime(e.ends_at):'')), escapeHtml(e.location||'—'), e.cancelled_at ? badge('Abgesagt','amber') : badge(new Date(e.starts_at) < new Date() ? 'Durchgeführt' : 'Geplant', new Date(e.starts_at) < new Date() ? 'gray' : 'green'), ...(canManage ? ['<button class="secondary-btn" data-edit-event="' + e.id + '">Bearbeiten</button>'] : [])]);
  return heading("STAMMDATEN", "Dienste", "Alle gespeicherten Dienste und Termine aus der gemeinsamen JUViS-Terminverwaltung.", canManage ? '<button class="primary-btn" data-open-planning>＋ Neuen Dienst erstellen</button>' : '') +
    tablePanel("Alle Dienste", ["DATUM","DIENST","ZEIT","ORT","STATUS",...(canManage?["AKTION"]:[])], rows, "Noch keine Dienste vorhanden.") +
    '<div class="stat-note">Hier werden sämtliche gespeicherten Dienste angezeigt – vergangene, zukünftige und abgesagte Termine.</div>';
}
function serviceListView() {
  const canManage = ['admin','jf_wart','jf_stellvertreter','jugendsprecher','stv_jugendsprecher'].includes(currentProfile?.role);
  const futureEvents = allEvents.filter(e => new Date(e.starts_at) >= new Date()).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at));
  const rows = futureEvents.map(e => [formatDate(e.starts_at), escapeHtml(e.title), escapeHtml(formatTime(e.starts_at) + (e.ends_at ? "–" + formatTime(e.ends_at) : "")), escapeHtml(e.location || "—"), e.cancelled_at ? badge("Abgesagt", "amber") : badge("Geplant", "green"), ...(canManage ? ['<button class="secondary-btn" data-edit-event="' + e.id + '">Bearbeiten</button>'] : [])]);
  const bookRows = serviceBookEntries.map(x => [formatDate(x.created_at), escapeHtml(x.events?.title || "—"), escapeHtml(x.entry || "—")]);
  return heading("DIENSTVERWALTUNG", "Dienste", "Alle zukünftigen Dienste und Termine verwalten; Dienstjahre werden im eigenen Untermenü gepflegt.", canManage ? '<button class="primary-btn" data-open-planning>＋ Dienst anlegen</button>' : "") +
    tablePanel("Zukünftige Dienste", ["DATUM", "BEZEICHNUNG", "ZEIT", "ORT", "STATUS", ...(canManage ? ["AKTION"] : [])], rows, "Keine zukünftigen Dienste vorhanden.") +
    tablePanel("Dienstbuch-Einträge", ["ERFASST", "TERMIN", "DOKUMENTATION"], bookRows);
}
function serviceYearsView() {
  const canManage = ["admin", "jf_wart", "jf_stellvertreter"].includes(currentProfile?.role);
  const rows = serviceYears.map(x => [
    escapeHtml(x.title || String(x.year)),
    escapeHtml(String(x.year)),
    badge(x.is_archived ? "Archiviert" : "Aktiv", x.is_archived ? "gray" : "green"),
    ...(canManage ? ['<button class="secondary-btn" data-edit-service-year="' + escapeHtml(x.id) + '">Bearbeiten</button>'] : [])
  ]);
  return heading("DIENSTVERWALTUNG", "Dienstjahre", "Dienstjahre anlegen, Bezeichnungen ändern und abgeschlossene Jahre archivieren.",
    canManage ? '<button class="primary-btn" id="addServiceYear">＋ Dienstjahr anlegen</button>' : "") +
    (canManage ? '<section class="panel event-create-panel" id="serviceYearEditor" hidden><div class="panel-header"><h2 id="serviceYearEditorTitle">Dienstjahr anlegen</h2><button class="secondary-btn" type="button" id="cancelServiceYearEdit">Schließen</button></div><form id="serviceYearForm" class="event-form"><input type="hidden" name="id"><label>Jahr<input name="year" type="number" min="2000" max="2100" required></label><label>Bezeichnung<input name="title" maxlength="120" placeholder="z. B. Dienstjahr 2026"></label><label class="event-form-wide">Status<select name="is_archived"><option value="false">Aktiv</option><option value="true">Archiviert</option></select></label><div class="event-form-wide"><button class="primary-btn" type="submit" id="saveServiceYearButton">Dienstjahr speichern</button> <span id="serviceYearFormMessage" class="stat-note" role="status"></span></div></form></section>' : "") +
    tablePanel("Vorhandene Dienstjahre", ["BEZEICHNUNG", "JAHR", "STATUS", ...(canManage ? ["AKTION"] : [])], rows, "Noch keine Dienstjahre angelegt.");
}
function equipmentView() {
  const rows = clothingItems.map(x => [escapeHtml(x.item), escapeHtml(x.size || "—"), escapeHtml(x.locker_number || "—"), escapeHtml(x.members ? [x.members.first_name,x.members.last_name].filter(Boolean).join(" ") : "—"), escapeHtml(x.status || "—"), escapeHtml(x.qr_code || "—")]);
  const movementRows = clothingMovements.map(x => [formatDate(x.created_at), escapeHtml(x.clothing_item || "—"), escapeHtml(x.action || "—"), escapeHtml(x.previous_locker_number || "—"), escapeHtml(x.new_locker_number || "—"), escapeHtml(x.performed_by_label || "—")]);
  return heading("ORGANISATION", "Material & Ausrüstung", "Ausrüstungsbestand und Bewegungsverlauf aus den bestehenden JUViS-Tabellen.") +
    tablePanel("Ausrüstungsbestand", ["GEGENSTAND", "GRÖSSE", "SPIND", "MITGLIED", "STATUS", "QR-CODE"], rows) +
    tablePanel("Materialbewegungen", ["DATUM", "GEGENSTAND", "VORGANG", "VORHERIGER SPIND", "NEUER SPIND", "ERFASST VON"], movementRows);
}

function clothingStatusLabel(status) {
  return ({available:"Lager",issued:"Ausgegeben",cleaning:"Reinigung",defective:"Defekt",disposed:"Ausgemustert",not_at_fire_station:"Nicht im Feuerwehrhaus"})[String(status||"").toLowerCase()] || "Unbekannt";
}
function clothingStatusTone(status) {
  return ({available:"green",issued:"blue",cleaning:"orange",defective:"red",disposed:"gray",not_at_fire_station:"gray"})[String(status||"").toLowerCase()] || "gray";
}
function clothingView() {
  const canManage=["admin","leader","jf_wart","jf_stellvertreter","betreuer","jugendsprecher"].includes(currentProfile?.role);
  const rows=clothingItems.map(x=>{const member=x.members?[x.members.first_name,x.members.last_name].filter(Boolean).join(" "):"—";return [canManage?'<input type="checkbox" class="clothing-select" value="'+escapeHtml(x.id)+'">':"",escapeHtml(String(x.id)),escapeHtml(x.item),escapeHtml(x.size||"—"),escapeHtml(member),escapeHtml(x.locker_number||"—"),badge(clothingStatusLabel(x.status),clothingStatusTone(x.status)),x.qr_code?'<button class="secondary-btn" data-show-clothing-code="'+escapeHtml(x.id)+'">Code anzeigen</button>':"Kein Code",...(canManage?['<button class="secondary-btn" data-edit-clothing="'+escapeHtml(x.id)+'">Bearbeiten</button>']:[])]});
  const filters='<section class="panel"><div class="panel-header"><h2>Bestand durchsuchen und sortieren</h2><span class="status gray">'+clothingItems.length+' Einträge</span></div><div class="toolbar"><input class="search-input" id="clothingSearch" placeholder="Suche nach Name, ID, Barcode, Mitglied oder Spind …" aria-label="Bekleidung durchsuchen"><select class="filter-select" id="clothingStatusFilter"><option value="">Alle Status</option><option value="available">Lager</option><option value="issued">Ausgegeben</option><option value="cleaning">Reinigung</option><option value="defective">Defekt</option><option value="disposed">Ausgemustert</option><option value="not_at_fire_station">Nicht im Feuerwehrhaus</option></select><select class="filter-select" id="clothingSort"><option value="item">Sortieren: Name</option><option value="id">Sortieren: ID</option><option value="status">Sortieren: Status</option><option value="member">Sortieren: Mitglied</option><option value="size">Sortieren: Größe</option><option value="locker">Sortieren: Spind</option><option value="qr">Sortieren: Barcode</option></select><select class="filter-select" id="clothingSortDirection"><option value="asc">Aufsteigend (A–Z / 0–9)</option><option value="desc">Absteigend (Z–A / 9–0)</option></select></div><p class="stat-note" id="clothingResultCount">'+clothingItems.length+' Kleidungsstücke angezeigt</p></section>';
  return heading("MODULE","Bekleidung","Bekleidungsbestand verwalten, durchsuchen, filtern und in frei wählbarer Reihenfolge sortieren.",canManage?'<button class="primary-btn" id="addClothing">＋ Bekleidung hinzufügen</button>':"")+
  filters+
  (canManage?'<section class="panel"><div class="panel-header"><h2>Ausgewählte Bekleidung ändern</h2><span id="clothingSelectionCount">0 ausgewählt</span></div><div class="toolbar"><label>Status für Auswahl<select id="bulkClothingStatus"><option value="">Aktion wählen …</option><option value="available">Lager</option><option value="issued">Ausgegeben</option><option value="cleaning">Reinigung</option><option value="defective">Defekt</option><option value="disposed">Ausgemustert</option><option value="not_at_fire_station">Nicht im Feuerwehrhaus</option></select></label><button class="primary-btn" id="applyClothingStatus" type="button" disabled>Status übernehmen</button></div><p id="bulkClothingMessage" class="stat-note" role="status">Wähle mindestens ein Kleidungsstück aus.</p></section>':"")+
  (canManage?'<section class="panel event-create-panel" id="clothingEditor" hidden><div class="panel-header"><h2 id="clothingEditorTitle">Bekleidung hinzufügen</h2><button class="secondary-btn" type="button" id="cancelClothingEdit">Schließen</button></div><form id="clothingForm" class="event-form"><input type="hidden" name="id"><label>Bekleidungsstück<input name="item" required maxlength="160"></label><label>Größe<input name="size" maxlength="40"></label><label>Mitglied<select name="member_id"><option value="">Nicht zugeordnet</option>'+members.filter(m=>!m.leave_date).map(m=>'<option value="'+m.id+'">'+escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" "))+'</option>').join("")+'</select></label><label>Spindnummer<input name="locker_number" maxlength="40"></label><label>Status<select name="status"><option value="available">Lager</option><option value="issued">Ausgegeben</option><option value="cleaning">Reinigung</option><option value="defective">Defekt</option><option value="disposed">Ausgemustert</option><option value="not_at_fire_station">Nicht im Feuerwehrhaus</option></select></label><label>Code / Barcode-Wert<input name="qr_code" maxlength="255"></label><div class="event-form-wide"><button class="primary-btn" type="submit" id="saveClothingButton">Bekleidung speichern</button><span id="clothingFormMessage" class="stat-note"></span></div></form></section>':"")+
  tablePanel("Bekleidungsbestand",["__CLOTHING_SELECT_ALL__","ID","BEKLEIDUNG","GRÖSSE","MITGLIED","SPIND","STATUS","BARCODE",...(canManage?["AKTION"]:[])],rows,"Noch keine Bekleidungsstücke erfasst.").replace("<tbody>","<tbody id=\"clothingTableBody\">")+
  '<div class="ticket-modal-backdrop" id="clothingCodePanel" hidden><section class="ticket-modal clothing-code-modal" role="dialog" aria-modal="true" aria-labelledby="clothingCodeTitle"><div class="ticket-modal-header"><div><div class="eyebrow">BEKLEIDUNG · CODE</div><h2 id="clothingCodeTitle">Bekleidungs-Barcode</h2></div><button class="secondary-btn" id="closeClothingCode" type="button">Schließen</button></div><div class="ticket-modal-content"><div class="barcode-preview"><svg id="clothingBarcode"></svg><p id="clothingCodeValue" class="stat-note"></p></div></div><div class="ticket-modal-footer"><button class="secondary-btn" type="button" id="printClothingBarcode">Barcode drucken</button><button class="primary-btn" type="button" id="closeClothingCodeBottom">Schließen</button></div></section></div>';
}

function clothingReportsView() {
  return heading("MODULE","Bekleidungsanfragen","Eingegangene Meldungen zu Größe, Verlust und Beschädigung prüfen und bearbeiten.")+
  ort "./messenger-ui.js";
import "./locker-inspection.js";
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

// Einheitliche, zentrale Dialoge für Bestätigungen und Hinweise
function ensureAppDialog() {
  let backdrop = document.getElementById("jfAppDialog");
  if (backdrop) return backdrop;
  backdrop = document.createElement("div");
  backdrop.id = "jfAppDialog";
  backdrop.className = "jf-dialog-backdrop";
  backdrop.hidden = true;
  backdrop.innerHTML = '<section class="jf-dialog" role="dialog" aria-modal="true" aria-labelledby="jfDialogTitle" aria-describedby="jfDialogMessage"><div class="jf-dialog-mark" aria-hidden="true">!</div><h2 id="jfDialogTitle">Bestätigung</h2><p id="jfDialogMessage"></p><div class="jf-dialog-actions"><button type="button" class="secondary-btn" id="jfDialogCancel">Abbrechen</button><button type="button" class="primary-btn" id="jfDialogAccept">Bestätigen</button></div></section>';
  document.body.appendChild(backdrop);
  return backdrop;
}
function showAppDialog(message, options = {}) {
  const backdrop = ensureAppDialog();
  const title = document.getElementById("jfDialogTitle");
  const text = document.getElementById("jfDialogMessage");
  const cancel = document.getElementById("jfDialogCancel");
  const accept = document.getElementById("jfDialogAccept");
  const isConfirm = options.confirm === true;
  title.textContent = options.title || (isConfirm ? "Aktion bestätigen" : "Hinweis");
  text.textContent = String(message ?? "");
  cancel.hidden = !isConfirm;
  accept.textContent = isConfirm ? (options.confirmLabel || "Bestätigen") : "Schließen";
  backdrop.hidden = false;
  document.body.classList.add("jf-dialog-open");
  accept.focus();
  return new Promise(resolve => {
    const finish = value => {
      backdrop.hidden = true;
      document.body.classList.remove("jf-dialog-open");
      accept.removeEventListener("click", onAccept);
      cancel.removeEventListener("click", onCancel);
      backdrop.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onKey);
      resolve(value);
    };
    const onAccept = () => finish(true);
    const onCancel = () => finish(false);
    const onBackdrop = event => { if (event.target === backdrop && isConfirm) finish(false); };
    const onKey = event => {
      if (event.key === "Escape" && isConfirm) finish(false);
      if (event.key === "Enter" && !event.target.matches("button")) finish(true);
    };
    accept.addEventListener("click", onAccept);
    cancel.addEventListener("click", onCancel);
    backdrop.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey);
  });
}
function jfConfirm(message, options = {}) {
  return showAppDialog(message, { ...options, confirm: true });
}
function jfAlert(message, options = {}) {
  return showAppDialog(message, options);
}
// Bestehende alert()-Aufrufe verwenden automatisch den JF-Manager-Dialog.
window.alert = message => { void jfAlert(message); };
window.jfConfirm = jfConfirm;
window.jfAlert = jfAlert;


const allowedRoles = ["admin", "leader", "jf_wart", "jf_stellvertreter", "betreuer", "jugendsprecher", "stv_jugendsprecher"];
const titles = {
  dashboard: "Start", members: "Stammdaten", planning: "Dienstplanung", attendance: "Anwesenheit", serviceBook: "Dienstbuch",
  equipment: "Material & Ausrüstung", reports: "Auswertungen", settings: "Einstellungen",
  dienstverwaltung: "Dienstverwaltung", organisation: "Organisation", support: "Support",
  admin: "Admin", modules: "Module", chat: "Chat"
};
const sectionMenus = {
  dashboard: [],
  members: [["members", "Mitglieder"], ["awards", "Auszeichnungen"], ["masterServices", "Dienste"], ["groups", "Dienstgruppen"], ["lockers", "Spind"]],
  dienstverwaltung: [["planning", "Dienstplan"], ["serviceList", "Dienste"], ["serviceYears", "Dienstjahre"], ["serviceGroups", "Dienstgruppen"]],
  serviceBook: [["serviceBookEntries", "Einträge"], ["serviceBookAttendance", "Anwesenheit"], ["serviceBookAbsences", "Fehlzeiten"], ["serviceBookMemberEntries", "Mitglieder-Einträge"]],
  organisation: [["equipment", "Material & Ausrüstung"], ["documents", "Dokumente"], ["reports", "Auswertungen"]],
  support: [["tickets", "Support-Tickets"], ["supportHome", "Support aufrufen"]],
  admin: [["roles", "Rechte & Rollen"], ["maintenance", "Wartungsmodus"], ["accounts", "Accounts"]],
  settings: [["settings", "Einstellungen"]],
  modules: [["modulesHome", "Modulübersicht"], ["clothing", "Bekleidung"], ["clothingReports", "Bekleidungsanfragen"], ["lockerInspection", "Spindkontrolle"]],
  chat: [["chatHome", "Chat"]]
};
const moduleNames = {
  members: "Mitglieder", awards: "Auszeichnungen", masterServices: "Dienste", groups: "Dienstgruppen",
  lockers: "Spind", planning: "Dienstplan", serviceList: "Dienste", serviceYears: "Dienstjahre", serviceGroups: "Dienstgruppen",
  equipment: "Material & Ausrüstung", documents: "Dokumente", reports: "Auswertungen", tickets: "Support-Tickets",
  supportHome: "Support", roles: "Rechte & Rollen", maintenance: "Wartungsmodus",
  serviceBookEntries: "Einträge", serviceBookAttendance: "Anwesenheit", serviceBookAbsences: "Fehlzeiten", serviceBookMemberEntries: "Mitglieder-Einträge",
  accounts: "Accounts", settings: "Einstellungen", modulesHome: "Modulübersicht", clothing: "Bekleidung", clothingReports: "Bekleidungsanfragen", lockerInspection: "Spindkontrolle", chatHome: "Chat"
};

let currentSection = "dashboard";
let currentModule = null;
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
let serviceBookMemberNotes = [];
let selectedAttendanceEventId = "";
let clothingItems = [];
let clothingMovements = [];
let clothingReports = [];
let documents = [];
let lockerInspections = [];
let lockerFindings = [];
let serviceYears = [];
let appSettings = null;
let profiles = [];
let rolePermissions = [];
let accountRows = [];
let pinAssignments = [];
const managerRoles = ["admin","leader","jf_wart","jf_stellvertreter","betreuer","jugendsprecher","stv_jugendsprecher"];
const managerPermissionDefs = [
  ["dashboard","Startseite"],["members","Stammdaten"],["planning","Dienstverwaltung"],["attendance","Anwesenheit"],["serviceBook","Dienstbuch"],
  ["equipment","Material & Ausrüstung"],["reports","Auswertungen"],["support","Support"],["chat","Chat"],
  ["admin.roles","Rechte & Rollen"],["admin.maintenance","Wartungsmodus"],["admin.accounts","Accounts"]
];
const juvisAccountRoles = [
  ["admin","Administrator"],["leader","Leitung (alt)"],["jf_wart","Jugendfeuerwehrwart"],["jf_stellvertreter","Stellvertreter Jugendfeuerwehrwart"],
  ["betreuer","Betreuer"],["jugendsprecher","Jugendsprecher"],["stv_jugendsprecher","Stellvertreter Jugendsprecher"],
  ["member","Mitglied"],["erziehungsberechtigte","Erziehungsberechtigte"],["sonstige_funktion","Sonstige Funktion"]
];
let conversations = [];
let calendarDate = new Date();
let supportTickets = [];
let activeSupportTicket = null;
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
function memberRows(list, withActions = false) {
  if (!list.length) return '<tr><td colspan="' + (withActions ? 6 : 5) + '">Keine Mitglieder für diese Auswahl gefunden.</td></tr>';
  return list.map(m => {
    const name = [m.first_name, m.last_name].filter(Boolean).join(" ");
    const initials = [m.first_name, m.last_name].filter(Boolean).map(part => part[0]).join("").toUpperCase();
    const active = !m.leave_date;
    return '<tr><td><div class="person"><span class="person-avatar">' + escapeHtml(initials || "JF") + '</span><span><strong>' + escapeHtml(name) + '</strong><small>Mitglied</small></span></div></td><td>' + escapeHtml(m.known_position || "—") + '</td><td>' + calculateAge(m.birth_date) + '</td><td>' + badge(active ? "Aktiv" : "Ausgeschieden", active ? "green" : "gray") + '</td><td>' + formatDate(m.join_date, { year: "numeric" }) + '</td>' + (withActions ? '<td><button class="secondary-btn" data-edit-member="' + m.id + '">Bearbeiten</button></td>' : '') + '</tr>';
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
  const role = currentProfile?.role;
  const canCreate = ['admin','jf_wart','jf_stellvertreter'].includes(role);
  const canEdit = ['admin','leader','jf_wart','jf_stellvertreter','betreuer'].includes(role);
  const action = canCreate ? '<button class="primary-btn" id="addMember">＋ Mitglied hinzufügen</button>' : '';
  return heading("STAMMDATEN", "Mitglieder", "Mitgliederstammdaten direkt aus JUViS. Änderungen werden in den gemeinsamen Datensätzen gespeichert.", action) +
    (canEdit ? '<section class="panel event-create-panel" id="memberEditor" hidden><div class="panel-header"><h2 id="memberEditorTitle">Mitglied anlegen</h2><button class="secondary-btn" type="button" id="cancelMemberEdit">Schließen</button></div><form id="memberForm" class="event-form"><input type="hidden" name="id">' +
    '<label>Vorname<input name="first_name" required maxlength="100"></label><label>Nachname<input name="last_name" required maxlength="100"></label>' +
    '<label>E-Mail<input name="email" type="email" maxlength="255"></label><label>Telefon<input name="phone" type="tel" maxlength="60"></label>' +
    '<label>Geburtsdatum<input name="birth_date" type="date"></label><label>Eintrittsdatum<input name="join_date" type="date"></label>' +
    '<label>Austrittsdatum<input name="leave_date" type="date"></label><label>Funktion<input name="known_position" maxlength="120" placeholder="z. B. Jugendfeuerwehrmitglied"></label>' +
    '<label>Spindnummer<input name="locker_number" maxlength="40"></label><label class="event-form-wide">Bemerkungen<textarea name="notes" rows="3" maxlength="4000"></textarea></label>' +
    '<div class="event-form-wide"><button class="primary-btn" type="submit" id="saveMemberButton">Mitglied speichern</button> <span id="memberFormMessage" class="stat-note" role="status"></span></div></form></section>' : '') +
    '<section class="panel"><div class="toolbar"><input class="search-input" id="memberSearch" placeholder="Mitglied suchen …" aria-label="Mitglied suchen"><select class="filter-select" id="positionFilter"><option value="">Alle Funktionen</option>' +
    [...new Set(members.map(m => m.known_position).filter(Boolean))].sort().map(position => '<option value="' + escapeHtml(position) + '">' + escapeHtml(position) + '</option>').join("") +
    '</select><select class="filter-select" id="statusFilter"><option value="">Alle Status</option><option value="active">Aktiv</option><option value="left">Ausgeschieden</option></select></div><div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>FUNKTION</th><th>ALTER</th><th>STATUS</th><th>BEITRITT</th>' + (canEdit ? '<th>AKTION</th>' : '') + '</tr></thead><tbody id="memberTable">' +
    memberRows(members, canEdit) + '</tbody></table></div><div class="stat-note" style="margin:10px">Live-Daten aus public.members · Bearbeitung gemäß JUViS-Rollenrechten</div></section>';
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
function attendanceRowsMarkup(list = attendanceRows) {
  const labels = { present: "Anwesend", absent: "Abwesend", excused: "Entschuldigt", late: "Verspätet" };
  return list.length ? list.map(row => {
    const member = row.members ? [row.members.first_name, row.members.last_name].filter(Boolean).join(" ") : "—";
    const event = row.events ? row.events.title : "—";
    const status = row.status || "—";
    const tone = status === "present" ? "green" : status === "excused" ? "amber" : "gray";
    return '<tr><td>' + formatDate(row.created_at) + '</td><td>' + escapeHtml(event) + '</td><td>' + escapeHtml(member) + '</td><td>' + badge(labels[status] || status, tone) + '</td></tr>';
  }).join("") : '<tr><td colspan="4">Keine Anwesenheitseinträge verfügbar.</td></tr>';
}
function attendanceView() {
  return heading("DIENSTDOKUMENTATION", "Anwesenheit", "Zuletzt gespeicherte Anwesenheitseinträge aus JUViS.") +
    '<section class="panel"><div class="panel-header"><h2>Letzte Einträge</h2><span class="status gray">Nur Anzeige</span></div><div class="table-wrap"><table><thead><tr><th>ERFASST</th><th>DIENST</th><th>MITGLIED</th><th>STATUS</th></tr></thead><tbody>' + attendanceRowsMarkup() + '</tbody></table></div></section>';
}
function canManageServiceBook() {
  return ["admin","leader","jf_wart","jf_stellvertreter","betreuer"].includes(currentProfile?.role);
}
function serviceEventOptions(selected = "") {
  return '<option value="">Dienst auswählen …</option>' + [...allEvents].sort((a,b)=>new Date(b.starts_at)-new Date(a.starts_at)).map(event =>
    '<option value="' + event.id + '" ' + (event.id===selected?"selected":"") + '>' +
    escapeHtml(formatDate(event.starts_at) + " · " + event.title) + '</option>'
  ).join("");
}
function serviceBookEntriesView() {
  const canEdit = canManageServiceBook();
  const rows = serviceBookEntries.map(entry => [
    formatDate(entry.events?.starts_at || entry.created_at),
    escapeHtml(entry.events?.title || "—"),
    escapeHtml(entry.entry || "—"),
    ...(canEdit ? ['<button class="secondary-btn" data-edit-service-entry="' + entry.id + '">Bearbeiten</button>'] : [])
  ]);
  const editor = canEdit ? '<section class="panel event-create-panel" id="serviceEntryEditor" hidden><div class="panel-header"><h2 id="serviceEntryEditorTitle">Dienstbucheintrag erstellen</h2><button class="secondary-btn" type="button" id="cancelServiceEntry">Schließen</button></div><form id="serviceEntryForm" class="event-form"><input type="hidden" name="id"><label>Dienst<select name="event_id" required>' + serviceEventOptions() + '</select></label><label class="event-form-wide">Eintrag<textarea name="entry" rows="5" maxlength="8000" required placeholder="Was wurde beim Dienst durchgeführt oder besprochen?"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit" id="saveServiceEntry">Eintrag speichern</button> <span id="serviceEntryMessage" class="stat-note" role="status"></span></div></form></section>' : "";
  return heading("DIENSTBUCH", "Einträge", "Dienstbezogene Dokumentation erstellen und nachträglich bearbeiten.", canEdit ? '<button class="primary-btn" id="addServiceEntry">＋ Eintrag erstellen</button>' : '') +
    editor + '<section class="panel"><div class="panel-header"><h2>Dienstbucheinträge</h2><span class="status gray">' + serviceBookEntries.length + ' Einträge</span></div><div class="table-wrap"><table><thead><tr><th>DIENST</th><th>BEZEICHNUNG</th><th>DOKUMENTATION</th>' + (canEdit?'<th>AKTION</th>':'') + '</tr></thead><tbody>' +
    (rows.length?rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="' + (canEdit?4:3) + '">Noch keine Dienstbucheinträge vorhanden.</td></tr>') +
    '</tbody></table></div></section>';
}
function attendanceStatusButtons(memberId, selectedStatus = "") {
  const choices = [["present","Anwesend"],["late","Verspätet"],["absent","Abwesend"],["excused","Entschuldigt"]];
  return '<div class="attendance-choices" role="group" aria-label="Anwesenheitsstatus">' + choices.map(([value,label]) =>
    '<button type="button" class="attendance-choice status-' + value + ' ' + (selectedStatus===value?'is-selected':'') + '" data-set-attendance="' + memberId + '" data-status="' + value + '" aria-pressed="' + String(selectedStatus===value) + '">' + label + '</button>'
  ).join("") + '</div>';
}
function serviceBookAttendanceView() {
  const canEdit=canManageServiceBook();
  const selected = allEvents.find(event=>event.id===selectedAttendanceEventId);
  const selectedRecords = selected ? attendanceRows.filter(row=>row.event_id===selected.id) : [];
  const previousAbsences = selectedRecords.filter(row=>["absent","excused"].includes(row.status));
  const absenceSummary = previousAbsences.length ? '<section class="notice notice-warning" style="margin:12px 0"><strong>Bereits erfasste Fehlzeiten für diesen Dienst ('+previousAbsences.length+')</strong><div style="display:grid;gap:6px;margin-top:8px">'+previousAbsences.map(row=>{
    const name=[row.members?.first_name,row.members?.last_name].filter(Boolean).join(" ")||members.find(m=>m.id===row.member_id)?.first_name||"Unbekanntes Mitglied";
    return '<div><strong>'+escapeHtml(name)+'</strong> · '+(row.status==="excused"?"Entschuldigt":"Abwesend")+(row.excuse_reason?' – '+escapeHtml(row.excuse_reason):'')+'</div>';
  }).join("")+'</div></section>' : '<p class="stat-note">Für diesen Dienst sind bisher keine Fehlzeiten gespeichert.</p>';
  const eventRows = selected && canEdit ? members.filter(member=>!member.leave_date).map(member=>{
    const record=selectedRecords.find(row=>row.member_id===member.id);
    const name=[member.first_name,member.last_name].filter(Boolean).join(" ");
    return '<tr><td><strong>'+escapeHtml(name)+'</strong>'+(record?'<small style="display:block;color:var(--muted)">Bisher: '+escapeHtml(({present:"Anwesend",late:"Verspätet",absent:"Abwesend",excused:"Entschuldigt"}[record.status]||"Erfasst"))+'</small>':'<small style="display:block;color:var(--muted)">Noch nicht erfasst</small>')+'</td><td>'+attendanceStatusButtons(member.id,record?.status||"")+'</td><td><input class="search-input" data-attendance-reason="'+member.id+'" value="'+escapeHtml(record?.excuse_reason||"")+'" placeholder="Entschuldigungsgrund" maxlength="1000"></td><td><input class="search-input" data-attendance-notes="'+member.id+'" value="'+escapeHtml(record?.notes||"")+'" placeholder="Bemerkung" maxlength="2000"></td></tr>';
  }).join("") : "";
  const editor = selected && canEdit ? '<section class="panel"><div class="panel-header"><h2>Anwesenheit für ' + escapeHtml(selected.title) + '</h2><span class="status gray">' + members.filter(m=>!m.leave_date).length + ' aktive Mitglieder</span></div><p class="stat-note">' + escapeHtml(eventMeta(selected)) + '</p>'+absenceSummary+'<form id="serviceAttendanceForm"><div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>STATUS</th><th>ENTSCHULDIGUNGSGRUND</th><th>BEMERKUNG</th></tr></thead><tbody>' + (eventRows||'<tr><td colspan="4">Keine aktiven Mitglieder vorhanden.</td></tr>') + '</tbody></table></div><div class="toolbar" style="justify-content:flex-end;margin-top:14px"><span id="serviceAttendanceMessage" class="stat-note" role="status"></span><button class="primary-btn" type="submit" id="completeAttendance">Anwesenheit speichern und abschließen</button></div></form></section>' : '<section class="panel"><div class="empty-note">Wähle einen Dienst aus, um die Anwesenheit der Mitglieder zu erfassen oder zu korrigieren.</div></section>';
  return heading("DIENSTBUCH", "Anwesenheit", "Wähle einen Dienst und erfasse die Anwesenheit für alle aktiven Mitglieder.") +
    (canEdit ? '<section class="panel"><label class="event-form">Dienst auswählen<select id="attendanceEventSelect">' + serviceEventOptions(selectedAttendanceEventId) + '</select></label></section>' + editor :
    '<section class="panel"><div class="notice">Deine Rolle kann Anwesenheit ansehen, aber nicht bearbeiten.</div><div class="table-wrap"><table><thead><tr><th>ERFASST</th><th>DIENST</th><th>MITGLIED</th><th>STATUS</th></tr></thead><tbody>' + attendanceRowsMarkup() + '</tbody></table></div></section>');
}
function serviceBookAbsencesView() {
  const canEdit=canManageServiceBook();
  const absences=attendanceRows.filter(row=>["absent","excused"].includes(row.status));
  const rows=absences.map(row=>{
    const name=row.members?[row.members.first_name,row.members.last_name].filter(Boolean).join(" "):"—";
    const statusChoices=[["absent","Unentschuldigt"],["excused","Entschuldigt"],["present","Anwesend"],["late","Verspätet"]];
    const quickActions=canEdit?'<div class="attendance-choices">'+statusChoices.map(([value,label])=>'<button type="button" class="attendance-choice status-'+value+' '+(row.status===value?'is-selected':'')+'" data-quick-absence="'+row.id+'" data-status="'+value+'" aria-pressed="'+String(row.status===value)+'">'+label+'</button>').join("")+'</div>':'';
    return '<tr><td>'+formatDate(row.events?.starts_at||row.created_at)+'</td><td>'+escapeHtml(row.events?.title||"—")+'</td><td>'+escapeHtml(name)+'</td><td>'+badge(({absent:"Unentschuldigt",excused:"Entschuldigt",present:"Anwesend",late:"Verspätet"}[row.status]||row.status),row.status==="excused"||row.status==="present"?"green":row.status==="late"?"blue":"amber")+'</td><td>'+escapeHtml(row.excuse_reason||row.notes||"—")+'</td>'+(canEdit?'<td>'+quickActions+' <button class="secondary-btn" data-edit-absence="'+row.id+'">Details</button></td>':'')+'</tr>';
  }).join("")||'<tr><td colspan="'+(canEdit?6:5)+'">Keine Fehlzeiten vorhanden.</td></tr>';
  return heading("DIENSTBUCH","Fehlzeiten","Fehlzeiten, Entschuldigungen und Begründungen bearbeiten.") +
    '<section class="panel"><div class="panel-header"><h2>Erfasste Fehlzeiten</h2><div class="panel-actions"><span class="status gray">'+absences.length+' Einträge</span>'+(canEdit?'<button class="primary-btn" type="button" id="excuseAllAbsences">Alle Fehlzeiten entschuldigen</button>':'')+'</div></div><div class="table-wrap"><table><thead><tr><th>DIENSTDATUM</th><th>DIENST</th><th>MITGLIED</th><th>STATUS</th><th>BEGRÜNDUNG</th>'+(canEdit?'<th>AKTION</th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table></div></section>' +
    (canEdit ? '<section class="panel event-create-panel" id="absenceEditor" hidden><div class="panel-header"><h2>Fehlzeit bearbeiten</h2><button class="secondary-btn" type="button" id="cancelAbsenceEdit">Schließen</button></div><form id="absenceForm" class="event-form"><input type="hidden" name="id"><label>Status<select name="status" required><option value="absent">Abwesend · unentschuldigt</option><option value="excused">Entschuldigt</option><option value="present">Anwesend</option><option value="late">Verspätet</option></select></label><label>Entschuldigungsgrund<input name="excuse_reason" maxlength="1000"></label><label class="event-form-wide">Bemerkung<textarea name="notes" rows="3" maxlength="2000"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit">Fehlzeit speichern</button> <span id="absenceMessage" class="stat-note" role="status"></span></div></form></section>' : '');
}
function serviceBookMemberEntriesView() {
  const canEdit=canManageServiceBook();
  const rows=serviceBookMemberNotes.map(note=>{
    const name=[note.members?.first_name,note.members?.last_name].filter(Boolean).join(" ")||"—";
    const sentiment=note.sentiment==="positive"?"Positiv":note.sentiment==="negative"?"Negativ":"—";
    return '<tr><td>'+escapeHtml(name)+'</td><td>'+escapeHtml(note.events?.title||"—")+'</td><td>'+escapeHtml(note.note)+'</td><td>'+escapeHtml(sentiment)+'</td>'+(canEdit?'<td><button class="secondary-btn" data-edit-member-entry="'+note.id+'">Bearbeiten</button></td>':'')+'</tr>';
  }).join("")||'<tr><td colspan="'+(canEdit?5:4)+'">Noch keine Einträge zu Mitgliedern vorhanden.</td></tr>';
  const editor=canEdit?'<section class="panel event-create-panel" id="memberEntryEditor" hidden><div class="panel-header"><h2 id="memberEntryEditorTitle">Mitgliedereintrag erstellen</h2><button class="secondary-btn" type="button" id="cancelMemberEntry">Schließen</button></div><form id="memberEntryForm" class="event-form"><input type="hidden" name="id"><label>Mitglied<select name="member_id" required><option value="">Mitglied auswählen …</option>'+members.filter(m=>!m.leave_date).map(m=>'<option value="'+m.id+'">'+escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" "))+'</option>').join("")+'</select></label><label>Dienst<select name="event_id" required>'+serviceEventOptions()+'</select></label><label>Bewertung<select name="sentiment"><option value="">Keine Bewertung</option><option value="positive">Positiv</option><option value="negative">Negativ</option></select></label><label class="event-form-wide">Eintrag<textarea name="note" rows="5" maxlength="8000" required placeholder="Beobachtung, Entwicklung oder Rückmeldung zum Mitglied …"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit">Eintrag speichern</button> <span id="memberEntryMessage" class="stat-note" role="status"></span></div></form></section>':'';
  return heading("DIENSTBUCH","Mitglieder-Einträge","Persönliche Einträge zu Mitgliedern ansehen, erstellen und bearbeiten.",canEdit?'<button class="primary-btn" id="addMemberEntry">＋ Mitgliedereintrag erstellen</button>':'')+editor+
    '<section class="panel"><div class="panel-header"><h2>Mitgliedereinträge</h2><span class="status gray">'+serviceBookMemberNotes.length+' Einträge</span></div><div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>DIENST</th><th>EINTRAG</th><th>BEWERTUNG</th>'+(canEdit?'<th>AKTION</th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table></div></section>';
}
function tablePanel(title, headers, rows, empty = "Keine Datensätze vorhanden.") {
  return '<section class="panel"><div class="panel-header"><h2>' + escapeHtml(title) + '</h2><span class="status gray">JUViS · Live</span></div><div class="table-wrap"><table><thead><tr>' + headers.map(h => h === "__CLOTHING_SELECT_ALL__" ? '<th><input type="checkbox" id="clothingSelectAll" aria-label="Alle Bekleidungsstücke auswählen" title="Alle auswählen"></th>' : '<th>' + escapeHtml(h) + '</th>').join("") + '</tr></thead><tbody>' +
    (rows.length ? rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join("") + '</tr>').join("") : '<tr><td colspan="' + headers.length + '">' + escapeHtml(empty) + '</td></tr>') +
    '</tbody></table></div></section>';
}
function awardsView() {
  const canManage = ['admin','jf_wart','jf_stellvertreter'].includes(currentProfile?.role);
  const rows = awards.map(a => {
    const name = [a.members?.first_name, a.members?.last_name].filter(Boolean).join(" ") || "—";
    return [escapeHtml(name), escapeHtml(a.title), formatDate(a.awarded_on), escapeHtml(a.notes || "—"), ...(canManage ? ['<button class="secondary-btn" data-edit-award="' + a.id + '">Bearbeiten</button>'] : [])];
  });
  const options = members.map(m => '<option value="' + m.id + '">' + escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" ")) + '</option>').join("");
  return heading("STAMMDATEN", "Auszeichnungen", "Ehrungen und Auszeichnungen der Mitglieder verwalten.", canManage ? '<button class="primary-btn" id="addAward">＋ Auszeichnung vergeben</button>' : '') +
    (canManage ? '<section class="panel event-create-panel" id="awardEditor" hidden><div class="panel-header"><h2 id="awardEditorTitle">Auszeichnung vergeben</h2><button class="secondary-btn" type="button" id="cancelAwardEdit">Schließen</button></div><form id="awardForm" class="event-form"><input type="hidden" name="id"><label>Mitglied<select name="member_id" required>' + options + '</select></label><label>Auszeichnung<input name="title" required maxlength="180"></label><label>Datum<input name="awarded_on" type="date"></label><label class="event-form-wide">Bemerkung<textarea name="notes" rows="3" maxlength="2000"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit">Speichern</button> <span id="awardFormMessage" class="stat-note" role="status"></span></div></form></section>' : '') +
    tablePanel("Vergebene Auszeichnungen", ["MITGLIED", "AUSZEICHNUNG", "DATUM", "BEMERKUNG", ...(canManage ? ["AKTION"] : [])], rows);
}
function groupsView() {
  const canManage = ['admin','leader','jf_wart','jf_stellvertreter','betreuer'].includes(currentProfile?.role);
  const rows = serviceGroups.map(g => {
    const linked = serviceGroupMembers.filter(x => x.group_id === g.id);
    return [escapeHtml(g.name), escapeHtml(g.description || "—"), escapeHtml(linked.map(x => [x.members?.first_name,x.members?.last_name].filter(Boolean).join(" ")).filter(Boolean).join(", ") || "—"), badge(g.is_active ? "Aktiv" : "Inaktiv", g.is_active ? "green" : "gray"), ...(canManage ? ['<button class="secondary-btn" data-edit-group="' + g.id + '">Bearbeiten</button>'] : [])];
  });
  const memberOptions = members.map(m => '<option value="' + m.id + '">' + escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" ")) + '</option>').join("");
  return heading("STAMMDATEN", "Dienstgruppen", "Dienstgruppen anlegen, bearbeiten und Mitglieder zuordnen.", canManage ? '<button class="primary-btn" id="addGroup">＋ Dienstgruppe erstellen</button>' : '') +
    (canManage ? '<section class="panel event-create-panel" id="groupEditor" hidden><div class="panel-header"><h2 id="groupEditorTitle">Dienstgruppe erstellen</h2><button class="secondary-btn" type="button" id="cancelGroupEdit">Schließen</button></div><form id="groupForm" class="event-form"><input type="hidden" name="id"><label>Gruppenname<input name="name" required maxlength="120"></label><label>Status<select name="is_active"><option value="true">Aktiv</option><option value="false">Inaktiv</option></select></label><label class="event-form-wide">Beschreibung<textarea name="description" rows="2" maxlength="1500"></textarea></label><label class="event-form-wide">Mitglieder zuordnen<select name="member_ids" multiple size="7" style="min-height:150px">' + memberOptions + '</select><small>Mehrfachauswahl mit Strg (Windows) bzw. Cmd (Mac).</small></label><div class="event-form-wide"><button class="primary-btn" type="submit">Dienstgruppe speichern</button> <span id="groupFormMessage" class="stat-note" role="status"></span></div></form></section>' : '') +
    tablePanel("Dienstgruppen", ["GRUPPE", "BESCHREIBUNG", "MITGLIEDER", "STATUS", ...(canManage ? ["AKTION"] : [])], rows);
}
function lockersView() {
  const canManage = ['admin','leader','jf_wart','jugendsprecher','betreuer'].includes(currentProfile?.role);
  const rows = lockers.map(l => {
    const assigned = members.filter(m => m.locker_number === l.locker_number).map(m => [m.first_name,m.last_name].filter(Boolean).join(" ")).join(", ");
    const items = clothingItems.filter(x => x.locker_number === l.locker_number).map(x => x.item).join(", ");
    return [escapeHtml(l.locker_number), escapeHtml(assigned || "Nicht zugeordnet"), escapeHtml(items || "—"), badge(l.is_active ? "Aktiv" : "Inaktiv", l.is_active ? "green" : "gray"), escapeHtml(l.notes || "—"), ...(canManage ? ['<button class="secondary-btn" data-edit-locker="' + l.id + '">Bearbeiten</button>'] : [])];
  });
  const findings = lockerFindings.map(x => [escapeHtml(x.locker_number || "—"), escapeHtml(x.finding_type || "—"), escapeHtml(x.description || "—"), escapeHtml(x.status || "—"), formatDate(x.created_at)]);
  const inspections = lockerInspections.map(x => [formatDate(x.inspected_at), escapeHtml(x.status || "—"), formatDate(x.completed_at), escapeHtml(x.notes || "—")]);
  return heading("STAMMDATEN", "Spindverwaltung", "Spinde, Mitgliedszuordnungen und Belegungen verwalten.", canManage ? '<button class="primary-btn" id="addLocker">＋ Spind anlegen</button>' : '') +
    (canManage ? '<section class="panel event-create-panel" id="lockerEditor" hidden><div class="panel-header"><h2 id="lockerEditorTitle">Spind anlegen</h2><button class="secondary-btn" type="button" id="cancelLockerEdit">Schließen</button></div><form id="lockerForm" class="event-form"><input type="hidden" name="id"><label>Spindnummer<input name="locker_number" required maxlength="40"></label><label>Status<select name="is_active"><option value="true">Aktiv</option><option value="false">Inaktiv</option></select></label><label class="event-form-wide">Hinweise<textarea name="notes" rows="2" maxlength="1500"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit">Spind speichern</button> <span id="lockerFormMessage" class="stat-note" role="status"></span></div></form></section>' : '') +
    tablePanel("Spindbestand", ["SPIND", "MITGLIED", "AUSRÜSTUNG", "STATUS", "HINWEIS", ...(canManage ? ["AKTION"] : [])], rows) +
    tablePanel("Prüffeststellungen", ["SPIND", "ART", "BESCHREIBUNG", "STATUS", "ERFASST"], findings) +
    tablePanel("Spindprüfungen", ["PRÜFDATUM", "STATUS", "ABGESCHLOSSEN", "HINWEISE"], inspections);
}
function masterServicesView() {
  const canManage = ['admin','jf_wart','jf_stellvertreter','jugendsprecher','stv_jugendsprecher'].includes(currentProfile?.role);
  const rows = [...allEvents].sort((a,b)=>new Date(b.starts_at)-new Date(a.starts_at)).map(e => [formatDate(e.starts_at), escapeHtml(e.title), escapeHtml(formatTime(e.starts_at)+(e.ends_at?'–'+formatTime(e.ends_at):'')), escapeHtml(e.location||'—'), e.cancelled_at ? badge('Abgesagt','amber') : badge(new Date(e.starts_at) < new Date() ? 'Durchgeführt' : 'Geplant', new Date(e.starts_at) < new Date() ? 'gray' : 'green'), ...(canManage ? ['<button class="secondary-btn" data-edit-event="' + e.id + '">Bearbeiten</button>'] : [])]);
  return heading("STAMMDATEN", "Dienste", "Alle gespeicherten Dienste und Termine aus der gemeinsamen JUViS-Terminverwaltung.", canManage ? '<button class="primary-btn" data-open-planning>＋ Neuen Dienst erstellen</button>' : '') +
    tablePanel("Alle Dienste", ["DATUM","DIENST","ZEIT","ORT","STATUS",...(canManage?["AKTION"]:[])], rows, "Noch keine Dienste vorhanden.") +
    '<div class="stat-note">Hier werden sämtliche gespeicherten Dienste angezeigt – vergangene, zukünftige und abgesagte Termine.</div>';
}
function serviceListView() {
  const canManage = ['admin','jf_wart','jf_stellvertreter','jugendsprecher','stv_jugendsprecher'].includes(currentProfile?.role);
  const futureEvents = allEvents.filter(e => new Date(e.starts_at) >= new Date()).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at));
  const rows = futureEvents.map(e => [formatDate(e.starts_at), escapeHtml(e.title), escapeHtml(formatTime(e.starts_at) + (e.ends_at ? "–" + formatTime(e.ends_at) : "")), escapeHtml(e.location || "—"), e.cancelled_at ? badge("Abgesagt", "amber") : badge("Geplant", "green"), ...(canManage ? ['<button class="secondary-btn" data-edit-event="' + e.id + '">Bearbeiten</button>'] : [])]);
  const bookRows = serviceBookEntries.map(x => [formatDate(x.created_at), escapeHtml(x.events?.title || "—"), escapeHtml(x.entry || "—")]);
  return heading("DIENSTVERWALTUNG", "Dienste", "Alle zukünftigen Dienste und Termine verwalten; Dienstjahre werden im eigenen Untermenü gepflegt.", canManage ? '<button class="primary-btn" data-open-planning>＋ Dienst anlegen</button>' : "") +
    tablePanel("Zukünftige Dienste", ["DATUM", "BEZEICHNUNG", "ZEIT", "ORT", "STATUS", ...(canManage ? ["AKTION"] : [])], rows, "Keine zukünftigen Dienste vorhanden.") +
    tablePanel("Dienstbuch-Einträge", ["ERFASST", "TERMIN", "DOKUMENTATION"], bookRows);
}
function serviceYearsView() {
  const canManage = ["admin", "jf_wart", "jf_stellvertreter"].includes(currentProfile?.role);
  const rows = serviceYears.map(x => [
    escapeHtml(x.title || String(x.year)),
    escapeHtml(String(x.year)),
    badge(x.is_archived ? "Archiviert" : "Aktiv", x.is_archived ? "gray" : "green"),
    ...(canManage ? ['<button class="secondary-btn" data-edit-service-year="' + escapeHtml(x.id) + '">Bearbeiten</button>'] : [])
  ]);
  return heading("DIENSTVERWALTUNG", "Dienstjahre", "Dienstjahre anlegen, Bezeichnungen ändern und abgeschlossene Jahre archivieren.",
    canManage ? '<button class="primary-btn" id="addServiceYear">＋ Dienstjahr anlegen</button>' : "") +
    (canManage ? '<section class="panel event-create-panel" id="serviceYearEditor" hidden><div class="panel-header"><h2 id="serviceYearEditorTitle">Dienstjahr anlegen</h2><button class="secondary-btn" type="button" id="cancelServiceYearEdit">Schließen</button></div><form id="serviceYearForm" class="event-form"><input type="hidden" name="id"><label>Jahr<input name="year" type="number" min="2000" max="2100" required></label><label>Bezeichnung<input name="title" maxlength="120" placeholder="z. B. Dienstjahr 2026"></label><label class="event-form-wide">Status<select name="is_archived"><option value="false">Aktiv</option><option value="true">Archiviert</option></select></label><div class="event-form-wide"><button class="primary-btn" type="submit" id="saveServiceYearButton">Dienstjahr speichern</button> <span id="serviceYearFormMessage" class="stat-note" role="status"></span></div></form></section>' : "") +
    tablePanel("Vorhandene Dienstjahre", ["BEZEICHNUNG", "JAHR", "STATUS", ...(canManage ? ["AKTION"] : [])], rows, "Noch keine Dienstjahre angelegt.");
}
function equipmentView() {
  const rows = clothingItems.map(x => [escapeHtml(x.item), escapeHtml(x.size || "—"), escapeHtml(x.locker_number || "—"), escapeHtml(x.members ? [x.members.first_name,x.members.last_name].filter(Boolean).join(" ") : "—"), escapeHtml(x.status || "—"), escapeHtml(x.qr_code || "—")]);
  const movementRows = clothingMovements.map(x => [formatDate(x.created_at), escapeHtml(x.clothing_item || "—"), escapeHtml(x.action || "—"), escapeHtml(x.previous_locker_number || "—"), escapeHtml(x.new_locker_number || "—"), escapeHtml(x.performed_by_label || "—")]);
  return heading("ORGANISATION", "Material & Ausrüstung", "Ausrüstungsbestand und Bewegungsverlauf aus den bestehenden JUViS-Tabellen.") +
    tablePanel("Ausrüstungsbestand", ["GEGENSTAND", "GRÖSSE", "SPIND", "MITGLIED", "STATUS", "QR-CODE"], rows) +
    tablePanel("Materialbewegungen", ["DATUM", "GEGENSTAND", "VORGANG", "VORHERIGER SPIND", "NEUER SPIND", "ERFASST VON"], movementRows);
}

function clothingStatusLabel(status) {
  return ({available:"Lager",issued:"Ausgegeben",cleaning:"Reinigung",defective:"Defekt",disposed:"Ausgemustert",not_at_fire_station:"Nicht im Feuerwehrhaus"})[String(status||"").toLowerCase()] || "Unbekannt";
}
function clothingStatusTone(status) {
  return ({available:"green",issued:"blue",cleaning:"orange",defective:"red",disposed:"gray",not_at_fire_station:"gray"})[String(status||"").toLowerCase()] || "gray";
}
function clothingView() {
  const canManage=["admin","leader","jf_wart","jf_stellvertreter","betreuer","jugendsprecher"].includes(currentProfile?.role);
  const rows=clothingItems.map(x=>{const member=x.members?[x.members.first_name,x.members.last_name].filter(Boolean).join(" "):"—";return [canManage?'<input type="checkbox" class="clothing-select" value="'+escapeHtml(x.id)+'">':"",escapeHtml(String(x.id)),escapeHtml(x.item),escapeHtml(x.size||"—"),escapeHtml(member),escapeHtml(x.locker_number||"—"),badge(clothingStatusLabel(x.status),clothingStatusTone(x.status)),x.qr_code?'<button class="secondary-btn" data-show-clothing-code="'+escapeHtml(x.id)+'">Code anzeigen</button>':"Kein Code",...(canManage?['<button class="secondary-btn" data-edit-clothing="'+escapeHtml(x.id)+'">Bearbeiten</button>']:[])]});
  const filters='<section class="panel"><div class="panel-header"><h2>Bestand durchsuchen und sortieren</h2><span class="status gray">'+clothingItems.length+' Einträge</span></div><div class="toolbar"><input class="search-input" id="clothingSearch" placeholder="Suche nach Name, ID, Barcode, Mitglied oder Spind …" aria-label="Bekleidung durchsuchen"><select class="filter-select" id="clothingStatusFilter"><option value="">Alle Status</option><option value="available">Lager</option><option value="issued">Ausgegeben</option><option value="cleaning">Reinigung</option><option value="defective">Defekt</option><option value="disposed">Ausgemustert</option><option value="not_at_fire_station">Nicht im Feuerwehrhaus</option></select><select class="filter-select" id="clothingSort"><option value="item">Sortieren: Name</option><option value="id">Sortieren: ID</option><option value="status">Sortieren: Status</option><option value="member">Sortieren: Mitglied</option><option value="size">Sortieren: Größe</option><option value="locker">Sortieren: Spind</option><option value="qr">Sortieren: Barcode</option></select><select class="filter-select" id="clothingSortDirection"><option value="asc">Aufsteigend (A–Z / 0–9)</option><option value="desc">Absteigend (Z–A / 9–0)</option></select></div><p class="stat-note" id="clothingResultCount">'+clothingItems.length+' Kleidungsstücke angezeigt</p></section>';
  return heading("MODULE","Bekleidung","Bekleidungsbestand verwalten, durchsuchen, filtern und in frei wählbarer Reihenfolge sortieren.",canManage?'<button class="primary-btn" id="addClothing">＋ Bekleidung hinzufügen</button>':"")+
  filters+
  (canManage?'<section class="panel"><div class="panel-header"><h2>Ausgewählte Bekleidung ändern</h2><span id="clothingSelectionCount">0 ausgewählt</span></div><div class="toolbar"><label>Status für Auswahl<select id="bulkClothingStatus"><option value="">Aktion wählen …</option><option value="available">Lager</option><option value="issued">Ausgegeben</option><option value="cleaning">Reinigung</option><option value="defective">Defekt</option><option value="disposed">Ausgemustert</option><option value="not_at_fire_station">Nicht im Feuerwehrhaus</option></select></label><button class="primary-btn" id="applyClothingStatus" type="button" disabled>Status übernehmen</button></div><p id="bulkClothingMessage" class="stat-note" role="status">Wähle mindestens ein Kleidungsstück aus.</p></section>':"")+
  (canManage?'<section class="panel event-create-panel" id="clothingEditor" hidden><div class="panel-header"><h2 id="clothingEditorTitle">Bekleidung hinzufügen</h2><button class="secondary-btn" type="button" id="cancelClothingEdit">Schließen</button></div><form id="clothingForm" class="event-form"><input type="hidden" name="id"><label>Bekleidungsstück<input name="item" required maxlength="160"></label><label>Größe<input name="size" maxlength="40"></label><label>Mitglied<select name="member_id"><option value="">Nicht zugeordnet</option>'+members.filter(m=>!m.leave_date).map(m=>'<option value="'+m.id+'">'+escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" "))+'</option>').join("")+'</select></label><label>Spindnummer<input name="locker_number" maxlength="40"></label><label>Status<select name="status"><option value="available">Lager</option><option value="issued">Ausgegeben</option><option value="cleaning">Reinigung</option><option value="defective">Defekt</option><option value="disposed">Ausgemustert</option><option value="not_at_fire_station">Nicht im Feuerwehrhaus</option></select></label><label>Code / Barcode-Wert<input name="qr_code" maxlength="255"></label><div class="event-form-wide"><button class="primary-btn" type="submit" id="saveClothingButton">Bekleidung speichern</button><span id="clothingFormMessage" class="stat-note"></span></div></form></section>':"")+
  tablePanel("Bekleidungsbestand",["__CLOTHING_SELECT_ALL__","ID","BEKLEIDUNG","GRÖSSE","MITGLIED","SPIND","STATUS","BARCODE",...(canManage?["AKTION"]:[])],rows,"Noch keine Bekleidungsstücke erfasst.").replace("<tbody>","<tbody id=\"clothingTableBody\">")+
  '<div class="ticket-modal-backdrop" id="clothingCodePanel" hidden><section class="ticket-modal clothing-code-modal" role="dialog" aria-modal="true" aria-labelledby="clothingCodeTitle"><div class="ticket-modal-header"><div><div class="eyebrow">BEKLEIDUNG · CODE</div><h2 id="clothingCodeTitle">Bekleidungs-Barcode</h2></div><button class="secondary-btn" id="closeClothingCode" type="button">Schließen</button></div><div class="ticket-modal-content"><div class="barcode-preview"><svg id="clothingBarcode"></svg><p id="clothingCodeValue" class="stat-note"></p></div></div><div class="ticket-modal-footer"><button class="secondary-btn" type="button" id="printClothingBarcode">Barcode drucken</button><button class="primary-btn" type="button" id="closeClothingCodeBottom">Schließen</button></div></section></div>';
}

function clothingReportsView() {
  const canManage=["admin","jf_wart","jf_stellvertreter","betreuer"].includes(currentProfile?.role);
  return heading("MODULE","Bekleidungsanfragen","Eingegangene Meldungen zu Größe, Verlust und Beschädigung prüfen und bearbeiten.")+
  "  '<section class=\"panel\"><div class=\"panel-header\"><div><h2>Bekleidungsmeldungen</h2><p class=\"stat-note\">Meldungen aus JF Digital zentral prüfen und bearbeiten.</p></div><span class=\"status gray\">'+clothingReports.filter(r=>r.status!==\"completed\").length+' offen</span></div><div class=\"table-wrap\"><table><thead><tr><th>GEMELDET</th><th>MITGLIED</th><th>KLEIDUNG</th><th>MELDUNG</th><th>STATUS</th><th>BEARBEITUNG</th></tr></thead><tbody>'+ (clothingReports.length?clothingReports.map(r=>{const name=[r.members?.first_name,r.members?.last_name].filter(Boolean).join(\" \")||\"—\";const reason=({too_small:\"Zu klein\",too_large:\"Zu groß\",lost:\"Verloren gegangen\",damaged:\"Beschädigt\"}[r.reason]||r.reason);const status=({new:\"Neu\",in_progress:\"In Bearbeitung\",completed:\"Erledigt\"}[r.status]||r.status);return '<tr><td>'+formatDate(r.created_at)+'</td><td>'+escapeHtml(name)+'</td><td>'+escapeHtml(r.clothing?.item||\"—\")+(r.clothing?.size?' · '+escapeHtml(r.clothing.size):\"\")+'</td><td><strong>'+escapeHtml(reason)+'</strong>'+(r.description?'<small style=\"display:block;color:var(--muted)\">'+escapeHtml(r.description)+'</small>':\"\")+'</td><td>'+badge(status,r.status===\"completed\"?\"green\":r.status===\"in_progress\"?\"blue\":\"amber\")+'</td><td>'+([\"admin\",\"jf_wart\",\"jf_stellvertreter\",\"betreuer\"].includes(currentProfile?.role)?'<button class=\"secondary-btn\" type=\"button\" data-edit-clothing-report=\"'+escapeHtml(r.id)+'\">Meldung bearbeiten</button>':\"Nur lesbar\")+'</td></tr>';}).join(\"\"):'<tr><td colspan=\"6\">Noch keine Bekleidungsmeldungen vorhanden.</td></tr>')+'</tbody></table></div></section>'+\n  '<div class=\"ticket-modal-backdrop\" id=\"clothingReportModal\" hidden><section class=\"ticket-modal\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"clothingReportTitle\"><div class=\"ticket-modal-header\"><div><div class=\"eyebrow\">BEKLEIDUNG · MELDUNG</div><h2 id=\"clothingReportTitle\">Meldung bearbeiten</h2></div><button class=\"secondary-btn\" type=\"button\" id=\"closeClothingReport\">Schließen</button></div><form id=\"clothingReportForm\"><div class=\"ticket-modal-content\"><p id=\"clothingReportSummary\" class=\"stat-note\"></p><label>Status<select name=\"status\" required><option value=\"new\">Neu</option><option value=\"in_progress\">In Bearbeitung</option><option value=\"completed\">Erledigt</option></select></label><label style=\"display:block;margin-top:14px\">Bearbeitungsvermerk<textarea name=\"resolution_note\" rows=\"4\" maxlength=\"4000\" placeholder=\"z. B. Ersatz bestellt, neue Größe ausgegeben …\"></textarea></label><p id=\"clothingReportMessage\" class=\"stat-note\" role=\"status\"></p></div><div class=\"ticket-modal-footer\"><button class=\"secondary-btn\" type=\"button\" id=\"cancelClothingReport\">Abbrechen</button><button class=\"primary-btn\" type=\"submit\" id=\"saveClothingReport\">Änderungen speichern</button></div></form></section></div>'+\n"+;
}

function wireClothingReports() {
  const canReview=["admin","jf_wart","jf_stellvertreter","betreuer"].includes(currentProfile?.role);
  if(!canReview)return;
  const modal=document.getElementById("clothingReportModal");
  const form=document.getElementById("clothingReportForm");
  const close=()=>{if(modal)modal.hidden=true;};
  ["closeClothingReport","cancelClothingReport"].forEach(id=>document.getElementById(id)?.addEventListener("click",close));
  if(modal)modal.addEventListener("click",event=>{if(event.target===modal)close();});
  content.querySelectorAll("[data-edit-clothing-report]").forEach(button=>button.addEventListener("click",()=>{
    const report=clothingReports.find(row=>row.id===button.dataset.editClothingReport);
    if(!report||!form||!modal)return;
    const member=[report.members?.first_name,report.members?.last_name].filter(Boolean).join(" ")||"Unbekanntes Mitglied";
    const reason=({too_small:"Zu klein",too_large:"Zu groß",lost:"Verloren gegangen",damaged:"Beschädigt"}[report.reason]||report.reason);
    document.getElementById("clothingReportTitle").textContent="Meldung bearbeiten";
    document.getElementById("clothingReportSummary").textContent=member+" · "+(report.clothing?.item||"Bekleidung")+" · "+reason+(report.description?" · "+report.description:"");
    form.elements.status.value=report.status||"new";
    form.elements.resolution_note.value=report.resolution_note||"";
    form.dataset.reportId=report.id;
    document.getElementById("clothingReportMessage").textContent="";
    modal.hidden=false;
  }));
  if(form)form.addEventListener("submit",async event=>{
    event.preventDefault();
    const id=form.dataset.reportId;
    if(!id)return;
    const button=document.getElementById("saveClothingReport");
    const message=document.getElementById("clothingReportMessage");
    button.disabled=true;message.textContent="Änderungen werden gespeichert …";
    const {error}=await supabase.from("clothing_reports").update({
      status:form.elements.status.value,
      resolution_note:String(form.elements.resolution_note.value||"").trim()||null,
      reviewed_by:activeUserId,
      reviewed_at:new Date().toISOString(),
      updated_at:new Date().toISOString()
    }).eq("id",id);
    if(error){message.textContent="Speichern fehlgeschlagen: "+error.message;button.disabled=false;return;}
    await loadData();
    renderModule("clothing");
  });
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
  return heading("AUSWERTUNGEN", "Auswertungen", "Statistiken zu Mitgliedern, Diensten und Anwesenheit aus bis zu 1.000 zuletzt geladenen Anwesenheitseinträgen erstellen und als PDF ausgeben.") +
    '<section class="panel"><div class="panel-header"><h2>Auswertung konfigurieren</h2><span class="status gray">Live-Daten aus JUViS</span></div><div class="event-form">' +
    '<label>Thema<select id="reportType"><option value="overview">Gesamtübersicht</option><option value="attendance">Anwesenheit und Fehlzeiten</option><option value="members">Mitgliederentwicklung</option><option value="services">Dienste und Dienststunden</option><option value="participation">Beteiligung je Mitglied</option><option value="awards">Auszeichnungen</option></select></label>' +
    '<label>Von<input id="reportFrom" type="date"></label><label>Bis<input id="reportTo" type="date"></label>' +
    '<label>Mitglied<select id="reportMember"><option value="">Alle Mitglieder</option>' + members.map(m=>'<option value="' + escapeHtml(m.id) + '">' + escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" ")) + '</option>').join("") + '</select></label>' +
    '<div class="event-form-wide toolbar" style="justify-content:flex-end"><button class="secondary-btn" type="button" id="resetReportFilters">Filter zurücksetzen</button><button class="primary-btn" type="button" id="exportReportPdf">Als PDF exportieren</button></div></div></section>' +
    '<div id="reportOutput" aria-live="polite"></div>';
}
function buildReportData() {
  const type=document.getElementById("reportType")?.value||"overview";
  const from=document.getElementById("reportFrom")?.value||"";
  const to=document.getElementById("reportTo")?.value||"";
  const memberId=document.getElementById("reportMember")?.value||"";
  const inRange=value=>{if(!value)return false;const d=String(value).slice(0,10);return (!from||d>=from)&&(!to||d<=to);};
  const selectedMembers=members.filter(m=>!memberId||String(m.id)===memberId);
  const records=attendanceRows.filter(r=>inRange(r.events?.starts_at||r.created_at)&&(!memberId||String(r.member_id)===memberId));
  const events=allEvents.filter(e=>inRange(e.starts_at)&&!e.cancelled_at);
  const people=selectedMembers.filter(m=>inRange(m.join_date)||inRange(m.leave_date)||!from&&!to);
  const labels={present:"Anwesend",late:"Verspätet",absent:"Unentschuldigt abwesend",excused:"Entschuldigt"};
  let title="Gesamtübersicht",headers=["Kennzahl","Wert"],rows=[
    ["Aktive Mitglieder",String(members.filter(m=>!m.leave_date).length)],
    ["Mitglieder gesamt",String(members.length)],
    ["Dienste im Zeitraum",String(events.length)],
    ["Anwesenheitseinträge im Zeitraum",String(records.length)],
    ["Auszeichnungen gesamt",String(awards.filter(a=>!from&&!to||inRange(a.awarded_on)).length)]
  ];
  if(type==="attendance"){
    title="Anwesenheit und Fehlzeiten";
    const counts=records.reduce((a,r)=>(a[r.status||"unknown"]=(a[r.status||"unknown"]||0)+1,a),{});
    rows=Object.entries(counts).map(([k,v])=>[labels[k]||k,String(v)]);
    const attended=(counts.present||0)+(counts.late||0);
    rows.push(["Anwesenheitsquote",records.length?Math.round(attended/records.length*100)+" %":"—"]);
  } else if(type==="members"){
    title="Mitgliederentwicklung";
    rows=[["Mitgliederbestand",String(members.length)],["Aktive Mitglieder",String(members.filter(m=>!m.leave_date).length)],["Eintritte im Zeitraum",String(members.filter(m=>inRange(m.join_date)).length)],["Austritte im Zeitraum",String(members.filter(m=>inRange(m.leave_date)).length)],["Mitglieder mit Ereignis im Zeitraum",String(people.length)]];
  } else if(type==="services"){
    title="Dienste und Dienststunden";
    const minutes=events.reduce((sum,e)=>{if(!e.ends_at)return sum;const n=(new Date(e.ends_at)-new Date(e.starts_at))/60000;return sum+(Number.isFinite(n)&&n>0?n:0);},0);
    rows=[["Dienste im Zeitraum",String(events.length)],["Erfasste Dienststunden",minutes? (minutes/60).toLocaleString("de-DE",{maximumFractionDigits:1})+" h":"—"],["Abgesagte Termine im Zeitraum",String(allEvents.filter(e=>inRange(e.starts_at)&&e.cancelled_at).length)]];
  } else if(type==="participation"){
    title="Beteiligung je Mitglied";headers=["Mitglied","Anwesend","Verspätet","Abwesend","Entschuldigt","Quote"];
    rows=selectedMembers.map(m=>{const list=records.filter(r=>String(r.member_id)===String(m.id));const c=k=>list.filter(r=>r.status===k).length;const total=list.length;return [[m.first_name,m.last_name].filter(Boolean).join(" "),String(c("present")),String(c("late")),String(c("absent")),String(c("excused")),total?Math.round((c("present")+c("late"))/total*100)+" %":"—"];});
  } else if(type==="awards"){
    title="Auszeichnungen";headers=["Mitglied","Auszeichnung","Datum"];
    rows=awards.filter(a=>inRange(a.awarded_on)&&(!memberId||String(a.member_id)===memberId)).map(a=>[[a.members?.first_name,a.members?.last_name].filter(Boolean).join(" ")||"—",a.title||"—",formatDate(a.awarded_on)]);
  }
  return {title,headers,rows,from,to,memberId,rangeLabel:(from?formatDate(from):"Gesamtzeitraum")+" bis "+(to?formatDate(to):"heute"),generated:formatDate(new Date().toISOString())};
}
function renderReportOutput() {
  const host=document.getElementById("reportOutput");if(!host)return;
  const report=buildReportData();
  const head=report.headers.map(x=>'<th>'+escapeHtml(x)+'</th>').join("");
  const body=report.rows.length?report.rows.map(row=>'<tr>'+row.map(cell=>'<td>'+escapeHtml(cell)+'</td>').join("")+'</tr>').join(""):'<tr><td colspan="'+report.headers.length+'">Für diese Auswahl liegen keine Daten vor.</td></tr>';
  host.innerHTML='<section class="panel"><div class="panel-header"><h2>'+escapeHtml(report.title)+'</h2><span class="status gray">'+report.rows.length+' Datensätze</span></div><p class="stat-note">Zeitraum: '+escapeHtml(report.rangeLabel)+' · Erstellt am '+escapeHtml(report.generated)+'</p><div class="table-wrap"><table><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table></div></section>';
}
function wireReports() {
  const output=document.getElementById("reportOutput");if(!output)return;
  ["reportType","reportFrom","reportTo","reportMember"].forEach(id=>document.getElementById(id)?.addEventListener("change",renderReportOutput));
  document.getElementById("resetReportFilters")?.addEventListener("click",()=>{
    document.getElementById("reportType").value="overview";document.getElementById("reportFrom").value="";document.getElementById("reportTo").value="";document.getElementById("reportMember").value="";renderReportOutput();
  });
  document.getElementById("exportReportPdf")?.addEventListener("click",()=>{
    const report=buildReportData();
    const popup=window.open("","_blank");
    if(!popup){alert("Der PDF-Export wurde vom Browser blockiert. Bitte Pop-ups für den JF Manager erlauben.");return;}
    const header=report.headers.map(x=>'<th>'+escapeHtml(x)+'</th>').join("");
    const rows=report.rows.length?report.rows.map(row=>'<tr>'+row.map(cell=>'<td>'+escapeHtml(cell)+'</td>').join("")+'</tr>').join(""):'<tr><td colspan="'+report.headers.length+'">Keine Daten vorhanden.</td></tr>';
    popup.document.write('<!doctype html><html lang="de"><head><meta charset="utf-8"><title>'+escapeHtml(report.title)+'</title><style>body{font:14px Arial,sans-serif;color:#172033;padding:32px}h1{font-size:24px;margin:0 0 8px}p{color:#526078;margin:0 0 24px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px;border-bottom:1px solid #dce2ea}th{background:#f1f4f8;font-size:11px;text-transform:uppercase}@page{size:A4;margin:16mm}@media print{body{padding:0}}</style></head><body><h1>JF Manager · '+escapeHtml(report.title)+'</h1><p>Zeitraum: '+escapeHtml(report.rangeLabel)+'<br>Erstellt am: '+escapeHtml(report.generated)+'</p><table><thead><tr>'+header+'</tr></thead><tbody>'+rows+'</tbody></table><script>window.onload=()=>window.print();<\/script></body></html>');
    popup.document.close();
  });
  renderReportOutput();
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
  if (currentProfile?.role !== "admin") return heading("ADMINISTRATION","Accounts","Die Kontoverwaltung ist Administratoren vorbehalten.") + '<section class="panel"><div class="notice">Keine Berechtigung.</div></section>';
  const memberOptions = members.filter(m=>!m.auth_user_id).map(m=>'<option value="' + escapeHtml(m.id) + '">' + escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" ")) + '</option>').join("");
  const roleOptions = '<option value="" selected disabled>Rolle auswählen …</option>' + juvisAccountRoles.filter(([key])=>key!=="leader").map(([key,label])=>'<option value="' + key + '">' + label + '</option>').join("");
  const eligible = profiles.filter(p => managerRoles.includes(p.role) && p.is_active !== false);
  const pinOptions = eligible.map(p => '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.display_name || p.username || p.id) + ' · ' + escapeHtml(p.role) + '</option>').join("");
  return heading("ADMINISTRATION","Accounts & Zugänge","JUViS-Benutzerkonten erstellen, aktivieren, deaktivieren und löschen. Ein JF-Manager-Zugang wird nur mit ausdrücklicher Freigabe und persönlichem PIN eingerichtet.") +
    '<section class="panel"><div class="panel-header"><h2>Neues JF-Digital-Konto erstellen</h2><span class="status gray">JUViS-Konto</span></div>' +
    '<form id="accountCreateForm" class="event-form">' +
    '<label>Anzeigename<input name="display_name" required minlength="2" maxlength="100" placeholder="Vorname Nachname"></label>' +
    '<label>Benutzername<input name="username" required minlength="3" maxlength="30" pattern="[A-Za-z0-9._-]+" placeholder="benutzername"></label>' +
    '<label>E-Mail-Adresse<input name="email" type="email" required maxlength="254"></label>' +
    '<label>Startpasswort<input name="password" type="password" required minlength="10" maxlength="256" autocomplete="new-password"></label>' +
    '<label>JUViS-Rolle<select name="role" id="accountRole" required>' + roleOptions + '</select></label>' +
    '<label id="accountMemberField">Mitglied zuordnen<select name="member_id" id="accountMember"><option value="">Mitglied auswählen …</option>' + memberOptions + '</select></label>' +
    '<label id="accountChildrenField" class="event-form-wide" hidden>Zu betreuende Mitglieder (Mehrfachauswahl)<select name="child_member_ids" id="accountChildren" multiple size="5">' + memberOptions + '</select></label>' +
    '<div class="event-form-wide notice">JF Manager ist standardmäßig nicht freigeschaltet. Für einen zusätzlichen Zugang muss die Freigabe ausdrücklich aktiviert und ein persönlicher PIN vergeben werden.</div>' +
    '<label class="event-form-wide"><span><input type="checkbox" id="accountManagerEnabled"> Zusätzlich für den JF Manager freischalten</span></label>' +
    '<label id="accountManagerPinField" hidden>Persönlicher JF-Manager-PIN<input id="accountManagerPin" type="password" minlength="4" maxlength="12" autocomplete="new-password" placeholder="4–12 Buchstaben oder Zahlen"></label>' +
    '<div class="event-form-wide"><button class="primary-btn" type="submit" id="createAccountButton">Konto erstellen</button> <span id="accountCreateMessage" class="stat-note" role="status"></span></div></form></section>' +
    '<section class="panel"><div class="panel-header"><h2>Vorhandene Benutzerkonten</h2><button class="secondary-btn" id="refreshAccounts" type="button">Aktualisieren</button></div><div class="table-wrap"><table><thead><tr><th>BENUTZER</th><th>ROLLE</th><th>STATUS</th><th>JF MANAGER</th><th>AKTIONEN</th></tr></thead><tbody id="accountsTable"><tr><td colspan="5">Konten werden geladen …</td></tr></tbody></table></div><p id="accountsListMessage" class="stat-note" role="status"></p></section>' +
    '<section class="panel"><div class="panel-header"><h2>JF-Manager-PIN verwalten</h2><span class="status gray">Explizite Freigabe</span></div>' +
    '<form id="pinAssignmentForm" class="toolbar" style="align-items:end;flex-wrap:wrap">' +
    '<label style="display:grid;gap:6px;min-width:220px;flex:1">Aktives Benutzerkonto<select id="pinUser" class="filter-select" required>' + pinOptions + '</select></label>' +
    '<label style="display:grid;gap:6px;min-width:180px;flex:1">Persönlicher PIN<input id="pinValue" class="search-input" type="password" minlength="4" maxlength="12" autocomplete="new-password" required placeholder="4–12 Zeichen"></label>' +
    '<button class="primary-btn" id="savePinButton" type="submit">PIN vergeben / ändern</button></form>' +
    '<p id="pinAdminMessage" class="stat-note" role="status">Ein PIN schaltet den JF Manager für genau dieses Konto frei. Ohne PIN ist keine Anmeldung möglich.</p>' +
    '<div class="table-wrap"><table><thead><tr><th>BENUTZER</th><th>ROLLE</th><th>JF-MANAGER-ZUGANG</th><th>AKTION</th></tr></thead><tbody id="pinAssignmentsTable"><tr><td colspan="4">Zugangsdaten werden geladen …</td></tr></tbody></table></div></section>';
}
async function refreshAccountList() {
  const table = document.querySelector("#accountsTable");
  const status = document.querySelector("#accountsListMessage");
  if (!table || currentProfile?.role !== "admin") return;
  table.innerHTML = '<tr><td colspan="5">Konten werden geladen …</td></tr>';
  const {data,error} = await supabase.functions.invoke("jf-manager-account-admin",{body:{action:"list"}});
  if (error || !data?.accounts) {
    table.innerHTML = '<tr><td colspan="5">Konten konnten nicht geladen werden: ' + escapeHtml(data?.error || error?.message || "Unbekannter Fehler") + '</td></tr>';
    return;
  }
  accountRows = data.accounts;
  table.innerHTML = accountRows.map(a => {
    const roleOptions = juvisAccountRoles.map(([key,label])=>'<option value="' + key + '" ' + (a.role===key?'selected':'') + '>' + label + '</option>').join("");
    const active = a.is_active !== false;
    return '<tr><td><strong>' + escapeHtml(a.display_name || a.username || a.email) + '</strong><small>' + escapeHtml(a.email) + '</small></td>' +
      '<td><select class="filter-select" data-account-role="' + escapeHtml(a.id) + '" ' + (a.id===activeUserId?'disabled':'') + '>' + roleOptions + '</select></td>' +
      '<td>' + badge(active ? "Aktiv" : "Deaktiviert",active ? "green" : "gray") + '</td>' +
      '<td>' + badge(a.manager_enabled ? "Freigeschaltet · PIN" : "Nicht freigeschaltet",a.manager_enabled ? "green" : "gray") + '</td>' +
      '<td><div class="toolbar" style="gap:6px;flex-wrap:wrap"><button class="secondary-btn" type="button" data-save-account-role="' + escapeHtml(a.id) + '" ' + (a.id===activeUserId?'disabled':'') + '>Rolle speichern</button>' +
      '<button class="secondary-btn" type="button" data-toggle-account="' + escapeHtml(a.id) + '" data-active="' + String(active) + '">' + (active ? "Deaktivieren" : "Aktivieren") + '</button>' +
      (a.manager_enabled ? '<button class="secondary-btn" type="button" data-remove-manager="' + escapeHtml(a.id) + '">JF-Zugang entfernen</button>' : '') +
      '<button class="secondary-btn" type="button" data-delete-account="' + escapeHtml(a.id) + '" ' + (a.id===activeUserId?'disabled':'') + '>Löschen</button></div></td></tr>';
  }).join("") || '<tr><td colspan="5">Keine Benutzerkonten gefunden.</td></tr>';
  if(status) status.textContent = accountRows.length + " Konto/Konten geladen.";
  table.querySelectorAll("[data-save-account-role]").forEach(button=>button.addEventListener("click",async()=>{
    const id=button.dataset.saveAccountRole, role=document.querySelector('[data-account-role="' + id + '"]').value;
    button.disabled=true;
    const {data,error}=await supabase.functions.invoke("jf-manager-account-admin",{body:{action:"set_role",user_id:id,role}});
    if(error || !data?.success) alert(data?.error || error?.message || "Rolle konnte nicht gespeichert werden.");
    else await refreshAccountList();
    button.disabled=false;
  }));
  table.querySelectorAll("[data-toggle-account]").forEach(button=>button.addEventListener("click",async()=>{
    const id=button.dataset.toggleAccount, active=button.dataset.active!=="true";
    const verb=active?"aktivieren":"deaktivieren";
    if(!(await jfConfirm("Benutzerkonto wirklich " + verb + "?", {title:"Benutzerkonto ändern"})))return;
    button.disabled=true;
    const {data,error}=await supabase.functions.invoke("jf-manager-account-admin",{body:{action:"set_active",user_id:id,active}});
    if(error || !data?.success) alert(data?.error || error?.message || "Status konnte nicht geändert werden.");
    else { await loadData(); await refreshAccountList(); }
    button.disabled=false;
  }));
  table.querySelectorAll("[data-remove-manager]").forEach(button=>button.addEventListener("click",async()=>{
    if(!(await jfConfirm("JF-Manager-Zugang einschließlich PIN wirklich entfernen?", {title:"Zugang entfernen", confirmLabel:"Zugang entfernen"})))return;
    button.disabled=true;
    const {data,error}=await supabase.functions.invoke("jf-manager-pin-auth",{body:{action:"remove_pin",user_id:button.dataset.removeManager}});
    if(error || !data?.success) alert(data?.error || error?.message || "Zugang konnte nicht entfernt werden.");
    else { await refreshAccountList(); await refreshPinAssignments(); }
    button.disabled=false;
  }));
  table.querySelectorAll("[data-delete-account]").forEach(button=>button.addEventListener("click",async()=>{
    if(!(await jfConfirm("Benutzerkonto unwiderruflich löschen? Der Mitgliederdatensatz bleibt bestehen.", {title:"Benutzerkonto löschen", confirmLabel:"Unwiderruflich löschen"})))return;
    button.disabled=true;
    const {data,error}=await supabase.functions.invoke("jf-manager-account-admin",{body:{action:"delete",user_id:button.dataset.deleteAccount}});
    if(error || !data?.success) alert(data?.error || error?.message || "Konto konnte nicht gelöscht werden.");
    else { await loadData(); await refreshAccountList(); await refreshPinAssignments(); }
    button.disabled=false;
  }));
}
function wireAccountsManagement() {
  const form=document.querySelector("#accountCreateForm");
  const role=document.querySelector("#accountRole");
  const managerToggle=document.querySelector("#accountManagerEnabled");
  const managerPinField=document.querySelector("#accountManagerPinField");
  const memberField=document.querySelector("#accountMemberField");
  const childField=document.querySelector("#accountChildrenField");
  const updateFields=()=>{
    const value=role?.value;
    if(memberField) memberField.hidden=!(["admin","member","sonstige_funktion","jugendsprecher","stv_jugendsprecher"].includes(value));
    if(childField) childField.hidden=value!=="erziehungsberechtigte";
    const canManager=managerRoles.includes(value);
    if(managerToggle){managerToggle.disabled=!canManager;if(!canManager)managerToggle.checked=false;}
    if(managerPinField)managerPinField.hidden=!(canManager&&managerToggle?.checked);
  };
  role?.addEventListener("change",updateFields);
  managerToggle?.addEventListener("change",updateFields);
  updateFields();
  if(form)form.addEventListener("submit",async event=>{
    event.preventDefault();
    const f=new FormData(form),message=document.querySelector("#accountCreateMessage"),button=document.querySelector("#createAccountButton");
    const roleValue=String(f.get("role")||"");
    const needsMember=["admin","member","sonstige_funktion","jugendsprecher","stv_jugendsprecher"].includes(roleValue);
    const memberId=String(f.get("member_id")||"");
    const childIds=[...document.querySelector("#accountChildren").selectedOptions].map(o=>o.value);
    const managerEnabled=managerToggle?.checked===true;
    const managerPin=document.querySelector("#accountManagerPin")?.value||"";
    if(needsMember&&!memberId){message.textContent="Für diese Rolle muss ein Mitglied zugeordnet werden.";return;}
    if(roleValue==="erziehungsberechtigte"&&!childIds.length){message.textContent="Bitte mindestens ein Kind zuordnen.";return;}
    if(managerEnabled&&!/^[\p{L}\p{N}]{4,12}$/u.test(managerPin)){message.textContent="Für die JF-Manager-Freigabe ist ein PIN mit 4–12 Buchstaben oder Zahlen erforderlich.";return;}
    const payload={email:String(f.get("email")||"").trim(),username:String(f.get("username")||"").trim(),display_name:String(f.get("display_name")||"").trim(),password:String(f.get("password")||""),role:roleValue,member_id:memberId||null,child_member_ids:childIds};
    button.disabled=true;message.textContent="JUViS-Benutzerkonto wird erstellt …";
    try{
      const {data,error}=await supabase.functions.invoke("juvis-admin-create-user",{body:payload});
      if(error||!data?.success)throw new Error(data?.error||error?.message||"Konto konnte nicht erstellt werden.");
      if(managerEnabled){
        const {data:pinData,error:pinError}=await supabase.functions.invoke("jf-manager-pin-auth",{body:{action:"set_pin",user_id:data.user_id,pin:managerPin}});
        if(pinError||!pinData?.success)throw new Error("JUViS-Konto wurde erstellt, aber der JF-Manager-PIN konnte nicht eingerichtet werden: "+(pinData?.error||pinError?.message||"Unbekannter Fehler"));
      }
      form.reset();updateFields();message.textContent=managerEnabled?"Konto erstellt und JF Manager ausdrücklich freigeschaltet.":"JUViS-Konto erstellt. JF Manager bleibt gesperrt, bis Freigabe und PIN eingerichtet werden.";
      await loadData();await refreshAccountList();await refreshPinAssignments();
    }catch(error){message.textContent="Fehler: "+error.message;await refreshAccountList();}
    finally{button.disabled=false;}
  });
  document.querySelector("#refreshAccounts")?.addEventListener("click",refreshAccountList);
  refreshAccountList();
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
  const eligible = profiles.filter(p => managerRoles.includes(p.role) && p.is_active !== false);
  table.innerHTML = eligible.map(p => {
    const assigned = pinAssignments.some(a => a.user_id === p.id);
    return '<tr><td>' + escapeHtml(p.display_name || p.username || "—") + '</td><td>' + escapeHtml(p.role) + '</td><td>' + badge(assigned ? "Freigeschaltet" : "Kein Zugang", assigned ? "green" : "gray") + '</td><td>' +
      (assigned ? '<button class="subtle-link" type="button" data-remove-pin="' + escapeHtml(p.id) + '">Zugang entfernen</button>' : '<span class="stat-note">Nicht eingerichtet</span>') + '</td></tr>';
  }).join("") || '<tr><td colspan="4">Keine aktiven JF-Manager-Konten gefunden.</td></tr>';
  table.querySelectorAll("[data-remove-pin]").forEach(button => button.addEventListener("click", async () => {
    if (!(await jfConfirm("Den JF-Manager-Zugang für dieses Konto wirklich entfernen?", {title:"Zugang entfernen", confirmLabel:"Zugang entfernen"}))) return;
    button.disabled = true;
    const { error: removeError } = await supabase.functions.invoke("jf-manager-pin-auth", { body: { action: "remove_pin", user_id: button.dataset.removePin } });
    const message = document.querySelector("#pinAdminMessage");
    if (removeError) message.textContent = "Zugang konnte nicht entfernt werden: " + removeError.message;
    else { message.textContent = "Der Zugang wurde entfernt."; await refreshPinAssignments(); await refreshAccountList(); }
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
      message.textContent = "JF-Manager-Zugang wurde freigeschaltet. Der PIN wird nach dem Speichern nicht mehr angezeigt.";
      await refreshPinAssignments();await refreshAccountList();
    } catch (error) {
      message.textContent = "Speichern fehlgeschlagen: " + (error.message || "Unbekannter Fehler");
    } finally {
      button.disabled = false;
    }
  });
}
function rolesView() {
  if (currentProfile?.role !== "admin") return heading("ADMINISTRATION","Rechte & Rollen","Nur Administratoren dürfen Rollenrechte konfigurieren.") + '<section class="panel"><div class="notice">Keine Berechtigung.</div></section>';
  const labels = Object.fromEntries(juvisAccountRoles.map(([key,label])=>[key,label]));
  const rows = managerRoles.map(role => '<tr><th>' + escapeHtml(labels[role] || role) + '</th>' +
    managerPermissionDefs.map(([key,label]) => {
      const row = rolePermissions.find(p=>p.role===role && p.permission_key===key);
      const checked = role === "admin" || row?.enabled === true;
      return '<td><label class="role-permission-cell" title="' + escapeHtml(label) + '"><input type="checkbox" data-role-permission="' + escapeHtml(role + ":" + key) + '" ' + (checked ? "checked" : "") + (role === "admin" || key.startsWith("admin.") ? " disabled" : "") + ' aria-label="' + escapeHtml(labels[role] || role) + ' – ' + escapeHtml(label) + '"></label></td>';
    }).join("") + '</tr>').join("");
  return heading("ADMINISTRATION","Rechte & Rollen","Lege fest, welche Bereiche des JF Managers für die einzelnen JUViS-Rollen sichtbar und aufrufbar sind.") +
    '<section class="panel"><div class="panel-header"><h2>Modulberechtigungen</h2><span class="status gray">JUViS-Rolle · JF Manager</span></div><p class="stat-note">Die JUViS-Rolle bleibt unverändert. Diese Matrix steuert zusätzlich den Modulzugriff im JF Manager. Administratoren behalten immer Vollzugriff.</p><form id="rolePermissionsForm"><div class="table-wrap"><table class="permissions-table"><thead><tr><th>ROLLE</th>' +
    managerPermissionDefs.map(([,label])=>'<th>' + escapeHtml(label) + '</th>').join("") +
    '</tr></thead><tbody>' + rows + '</tbody></table></div><div class="toolbar" style="justify-content:flex-end;margin-top:14px"><span id="rolePermissionsMessage" class="stat-note" role="status"></span><button class="primary-btn" type="submit">Rechte speichern</button></div></form></section>';
}
function chatView() {
  return heading("KOMMUNIKATION", "Chat", "Einzel- und Gruppenunterhaltungen aus JF Digital. Nachrichten werden gemeinsam in JUViS gespeichert und in Echtzeit synchronisiert.") +
    '<div class="messenger-layout" id="messengerLayout">' +
      '<aside class="panel messenger-sidebar">' +
        '<div class="messenger-section-heading"><h2>Unterhaltungen</h2><button type="button" class="secondary-btn" id="refreshMessenger" aria-label="Chat aktualisieren">↻</button></div>' +
        '<label for="messengerDirectorySearch">Neuen Chat starten</label><input id="messengerDirectorySearch" type="search" placeholder="Mitglied oder Betreuer suchen …" autocomplete="off">' +
        '<div id="messengerDirectory" class="messenger-directory"></div>' +
        '<div class="messenger-divider"></div><h3>Gruppenchat erstellen</h3>' +
        '<form id="messengerGroupForm" class="messenger-group-form"><label for="messengerGroupTitle">Gruppenname</label><input id="messengerGroupTitle" maxlength="80" required placeholder="z. B. Betreuer-Team"><label>Mitglieder auswählen</label><div id="messengerGroupMembers" class="messenger-group-members"></div><button class="primary-btn" type="submit" id="messengerCreateGroupButton">Gruppe erstellen</button><p id="messengerGroupCreateStatus" class="stat-note" aria-live="polite"></p></form>' +
        '<div class="messenger-divider"></div><h3>Gruppen</h3><div id="messengerGroupList" class="messenger-conversation-list"><p class="stat-note">Gruppen werden geladen …</p></div>' +
        '<div class="messenger-divider"></div><h3>Einzelchats</h3><div id="messengerConversationList" class="messenger-conversation-list"><p class="stat-note">Unterhaltungen werden geladen …</p></div>' +
      '</aside>' +
      '<section class="panel messenger-chat-panel"><div id="messengerEmpty" class="messenger-empty"><div class="messenger-empty-icon">▣</div><h2>JF Manager Chat</h2><p>Wähle links eine Unterhaltung aus oder starte einen neuen Chat.</p></div>' +
        '<div id="messengerActiveChat" class="messenger-active-chat hidden"><header class="messenger-chat-header"><button type="button" class="secondary-btn messenger-back" id="messengerBack">‹</button><div class="messenger-chat-title"><h2 id="messengerChatName">Unterhaltung</h2><p id="messengerChatRole" class="stat-note"></p></div><button type="button" class="secondary-btn hidden" id="messengerManageGroupButton">Mitglieder</button><button type="button" class="secondary-btn" id="messengerRefreshChat" aria-label="Nachrichten aktualisieren">↻</button></header>' +
          '<div id="messengerGroupManage" class="messenger-group-manage hidden"><p class="stat-note">Der Gruppenersteller kann hier Mitglieder hinzufügen oder entfernen.</p><div id="messengerGroupManageMembers" class="messenger-group-members"></div><button class="secondary-btn" type="button" id="messengerSaveGroupMembers">Mitglieder speichern</button><p id="messengerGroupManageStatus" class="stat-note" aria-live="polite"></p></div>' +
          '<div id="messengerMessageList" class="messenger-message-list" aria-live="polite"></div><form id="messengerSendForm" class="messenger-send-form"><textarea id="messengerMessageInput" maxlength="4000" rows="2" placeholder="Nachricht schreiben …" required></textarea><button class="primary-btn" type="submit" id="messengerSendButton">Senden</button></form><p id="messengerStatus" class="messenger-status stat-note" aria-live="polite"></p>' +
        '</div></section></div>';
}
function supportView() {
  return heading("SUPPORT", "Support-Tickets", "Eingehende Anfragen prüfen, Details öffnen und anschließend im Support-Arbeitsbereich bearbeiten.") +
    '<section class="panel"><div class="toolbar"><select id="ticketStatusFilter" class="filter-select"><option value="">Alle Tickets</option><option value="eingegangen">Eingegangen</option><option value="offen">Offen</option><option value="in_bearbeitung">In Bearbeitung</option><option value="rueckfrage">Rückfrage</option><option value="geloest">Gelöst</option><option value="geschlossen">Geschlossen</option></select><button class="secondary-btn" id="refreshTickets">Aktualisieren</button><span id="ticketMessage" class="stat-note" role="status"></span></div>' +
    '<div class="table-wrap"><table><thead><tr><th>TICKET</th><th>BETREFF</th><th>KATEGORIE</th><th>ERSTELLT</th><th>STATUS</th><th>AKTION</th></tr></thead><tbody id="supportTicketsTable"><tr><td colspan="6">Tickets werden geladen …</td></tr></tbody></table></div></section>' +
    '<div class="ticket-modal-backdrop" id="ticketDetailModal" hidden><section class="ticket-modal" role="dialog" aria-modal="true" aria-labelledby="ticketDetailTitle"><div class="ticket-modal-header"><div><div class="eyebrow">SUPPORT · TICKETDETAILS</div><h2 id="ticketDetailTitle">Ticketdetails</h2></div><button class="secondary-btn" id="closeTicketDetails" type="button">Schließen</button></div><div id="ticketDetailContent" class="ticket-modal-content"><div class="empty-note">Ticketdetails werden geladen …</div></div><div class="ticket-modal-footer"><button class="secondary-btn" id="closeTicketDetailsBottom" type="button">Schließen</button><button class="primary-btn" id="openTicketWorkspace" type="button" disabled>Aufrufen und bearbeiten</button></div></section></div>';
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
    return '<tr><td>'+code+'</td><td><strong>'+escapeHtml(t.subject||"—")+'</strong><small class="ticket-subline">'+escapeHtml(t.submitter_name||t.member_name||"")+'</small></td><td>'+escapeHtml(t.category||"—")+'</td><td>'+formatDate(t.created_at)+'</td><td>'+badge(ticketStatusLabel(statusValue),statusValue==="geloest"||statusValue==="geschlossen"?"green":"amber")+'</td><td><button class="subtle-link" data-ticket-detail="'+id+'">Details</button></td></tr>';
  }).join("") : '<tr><td colspan="6">Keine Support-Tickets vorhanden.</td></tr>';
  if(message) message.textContent = supportTickets.length+" Ticket(s) geladen.";
  table.querySelectorAll("[data-ticket-detail]").forEach(b=>b.addEventListener("click",()=>showTicketDetail(b.dataset.ticketDetail)));
}
function ticketStatusLabel(status) {
  return ({eingegangen:"Eingegangen",offen:"Offen",in_bearbeitung:"In Bearbeitung",rueckfrage:"Rückfrage",geloest:"Gelöst",geschlossen:"Geschlossen"})[status] || String(status||"Unbekannt").replaceAll("_"," ");
}
function ticketMessageMarkup(messages) {
  if(!Array.isArray(messages)||!messages.length) return '<div class="ticket-empty-inline">Noch keine Nachrichten oder Antworten vorhanden.</div>';
  return messages.map(m=>'<article class="ticket-message '+(m.is_internal?'internal':'')+'"><div class="ticket-message-meta"><strong>'+(m.is_internal?'Interne Notiz':m.sender_type==='admin'?'Support':'Anfragende Person')+'</strong><time>'+formatDate(m.created_at,{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})+'</time></div><p>'+escapeHtml(m.message).replaceAll("\n","<br>")+'</p></article>').join("");
}
function ticketHistoryMarkup(history) {
  if(!Array.isArray(history)||!history.length) return '<div class="ticket-empty-inline">Noch keine Änderungen dokumentiert.</div>';
  return '<ul class="ticket-history">'+history.map(h=>'<li><strong>'+escapeHtml(h.action||"Änderung")+'</strong><span>'+escapeHtml(h.old_value||"—")+' → '+escapeHtml(h.new_value||"—")+'</span><time>'+formatDate(h.created_at,{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})+'</time></li>').join("")+'</ul>';
}
function ticketDetailMarkup(t) {
  const messages=Array.isArray(t.messages)?t.messages:[];
  return '<div class="ticket-detail-grid"><div class="ticket-detail-main"><section class="ticket-info-card"><div class="ticket-info-top"><span class="status gray">'+escapeHtml(t.category||"Allgemein")+'</span>'+badge(ticketStatusLabel(t.status),t.status==="geloest"||t.status==="geschlossen"?"green":"amber")+'</div><h3>'+escapeHtml(t.subject||"Ohne Betreff")+'</h3><p class="ticket-description">'+escapeHtml(t.description||"Keine Beschreibung hinterlegt.").replaceAll("\n","<br>")+'</p></section><section class="ticket-info-card"><h3>Kommunikation</h3><div class="ticket-message-list">'+ticketMessageMarkup(messages)+'</div></section></div><aside class="ticket-detail-side"><section class="ticket-info-card"><h3>Anfrage</h3><dl class="ticket-facts"><dt>Name</dt><dd>'+escapeHtml(t.submitter_name||t.member_name||"—")+'</dd><dt>E-Mail</dt><dd>'+escapeHtml(t.contact_email||"—")+'</dd><dt>Erstellt</dt><dd>'+formatDate(t.created_at,{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})+'</dd><dt>Zuletzt geändert</dt><dd>'+formatDate(t.updated_at,{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})+'</dd><dt>Zuständigkeit</dt><dd>'+escapeHtml(profiles.find(p=>p.id===t.assigned_to)?.display_name||"Nicht zugewiesen")+'</dd></dl></section><section class="ticket-info-card"><h3>Änderungsverlauf</h3>'+ticketHistoryMarkup(t.history)+'</section></aside></div>';
}
async function fetchSupportTicket(ticketId) {
  const {data,error}=await supabase.functions.invoke("support-admin",{body:{action:"detail",ticket_id:ticketId}});
  if(error||!data?.success) throw new Error(data?.error||error?.message||"Ticketdetails konnten nicht geladen werden.");
  const detail=Array.isArray(data.ticket)?data.ticket[0]:data.ticket;
  if(!detail) throw new Error("Keine Ticketdetails erhalten.");
  return detail;
}
async function showTicketDetail(ticketId) {
  const modal=document.getElementById("ticketDetailModal"),body=document.getElementById("ticketDetailContent");
  if(!modal||!body)return;
  modal.hidden=false;body.innerHTML='<div class="empty-note">Ticketdetails werden geladen …</div>';
  const openButton=document.getElementById("openTicketWorkspace");if(openButton)openButton.disabled=true;
  try {
    activeSupportTicket=await fetchSupportTicket(ticketId);
    body.innerHTML=ticketDetailMarkup(activeSupportTicket);
    if(openButton)openButton.disabled=false;
  } catch(error) {
    body.innerHTML='<div class="notice">'+escapeHtml(error.message)+'</div>';
  }
}
function supportHomeView() {
  if(!activeSupportTicket) return heading("SUPPORT", "Support aufrufen", "Wähle in „Support-Tickets“ ein Ticket über „Details“ und anschließend „Aufrufen und bearbeiten“.") +
    '<section class="panel"><div class="empty-note">Noch kein Ticket ausgewählt. Öffne zuerst die Ticketübersicht und wähle eine Anfrage aus.</div><div class="ticket-home-actions"><button class="secondary-btn" data-return-tickets>Zur Ticketübersicht</button></div></section>';
  const t=activeSupportTicket;
  const assignees=profiles.filter(p=>p.role==="admin").map(p=>'<option value="'+escapeHtml(p.id)+'" '+(p.id===t.assigned_to?'selected':'')+'>'+escapeHtml(p.display_name||p.username||"Administration")+'</option>').join("");
  return heading("SUPPORT · ARBEITSBEREICH", "Ticket bearbeiten", "Ticketinhalt, Kommunikation und Bearbeitungsstatus zentral verwalten.", '<button class="secondary-btn" id="backToTicketList">← Ticketübersicht</button>')+
    '<section class="panel ticket-workspace-panel"><div class="ticket-workspace-heading"><div><div class="eyebrow">TICKET '+escapeHtml((t.id||"").slice(0,8).toUpperCase())+'</div><h2>'+escapeHtml(t.subject||"Ohne Betreff")+'</h2><p>'+escapeHtml(t.submitter_name||t.member_name||"Unbekannte anfragende Person")+' · '+escapeHtml(t.category||"Allgemein")+'</p></div>'+badge(ticketStatusLabel(t.status),t.status==="geloest"||t.status==="geschlossen"?"green":"amber")+'</div><div class="ticket-workspace-content">'+ticketDetailMarkup(t)+'</div></section>'+
    '<section class="panel"><div class="panel-header"><h2>Bearbeitung</h2><span class="status gray">Änderungen werden protokolliert</span></div><form id="ticketEditForm" class="ticket-edit-form"><label>Status<select name="status" required><option value="eingegangen">Eingegangen</option><option value="offen">Offen</option><option value="in_bearbeitung">In Bearbeitung</option><option value="rueckfrage">Rückfrage</option><option value="geloest">Gelöst</option><option value="geschlossen">Geschlossen</option></select></label><label>Zuständigkeit<select name="assigned_to"><option value="">Nicht zugewiesen</option>'+assignees+'</select></label><div class="ticket-form-actions"><button class="primary-btn" type="submit" id="saveTicketChanges">Änderungen speichern</button><span id="ticketEditMessage" class="stat-note" role="status"></span></div></form></section>'+
    '<section class="panel"><div class="panel-header"><h2>Antwort oder interne Notiz</h2></div><form id="ticketReplyForm" class="ticket-reply-form"><label>Nachricht<textarea name="message" rows="5" maxlength="8000" required placeholder="Antwort an die anfragende Person oder interne Notiz …"></textarea></label><label class="ticket-checkbox"><input type="checkbox" name="internal"> Als interne Notiz speichern (wird nicht an die anfragende Person gesendet)</label><div class="ticket-form-actions"><button class="primary-btn" type="submit" id="sendTicketReply">Nachricht speichern</button><span id="ticketReplyMessage" class="stat-note" role="status"></span></div></form></section>';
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
const sectionMenuIcons = {
  members: '<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M4 9h16M4 13h16M4 17h16M8 5v14M12 5v14M16 5v14"/>',
  awards: '<path d="m12 3 2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L12 3Z"/><path d="m8 16-1 5 5-2 5 2-1-5"/>',
  masterServices: '<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  groups: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1H3Z"/><path d="M16 5.5a3 3 0 0 1 0 5.8M18 14a5 5 0 0 1 3 4.5V20h-3"/>',
  lockers: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M12 3v18M9 8h.01M15 8h.01M9 16h.01M15 16h.01"/>',
  planning: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 17h6"/>',
  serviceList: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
  serviceGroups: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20a5.5 5.5 0 0 1 11 0M14 16a4.5 4.5 0 0 1 7 3.5"/>',
  equipment: '<path d="M14 7 7 14l3 3 7-7"/><path d="m12 5 2-2 5 5-2 2M5 16l-2 5 5-2M14 14l6 6"/>',
  documents: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 12h6M9 16h6"/>',
  reports: '<path d="M4 20V4M4 20h17"/><path d="m7 15 4-4 3 2 6-7"/>',
  tickets: '<path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/><path d="m16 16 2 2 3-4"/>',
  supportHome: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.3 1.7c-1.1 1.1-1.8 1.4-1.8 3.3M12 17.5h.01"/>',
  roles: '<path d="M12 3 4 6v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
  maintenance: '<path d="M14 6a5 5 0 0 0-6 6l-5 5 4 4 5-5a5 5 0 0 0 6-6l-3 3-4-4 3-3Z"/>',
  accounts: '<circle cx="12" cy="8" r="3"/><path d="M5 21a7 7 0 0 1 14 0M19 5l2 2-2 2"/>',
  settings: '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m19.4 15 .1.1 1.4 1.1-1.5 2.6-1.7-.7a8 8 0 0 1-1.8 1l-.3 1.9h-3l-.3-1.9a8 8 0 0 1-1.8-1l-1.7.7-1.5-2.6 1.5-1.2a8 8 0 0 1 0-2l-1.5-1.2 1.5-2.6 1.7.7a8 8 0 0 1 1.8-1l.3-1.9h3l.3 1.9a8 8 0 0 1 1.8 1l1.7-.7 1.5 2.6-1.5 1.2a8 8 0 0 1 0 2Z"/>',
  modulesHome: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
  clothing: '<path d="M8 4 5 6 3 10l3 2 2-2v10h8V10l2 2 3-2-2-4-3-2-2 2h-4L8 4Z"/>',
  lockerInspection: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 3v18M15 8h.01M15 13l1.5 1.5L19 12"/>',
  chatHome: '<path d="M4 5h16v12H9l-5 4V5Z"/><path d="M8 9h8M8 13h5"/>',
  serviceBookEntries: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  serviceBookAttendance: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
  serviceBookAbsences: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  serviceBookMemberEntries: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1H3Z"/><path d="M17 8h4M17 12h4M17 16h4"/>'
};
function hasManagerPermission(role, key) {
  if (role === "admin") return true;
  if (String(key).startsWith("admin.")) return false;
  return rolePermissions.some(p=>p.role===role && p.permission_key===key && p.enabled===true);
}
function managerModulePermission(view) {
  return ({
    members:"members",awards:"members",masterServices:"planning",groups:"members",lockers:"equipment",
    planning:"planning",serviceList:"planning",serviceYears:"planning",serviceGroups:"planning",
    serviceBookEntries:"serviceBook",serviceBookAttendance:"serviceBook",serviceBookAbsences:"serviceBook",serviceBookMemberEntries:"serviceBook",
    equipment:"equipment",documents:"equipment",reports:"reports",tickets:"support",supportHome:"support",
    roles:"admin.roles",maintenance:"admin.maintenance",accounts:"admin.accounts",settings:"dashboard",
    modulesHome:"dashboard",clothing:"dashboard",clothingReports:"dashboard",lockerInspection:"dashboard",chatHome:"chat"
  })[view] || "dashboard";
}
function canOpenManagerSection(section) {
  if(currentProfile?.role==="admin") return true;
  if(section==="admin") return ["admin.roles","admin.maintenance","admin.accounts"].some(key=>hasManagerPermission(currentProfile?.role,key));
  const key=({dashboard:"dashboard",members:"members",planning:"planning",dienstverwaltung:"planning",attendance:"attendance",serviceBook:"serviceBook",organisation:"equipment",equipment:"equipment",support:"support",chat:"chat",settings:"dashboard",modules:"dashboard"})[section] || "dashboard";
  return hasManagerPermission(currentProfile?.role,key);
}
function wireRolePermissions() {
  const form=document.querySelector("#rolePermissionsForm");
  if(!form || currentProfile?.role!=="admin")return;
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const message=document.querySelector("#rolePermissionsMessage"),button=form.querySelector('button[type="submit"]');
    const rows=[];
    form.querySelectorAll("[data-role-permission]").forEach(input=>{
      const [role,key]=input.dataset.rolePermission.split(":");
      if(role!=="admin")rows.push({role,permission_key:key,enabled:input.checked,updated_by:activeUserId,updated_at:new Date().toISOString()});
    });
    button.disabled=true;message.textContent="Berechtigungen werden gespeichert …";
    const {error}=await supabase.from("jf_manager_role_permissions").upsert(rows,{onConflict:"role,permission_key"});
    if(error)message.textContent="Speichern fehlgeschlagen: "+error.message;
    else{rolePermissions=rows;message.textContent="Modulberechtigungen wurden gespeichert.";renderSectionNav(currentSection,null);}
    button.disabled=false;
  });
}
function renderSectionNav(section, selected) {
  const host = document.querySelector("#sectionNav");
  const items = (sectionMenus[section] || []).filter(([key]) => hasManagerPermission(currentProfile?.role, managerModulePermission(key)));
  host.innerHTML = items.length ? items.map(([key, label]) => {
    const icon = sectionMenuIcons[key] || '<circle cx="12" cy="12" r="8"/>';
    return '<button class="subnav-item ' + (key === selected ? "active" : "") + '" data-module="' + key + '" aria-current="' + (key === selected ? "page" : "false") + '">' +
      '<svg class="subnav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + icon + '</svg><span>' + label + '</span></button>';
  }).join("") :
    '<span class="subnav-empty">' + (section === "dashboard" ? "Dashboard" : "Keine Unterbereiche in diesem Abschnitt") + '</span>';
  host.querySelectorAll("[data-module]").forEach(button => button.addEventListener("click", () => renderModule(button.dataset.module)));
}
function renderModule(view) {
  currentModule = view;
  if (!hasManagerPermission(currentProfile?.role, managerModulePermission(view))) {
    content.innerHTML = heading("ZUGRIFF GESPERRT",moduleNames[view] || view,"Für diesen Bereich ist deine Rolle nicht freigeschaltet.") + '<section class="panel"><div class="notice">Bitte wende dich an die Administration, wenn du Zugriff benötigst.</div></section>';
    return;
  }
  renderSectionNav(currentSection, view);
  breadcrumb.textContent = (titles[currentSection] || "") + (moduleNames[view] ? " › " + moduleNames[view] : "");
  const views = { lockerInspection: () => window.JF_LOCKER_INSPECTION.view(), clothing: clothingView, clothingReports: clothingReportsView, awards: awardsView, masterServices: masterServicesView, groups: groupsView, serviceGroups: groupsView, lockers: lockersView, serviceList: serviceListView, serviceYears: serviceYearsView, serviceBookEntries: serviceBookEntriesView, serviceBookAttendance: serviceBookAttendanceView, serviceBookAbsences: serviceBookAbsencesView, serviceBookMemberEntries: serviceBookMemberEntriesView, equipment: equipmentView, documents: documentsView, reports: reportsView, tickets: supportView, supportHome: supportHomeView, roles: rolesView, maintenance: maintenanceView, accounts: accountsView, chatHome: chatView };
  content.innerHTML = view === "members" ? membersView() : view === "planning" ? planningView() : views[view] ? views[view]() : moduleView(view);
  wireView();
  if (view === "lockerInspection") window.JF_LOCKER_INSPECTION.init({ supabase, user: currentUser, role: currentProfile?.role });
  if (view === "clothingReports") wireClothingReports();
  if (view === "reports") wireReports();
  if (view === "accounts") { wirePinManagement(); wireAccountsManagement(); }
  if (view === "roles") wireRolePermissions();
  wireCrudForms();
  if (view === "tickets") loadSupportTickets();
  if (view === "maintenance") wireMaintenancePeriods();
  if (view === "chatHome") { window.JUVIS_MESSENGER_UI?.init({ getSupabase: () => supabase, getUser: () => ({ id: activeUserId }), getRole: () => currentProfile?.role }); window.JUVIS_MESSENGER_UI?.load(); }
  if (["serviceBookEntries","serviceBookAttendance","serviceBookAbsences","serviceBookMemberEntries"].includes(view)) wireServiceBook(view);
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
  currentModule = null;
  breadcrumb.textContent = titles[view] || view;
  navButtons.forEach(button => button.classList.toggle("active", button.dataset.view === view));
  const selected = view === "serviceBook" ? "serviceBookEntries" : view === "members" ? "members" : view === "planning" || view === "dienstverwaltung" ? "planning" :
    view === "equipment" || view === "documents" || view === "reports" ? view : view === "settings" ? "settings" :
    view === "chat" ? "chatHome" : view === "support" ? "tickets" :
    view === "admin" ? "roles" : view === "modules" ? "modulesHome" : null;
  navButtons.forEach(button => { button.hidden = !canOpenManagerSection(button.dataset.view); });
  renderSectionNav(view, selected);
  if (!canOpenManagerSection(view)) { content.innerHTML = heading("ZUGRIFF GESPERRT",titles[view] || view,"Deine Rolle ist für diesen Bereich nicht freigeschaltet."); return; }
  if (view === "serviceBook") { renderModule("serviceBookEntries"); return; }
  content.innerHTML = view === "dashboard" ? dashboard() : view === "members" ? membersView() :
    view === "planning" || view === "dienstverwaltung" ? planningView() : view === "attendance" ? attendanceView() :
    view === "organisation" ? organisationView() : view === "admin" ? rolesView() :
    view === "support" ? supportView() : view === "settings" ? moduleView("settings") :
    view === "modules" ? moduleView("modulesHome") : view === "chat" ? chatView() : simpleView(view);
  wireView();
  wireCrudForms();
  wireCalendar();
  if (view === "roles" || view === "admin") wireRolePermissions();
  if (view === "support") loadSupportTickets();
  if (view === "chat") { window.JUVIS_MESSENGER_UI?.init({ getSupabase: () => supabase, getUser: () => ({ id: activeUserId }), getRole: () => currentProfile?.role }); window.JUVIS_MESSENGER_UI?.load(); }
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
    const editId=form.dataset.editId;
    const payload={title:String(f.get("title")).trim(),starts_at,ends_at,location:String(f.get("location")||"").trim()||null,description:String(f.get("description")||"").trim()||null};
    if(!editId)payload.created_by=activeUserId;
    const {error}=editId?await supabase.from("events").update(payload).eq("id",editId):await supabase.from("events").insert(payload);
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

function setFormValues(form, record) {
  for (const field of form.elements) {
    if (!field.name || !(field.name in record)) continue;
    if (field.multiple) {
      const values = record[field.name] || [];
      [...field.options].forEach(option => option.selected = values.includes(option.value));
    } else if (field.type === "checkbox") field.checked = !!record[field.name];
    else field.value = record[field.name] ?? "";
  }
}
function dateInputValue(value) { return value ? String(value).slice(0,10) : ""; }
function localDateInputValue(date) { return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0"); }
function wireCrudForms() {
  const canManageClothing=["admin","leader","jf_wart","jf_stellvertreter","betreuer","jugendsprecher"].includes(currentProfile?.role);
  const bindToggle = (buttonId, panelId, formId, titleId, title, record, values) => {
    const button=document.getElementById(buttonId), panel=document.getElementById(panelId), form=document.getElementById(formId);
    if(button&&panel&&form) button.addEventListener("click",()=>{form.reset();form.elements.id.value="";document.getElementById(titleId).textContent=title;panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"start"});});
    return {panel,form,titleId};
  };
  const memberEditor=bindToggle("addMember","memberEditor","memberForm","memberEditorTitle","Mitglied anlegen");
  const awardEditor=bindToggle("addAward","awardEditor","awardForm","awardEditorTitle","Auszeichnung vergeben");
  const groupEditor=bindToggle("addGroup","groupEditor","groupForm","groupEditorTitle","Dienstgruppe erstellen");
  const lockerEditor=bindToggle("addLocker","lockerEditor","lockerForm","lockerEditorTitle","Spind anlegen");
  const clothingEditor=bindToggle("addClothing","clothingEditor","clothingForm","clothingEditorTitle","Bekleidung hinzufügen");
  const serviceYearEditor=bindToggle("addServiceYear","serviceYearEditor","serviceYearForm","serviceYearEditorTitle","Dienstjahr anlegen");
  for (const [id,panel] of [["cancelMemberEdit","memberEditor"],["cancelAwardEdit","awardEditor"],["cancelGroupEdit","groupEditor"],["cancelLockerEdit","lockerEditor"],["cancelServiceYearEdit","serviceYearEditor"],["cancelClothingEdit","clothingEditor"]]) {
    const b=document.getElementById(id),p=document.getElementById(panel);if(b&&p)b.addEventListener("click",()=>p.hidden=true);
  }
  content.querySelectorAll("[data-edit-member]").forEach(b=>b.addEventListener("click",()=>{
    const r=members.find(x=>x.id===b.dataset.editMember);if(!r||!memberEditor.form)return;
    memberEditor.form.reset();setFormValues(memberEditor.form,{...r,birth_date:dateInputValue(r.birth_date),join_date:dateInputValue(r.join_date),leave_date:dateInputValue(r.leave_date)});
    document.getElementById("memberEditorTitle").textContent="Mitglied bearbeiten";memberEditor.panel.hidden=false;memberEditor.panel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  content.querySelectorAll("[data-edit-award]").forEach(b=>b.addEventListener("click",()=>{
    const r=awards.find(x=>x.id===b.dataset.editAward);if(!r||!awardEditor.form)return;
    setFormValues(awardEditor.form,{...r,awarded_on:dateInputValue(r.awarded_on)});document.getElementById("awardEditorTitle").textContent="Auszeichnung bearbeiten";awardEditor.panel.hidden=false;awardEditor.panel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  content.querySelectorAll("[data-edit-group]").forEach(b=>b.addEventListener("click",()=>{
    const r=serviceGroups.find(x=>x.id===b.dataset.editGroup);if(!r||!groupEditor.form)return;
    const ids=serviceGroupMembers.filter(x=>x.group_id===r.id).map(x=>x.member_id);
    setFormValues(groupEditor.form,{...r,is_active:String(r.is_active),member_ids:ids});document.getElementById("groupEditorTitle").textContent="Dienstgruppe bearbeiten";groupEditor.panel.hidden=false;groupEditor.panel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  content.querySelectorAll("[data-edit-locker]").forEach(b=>b.addEventListener("click",()=>{
    const r=lockers.find(x=>x.id===b.dataset.editLocker);if(!r||!lockerEditor.form)return;
    setFormValues(lockerEditor.form,{...r,is_active:String(r.is_active)});document.getElementById("lockerEditorTitle").textContent="Spind bearbeiten";lockerEditor.panel.hidden=false;lockerEditor.panel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  content.querySelectorAll("[data-edit-clothing]").forEach(b=>b.addEventListener("click",()=>{
    const r=clothingItems.find(x=>x.id===b.dataset.editClothing);if(!r||!clothingEditor.form)return;
    setFormValues(clothingEditor.form,{...r,member_id:r.member_id||""});document.getElementById("clothingEditorTitle").textContent="Bekleidung bearbeiten";clothingEditor.panel.hidden=false;clothingEditor.panel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  content.querySelectorAll("[data-show-clothing-code]").forEach(b=>b.addEventListener("click",()=>{
    const r=clothingItems.find(x=>x.id===b.dataset.showClothingCode);if(!r?.qr_code)return;
    const panel=document.getElementById("clothingCodePanel"),value=document.getElementById("clothingCodeValue"),svg=document.getElementById("clothingBarcode");
    value.textContent=(r.item||"Bekleidung")+" · "+(r.size||"ohne Größenangabe")+" · "+r.qr_code;panel.hidden=false;
    if(window.JsBarcode)window.JsBarcode(svg,String(r.qr_code),{format:"CODE128",displayValue:true,lineColor:"#111827",background:"#fff",width:2,height:86,margin:12});
    else value.textContent+=" · Barcode-Bibliothek nicht geladen.";
    panel.scrollIntoView({behavior:"smooth",block:"center"});
  }));
  const closeClothingCode=()=>{const panel=document.getElementById("clothingCodePanel");if(panel)panel.hidden=true;};document.getElementById("closeClothingCode")?.addEventListener("click",closeClothingCode);document.getElementById("closeClothingCodeBottom")?.addEventListener("click",closeClothingCode);document.getElementById("clothingCodePanel")?.addEventListener("click",e=>{if(e.target.id==="clothingCodePanel")closeClothingCode();});
  document.getElementById("printClothingBarcode")?.addEventListener("click",()=>window.print());
  const clothingSearch=document.getElementById("clothingSearch"),clothingStatusFilter=document.getElementById("clothingStatusFilter"),clothingSort=document.getElementById("clothingSort"),clothingSortDirection=document.getElementById("clothingSortDirection");
  const updateClothingList=()=>{
    const query=(clothingSearch?.value||"").trim().toLocaleLowerCase("de"),status=clothingStatusFilter?.value||"",sortBy=clothingSort?.value||"item",direction=clothingSortDirection?.value==="desc"?-1:1;
    const memberName=x=>[x.members?.first_name,x.members?.last_name].filter(Boolean).join(" ");
    const value=x=>({item:x.item||"",id:String(x.id||""),status:clothingStatusLabel(x.status),member:memberName(x),size:x.size||"",locker:x.locker_number||"",qr:x.qr_code||""})[sortBy];
    const filtered=clothingItems.filter(x=>{const searchable=[x.item,x.id,x.size,x.qr_code,x.status,clothingStatusLabel(x.status),x.locker_number,memberName(x)].join(" ").toLocaleLowerCase("de");return (!query||searchable.includes(query))&&(!status||x.status===status);}).sort((a,b)=>String(value(a)).localeCompare(String(value(b)),"de",{numeric:true,sensitivity:"base"})*direction);
    const body=document.getElementById("clothingTableBody");
    if(body)body.innerHTML=filtered.length?filtered.map(x=>{const member=memberName(x)||"—";return '<tr>'+(canManageClothing?'<td><input type="checkbox" class="clothing-select" value="'+escapeHtml(x.id)+'"></td>':'')+'<td>'+escapeHtml(String(x.id))+'</td><td>'+escapeHtml(x.item)+'</td><td>'+escapeHtml(x.size||"—")+'</td><td>'+escapeHtml(member)+'</td><td>'+escapeHtml(x.locker_number||"—")+'</td><td>'+badge(clothingStatusLabel(x.status),clothingStatusTone(x.status))+'</td><td>'+(x.qr_code?'<button class="secondary-btn" data-show-clothing-code="'+escapeHtml(x.id)+'">Code anzeigen</button>':"Kein Code")+'</td>'+(canManageClothing?'<td><button class="secondary-btn" data-edit-clothing="'+escapeHtml(x.id)+'">Bearbeiten</button></td>':'')+'</tr>';}).join(""):'<tr><td colspan="'+(canManageClothing?9:8)+'">Keine passenden Kleidungsstücke gefunden.</td></tr>';
    const count=document.getElementById("clothingResultCount");if(count)count.textContent=filtered.length+" von "+clothingItems.length+" Kleidungsstücken angezeigt";
    content.querySelectorAll(".clothing-select").forEach(cb=>cb.addEventListener("change",updateClothingSelection));
    updateClothingSelection();
    content.querySelectorAll("[data-edit-clothing]").forEach(b=>b.addEventListener("click",()=>{const r=clothingItems.find(x=>x.id===b.dataset.editClothing);if(!r||!clothingEditor.form)return;setFormValues(clothingEditor.form,{...r,member_id:r.member_id||""});document.getElementById("clothingEditorTitle").textContent="Bekleidung bearbeiten";clothingEditor.panel.hidden=false;clothingEditor.panel.scrollIntoView({behavior:"smooth",block:"start"});}));
    content.querySelectorAll("[data-show-clothing-code]").forEach(b=>b.addEventListener("click",()=>{const r=clothingItems.find(x=>x.id===b.dataset.showClothingCode);if(!r?.qr_code)return;const panel=document.getElementById("clothingCodePanel"),v=document.getElementById("clothingCodeValue"),svg=document.getElementById("clothingBarcode");v.textContent=(r.item||"Bekleidung")+" · "+(r.size||"ohne Größenangabe")+" · "+r.qr_code;panel.hidden=false;if(window.JsBarcode)window.JsBarcode(svg,String(r.qr_code),{format:"CODE128",displayValue:true,lineColor:"#111827",background:"#fff",width:2,height:86,margin:12});else v.textContent+=" · Barcode-Bibliothek nicht geladen.";panel.scrollIntoView({behavior:"smooth",block:"center"});}));
  };
  [clothingSearch,clothingStatusFilter,clothingSort,clothingSortDirection].forEach(el=>{if(el)el.addEventListener(el===clothingSearch?"input":"change",updateClothingList);});
  const updateClothingSelection=()=>{const checkboxes=[...content.querySelectorAll(".clothing-select")],n=checkboxes.filter(cb=>cb.checked).length,master=document.getElementById("clothingSelectAll"),sel=document.getElementById("clothingSelectionCount"),btn=document.getElementById("applyClothingStatus");if(master){master.checked=checkboxes.length>0&&n===checkboxes.length;master.indeterminate=n>0&&n<checkboxes.length;}if(sel)sel.textContent=n+" ausgewählt";if(btn)btn.disabled=!n||!document.getElementById("bulkClothingStatus")?.value;};
  updateClothingList();
  document.getElementById("clothingSelectAll")?.addEventListener("change",e=>{content.querySelectorAll(".clothing-select").forEach(cb=>{cb.checked=e.target.checked;});updateClothingSelection();});
  content.querySelectorAll(".clothing-select").forEach(cb=>cb.addEventListener("change",updateClothingSelection));
  updateClothingSelection();
  document.getElementById("bulkClothingStatus")?.addEventListener("change",updateClothingSelection);
  document.getElementById("applyClothingStatus")?.addEventListener("click",async()=>{
    const ids=Array.from(content.querySelectorAll(".clothing-select:checked")).map(cb=>cb.value),status=document.getElementById("bulkClothingStatus").value,msg=document.getElementById("bulkClothingMessage"),btn=document.getElementById("applyClothingStatus");
    if(!ids.length||!status)return;btn.disabled=true;msg.textContent="Status wird aktualisiert …";
    const {error}=await supabase.from("clothing").update({status}).in("id",ids);
    if(error){msg.textContent="Fehler: "+error.message;btn.disabled=false;return;}await loadData();renderModule("clothing");
  });
  const clothingForm=document.getElementById("clothingForm");
  if(clothingForm)clothingForm.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(clothingForm),id=f.get("id"),msg=document.getElementById("clothingFormMessage"),btn=document.getElementById("saveClothingButton");
    const memberId=f.get("member_id")||null;
    const member=members.find(m=>m.id===memberId);
    const payload={item:String(f.get("item")||"").trim(),size:String(f.get("size")||"").trim()||null,member_id:memberId,locker_number:String(f.get("locker_number")||"").trim()||member?.locker_number||null,status:String(f.get("status")||"available"),qr_code:String(f.get("qr_code")||"").trim()||null};
    btn.disabled=true;msg.textContent="Speichern …";
    const result=id?await supabase.from("clothing").update(payload).eq("id",id):await supabase.from("clothing").insert(payload);
    if(result.error){msg.textContent="Fehler: "+result.error.message;btn.disabled=false;return;}
    await loadData();renderModule("clothing");
  });
  const memberForm=document.getElementById("memberForm");
  if(memberForm)memberForm.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(memberForm),id=f.get("id"),msg=document.getElementById("memberFormMessage"),btn=document.getElementById("saveMemberButton");
    const payload={first_name:String(f.get("first_name")).trim(),last_name:String(f.get("last_name")).trim(),email:String(f.get("email")||"").trim()||null,phone:String(f.get("phone")||"").trim()||null,birth_date:f.get("birth_date")||null,join_date:f.get("join_date")||null,leave_date:f.get("leave_date")||null,known_position:String(f.get("known_position")||"").trim()||null,locker_number:String(f.get("locker_number")||"").trim()||null,notes:String(f.get("notes")||"").trim()||null};
    if(!id)payload.created_by=activeUserId;btn.disabled=true;msg.textContent="Speichern …";
    const result=id?await supabase.from("members").update(payload).eq("id",id):await supabase.from("members").insert(payload);
    if(result.error)msg.textContent="Fehler: "+result.error.message;else{await loadData();renderModule("members");}btn.disabled=false;
  });
  const awardForm=document.getElementById("awardForm");
  if(awardForm)awardForm.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(awardForm),id=f.get("id"),msg=document.getElementById("awardFormMessage"),payload={member_id:f.get("member_id"),title:String(f.get("title")).trim(),awarded_on:f.get("awarded_on")||null,notes:String(f.get("notes")||"").trim()||null};
    if(!id)payload.created_by=activeUserId;const result=id?await supabase.from("member_awards").update(payload).eq("id",id):await supabase.from("member_awards").insert(payload);
    if(result.error)msg.textContent="Fehler: "+result.error.message;else{await loadData();renderModule("awards");}
  });
  const groupForm=document.getElementById("groupForm");
  if(groupForm)groupForm.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(groupForm),id=f.get("id"),msg=document.getElementById("groupFormMessage"),memberIds=f.getAll("member_ids");
    const payload={name:String(f.get("name")).trim(),description:String(f.get("description")||"").trim()||null,is_active:f.get("is_active")==="true"};
    let result=id?await supabase.from("service_groups").update(payload).eq("id",id):await supabase.from("service_groups").insert(payload).select("id").single();
    if(result.error){msg.textContent="Fehler: "+result.error.message;return;}
    const groupId=id||result.data.id;
    const del=await supabase.from("service_group_members").delete().eq("group_id",groupId);
    if(del.error){msg.textContent="Gruppe gespeichert, Mitgliederzuordnung fehlgeschlagen: "+del.error.message;return;}
    if(memberIds.length){const ins=await supabase.from("service_group_members").insert(memberIds.map(member_id=>({group_id:groupId,member_id})));if(ins.error){msg.textContent="Gruppe gespeichert, Zuordnung fehlgeschlagen: "+ins.error.message;return;}}
    await loadData();renderModule("groups");
  });
  content.querySelectorAll("[data-edit-service-year]").forEach(b=>b.addEventListener("click",()=>{
    const r=serviceYears.find(x=>String(x.id)===b.dataset.editServiceYear);if(!r||!serviceYearEditor.form)return;
    setFormValues(serviceYearEditor.form,{...r,is_archived:String(r.is_archived)});
    document.getElementById("serviceYearEditorTitle").textContent="Dienstjahr bearbeiten";
    serviceYearEditor.panel.hidden=false;serviceYearEditor.panel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  const serviceYearForm=document.getElementById("serviceYearForm");
  if(serviceYearForm)serviceYearForm.addEventListener("submit",async e=>{
    e.preventDefault();
    const f=new FormData(serviceYearForm),id=f.get("id"),msg=document.getElementById("serviceYearFormMessage"),btn=document.getElementById("saveServiceYearButton");
    const year=Number(f.get("year"));
    if(!Number.isInteger(year)||year<2000||year>2100){msg.textContent="Bitte ein gültiges Jahr zwischen 2000 und 2100 eingeben.";return;}
    const payload={year,title:String(f.get("title")||"").trim()||null,is_archived:f.get("is_archived")==="true"};
    btn.disabled=true;msg.textContent="Speichern …";
    try{
      const result=id?await supabase.from("service_years").update(payload).eq("id",id):await supabase.from("service_years").insert(payload);
      if(result.error)throw result.error;
      await loadData();renderModule("serviceYears");
    }catch(error){msg.textContent="Speichern fehlgeschlagen: "+(error.message||"Unbekannter Fehler");btn.disabled=false;}
  });
  const lockerForm=document.getElementById("lockerForm");
  if(lockerForm)lockerForm.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(lockerForm),id=f.get("id"),msg=document.getElementById("lockerFormMessage"),payload={locker_number:String(f.get("locker_number")).trim(),is_active:f.get("is_active")==="true",notes:String(f.get("notes")||"").trim()||null};
    const result=id?await supabase.from("lockers").update(payload).eq("id",id):await supabase.from("lockers").insert(payload);
    if(result.error)msg.textContent="Fehler: "+result.error.message;else{await loadData();renderModule("lockers");}
  });
  content.querySelectorAll("[data-edit-event]").forEach(b=>b.addEventListener("click",()=>{
    const r=allEvents.find(x=>x.id===b.dataset.editEvent);if(!r)return;
    const date=new Date(r.starts_at),end=r.ends_at?new Date(r.ends_at):null;
    const dateValue=localDateInputValue(date),timeValue=date.toTimeString().slice(0,5),endValue=end?end.toTimeString().slice(0,5):"";
    const panel=document.getElementById("eventCreatePanel");
    if(!panel){
      renderModule("planning");
      setTimeout(()=>{
        const form=document.getElementById("eventCreateForm"),p=document.getElementById("eventCreatePanel");
        if(!form||!p)return;
        form.dataset.editId=r.id;form.elements.title.value=r.title||"";form.elements.date.value=dateValue;
        form.elements.start.value=timeValue;form.elements.end.value=endValue;form.elements.location.value=r.location||"";
        form.elements.description.value=r.description||"";document.querySelector("#eventCreatePanel h2").textContent="Dienst bearbeiten";
        p.hidden=false;p.scrollIntoView({behavior:"smooth",block:"start"});
      },0);
      return;
    }
    const form=document.getElementById("eventCreateForm");form.dataset.editId=r.id;
    form.elements.title.value=r.title||"";form.elements.date.value=dateValue;form.elements.start.value=timeValue;form.elements.end.value=endValue;form.elements.location.value=r.location||"";form.elements.description.value=r.description||"";
    document.querySelector("#eventCreatePanel h2").textContent="Dienst bearbeiten";panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
}

function wireServiceBook(view) {
  const openEditor=(panel,form,titleNode,title)=>{form.reset();form.elements.id.value="";if(titleNode)titleNode.textContent=title;panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"start"});};
  const attendanceSelect=document.getElementById("attendanceEventSelect");
  if(attendanceSelect)attendanceSelect.addEventListener("change",()=>{selectedAttendanceEventId=attendanceSelect.value;renderModule("serviceBookAttendance");});
  content.querySelectorAll("[data-set-attendance]").forEach(button=>button.addEventListener("click",()=>{
    const memberId=button.dataset.setAttendance;
    content.querySelectorAll('[data-set-attendance="'+memberId+'"]').forEach(option=>{
      const active=option===button;
      option.classList.toggle("is-selected",active);
      option.setAttribute("aria-pressed",String(active));
    });
  }));
  const attendanceForm=document.getElementById("serviceAttendanceForm");
  if(attendanceForm)attendanceForm.addEventListener("submit",async e=>{
    e.preventDefault();const msg=document.getElementById("serviceAttendanceMessage"),button=document.getElementById("completeAttendance");
    const eventId=selectedAttendanceEventId;if(!eventId)return;
    const activeMembers=members.filter(m=>!m.leave_date);
    const rows=activeMembers.map(member=>{
      const status=attendanceForm.querySelector('[data-set-attendance="'+member.id+'"].is-selected')?.dataset.status||"";
      const reason=attendanceForm.querySelector('[data-attendance-reason="'+member.id+'"]')?.value.trim()||null;
      const notes=attendanceForm.querySelector('[data-attendance-notes="'+member.id+'"]')?.value.trim()||null;
      return {member_id:member.id,status,reason,notes};
    });
    const missing=rows.filter(row=>!row.status);
    if(missing.length){msg.textContent="Bitte für alle aktiven Mitglieder einen Status auswählen ("+missing.length+" fehlen).";return;}
    const payload=rows.map(row=>({event_id:eventId,member_id:row.member_id,status:row.status,excuse_reason:row.reason,notes:row.notes,late_minutes:attendanceRows.find(existing=>existing.event_id===eventId && existing.member_id===row.member_id)?.late_minutes||0,recorded_by:activeUserId,excused_by:row.status==="excused"?activeUserId:null,excused_at:row.status==="excused"?new Date().toISOString():null}));
    button.disabled=true;msg.textContent="Anwesenheit wird gespeichert …";
    const {error}=await supabase.from("attendance").upsert(payload,{onConflict:"event_id,member_id"});
    if(error){msg.textContent="Speichern fehlgeschlagen: "+error.message;button.disabled=false;return;}
    await loadData();renderModule("serviceBookAttendance");
  });
  const entryForm=document.getElementById("serviceEntryForm"),entryPanel=document.getElementById("serviceEntryEditor");
  const addEntry=document.getElementById("addServiceEntry");
  if(addEntry&&entryForm&&entryPanel)addEntry.addEventListener("click",()=>openEditor(entryPanel,entryForm,document.getElementById("serviceEntryEditorTitle"),"Dienstbucheintrag erstellen"));
  const cancelEntry=document.getElementById("cancelServiceEntry");if(cancelEntry&&entryPanel)cancelEntry.addEventListener("click",()=>entryPanel.hidden=true);
  if(entryForm)entryForm.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(entryForm),id=f.get("id"),msg=document.getElementById("serviceEntryMessage"),button=document.getElementById("saveServiceEntry");
    const payload={event_id:f.get("event_id"),entry:String(f.get("entry")||"").trim(),updated_at:new Date().toISOString()};
    if(!id)payload.created_by=activeUserId;
    button.disabled=true;msg.textContent="Eintrag wird gespeichert …";
    const {error}=id?await supabase.from("service_book_entries").update(payload).eq("id",id):await supabase.from("service_book_entries").insert(payload);
    if(error){msg.textContent="Speichern fehlgeschlagen: "+error.message;button.disabled=false;return;}
    await loadData();renderModule("serviceBookEntries");
  });
  content.querySelectorAll("[data-edit-service-entry]").forEach(button=>button.addEventListener("click",()=>{
    const row=serviceBookEntries.find(item=>item.id===button.dataset.editServiceEntry);if(!row||!entryForm||!entryPanel)return;
    setFormValues(entryForm,{id:row.id,event_id:row.event_id,entry:row.entry});
    document.getElementById("serviceEntryEditorTitle").textContent="Dienstbucheintrag bearbeiten";entryPanel.hidden=false;entryPanel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  const excuseAllButton=document.getElementById("excuseAllAbsences");
  if(excuseAllButton)excuseAllButton.addEventListener("click",async()=>{
    const count=attendanceRows.filter(row=>row.status==="absent").length;
    if(!count){window.alert("Es gibt keine unentschuldigten Fehlzeiten.");return;}
    if(!(await jfConfirm("Sollen wirklich alle "+count+" unentschuldigten Fehlzeiten entschuldigt werden?", {title:"Alle Fehlzeiten entschuldigen", confirmLabel:"Alle entschuldigen"})))return;
    excuseAllButton.disabled=true;
    const {error}=await supabase.from("attendance").update({status:"excused",excused_by:activeUserId,excused_at:new Date().toISOString()}).eq("status","absent");
    if(error){window.alert("Fehlzeiten konnten nicht entschuldigt werden: "+error.message);excuseAllButton.disabled=false;return;}
    await loadData();renderModule("serviceBookAbsences");
  });
  content.querySelectorAll("[data-quick-absence]").forEach(button=>button.addEventListener("click",async()=>{
    const row=attendanceRows.find(item=>item.id===button.dataset.quickAbsence);if(!row)return;
    const status=button.dataset.status;
    button.disabled=true;
    const payload={status,excused_by:status==="excused"?activeUserId:null,excused_at:status==="excused"?new Date().toISOString():null};
    const {error}=await supabase.from("attendance").update(payload).eq("id",row.id);
    if(error){button.disabled=false;window.alert("Status konnte nicht geändert werden: "+error.message);return;}
    await loadData();renderModule("serviceBookAbsences");
  }));
  const absencePanel=document.getElementById("absenceEditor"),absenceForm=document.getElementById("absenceForm");
  const cancelAbsence=document.getElementById("cancelAbsenceEdit");if(cancelAbsence&&absencePanel)cancelAbsence.addEventListener("click",()=>absencePanel.hidden=true);
  content.querySelectorAll("[data-edit-absence]").forEach(button=>button.addEventListener("click",()=>{
    const row=attendanceRows.find(item=>item.id===button.dataset.editAbsence);if(!row||!absenceForm||!absencePanel)return;
    setFormValues(absenceForm,{id:row.id,status:row.status,excuse_reason:row.excuse_reason||"",notes:row.notes||""});
    absencePanel.hidden=false;absencePanel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  if(absenceForm)absenceForm.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(absenceForm),msg=document.getElementById("absenceMessage");
    const status=f.get("status"),payload={status,excuse_reason:String(f.get("excuse_reason")||"").trim()||null,notes:String(f.get("notes")||"").trim()||null,excused_by:status==="excused"?activeUserId:null,excused_at:status==="excused"?new Date().toISOString():null};
    const {error}=await supabase.from("attendance").update(payload).eq("id",f.get("id"));
    if(error){msg.textContent="Speichern fehlgeschlagen: "+error.message;return;}
    await loadData();renderModule("serviceBookAbsences");
  });
  const memberForm=document.getElementById("memberEntryForm"),memberPanel=document.getElementById("memberEntryEditor");
  const addMember=document.getElementById("addMemberEntry");
  if(addMember&&memberForm&&memberPanel)addMember.addEventListener("click",()=>openEditor(memberPanel,memberForm,document.getElementById("memberEntryEditorTitle"),"Mitgliedereintrag erstellen"));
  const cancelMember=document.getElementById("cancelMemberEntry");if(cancelMember&&memberPanel)cancelMember.addEventListener("click",()=>memberPanel.hidden=true);
  content.querySelectorAll("[data-edit-member-entry]").forEach(button=>button.addEventListener("click",()=>{
    const row=serviceBookMemberNotes.find(item=>item.id===button.dataset.editMemberEntry);if(!row||!memberForm||!memberPanel)return;
    setFormValues(memberForm,{id:row.id,member_id:row.member_id,event_id:row.event_id,note:row.note,sentiment:row.sentiment||""});
    document.getElementById("memberEntryEditorTitle").textContent="Mitgliedereintrag bearbeiten";memberPanel.hidden=false;memberPanel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  if(memberForm)memberForm.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(memberForm),id=f.get("id"),msg=document.getElementById("memberEntryMessage");
    const payload={member_id:f.get("member_id"),event_id:f.get("event_id"),note:String(f.get("note")||"").trim(),sentiment:f.get("sentiment")||null,updated_by:activeUserId,updated_at:new Date().toISOString()};
    if(!id)payload.created_by=activeUserId;
    const {error}=id?await supabase.from("service_book_member_notes").update(payload).eq("id",id):await supabase.from("service_book_member_notes").insert(payload);
    if(error){msg.textContent="Speichern fehlgeschlagen: "+error.message;return;}
    await loadData();renderModule("serviceBookMemberEntries");
  });
}
function wireView() {
  content.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => render(button.dataset.go)));
  content.querySelectorAll("[data-return-tickets]").forEach(button => button.addEventListener("click",()=>renderModule("tickets")));
  const backTickets=document.getElementById("backToTicketList");if(backTickets)backTickets.addEventListener("click",()=>renderModule("tickets"));
  const ticketFilter=document.getElementById("ticketStatusFilter");
  if(ticketFilter)ticketFilter.addEventListener("change",()=>loadSupportTickets(ticketFilter.value));
  const refreshTickets=document.getElementById("refreshTickets");
  if(refreshTickets)refreshTickets.addEventListener("click",()=>loadSupportTickets(ticketFilter?.value||""));
  for(const id of ["closeTicketDetails","closeTicketDetailsBottom"]){const b=document.getElementById(id);if(b)b.addEventListener("click",()=>{const m=document.getElementById("ticketDetailModal");if(m)m.hidden=true;});}
  const ticketModal=document.getElementById("ticketDetailModal");
  if(ticketModal)ticketModal.addEventListener("click",e=>{if(e.target===ticketModal)ticketModal.hidden=true;});
  const openTicket=document.getElementById("openTicketWorkspace");
  if(openTicket)openTicket.addEventListener("click",()=>{if(!activeSupportTicket?.id)return;const m=document.getElementById("ticketDetailModal");if(m)m.hidden=true;renderModule("supportHome");});
  const ticketEditForm=document.getElementById("ticketEditForm");
  if(ticketEditForm){
    ticketEditForm.elements.status.value=activeSupportTicket?.status||"eingegangen";
    ticketEditForm.elements.assigned_to.value=activeSupportTicket?.assigned_to||"";
    ticketEditForm.addEventListener("submit",async e=>{
      e.preventDefault();const f=new FormData(ticketEditForm),msg=document.getElementById("ticketEditMessage"),btn=document.getElementById("saveTicketChanges");
      btn.disabled=true;msg.textContent="Änderungen werden gespeichert …";
      const {data,error}=await supabase.functions.invoke("support-admin",{body:{action:"update",ticket_id:activeSupportTicket.id,status:f.get("status"),assigned_to:f.get("assigned_to")||null}});
      if(error||!data?.success){msg.textContent="Speichern fehlgeschlagen: "+(data?.error||error?.message||"Unbekannter Fehler");btn.disabled=false;return;}
      try{activeSupportTicket=await fetchSupportTicket(activeSupportTicket.id);renderModule("supportHome");}catch(err){msg.textContent="Gespeichert, aber Aktualisierung fehlgeschlagen: "+err.message;btn.disabled=false;}
    });
  }
  const ticketReplyForm=document.getElementById("ticketReplyForm");
  if(ticketReplyForm)ticketReplyForm.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(ticketReplyForm),msg=document.getElementById("ticketReplyMessage"),btn=document.getElementById("sendTicketReply");
    btn.disabled=true;msg.textContent="Nachricht wird gespeichert …";
    const {data,error}=await supabase.functions.invoke("support-admin",{body:{action:"reply",ticket_id:activeSupportTicket.id,message:String(f.get("message")||"").trim(),internal:f.get("internal")==="on"}});
    if(error||!data?.success){msg.textContent="Speichern fehlgeschlagen: "+(data?.error||error?.message||"Unbekannter Fehler");btn.disabled=false;return;}
    try{activeSupportTicket=await fetchSupportTicket(activeSupportTicket.id);renderModule("supportHome");}catch(err){msg.textContent="Gespeichert, aber Aktualisierung fehlgeschlagen: "+err.message;btn.disabled=false;}
  });
  content.querySelectorAll("[data-open-planning]").forEach(button => button.addEventListener("click", () => { renderModule("planning"); const panel=document.getElementById("eventCreatePanel"); if(panel) panel.hidden=false; }));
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
      document.querySelector("#memberTable").innerHTML = memberRows(filtered, ["admin","leader","jf_wart","jf_stellvertreter","betreuer"].includes(currentProfile?.role));
    };
    search.addEventListener("input", update);
    document.querySelector("#positionFilter").addEventListener("change", update);
    document.querySelector("#statusFilter").addEventListener("change", update);
  }
}
async function loadData() {
  const now = new Date().toISOString();
  const results = await Promise.all([
    supabase.from("members").select("id,first_name,last_name,email,birth_date,join_date,leave_date,known_position,locker_number,phone,notes,auth_user_id").order("last_name", { ascending: true }),
    supabase.from("events").select("id,title,starts_at,ends_at,location,description,cancelled_at").gte("starts_at", now).is("cancelled_at", null).order("starts_at", { ascending: true }).limit(8),
    supabase.from("attendance").select("id", { count: "exact", head: true }),
    supabase.from("events").select("id", { count: "exact", head: true }).gte("starts_at", now).is("cancelled_at", null),
    supabase.from("attendance").select("id,event_id,member_id,status,notes,late_minutes,excuse_reason,excused_by,excused_at,created_at,events(title,starts_at),members(first_name,last_name)").order("created_at", { ascending: false }).limit(1000),
    supabase.from("member_awards").select("id,member_id,title,awarded_on,notes,members(first_name,last_name)").order("awarded_on", { ascending: false }),
    supabase.from("service_groups").select("id,name,description,is_active").order("name"),
    supabase.from("service_group_members").select("id,group_id,member_id,members(first_name,last_name)"),
    supabase.from("lockers").select("id,locker_number,qr_code,notes,is_active").order("locker_number"),
    supabase.from("exercises").select("id,title,notes,planned_date").order("planned_date", { ascending: false }),
    supabase.from("events").select("id,title,starts_at,ends_at,location,description,cancelled_at").order("starts_at", { ascending: false }).limit(500),
    supabase.from("service_book_entries").select("id,event_id,entry,created_at,updated_at,events(title,starts_at)").order("created_at", { ascending: false }).limit(500),
    supabase.from("service_book_member_notes").select("id,event_id,member_id,note,sentiment,created_by,updated_by,created_at,updated_at,events(title,starts_at),members(first_name,last_name)").order("created_at", { ascending: false }).limit(500),
    supabase.from("clothing").select("id,item,size,locker_number,qr_code,status,member_id,members(first_name,last_name)").order("item"),
    supabase.from("clothing_movements").select("id,clothing_item,action,previous_locker_number,new_locker_number,performed_by_label,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("clothing_reports").select("id,member_id,clothing_id,reason,description,status,resolution_note,created_by,reviewed_by,reviewed_at,created_at,updated_at,members(first_name,last_name),clothing(item,size,qr_code)").order("created_at", { ascending: false }).limit(300),
    supabase.from("documents").select("id,title,url,description,audience,created_at").order("created_at", { ascending: false }),
    supabase.from("locker_inspections").select("id,status,inspected_at,completed_at,notes").order("inspected_at", { ascending: false }).limit(50),
    supabase.from("locker_findings").select("id,locker_number,finding_type,description,status,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("service_years").select("id,year,title,is_archived").order("year", { ascending: false }),
    supabase.from("app_settings").select("id,maintenance_mode,maintenance_message,updated_at,updated_by").limit(1),
    supabase.from("profiles").select("id,display_name,username,role,phone,is_active").order("display_name"),
    supabase.from("chat_conversations").select("id,user_one,user_two,created_at,chat_messages(body,created_at)").or("user_one.eq." + activeUserId + ",user_two.eq." + activeUserId).order("created_at", { ascending: false })
  ]);
  const [mr,er,ac,uc,ar,awr,sgr,sgmr,lr,xr,aer,sber,sbenr,cr,cmr,crr,dr,lir,lfr,syr,sr,pr,chr] = results;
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
  serviceBookMemberNotes = sbenr.error ? [] : (sbenr.data || []);
  clothingItems = cr.error ? [] : (cr.data || []);
  clothingMovements = cmr.error ? [] : (cmr.data || []);
  clothingReports = crr.error ? [] : (crr.data || []);
  documents = dr.error ? [] : (dr.data || []);
  lockerInspections = lir.error ? [] : (lir.data || []);
  lockerFindings = lfr.error ? [] : (lfr.data || []);
  serviceYears = syr.error ? [] : (syr.data || []);
  appSettings = sr.error ? null : (sr.data || [])[0] || null;
  profiles = pr.error ? [] : (pr.data || []);
  const permissionResult = await supabase.from("jf_manager_role_permissions").select("role,permission_key,enabled");
  rolePermissions = permissionResult.error ? [] : (permissionResult.data || []);
  conversations = chr.error ? [] : (chr.data || []);
}
async function refreshAllData() {
  const button = document.querySelector("#refreshDataButton");
  if (!activeUserId || !currentProfile) return;
  if (button?.disabled) return;
  if (button) {
    button.disabled = true;
    button.classList.add("is-refreshing");
    button.setAttribute("aria-label", "Daten werden aktualisiert");
    button.title = "Daten werden aktualisiert …";
  }
  try {
    await loadData();
    if (currentModule === "supportHome" && activeSupportTicket?.id) {
      activeSupportTicket = await fetchSupportTicket(activeSupportTicket.id);
    }
    if (currentModule) renderModule(currentModule);
    else render(currentSection);
    if (button) {
      button.title = "Alle Daten aktualisieren";
      button.setAttribute("aria-label", "Alle Daten aktualisieren");
    }
  } catch (error) {
    window.alert("Die Daten konnten nicht vollständig aktualisiert werden: " + (error.message || "Unbekannter Fehler"));
  } finally {
    if (button) {
      button.disabled = false;
      button.classList.remove("is-refreshing");
      button.title = "Alle Daten aktualisieren";
      button.setAttribute("aria-label", "Alle Daten aktualisieren");
    }
  }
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
    const { data: profile, error } = await supabase.from("profiles").select("display_name,role,username,is_active").eq("id", session.user.id).maybeSingle();
    if (error) throw error;
    if (!profile || profile.is_active === false) {
      await supabase.auth.signOut(); activeUserId = null; showAuth("Dieses JUViS-Benutzerkonto ist deaktiviert."); return;
    }
    if (!allowedRoles.includes(profile.role)) {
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
document.querySelector("#refreshDataButton")?.addEventListener("click", refreshAllData);

// Fensterfunktionen: Pause sperrt die Oberfläche, ohne die Supabase-Sitzung zu beenden.
const pauseOverlay = document.querySelector("#pauseOverlay");
const pauseUnlockForm = document.querySelector("#pauseUnlockForm");
const pauseUnlockPin = document.querySelector("#pauseUnlockPin");
const pauseUnlockMessage = document.querySelector("#pauseUnlockMessage");
document.querySelector("#pauseAppButton")?.addEventListener("click", () => {
  if (!activeUserId || !pauseOverlay) return;
  pauseUnlockPin.value = "";
  pauseUnlockMessage.textContent = "";
  pauseOverlay.hidden = false;
  pauseOverlay.style.display = "flex";
  requestAnimationFrame(() => pauseUnlockPin.focus());
});
pauseUnlockForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = document.querySelector("#pauseUnlockSubmit");
  submit.disabled = true;
  pauseUnlockMessage.textContent = "Zugangscode wird geprüft …";
  try {
    const { data, error } = await supabase.functions.invoke("jf-manager-pin-auth", {
      body: { action: "login", pin: pauseUnlockPin.value }
    });
    if (error || !data?.session?.access_token) {
      pauseUnlockMessage.textContent = data?.error || error?.message || "Der Zugangscode ist nicht korrekt.";
      return;
    }
    // JWT-Subjekt prüfen, damit nicht versehentlich ein anderes Konto entsperrt wird.
    const tokenPayload = JSON.parse(atob(data.session.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (tokenPayload.sub !== activeUserId) {
      pauseUnlockMessage.textContent = "Dieser Zugangscode gehört zu einem anderen Benutzerkonto.";
      return;
    }
    pauseOverlay.hidden = true;
    pauseOverlay.style.display = "none";
    pauseUnlockPin.value = "";
  } catch (error) {
    pauseUnlockMessage.textContent = "Freigabe fehlgeschlagen: " + (error.message || "Bitte erneut versuchen.");
  } finally {
    submit.disabled = false;
  }
});
document.querySelector("#reloadAppButton")?.addEventListener("click", () => window.location.reload());
document.querySelector("#closeAppButton")?.addEventListener("click", () => signOutButton?.click());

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
