import * as JF_CALENDAR from "./central-calendar.js";
import "./messenger-ui.js";
import "./locker-inspection.js";
import "./pager-manager.js";
import * as JF_COMMUNICATION from "./communication-manager.js";
window.JF_COMMUNICATION = JF_COMMUNICATION;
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
  accept.classList.toggle("jf-dialog-danger", options.danger === true);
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
  dashboard: "Start", betreuer: "Betreuer", members: "Stammdaten", memberManagement: "Mitgliederverwaltung", planning: "Dienstplanung", attendance: "Anwesenheit", serviceBook: "Dienstbuch",
  equipment: "Material & Ausrüstung", reports: "Auswertungen", settings: "Einstellungen",
  dienstverwaltung: "Dienstverwaltung", organisation: "Organisation", support: "Support",
  admin: "Admin", modules: "Module", chat: "Kommunikation", system: "System", releaseNotes: "Release Notes", eventManagement: "Veranstaltungsmanagement", finance: "Verwaltung und Finanzen"
};
const sectionMenus = {
  dashboard: [],
  betreuer: [["staffManagement", "Betreuerverwaltung"], ["betreuer", "Betreuerplanung"], ["staffTraining", "Ausbildungsplanung"]],
  memberManagement: [["memberManagement", "Übersicht"], ["memberIntake", "Aufnahme"], ["members", "Mitgliederliste"], ["guardians", "Erziehungsberechtigte"], ["awards", "Auszeichnungen"], ["groups", "Dienstgruppen"]],
  members: [["members", "Grunddaten"], ["locations", "Standorte"]],
  dienstverwaltung: [["planning", "Dienstplan"], ["serviceList", "Dienste"], ["serviceYears", "Dienstjahre"], ["serviceGroups", "Dienstgruppen"]],
  serviceBook: [["serviceBookEntries", "Einträge"], ["serviceBookAttendance", "Anwesenheit"], ["serviceBookAbsences", "Fehlzeiten"], ["serviceBookMemberEntries", "Mitglieder-Einträge"]],
  organisation: [["equipment", "Material & Ausrüstung"], ["documents", "Dokumente"], ["reports", "Auswertungen"]],
  support: [["tickets", "Support-Tickets"], ["supportHome", "Support aufrufen"]],
  admin: [["adminHome", "Übersicht"], ["roles", "Rechte & Rollen"], ["accounts", "Accounts"], ["maintenance", "Wartungsmodus"], ["jfInfo", "JF-Informationen"], ["requiredFields", "Pflichtfelder"], ["moduleSettings", "Module verwalten"]],
  settings: [["settings", "Einstellungen"]],
  eventManagement: [["eventManagement", "Zeltlager"], ["campParticipants", "Teilnehmeranmeldung"], ["campAccommodation", "Zimmer- & Zeltaufteilung"], ["campStaff", "Betreuerplanung"], ["campPacking", "Packlisten"], ["campMeals", "Essensplanung"], ["campConsents", "Einverständniserklärungen"], ["campContacts", "Notfallkontakte"], ["campCosts", "Kostenübersicht"]],
  finance: [["cashbooks","Kassen- und Budgetverwaltung"],["contributions","Beitrags- und Kostenverwaltung"],["financeDocuments","Dokumentenmanagement"]],
  modules: [["modulesHome", "Modulübersicht"], ["tasks","Aufgaben- und Maßnahmenverwaltung"], ["inventory", "Material- und Inventarverwaltung"], ["training", "Ausbildungsverwaltung"], ["maintenanceChecks", "Prüf- und Wartungsverwaltung"], ["achievements", "Abzeichen und Leistungsnachweise"], ["competition", "Wettbewerbsmanagement"], ["clothing", "Bekleidung"], ["clothingReports", "Bekleidungsanfragen"], ["lockerInspection", "Spindkontrolle"], ["pager", "Pager"], ["annualReport","Jugendfeuerwehr-Jahresbericht"],["documentGenerator","Urkunden- und Bescheinigungsgenerator"]],
  chat: [["polls", "Umfragen"], ["messages", "Mitteilung versenden"], ["chatHome", "Chat"]],
  system: [["systemOverview", "Systemübersicht"], ["systemOrganizations", "Jugendfeuerwehren"], ["systemRequests", "Anfragen"], ["systemReleases", "Release Notes verwalten"], ["systemStatus", "Systemstatus"]]
};
const moduleNames = {
  betreuer: "Betreuerplanung", staffManagement: "Betreuerverwaltung", staffTraining: "Ausbildungsplanung", memberManagement: "Mitgliederverwaltung", memberProfile: "Mitgliederakte", memberIntake: "Aufnahme", guardians: "Erziehungsberechtigte", members: "Grunddaten", locations: "Standorte", awards: "Auszeichnungen", masterServices: "Dienste", groups: "Dienstgruppen",
  lockers: "Spind", planning: "Dienstplan", serviceList: "Dienste", serviceYears: "Dienstjahre", serviceGroups: "Dienstgruppen",
  equipment: "Material & Ausrüstung", documents: "Dokumente", reports: "Auswertungen", tickets: "Support-Tickets",
  supportHome: "Support", roles: "Rechte & Rollen", maintenance: "Wartungsmodus",
  serviceBookEntries: "Einträge", serviceBookAttendance: "Anwesenheit", serviceBookAbsences: "Fehlzeiten", serviceBookMemberEntries: "Mitglieder-Einträge",
  accounts: "Accounts", adminHome: "Administration", jfInfo: "JF-Informationen", requiredFields: "Pflichtfelder", moduleSettings: "Module verwalten", settings: "Einstellungen", modulesHome: "Modulübersicht", tasks:"Aufgaben- und Maßnahmenverwaltung", inventory: "Material- und Inventarverwaltung", training: "Ausbildungsverwaltung", maintenanceChecks: "Prüf- und Wartungsverwaltung", achievements: "Abzeichen und Leistungsnachweise", competition: "Wettbewerbsmanagement", eventManagement: "Zeltlager", campParticipants: "Teilnehmeranmeldung", campAccommodation: "Zimmer- & Zeltaufteilung", campStaff: "Betreuerplanung", campPacking: "Packlisten", campMeals: "Essensplanung", campConsents: "Einverständniserklärungen", campContacts: "Notfallkontakte", campCosts: "Kostenübersicht", cashbooks:"Kassen- und Budgetverwaltung", contributions:"Beitrags- und Kostenverwaltung", financeDocuments:"Dokumentenmanagement", clothing: "Bekleidung", clothingReports: "Bekleidungsanfragen", lockerInspection: "Spindkontrolle", pager: "Pager", annualReport: "Jugendfeuerwehr-Jahresbericht", documentGenerator: "Urkunden- und Bescheinigungsgenerator", chatHome: "Chat", polls: "Umfragen", messages: "Mitteilung versenden", systemOrganizations: "Jugendfeuerwehren", systemRequests: "Anfragen", systemReleases: "Release Notes verwalten", systemStatus: "Systemstatus", releaseNotes: "Release Notes"
};

let currentSection = "dashboard";
let currentModule = null;
let currentUser = null;
let currentOrganizationId = null;
    window.JF_ORGANIZATION_ID = null;
let currentProfile = null;
let members = [];
let jfLocations = [];
let memberApplications = [];
let memberHistory = [];
let selectedMemberId = null;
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
let jfGuardians = [];
let jfGuardianMembers = [];
let guardianAccountLinks = [];
let exerciseParticipants = [];
let selectedAttendanceEventId = "";
let clothingItems = [];
let clothingMovements = [];
let clothingReports = [];
let documents = [];
let lockerInspections = [];
let lockerFindings = [];
let serviceYears = [];
let appSettings = null;
const configurableModules = [
  ["tasks","Aufgaben- und Maßnahmenverwaltung","Aufgaben, Zuständigkeiten, Prioritäten und Fristen verwalten."],
  ["inventory","Material- und Inventarverwaltung","Materialbestände und Inventargegenstände verwalten."],
  ["training","Ausbildungsverwaltung","Ausbildungsthemen und Teilnahmen dokumentieren."],
  ["maintenanceChecks","Prüf- und Wartungsverwaltung","Prüfungen, Wartungen und Mängel verwalten."],
  ["achievements","Abzeichen und Leistungsnachweise","Abzeichen und Leistungsnachweise dokumentieren."],
  ["competition","Wettbewerbsmanagement","Wettbewerbe, Mannschaften, Disziplinen und Ergebnisse verwalten."],
  ["clothing","Bekleidungsverwaltung","Bekleidung und Ausstattungszuordnungen verwalten."],
  ["clothingReports","Bekleidungsanfragen","Bekleidungsanfragen erfassen und bearbeiten."],
  ["lockerInspection","Spindkontrolle","Spindprüfungen und Feststellungen verwalten."],
  ["pager","Pager","Pager und Alarmierungsfunktionen verwalten."],
  ["annualReport","Jugendfeuerwehr-Jahresbericht","Jahresbericht mit Mitgliederentwicklung, Dienststunden, Veranstaltungen und Ausbildungsleistungen erstellen."]
];
function isModuleEnabled(key) { return appSettings?.module_visibility?.[key] !== false; }
let requiredMemberFields = ['first_name','last_name'];
let profiles = [];
let rolePermissions = [];
let accountRows = [];
let pinAssignments = [];
const managerRoles = ["admin","leader","jf_wart","jf_stellvertreter","betreuer","jugendsprecher","stv_jugendsprecher"];
const managerPermissionDefs = [
  ["dashboard","Startseite"],["members","Stammdaten"],["planning","Dienstplanung"],["attendance","Anwesenheit"],["serviceBook","Dienstbuch"],
  ["equipment","Material & Ausrüstung"],["reports","Auswertungen"],["support","Support"],["chat","Kommunikation"],
  ["awards","Auszeichnungen"],["groups","Dienstgruppen"],["lockers","Spindverwaltung"],
  ["admin.roles","Rechte & Rollen"],["admin.maintenance","Wartungsmodus"],["admin.accounts","Accounts"],
  ["modules","Module"],["cashbooks","Kassen- und Budgetverwaltung"],["contributions","Beitrags- und Kostenverwaltung"],["financeDocuments","Dokumentenmanagement"],["tasks","Aufgaben- und Maßnahmenverwaltung"],["inventory","Material- und Inventarverwaltung"],["training","Ausbildungsverwaltung"],["maintenanceChecks","Prüf- und Wartungsverwaltung"],["achievements","Abzeichen und Leistungsnachweise"],["eventManagement","Veranstaltungsmanagement"],["clothing","Bekleidung"],["lockerInspection","Spindkontrolle"],["pager","Pager"],["annualReport","Jugendfeuerwehr-Jahresbericht"]
];
const digitalPermissionDefs = [
  ["profile","Profil"],["members","Mitglieder"],["services","Dienste"],["attendance","Anwesenheit"],["lockers","Spinde"],
  ["messages","Mitteilungen"],["push","Push-Nachrichten"],["documents","Dokumente"],["events","Veranstaltungen"],
  ["polls","Umfragen"],["clothing","Bekleidung"],["equipment","Material & Ausrüstung"],["youth_rep","Jugendvertretung"],
  ["guardians","Erziehungsberechtigte"],["reports","Auswertungen"],["pager","Pager"],["children","Kinderverwaltung"],["users","Benutzerkonten"],["system","Systemverwaltung"]
];
const permissionActions = [["sehen","Sehen"],["lesen","Lesen"],["bearbeiten","Bearbeiten"],["verwalten","Verwalten"],["administrieren","Administrieren"]];
const juvisAccountRoles = [
  ["admin","Administrator"],["leader","Leitung (alt)"],["jf_wart","Jugendfeuerwehrwart"],["jf_stellvertreter","Stellvertreter Jugendfeuerwehrwart"],
  ["betreuer","Betreuer"],["jugendsprecher","Jugendsprecher"],["stv_jugendsprecher","Stellvertreter Jugendsprecher"],
  ["member","Mitglied"],["erziehungsberechtigte","Erziehungsberechtigte"],["sonstige_funktion","Sonstige Funktion"]
];
let conversations = [];
let calendarDate = new Date();
let calendarViewMode = "month";
let calendarTypeFilters = [];
let calendarDisplayEvents = [];
let calendarCompetitions = [];
let calendarTasks = [];
let calendarTrainingPlans = [];
let calendarLastRefreshAt = 0;
let calendarAutoRefreshStarted = false;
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
  applySavedAppearance();
}
function stat(label, value, note, symbol) {
  return '<article class="stat-card"><div class="stat-top"><span>' + label + '</span><span class="stat-symbol">' + symbol + '</span></div><div class="stat-value">' + value + '</div><div class="stat-note">' + note + '</div></article>';
}
function badge(label, tone = "gray") {
  return '<span class="status ' + tone + '">' + escapeHtml(label) + '</span>';
}
function memberRows(list, withActions = false) {
  const canDelete = hasManagerActionPermission(currentProfile?.role, "members", "verwalten", ["admin","jf_wart","jf_stellvertreter"]);
  if (!list.length) return '<tr><td colspan="' + (withActions ? 6 : 5) + '">Keine Mitglieder für diese Auswahl gefunden.</td></tr>';
  return list.map(m => {
    const name = [m.first_name, m.last_name].filter(Boolean).join(" ");
    const initials = [m.first_name, m.last_name].filter(Boolean).map(part => part[0]).join("").toUpperCase();
    const active = !m.leave_date;
    const actions = withActions ? '<td><button class="secondary-btn" data-edit-member="' + escapeHtml(m.id) + '">Bearbeiten</button>' + (canDelete ? ' <button class="secondary-btn danger-btn" data-delete-member="' + escapeHtml(m.id) + '">Löschen</button>' : '') + '</td>' : '';
    return '<tr><td><div class="person"><span class="person-avatar">' + escapeHtml(initials || "JF") + '</span><span><strong>' + escapeHtml(name) + '</strong><small>Mitglied</small></span></div></td><td>' + escapeHtml(m.known_position || "—") + '</td><td>' + calculateAge(m.birth_date) + '</td><td>' + badge(active ? "Aktiv" : "Ausgeschieden", active ? "green" : "gray") + '</td><td>' + formatDate(m.join_date, { year: "numeric" }) + '</td>' + actions + '</tr>';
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
  return heading("ÜBERSICHT", "Dashboard", "Aktuelle Daten aus der gemeinsamen JF Digital-Datenbank.") +
    '<div class="stats-grid">' +
    stat("Mitglieder gesamt", members.length, "Datensätze aus JF Digital", "♙") +
    stat("Aktive Mitglieder", active, "Ohne Austrittsdatum", "✓") +
    stat("Anstehende Dienste", upcomingCount, "Nicht abgesagte Termine", "▤") +
    stat("Anwesenheitseinträge", attendanceCount, "Gespeicherte Teilnahmen", "◷") +
    '</div><div class="dashboard-grid"><div><section class="panel"><div class="panel-header"><h2>Mitgliederübersicht</h2><button class="subtle-link" data-go="members">Alle Mitglieder →</button></div><div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>FUNKTION</th><th>ALTER</th><th>STATUS</th><th>SEIT</th></tr></thead><tbody>' +
    memberRows(members.slice(0, 5)) +
    '</tbody></table></div></section><section class="panel"><div class="panel-header"><h2>Direktzugriff</h2></div><div class="quick-grid"><button class="quick-action" data-go="attendance"><b>Anwesenheit ansehen</b><small>Gespeicherte Teilnahmen aufrufen</small></button><button class="quick-action" data-go="planning"><b>Dienstplanung öffnen</b><small>Bestehende Termine anzeigen</small></button><button class="quick-action" data-go="members"><b>Mitglieder verwalten</b><small>Gemeinsame Stammdaten aufrufen</small></button><button class="quick-action" data-go="reports"><b>Auswertungen ansehen</b><small>Auswertungsbereich öffnen</small></button></div></section></div>' +
    '<div><section class="panel"><div class="panel-header"><h2>Anstehende Termine</h2><button class="subtle-link" data-go="planning">Alle Termine →</button></div><div class="event-list">' + eventCards(events.slice(0, 5)) + '</div></section><section class="panel"><div class="panel-header"><h2>Datenverbindung</h2></div><div class="notice notice-success">Verbunden mit dem bestehenden JF Digital-Projekt. JF Manager liest dieselben Mitglieds- und Termindatensätze; es werden keine Kopien angelegt.</div></section></div></div>';
}

function memberIntakeView() {
  const canManage=["admin","leader","jf_wart","jf_stellvertreter","betreuer"].includes(currentProfile?.role);
  const link=new URL("./aufnahme.html",location.href);link.searchParams.set("org",currentOrganizationId||"");
  const pending=memberApplications.filter(x=>x.status==="anfrage").length;
  const reviewing=memberApplications.filter(x=>x.status==="pruefung").length;
  const accepted=memberApplications.filter(x=>x.status==="aufgenommen").length;
  const statusLabel={anfrage:"Anfrage",pruefung:"In Prüfung",aufgenommen:"Aufgenommen",abgelehnt:"Abgelehnt"};
  const rows=memberApplications.map(a=>'<tr><td><strong>'+escapeHtml(a.first_name+' '+a.last_name)+'</strong><small>'+escapeHtml(a.email||a.phone||"Keine Kontaktdaten")+'</small><small>'+escapeHtml([a.birth_date?("Geboren: "+formatDate(a.birth_date)):"", [a.street,a.postal_code,a.city].filter(Boolean).join(" ")].filter(Boolean).join(" · ")||"Keine weiteren Angaben")+'</small><small>'+escapeHtml(a.notes||"")+'</small></td><td>'+formatDate(a.submitted_at)+'</td><td>'+badge(statusLabel[a.status]||a.status,a.status==="aufgenommen"?"green":a.status==="pruefung"?"blue":"gray")+'</td><td>'+escapeHtml([a.guardian_name,a.guardian_phone,a.guardian_email].filter(Boolean).join(" · ")||"—")+'</td><td>'+ (a.member_id?'<button class="secondary-btn" data-open-member-profile="'+escapeHtml(a.member_id)+'">Mitgliederakte</button>':a.status==="abgelehnt"?"—":'<button class="secondary-btn" data-application-status="'+escapeHtml(a.id)+'" data-status="pruefung">Prüfen</button> <button class="primary-btn" data-accept-application="'+escapeHtml(a.id)+'">Aufnehmen</button>')+'</td></tr>').join("")||'<tr><td colspan="5">Noch keine digitalen Aufnahmeanfragen vorhanden.</td></tr>';
  return heading("MITGLIEDER & PERSONAL","Digitale Aufnahmen","Neue Aufnahmeanfragen verwalten und nach erfolgreicher Prüfung in den gemeinsamen Mitgliederbestand übernehmen.",canManage?'<button class="primary-btn" id="downloadIntakeGuide">QR-Code & Anleitung als PDF</button>':"")+
    '<div class="stats-grid">'+stat("Neue Anfragen",pending,"Noch nicht bearbeitet","✉")+stat("In Prüfung",reviewing,"Wird derzeit geprüft","◷")+stat("Aufgenommen",accepted,"In den Mitgliederbestand übernommen","✓")+stat("Gesamt",memberApplications.length,"Alle Aufnahmeanfragen","♙")+'</div>'+
    '<section class="panel"><div class="panel-header"><div><h2>Anmeldeformular teilen</h2><p class="stat-note">Der Link kann an Interessierte weitergegeben oder als QR-Code ausgedruckt werden.</p></div></div><div class="toolbar"><input class="search-input" id="publicIntakeLink" readonly value="'+escapeHtml(link.href)+'"><button class="secondary-btn" id="copyIntakeLink">Link kopieren</button></div><p class="stat-note">Der Link öffnet das öffentliche Anmeldeformular. Die eingereichten Angaben sind nur für berechtigte Verwaltungsrollen sichtbar.</p></section>'+
    '<section class="panel"><div class="panel-header"><div><h2>Aufnahmeanfragen</h2><p class="stat-note">Status ändern, Angaben prüfen und bestätigte Anträge in Mitgliederprofile übernehmen.</p></div><span class="status gray">'+memberApplications.length+' Anträge</span></div><div class="toolbar"><select id="intakeStatusFilter" class="filter-select"><option value="">Alle Status</option><option value="anfrage">Anfrage</option><option value="pruefung">In Prüfung</option><option value="aufgenommen">Aufgenommen</option><option value="abgelehnt">Abgelehnt</option></select></div><div class="table-wrap"><table><thead><tr><th>ANTRAG</th><th>EINGANG</th><th>STATUS</th><th>ERZIEHUNGSBERECHTIGTE</th><th>AKTION</th></tr></thead><tbody id="intakeApplicationsTable">'+rows+'</tbody></table></div></section>'+
    '<section class="panel"><div class="panel-header"><h2>Aufnahmeprozess</h2></div><div class="quick-grid"><div class="notice"><strong>1 · Anfrage</strong><br>Das Formular wird online ausgefüllt und übermittelt.</div><div class="notice"><strong>2 · Prüfung</strong><br>Die Leitung prüft Angaben und stimmt die Aufnahme ab.</div><div class="notice"><strong>3 · Aufnahme</strong><br>Ein Mitgliederprofil wird im bestehenden Bestand erstellt.</div></div></section>';
}
function openIntakeGuidePdf() {
  const link=new URL("./aufnahme.html",location.href);link.searchParams.set("org",currentOrganizationId||"");
  const qr="https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=12&data="+encodeURIComponent(link.href);
  const popup=window.open("","_blank","width=820,height=900");if(!popup){window.alert("Bitte Pop-ups für den JF Manager erlauben, um die PDF-Anleitung zu erstellen.");return;}
  popup.document.write('<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Anleitung digitale Mitgliederaufnahme</title><style>body{font:15px Arial;color:#14243b;padding:42px;max-width:760px;margin:auto}h1{color:#071a33}.qr{display:block;width:230px;height:230px;margin:22px auto}.url{overflow-wrap:anywhere;background:#eef2f7;padding:12px;border-radius:8px}li{margin:12px 0;line-height:1.5}.brand{font-weight:bold;letter-spacing:3px;color:#245b9d}@media print{body{padding:18mm}}</style></head><body><div class="brand">JF MANAGER</div><h1>Digitale Mitgliederaufnahme</h1><p>Mit diesem QR-Code können Interessierte das Anmeldeformular der Jugendfeuerwehr direkt auf dem Smartphone öffnen.</p><img class="qr" src="'+qr+'" alt="QR-Code zum Anmeldeformular"><h2>So funktioniert die Anmeldung</h2><ol><li>QR-Code mit der Smartphone-Kamera scannen oder den Link öffnen.</li><li>Angaben zum neuen Mitglied und – bei Minderjährigen – zu den Erziehungsberechtigten eintragen.</li><li>Aufnahmeanfrage absenden. Die Leitung erhält den Antrag im JF Manager.</li><li>Die Jugendfeuerwehr prüft die Angaben und meldet sich anschließend.</li></ol><h2>Direktlink</h2><p class="url">'+escapeHtml(link.href)+'</p><p>Nach Eingang wird die Anfrage im Bereich <strong>Mitgliederverwaltung → Aufnahme</strong> bearbeitet. Erst nach Bestätigung wird ein reguläres Mitgliederprofil angelegt.</p><script>window.onload=()=>setTimeout(()=>window.print(),500)<\/script></body></html>');
  popup.document.close();
}

function memberManagementView() {
  const canCreate=hasManagerActionPermission(currentProfile?.role,"members","verwalten",["admin","jf_wart","jf_stellvertreter"]);
  const active = members.filter(m => !m.leave_date).length;
  const former = members.length - active;
  const birthdayMonth = new Date().getMonth();
  const birthdays = members.filter(m => m.birth_date && !m.leave_date && new Date(m.birth_date + "T12:00:00").getMonth() === birthdayMonth).length;
  return heading("MITGLIEDER & PERSONAL", "Mitgliederverwaltung", "Zentrale Verwaltung aller Mitglieder mit persönlichen Akten, Verlauf und Verknüpfungen zu den Fachbereichen.", canCreate?'<button class="primary-btn" id="openMemberCreate">＋ Mitglied aufnehmen</button>':"") +
    '<div class="stats-grid">' + stat("Mitglieder gesamt", members.length, "Alle gespeicherten Mitgliedschaften", "♙") + stat("Aktive Mitglieder", active, "Derzeit ohne Austrittsdatum", "✓") + stat("Ausgeschieden", former, "Mitglieder mit Austrittsdatum", "↗") + stat("Geburtstage diesen Monat", birthdays, "Aktive Mitglieder", "◷") + '</div>' +
    '<section class="panel"><div class="panel-header"><div><h2>Mitgliederbestand</h2><p class="stat-note">Mitglied auswählen, um die vollständige digitale Mitgliederakte zu öffnen.</p></div><span class="status gray">'+members.length+' Datensätze</span></div>' +
    '<div class="toolbar"><input class="search-input" id="memberManagementSearch" placeholder="Name, E-Mail, Funktion oder Telefonnummer suchen …" aria-label="Mitglieder durchsuchen"><select class="filter-select" id="memberManagementStatus"><option value="">Alle Status</option><option value="active">Aktiv</option><option value="former">Ausgeschieden</option></select><select class="filter-select" id="memberManagementPosition"><option value="">Alle Funktionen</option>'+[...new Set(members.map(m=>m.known_position).filter(Boolean))].sort().map(p=>'<option value="'+escapeHtml(p)+'">'+escapeHtml(p)+'</option>').join("")+'</select></div>' +
    '<div class="jf-module-table-wrap"><div class="jf-module-table-host"><table class="jf-data-table"><thead><tr><th>Mitglied</th><th>Funktion</th><th>Alter</th><th>Status</th><th>Mitglied seit</th><th>Akte</th>'+ (hasManagerActionPermission(currentProfile?.role,"members","verwalten",["admin","jf_wart","jf_stellvertreter"])?'<th>Aktion</th>':'') +'</tr></thead><tbody id="memberManagementTable">'+memberManagementRows(members)+'</tbody></table></div></div><div class="stat-note" id="memberManagementCount">'+members.length+' Mitglieder · Ausgeschiedene Mitglieder werden 90 Tage nach dem Austrittsdatum automatisch gelöscht; Anwesenheitsstatistiken bleiben anonymisiert erhalten.</div></section>' +
    '<section class="panel"><div class="panel-header"><h2>Verwaltungsbereiche</h2></div><div class="quick-grid"><button class="quick-action" data-module="awards"><b>Auszeichnungen & Ehrungen</b><small>Vergebene Auszeichnungen verwalten</small></button><button class="quick-action" data-module="groups"><b>Dienstgruppen</b><small>Organisatorische Zuordnungen</small></button><button class="quick-action" data-go="reports"><b>Mitgliederauswertung</b><small>Statistiken im Auswertungsbereich</small></button></div></section>';
}
function memberManagementRows(list) {
  const canDelete = hasManagerActionPermission(currentProfile?.role, "members", "verwalten", ["admin","jf_wart","jf_stellvertreter"]);
  if (!list.length) return '<tr><td colspan="'+(canDelete?7:6)+'">Keine passenden Mitglieder gefunden.</td></tr>';
  return list.map(m => {
    const name=[m.first_name,m.last_name].filter(Boolean).join(" ");
    const initials=[m.first_name,m.last_name].filter(Boolean).map(x=>x[0]).join("").toUpperCase();
    const active=!m.leave_date;
    return '<tr><td><div class="person"><span class="person-avatar">'+escapeHtml(initials||"JF")+'</span><span><strong>'+escapeHtml(name)+'</strong><small>'+escapeHtml(m.email||m.phone||"Keine Kontaktdaten hinterlegt")+'</small></span></div></td><td>'+escapeHtml(m.known_position||"—")+'</td><td>'+calculateAge(m.birth_date)+'</td><td>'+badge(active?"Aktiv":"Ausgeschieden",active?"green":"gray")+'</td><td>'+formatDate(m.join_date,{year:"numeric"})+'</td><td><button class="secondary-btn" data-open-member-profile="'+escapeHtml(m.id)+'">Akte öffnen</button></td>'+(canDelete?'<td><button class="secondary-btn danger-btn" data-delete-member="'+escapeHtml(m.id)+'">Löschen</button></td>':'')+'</tr>';
  }).join("");
}
function guardianDisplayName(g) { return [g.first_name,g.last_name].filter(Boolean).join(" "); }
function memberProfileView() {
  const m=members.find(x=>String(x.id)===String(selectedMemberId));
  if(!m) return heading("MITGLIEDERAKTE","Mitglied nicht gefunden","Der Datensatz ist nicht mehr verfügbar.")+'<section class="panel"><button class="secondary-btn" data-back-member-list>Zur Mitgliederübersicht</button></section>';
  const fullName=[m.first_name,m.last_name].filter(Boolean).join(" ");
  const attendance=attendanceRows.filter(x=>String(x.member_id)===String(m.id));
  const present=attendance.filter(x=>x.status==="present").length;
  const awardsForMember=awards.filter(x=>String(x.member_id)===String(m.id));
  const groups=serviceGroupMembers.filter(x=>String(x.member_id)===String(m.id));
  const clothes=clothingItems.filter(x=>String(x.member_id)===String(m.id));
  const notes=serviceBookMemberNotes.filter(x=>String(x.member_id)===String(m.id));
  const history=memberHistory.filter(x=>String(x.member_id)===String(m.id));
  const guardianLinks=jfGuardianMembers.filter(x=>String(x.member_id)===String(m.id));
  const guardiansForMember=guardianLinks.map(link=>({guardian:jfGuardians.find(g=>String(g.id)===String(link.guardian_id)),link})).filter(x=>x.guardian);
  const portalGuardians=guardianAccountLinks.filter(x=>String(x.member_id)===String(m.id)).map(x=>({link:x,profile:profiles.find(p=>String(p.id)===String(x.guardian_user_id))})).filter(x=>x.profile);
  const training=exerciseParticipants.filter(x=>String(x.member_id)===String(m.id)).map(x=>({record:x,exercise:exercises.find(e=>String(e.id)===String(x.exercise_id))})).filter(x=>x.exercise);
  const canEdit=hasManagerActionPermission(currentProfile?.role,"members","bearbeiten",['admin','leader','jf_wart','jf_stellvertreter','betreuer']);
  const canDelete=hasManagerActionPermission(currentProfile?.role,"members","verwalten",['admin','jf_wart','jf_stellvertreter']);
  const action=(canEdit?'<button class="primary-btn" data-edit-member="'+escapeHtml(m.id)+'">Mitglied bearbeiten</button>':'')+(canDelete?' <button class="secondary-btn danger-btn" data-delete-member="'+escapeHtml(m.id)+'">Mitglied löschen</button>':'')+' <button class="secondary-btn" data-export-member-pdf>↓ Akte als PDF</button>';
  const statusLabels={present:"Anwesend",absent:"Abwesend",excused:"Entschuldigt",late:"Verspätet"};
  const trainingLabels={present:"Teilgenommen",registered:"Angemeldet",absent:"Nicht teilgenommen",excused:"Entschuldigt"};
  const attendanceRowsHtml=attendance.map(x=>'<tr><td>'+formatDate(x.events?.starts_at||x.created_at)+'</td><td>'+escapeHtml(x.events?.title||"Dienst")+'</td><td>'+badge(statusLabels[x.status]||x.status||"Unbekannt",x.status==="present"?"green":"gray")+'</td><td>'+escapeHtml(x.notes||x.excuse_reason||"—")+'</td></tr>').join("")||'<tr><td colspan="4">Noch keine Anwesenheitseinträge vorhanden.</td></tr>';
  const trainingRowsHtml=training.map(x=>'<tr><td>'+formatDate(x.exercise.planned_date)+'</td><td>'+escapeHtml(x.exercise.title)+'</td><td>'+badge(trainingLabels[x.record.attendance_status]||x.record.attendance_status,"blue")+'</td><td>'+escapeHtml(x.record.notes||"—")+'</td></tr>').join("")||'<tr><td colspan="4">Noch keine Ausbildungsteilnahmen dokumentiert.</td></tr>';
  return heading("MITGLIEDERAKTE",fullName,"Persönliche und organisatorische Informationen sowie die verknüpften Daten des Mitglieds.",action+' <button class="secondary-btn" data-back-member-list>← Mitgliederübersicht</button>')+
    '<section class="panel"><div class="panel-header"><div class="person"><span class="person-avatar">'+escapeHtml(([m.first_name,m.last_name].filter(Boolean).map(x=>x[0]).join("").toUpperCase())||"JF")+'</span><div><h2>'+escapeHtml(fullName)+'</h2><p class="stat-note">'+escapeHtml(m.known_position||"Mitglied")+' · '+badge(m.leave_date?"Ausgeschieden":"Aktiv",m.leave_date?"gray":"green")+'</p></div></div></div><div class="stats-grid">'+stat("Alter",calculateAge(m.birth_date),"Geburtsdatum: "+(formatDate(m.birth_date)||"nicht hinterlegt"),"◷")+stat("Dienstjahre",m.join_date?Math.max(0,Math.floor((Date.now()-new Date(m.join_date).getTime())/31557600000)):"—","Eintritt: "+(formatDate(m.join_date)||"nicht hinterlegt"),"★")+stat("Anwesenheiten",present+" / "+attendance.length,"Als anwesend dokumentiert","✓")+stat("Ausbildungen",training.filter(x=>x.record.attendance_status==="present").length,"Teilnahmen mit Status anwesend","▣")+stat("Abzeichen",awardsForMember.length,"Hinterlegte Ehrungen","◆")+'</div></section>'+
    '<div class="dashboard-grid"><div><section class="panel"><div class="panel-header"><h2>Persönliche Daten</h2></div><div class="detail-grid"><div><small>Vorname</small><strong>'+escapeHtml(m.first_name||"—")+'</strong></div><div><small>Nachname</small><strong>'+escapeHtml(m.last_name||"—")+'</strong></div><div><small>Geburtsdatum</small><strong>'+formatDate(m.birth_date)+'</strong></div><div><small>Telefon</small><strong>'+escapeHtml(m.phone||"—")+'</strong></div><div><small>E-Mail</small><strong>'+escapeHtml(m.email||"—")+'</strong></div><div><small>Funktion</small><strong>'+escapeHtml(m.known_position||"—")+'</strong></div></div></section>'+
    '<section class="panel"><div class="panel-header"><h2>Mitgliedschaft</h2></div><div class="detail-grid"><div><small>Eintritt</small><strong>'+formatDate(m.join_date)+'</strong></div><div><small>Austritt</small><strong>'+formatDate(m.leave_date)+'</strong></div><div><small>Mitgliedsstatus</small><strong>'+(m.leave_date?"Ausgeschieden":"Aktiv")+'</strong></div><div><small>Spindnummer</small><strong>'+escapeHtml(m.locker_number||"—")+'</strong></div></div></section>'+
    '<section class="panel"><div class="panel-header"><h2>Erziehungsberechtigte & Notfallkontakte</h2><span class="status gray">'+(guardiansForMember.length+portalGuardians.length)+' Kontakte</span></div>'+(guardiansForMember.length?guardiansForMember.map(({guardian:g,link})=>'<div class="event"><div class="event-info"><strong>'+escapeHtml(guardianDisplayName(g))+'</strong><small>'+escapeHtml(link.relationship_label||g.relationship||"Erziehungsberechtigt")+' · '+escapeHtml(g.phone||"Keine Telefonnummer")+' · '+escapeHtml(g.email||"Keine E-Mail")+'</small><small>'+escapeHtml([g.street,g.postal_code,g.city].filter(Boolean).join(", "))+'</small></div></div>').join(""):'<p class="stat-note">Keine Kontaktpersonen hinterlegt.</p>')+(portalGuardians.length?portalGuardians.map(({link,profile})=>'<div class="event"><div class="event-info"><strong>'+escapeHtml(profile.display_name||profile.username||"Erziehungsberechtigtenkonto")+'</strong><small>JF Digital-Zugang · '+escapeHtml(link.relationship_label||"Erziehungsberechtigt")+' · '+escapeHtml(profile.phone||"Keine Telefonnummer")+'</small></div></div>').join(""):"")+'</section>'+
    '<section class="panel"><div class="panel-header"><h2>Besuchte Ausbildungen</h2><span class="status gray">'+training.length+' Einträge</span></div><div class="table-wrap"><table><thead><tr><th>DATUM</th><th>AUSBILDUNG</th><th>STATUS</th><th>BEMERKUNG</th></tr></thead><tbody>'+trainingRowsHtml+'</tbody></table></div></section>'+
    '<section class="panel"><div class="panel-header"><h2>Anwesenheit & Dienstbeteiligung</h2><span class="status gray">'+attendance.length+' Einträge</span></div><div class="table-wrap"><table><thead><tr><th>DATUM</th><th>DIENST / VERANSTALTUNG</th><th>STATUS</th><th>BEMERKUNG</th></tr></thead><tbody>'+attendanceRowsHtml+'</tbody></table></div></section>'+
    '<section class="panel"><div class="panel-header"><h2>Interne Bemerkungen</h2></div><p>'+escapeHtml(m.notes||"Keine Bemerkungen hinterlegt.")+'</p></section></div>'+
    '<div><section class="panel"><div class="panel-header"><h2>Abzeichen & Leistungsnachweise</h2><span class="status gray">'+awardsForMember.length+'</span></div>'+(awardsForMember.length?'<ul>'+awardsForMember.map(a=>'<li><strong>'+escapeHtml(a.title)+'</strong> · '+formatDate(a.awarded_on)+(a.notes?" · "+escapeHtml(a.notes):"")+'</li>').join("")+'</ul>':'<p class="stat-note">Keine Abzeichen oder Leistungsnachweise hinterlegt.</p>')+'</section>'+
    '<section class="panel"><div class="panel-header"><h2>Dienstgruppen</h2><span class="status gray">'+groups.length+'</span></div>'+(groups.length?'<ul>'+groups.map(g=>'<li>'+escapeHtml(serviceGroups.find(x=>String(x.id)===String(g.group_id))?.name||"Dienstgruppe")+'</li>').join("")+'</ul>':'<p class="stat-note">Keine Dienstgruppe zugeordnet.</p>')+'</section>'+
    '<section class="panel"><div class="panel-header"><h2>Kleidung & Ausrüstung</h2><span class="status gray">'+clothes.length+'</span></div>'+(clothes.length?'<div class="table-wrap"><table><thead><tr><th>ARTIKEL</th><th>GRÖSSE</th><th>STATUS</th><th>SPIND</th></tr></thead><tbody>'+clothes.map(c=>'<tr><td>'+escapeHtml(c.item)+'</td><td>'+escapeHtml(c.size||"—")+'</td><td>'+escapeHtml(({issued:"Ausgegeben",available:"Verfügbar",disposed:"Ausgesondert",cleaning:"Reinigung",defective:"Defekt",not_at_fire_station:"Nicht am Standort"})[c.status]||c.status||"—")+'</td><td>'+escapeHtml(c.locker_number||"—")+'</td></tr>').join("")+'</tbody></table></div>':'<p class="stat-note">Keine Kleidung zugeordnet.</p>')+'</section>'+
    '<section class="panel"><div class="panel-header"><h2>Mitgliedschaftsverlauf</h2><span class="status gray">'+history.length+' Vorgänge</span></div>'+(history.length?history.map(h=>'<article class="event"><div class="event-info"><strong>'+escapeHtml(({aufnahme:"Aufnahme",austritt:"Austritt",uebertritt_einsatzabteilung:"Übertritt in die Einsatzabteilung",korrektur:"Korrektur"})[h.event_type]||h.event_type)+'</strong><small>'+formatDate(h.event_date)+' · '+escapeHtml(h.notes||"Keine Bemerkung")+'</small></div></article>').join(""):'<p class="stat-note">Noch keine Aufnahme-, Austritts- oder Übertrittsvorgänge dokumentiert.</p>')+'</section>'+
    '<section class="panel"><div class="panel-header"><h2>Mitgliedschaft dokumentieren</h2></div><form id="memberTransitionForm" class="event-form"><label>Vorgang<select name="event_type" required><option value="austritt">Austritt aus der Jugendfeuerwehr</option><option value="uebertritt_einsatzabteilung">Übertritt in die Einsatzabteilung</option></select></label><label>Datum<input name="event_date" type="date" required value="'+new Date().toISOString().slice(0,10)+'"></label><label class="event-form-wide">Bemerkung<textarea name="notes" rows="2" maxlength="2000"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit">Vorgang speichern</button> <span id="memberTransitionMessage" class="stat-note" role="status"></span></div></form></section>'+
    '<section class="panel"><div class="panel-header"><h2>Interne Bemerkungen & Dienstbucheinträge</h2><span class="status gray">'+notes.length+'</span></div>'+(notes.length?notes.map(n=>'<article class="event"><div class="event-info"><strong>'+escapeHtml(n.events?.title||"Mitgliedereintrag")+'</strong><small>'+formatDate(n.created_at)+' · '+escapeHtml(n.note||"")+'</small></div></article>').join(""):'<p class="stat-note">Keine zusätzlichen Verlaufseinträge vorhanden.</p>')+'</section></div></div>';
}
function memberGuardiansView() {
  const canManage=hasManagerActionPermission(currentProfile?.role,"members","bearbeiten",['admin','leader','jf_wart','jf_stellvertreter','betreuer']);
  const rows=jfGuardians.map(g=>{
    const linked=jfGuardianMembers.filter(x=>String(x.guardian_id)===String(g.id)).map(x=>members.find(m=>String(m.id)===String(x.member_id))).filter(Boolean);
    return '<tr><td><strong>'+escapeHtml(guardianDisplayName(g))+'</strong><small>'+escapeHtml(g.relationship||"Erziehungsberechtigt")+'</small></td><td>'+escapeHtml(g.phone||"—")+'</td><td>'+escapeHtml(g.email||"—")+'</td><td>'+escapeHtml(linked.map(m=>m.first_name+" "+m.last_name).join(", ")||"Kein Mitglied zugeordnet")+'</td><td>'+(canManage?'<button class="secondary-btn" data-edit-guardian="'+escapeHtml(g.id)+'">Bearbeiten</button> <button class="secondary-btn" data-delete-guardian="'+escapeHtml(g.id)+'">Löschen</button>':'—')+'</td></tr>';
  }).join("");
  return heading("MITGLIEDERVERWALTUNG","Erziehungsberechtigte","Kontaktpersonen zentral verwalten und mit einem oder mehreren Mitgliedern verknüpfen.",canManage?'<button class="primary-btn" id="addGuardian">＋ Erziehungsberechtigten anlegen</button>':"")+
    (canManage?'<section class="panel event-create-panel" id="guardianEditor" hidden><div class="panel-header"><h2 id="guardianEditorTitle">Erziehungsberechtigten anlegen</h2><button class="secondary-btn" type="button" id="cancelGuardianEdit">Schließen</button></div><form id="guardianForm" class="event-form"><input type="hidden" name="id"><label>Vorname<input name="first_name" required maxlength="100"></label><label>Nachname<input name="last_name" required maxlength="100"></label><label>Beziehung zum Mitglied<input name="relationship" maxlength="80" placeholder="z. B. Mutter, Vater, Vormund"></label><label>Telefon<input name="phone" type="tel" maxlength="60"></label><label>E-Mail<input name="email" type="email" maxlength="254"></label><label>Straße und Hausnummer<input name="street" maxlength="180"></label><label>PLZ<input name="postal_code" maxlength="20"></label><label>Ort<input name="city" maxlength="120"></label><label class="event-form-wide">Interne Bemerkungen<textarea name="notes" rows="2" maxlength="2000"></textarea></label><div class="event-form-wide"><strong>Zuordnung zu Mitgliedern *</strong><div class="guardian-member-picker">'+members.map(m=>'<label><input type="checkbox" name="member_id" value="'+escapeHtml(m.id)+'"><span>'+escapeHtml(m.last_name+", "+m.first_name)+'</span></label>').join("")+'</div></div><div class="event-form-wide"><button class="primary-btn" type="submit" id="saveGuardianButton">Erziehungsberechtigten speichern</button> <span id="guardianFormMessage" class="stat-note" role="status"></span></div></form></section>':'')+
    '<section class="panel"><div class="panel-header"><h2>Erziehungsberechtigte</h2><span class="status gray">'+jfGuardians.length+' Kontakte</span></div><div class="toolbar"><input class="search-input" id="guardianSearch" placeholder="Kontaktperson oder Mitglied suchen …"></div><div class="table-wrap"><table><thead><tr><th>KONTAKTPERSON</th><th>TELEFON</th><th>E-MAIL</th><th>ZUGEORDNETE MITGLIEDER</th><th>AKTIONEN</th></tr></thead><tbody id="guardianTable">'+(rows||'<tr><td colspan="5">Noch keine Erziehungsberechtigten angelegt.</td></tr>')+'</tbody></table></div></section>';
}
function exportMemberProfilePdf() {
  const m=members.find(x=>String(x.id)===String(selectedMemberId));if(!m)return;
  const fullName=[m.first_name,m.last_name].filter(Boolean).join(" ");
  const attendance=attendanceRows.filter(x=>String(x.member_id)===String(m.id));
  const training=exerciseParticipants.filter(x=>String(x.member_id)===String(m.id)).map(x=>({record:x,exercise:exercises.find(e=>String(e.id)===String(x.exercise_id))})).filter(x=>x.exercise);
  const memberAwards=awards.filter(x=>String(x.member_id)===String(m.id));
  const clothes=clothingItems.filter(x=>String(x.member_id)===String(m.id));
  const guardianLinks=jfGuardianMembers.filter(x=>String(x.member_id)===String(m.id));
  const guardianRows=guardianLinks.map(link=>{const g=jfGuardians.find(x=>String(x.id)===String(link.guardian_id));return g?'<tr><td>'+escapeHtml(guardianDisplayName(g))+'</td><td>'+escapeHtml(link.relationship_label||g.relationship||"Erziehungsberechtigt")+'</td><td>'+escapeHtml(g.phone||"—")+'</td><td>'+escapeHtml(g.email||"—")+'</td><td>'+escapeHtml([g.street,g.postal_code,g.city].filter(Boolean).join(", "))+'</td></tr>':"";}).join("");
  const table=(headers,rows,empty)=>'<table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join("")+'</tr></thead><tbody>'+(rows||'<tr><td colspan="'+headers.length+'">'+empty+'</td></tr>')+'</tbody></table>';
  const attendanceHtml=attendance.map(x=>'<tr><td>'+formatDate(x.events?.starts_at||x.created_at)+'</td><td>'+escapeHtml(x.events?.title||"Dienst")+'</td><td>'+escapeHtml(({present:"Anwesend",absent:"Abwesend",excused:"Entschuldigt",late:"Verspätet"})[x.status]||x.status)+'</td><td>'+escapeHtml(x.notes||x.excuse_reason||"—")+'</td></tr>').join("");
  const trainingHtml=training.map(x=>'<tr><td>'+formatDate(x.exercise.planned_date)+'</td><td>'+escapeHtml(x.exercise.title)+'</td><td>'+escapeHtml(({present:"Teilgenommen",registered:"Angemeldet",absent:"Nicht teilgenommen",excused:"Entschuldigt"})[x.record.attendance_status]||x.record.attendance_status)+'</td><td>'+escapeHtml(x.record.notes||"—")+'</td></tr>').join("");
  const awardHtml=memberAwards.map(x=>'<tr><td>'+escapeHtml(x.title)+'</td><td>'+formatDate(x.awarded_on)+'</td><td>'+escapeHtml(x.notes||"—")+'</td></tr>').join("");
  const clothingHtml=clothes.map(x=>'<tr><td>'+escapeHtml(x.item)+'</td><td>'+escapeHtml(x.size||"—")+'</td><td>'+escapeHtml(x.status||"—")+'</td><td>'+escapeHtml(x.locker_number||"—")+'</td></tr>').join("");
  const popup=window.open("","_blank");if(!popup){window.alert("Der PDF-Export wurde vom Browser blockiert. Bitte Pop-ups für JF Manager erlauben.");return;}
  const logo=safeExternalUrl(appSettings?.logo_url)||new URL("./assets/IMG_5573.jpeg",window.location.href).href;
  popup.document.open();
  popup.document.write('<!doctype html><html lang="de"><head><meta charset="utf-8"><base href="'+escapeHtml(window.location.href)+'"><title>Mitgliederakte – '+escapeHtml(fullName)+'</title><style>@page{size:A4;margin:16mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#17263d;font-size:10pt;line-height:1.45;margin:0}.cover{height:265mm;margin:-16mm -16mm 0;padding:24mm 20mm;background:linear-gradient(145deg,#071a33,#15395d);color:white;display:flex;flex-direction:column;justify-content:space-between;page-break-after:always;position:relative;overflow:hidden}.cover:after{content:"";position:absolute;right:-45mm;top:45mm;width:150mm;height:150mm;border:20mm solid rgba(255,255,255,.07);border-radius:50%}.cover-logo{width:45mm;height:45mm;object-fit:contain;background:white;border-radius:8mm;padding:4mm}.cover-kicker{font-size:10pt;letter-spacing:3px;color:#cbd6e4;text-transform:uppercase}.cover h1{font-size:34pt;line-height:1.1;margin:8mm 0 4mm;color:white}.cover .name{font-size:22pt;font-weight:bold}.cover-meta{border-top:1px solid rgba(255,255,255,.35);padding-top:7mm;color:#e3eaf2}.cover-accent{height:4mm;width:42mm;background:#d62d36;margin-top:8mm}h2{font-size:15pt;margin:0 0 5mm;color:#0b2545;border-bottom:2px solid #d62d36;padding-bottom:2mm}h3{font-size:11pt;color:#19395e;margin:6mm 0 2mm}.section{margin:0 0 9mm;break-inside:avoid}.grid{display:grid;grid-template-columns:1fr 1fr;gap:4mm 10mm}.field{border-bottom:1px solid #d9e0e9;padding:2mm 0}.field small{display:block;color:#63748b;font-size:8pt;text-transform:uppercase}.field strong{font-size:10pt}table{width:100%;border-collapse:collapse;font-size:8.5pt;margin:2mm 0 6mm}th{text-align:left;background:#edf2f7;color:#173451;font-size:7.5pt;text-transform:uppercase}td,th{padding:2.4mm;border-bottom:1px solid #dce3eb;vertical-align:top}tr{break-inside:avoid}.muted{color:#65758a}.note{white-space:pre-wrap}.doc-footer{margin-top:12mm;padding-top:4mm;border-top:1px solid #dce3eb;color:#718096;font-size:8pt}.section-title{margin-top:8mm}</style></head><body>'+
    '<section class="cover"><div><img class="cover-logo" src="'+escapeHtml(logo)+'" alt="JF Logo"><div class="cover-accent"></div></div><div><div class="cover-kicker">Jugendfeuerwehr · Mitgliederakte</div><h1>Persönliche<br>Mitgliederakte</h1><div class="name">'+escapeHtml(fullName)+'</div><p>'+escapeHtml(m.known_position||"Mitglied")+' · '+(m.leave_date?"Ausgeschieden":"Aktiv")+'</p></div><div class="cover-meta">Erstellt am '+formatDate(new Date().toISOString())+'<br>Vertrauliche Verwaltungsunterlage · Nur für berechtigte Personen</div></section>'+
    '<section class="section"><h2>Persönliche Daten</h2><div class="grid">'+[['Vorname',m.first_name],['Nachname',m.last_name],['Geburtsdatum',formatDate(m.birth_date)],['Alter',calculateAge(m.birth_date)],['Telefon',m.phone],['E-Mail',m.email],['Funktion',m.known_position],['Spindnummer',m.locker_number],['Eintritt',formatDate(m.join_date)],['Austritt',formatDate(m.leave_date)],['Mitgliedsstatus',m.leave_date?"Ausgeschieden":"Aktiv"]].map(([k,v])=>'<div class="field"><small>'+k+'</small><strong>'+escapeHtml(v||"—")+'</strong></div>').join("")+'</div></section>'+
    '<section class="section"><h2>Erziehungsberechtigte & Notfallkontakte</h2>'+table(["Name","Beziehung","Telefon","E-Mail","Anschrift"],guardianRows,"Keine Kontaktpersonen hinterlegt.")+'</section>'+
    '<section class="section"><h2>Besuchte Ausbildungen</h2>'+table(["Datum","Ausbildung","Status","Bemerkung"],trainingHtml,"Keine Ausbildungsteilnahmen dokumentiert.")+'</section>'+
    '<section class="section"><h2>Abzeichen & Leistungsnachweise</h2>'+table(["Nachweis","Datum","Anmerkungen"],awardHtml,"Keine Abzeichen oder Leistungsnachweise hinterlegt.")+'</section>'+
    '<section class="section"><h2>Kleidung & Ausrüstung</h2>'+table(["Artikel","Größe","Status","Spind"],clothingHtml,"Keine Kleidung zugeordnet.")+'</section>'+
    '<section class="section"><h2>Anwesenheit & Dienstbeteiligung</h2>'+table(["Datum","Dienst / Veranstaltung","Status","Bemerkung"],attendanceHtml,"Keine Anwesenheitseinträge vorhanden.")+'</section>'+
    '<section class="section"><h2>Interne Bemerkungen</h2><p class="note">'+escapeHtml(m.notes||"Keine Bemerkungen hinterlegt.")+'</p></section><div class="doc-footer">JF Manager · Digitale Mitgliederakte · Erstellt am '+formatDate(new Date().toISOString())+'</div>'+
    '<script>window.addEventListener("load",()=>setTimeout(()=>window.print(),350));<\/script></body></html>');
  popup.document.close();
}


function locationsView() {
  const canEdit=hasManagerActionPermission(currentProfile?.role,"members","verwalten",["admin","jf_wart","jf_stellvertreter"]);
  const rows=jfLocations.map(x=>'<tr><td><strong>'+escapeHtml(x.name)+'</strong><small>'+escapeHtml(x.description||"")+'</small></td><td>'+escapeHtml([x.street,x.postal_code,x.city].filter(Boolean).join(", ")||"—")+'</td><td>'+badge(x.is_active?"Aktiv":"Inaktiv",x.is_active?"green":"gray")+'</td><td>'+(canEdit?'<button class="secondary-btn" data-edit-location="'+escapeHtml(x.id)+'">Bearbeiten</button> <button class="secondary-btn" data-toggle-location="'+escapeHtml(x.id)+'">'+(x.is_active?"Deaktivieren":"Aktivieren")+'</button>':"—")+'</td></tr>').join("");
  return heading("STAMMDATEN","Standorte","Zentrale Orte der Jugendfeuerwehr verwalten und bei der Dienstplanung auswählen.",canEdit?'<button class="primary-btn" id="addLocation">＋ Standort hinzufügen</button>':"")+
    (canEdit?'<section class="panel event-create-panel" id="locationEditor" hidden><div class="panel-header"><h2 id="locationEditorTitle">Standort anlegen</h2><button class="secondary-btn" type="button" id="cancelLocationEdit">Schließen</button></div><form id="locationForm" class="event-form"><input type="hidden" name="id"><label>Bezeichnung<input name="name" required maxlength="160" placeholder="z. B. Feuerwehrhaus"></label><label>Straße und Hausnummer<input name="street" maxlength="180"></label><label>PLZ<input name="postal_code" maxlength="20"></label><label>Ort<input name="city" maxlength="120"></label><label class="event-form-wide">Beschreibung / Hinweise<textarea name="description" rows="3" maxlength="1000"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit" id="saveLocationButton">Standort speichern</button> <span id="locationFormMessage" class="stat-note" role="status"></span></div></form></section>':"")+
    '<section class="panel"><div class="table-wrap"><table><thead><tr><th>STANDORT</th><th>ANSCHRIFT</th><th>STATUS</th><th>AKTION</th></tr></thead><tbody>'+ (rows||'<tr><td colspan="4">Noch keine Standorte hinterlegt.</td></tr>')+'</tbody></table></div></section>'+
    '<p class="stat-note">Inaktive Standorte bleiben bei bestehenden Diensten nachvollziehbar, stehen für neue Dienste aber nicht mehr zur Auswahl.</p>';
}
function membersView() {
  const role = currentProfile?.role;
  const canCreate = hasManagerActionPermission(role, "members", "verwalten", ['admin','jf_wart','jf_stellvertreter']);
  const canEdit = hasManagerActionPermission(role, "members", "bearbeiten", ['admin','leader','jf_wart','jf_stellvertreter','betreuer']);
  const action = canCreate ? '<button class="primary-btn" id="addMember">＋ Mitglied hinzufügen</button>' : '';
  return heading("STAMMDATEN", "Mitglieder", "Mitgliederstammdaten direkt aus JF Digital. Änderungen werden in den gemeinsamen Datensätzen gespeichert.", action) +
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
    memberRows(members, canEdit) + '</tbody></table></div><div class="stat-note" style="margin:10px">Live-Daten aus public.members · Bearbeitung gemäß JF Digital-Rollenrechten</div></section>';
}
async function refreshCentralCalendarSources(force=false) {
  if(!force && Date.now()-calendarLastRefreshAt<30000)return;
  calendarLastRefreshAt=Date.now();
  const [eventResult,competitionResult,taskResult,trainingResult]=await Promise.all([
    supabase.from("events").select("id,title,starts_at,ends_at,location,location_id,description,cancelled_at,calendar_category").order("starts_at",{ascending:false}).limit(1000),
    supabase.from("jf_manager_events").select("id,title,category,starts_at,ends_at,location,description,registration_deadline,status").order("starts_at",{ascending:true}).limit(1000),
    supabase.from("jf_tasks").select("id,title,description,status,due_date").order("due_date",{ascending:true}).limit(1000),
    supabase.from("jf_training_plans").select("id,title,learning_goals,repetition_plan,next_review_on,status").order("next_review_on",{ascending:true}).limit(500),
  ]);
  if(eventResult.error)return;
  allEvents=eventResult.data||[];
  calendarCompetitions=competitionResult.error?[]:(competitionResult.data||[]);
  calendarTasks=taskResult.error?[]:(taskResult.data||[]);
  calendarTrainingPlans=trainingResult.error?[]:(trainingResult.data||[]);
  if(currentModule==="planning")renderModule("planning");
}
function startCentralCalendarAutoRefresh() {
  if(calendarAutoRefreshStarted)return;
  calendarAutoRefreshStarted=true;
  window.setInterval(()=>{if(currentModule==="planning" && document.visibilityState==="visible")void refreshCentralCalendarSources(true);},60000);
  window.addEventListener("focus",()=>{if(currentModule==="planning")void refreshCentralCalendarSources(true);});
}
function planningView() {
  const d = calendarDate;
  const year = d.getFullYear(), month = d.getMonth();
  const canCreate=hasManagerActionPermission(currentProfile?.role,"planning","verwalten",['admin','jf_wart','jf_stellvertreter','jugendsprecher','stv_jugendsprecher']);
  const canViewBirthdays=hasManagerActionPermission(currentProfile?.role,"members","sehen",["admin","leader","jf_wart","jf_stellvertreter","betreuer"]);
  calendarDisplayEvents=JF_CALENDAR.collect({events:allEvents,competitions:calendarCompetitions,tasks:calendarTasks,training:calendarTrainingPlans,members,year,canViewBirthdays});
  const annualEvents=calendarDisplayEvents.filter(e=>e.startsAt.getFullYear()===year);
  return heading("DIENSTVERWALTUNG","Zentraler Veranstaltungskalender","Alle wichtigen Termine aus Dienstplanung, Wettbewerben, Aufgaben, Ausbildungsplanung und Mitgliederverwaltung an einem zentralen Ort.",
    (canCreate?'<button class="primary-btn" id="toggleEventForm">＋ Dienst / Termin anlegen</button>':'')+
    '<button class="secondary-btn" id="exportYearPdf">Kalender drucken / PDF</button> <button class="secondary-btn" id="exportYearIcs">Kalenderdatei (ICS)</button>')+
    '<div class="jf-calendar-summary"><span><strong>'+annualEvents.length+'</strong> Termine im Jahr '+year+'</span><span>Automatisch aus den angebundenen Modulen</span></div>'+
    JF_CALENDAR.render({events:calendarDisplayEvents,date:d,view:calendarViewMode,filters:calendarTypeFilters})+
    (canCreate?'<section class="panel event-create-panel" id="eventCreatePanel" hidden><div class="panel-header"><h2>Neuen Dienst / Termin erstellen</h2></div><form id="eventCreateForm" class="event-form">'+
      '<label>Bezeichnung<input name="title" required maxlength="160" placeholder="z. B. Übungsdienst"></label>'+
      '<label>Datum<input name="date" type="date" required value="'+year+'-'+String(month+1).padStart(2,'0')+'-01"></label>'+
      '<label>Beginn<input name="start" type="time" required value="18:00"></label><label>Ende<input name="end" type="time"></label>'+
      '<label>Standort<select name="location_id"><option value="">Kein gespeicherter Standort</option>'+jfLocations.map(x=>'<option value="'+escapeHtml(x.id)+'">'+escapeHtml(x.name+(x.is_active?"":" (inaktiv)"))+'</option>').join("")+'</select></label><label>Abweichender Ort (optional)<input name="location" maxlength="160" placeholder="Nur bei einem einmaligen Sonderstandort"></label>'+
      '<label>Terminart<select name="calendar_category"><option value="service">Jugendfeuerwehrdienst</option><option value="event">Veranstaltung / Sondertermin</option></select></label>'+
      '<label>Wiederholung<select name="repeat"><option value="none">Einmaliger Termin</option><option value="weekly">Wöchentlich bis Jahresende</option><option value="biweekly">Alle zwei Wochen bis Jahresende</option><option value="monthly">Monatlich bis Jahresende</option></select></label>'+
      '<label class="event-form-wide">Beschreibung<textarea name="description" rows="3" maxlength="4000" placeholder="Weitere Informationen zum Termin"></textarea></label>'+
      '<div class="event-form-wide"><button class="primary-btn" type="submit" id="saveEventButton">Termin speichern</button> <span id="eventFormMessage" class="stat-note" role="status"></span></div></form></section>':'');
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
  return heading("DIENSTDOKUMENTATION", "Anwesenheit", "Zuletzt gespeicherte Anwesenheitseinträge aus JF Digital.") +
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
function serviceBookStaffOptions(selected = []) {
  const selectedIds = new Set((selected || []).map(String));
  const staff = profiles.filter(profile => profile.is_active !== false && ["admin","leader","jf_wart","jf_stellvertreter","betreuer"].includes(profile.role));
  return staff.map(profile => '<option value="' + profile.id + '" ' + (selectedIds.has(String(profile.id)) ? "selected" : "") + '>' +
    escapeHtml(profile.display_name || profile.username || "Betreuer") + '</option>').join("");
}
function serviceBookEntriesView() {
  const canEdit = canManageServiceBook();
  const rows = serviceBookEntries.map(entry => {
    const responsible = (entry.responsible_user_ids || []).map(id => profiles.find(p => String(p.id) === String(id))).filter(Boolean)
      .map(p => p.display_name || p.username).join(", ");
    return '<tr><td>' + formatDate(entry.events?.starts_at || entry.created_at) + '</td><td><strong>' + escapeHtml(entry.topic || entry.events?.title || "—") +
      '</strong><small>' + escapeHtml(entry.events?.title || "") + '</small></td><td>' + escapeHtml(entry.entry || "—") +
      (entry.learning_objectives ? '<small><strong>Lernziele:</strong> ' + escapeHtml(entry.learning_objectives) + '</small>' : '') +
      (entry.activities ? '<small><strong>Durchführung:</strong> ' + escapeHtml(entry.activities) + '</small>' : '') +
      (entry.notes ? '<small><strong>Bemerkungen:</strong> ' + escapeHtml(entry.notes) + '</small>' : '') +
      '</td><td>' + escapeHtml(responsible || "—") + '</td><td class="service-book-actions"><button class="secondary-btn" type="button" data-export-service-entry="' + entry.id + '">PDF</button>' +
      (canEdit ? ' <button class="secondary-btn" type="button" data-edit-service-entry="' + entry.id + '">Bearbeiten</button>' : '') + '</td></tr>';
  }).join("");
  const editor = canEdit ? '<section class="panel event-create-panel" id="serviceEntryEditor" hidden><div class="panel-header"><h2 id="serviceEntryEditorTitle">Dienstbericht erstellen</h2><button class="secondary-btn" type="button" id="cancelServiceEntry">Schließen</button></div>' +
    '<form id="serviceEntryForm" class="event-form"><input type="hidden" name="id">' +
    '<label>Dienst<select name="event_id" required>' + serviceEventOptions() + '</select></label>' +
    '<label>Thema des Dienstes<input name="topic" maxlength="180" placeholder="z. B. Fahrzeugkunde und Gerätekunde"></label>' +
    '<label class="event-form-wide">Dienstthema und Inhalte<textarea name="entry" rows="4" maxlength="8000" required placeholder="Behandelte Themen, Inhalte und Schwerpunkte …"></textarea></label>' +
    '<label class="event-form-wide">Lernziele<textarea name="learning_objectives" rows="3" maxlength="4000" placeholder="Was sollten die Mitglieder lernen oder können?"></textarea></label>' +
    '<label class="event-form-wide">Durchgeführte Übungen und Aktivitäten<textarea name="activities" rows="3" maxlength="4000" placeholder="Übungen, Stationen und praktische Tätigkeiten …"></textarea></label>' +
    '<label class="event-form-wide">Betreuer und verantwortliche Ausbilder<select name="responsible_user_ids" multiple size="5">' + serviceBookStaffOptions() + '</select><small>Mehrere Personen mit Strg (Windows) bzw. Cmd (Mac) auswählen.</small></label>' +
    '<label class="event-form-wide">Bemerkungen und besondere Vorkommnisse<textarea name="notes" rows="3" maxlength="4000"></textarea></label>' +
    '<div class="event-form-wide"><button class="primary-btn" type="submit" id="saveServiceEntry">Dienstbericht speichern</button> <span id="serviceEntryMessage" class="stat-note" role="status"></span></div></form></section>' : "";
  return heading("DIENSTBUCH", "Digitales Dienstbuch", "Dienstinhalte, Lernziele, verantwortliche Ausbilder und Dienstberichte dokumentieren.", canEdit ? '<button class="primary-btn" id="addServiceEntry">＋ Dienstbericht erstellen</button>' : '') +
    editor + '<section class="panel"><div class="panel-header"><h2>Dienstberichte</h2><span class="status gray">' + serviceBookEntries.length + ' Einträge</span></div><div class="table-wrap"><table><thead><tr><th>DATUM</th><th>DIENST / THEMA</th><th>INHALTE</th><th>VERANTWORTLICHE</th><th>AKTION</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="5">Noch keine Dienstberichte vorhanden.</td></tr>') + '</tbody></table></div></section>';
}
function exportServiceBookPdf(entryId) {
  const entry = serviceBookEntries.find(item => String(item.id) === String(entryId));
  if (!entry) return;
  const event = allEvents.find(item => String(item.id) === String(entry.event_id)) || entry.events || {};
  const responsible = (entry.responsible_user_ids || []).map(id => profiles.find(p => String(p.id) === String(id)))
    .filter(Boolean).map(p => p.display_name || p.username).join(", ");
  const present = attendanceRows.filter(row => String(row.event_id) === String(entry.event_id) && ["present","late"].includes(row.status))
    .map(row => [row.members?.first_name, row.members?.last_name].filter(Boolean).join(" ")).filter(Boolean);
  const esc = value => escapeHtml(String(value || "—")).replace(/\n/g, "<br>");
  const popup = window.open("", "_blank");
  if (!popup) { window.alert("Der PDF-Export wurde vom Browser blockiert. Bitte Pop-ups für JF Manager erlauben."); return; }
  const section = (label, value) => value ? '<section><h2>' + label + '</h2><p>' + esc(value) + '</p></section>' : "";
  popup.document.open();
  popup.document.write('<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Dienstbericht – ' + escapeHtml(entry.topic || event.title || "Dienst") + '</title><style>body{font:14px Arial,sans-serif;color:#1f2937;max-width:850px;margin:36px auto;padding:0 28px}header{border-bottom:3px solid #315d91;padding-bottom:16px;margin-bottom:24px}h1{font-size:25px;margin:0 0 8px}h2{font-size:15px;color:#315d91;border-bottom:1px solid #d5deea;padding-bottom:5px}p{line-height:1.6;white-space:normal}.meta{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:18px 0}.meta div{background:#f3f6fa;padding:10px}.meta strong{display:block;font-size:11px;color:#64748b;margin-bottom:4px}section{margin:22px 0}.foot{margin-top:42px;border-top:1px solid #cbd5e1;padding-top:12px;color:#64748b;font-size:11px}@media print{body{margin:0 auto;padding:0 10mm}button{display:none}}</style></head><body><header><h1>Dienstbericht – Jugendfeuerwehr</h1><div>' + escapeHtml(entry.topic || event.title || "Dienst") + '</div></header>' +
    '<div class="meta"><div><strong>DATUM</strong>' + escapeHtml(formatDate(event.starts_at || entry.created_at)) + '</div><div><strong>DIENST</strong>' + escapeHtml(event.title || "—") + '</div><div><strong>VERANTWORTLICHE</strong>' + escapeHtml(responsible || "—") + '</div><div><strong>TEILNEHMENDE</strong>' + present.length + ' anwesend / verspätet</div></div>' +
    section("Dienstthemen und Inhalte", entry.entry) + section("Lernziele", entry.learning_objectives) + section("Durchgeführte Übungen und Aktivitäten", entry.activities) + section("Bemerkungen und besondere Vorkommnisse", entry.notes) +
    (present.length ? section("Anwesende Mitglieder", present.join(", ")) : "") + '<div class="foot">Erstellt mit JF Manager · ' + escapeHtml(new Date().toLocaleString("de-DE")) + '</div><script>window.addEventListener("load",()=>window.print());<\/script></body></html>');
  popup.document.close();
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
  return '<section class="panel"><div class="panel-header"><h2>' + escapeHtml(title) + '</h2><span class="status gray">JF Digital · Live</span></div><div class="table-wrap"><table><thead><tr>' + headers.map(h => h === "__CLOTHING_SELECT_ALL__" ? '<th><input type="checkbox" id="clothingSelectAll" aria-label="Alle Bekleidungsstücke auswählen" title="Alle auswählen"></th>' : '<th>' + escapeHtml(h) + '</th>').join("") + '</tr></thead><tbody>' +
    (rows.length ? rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join("") + '</tr>').join("") : '<tr><td colspan="' + headers.length + '">' + escapeHtml(empty) + '</td></tr>') +
    '</tbody></table></div></section>';
}
function awardsView() {
  const canManage = hasManagerActionPermission(currentProfile?.role, "awards", "verwalten", ['admin','jf_wart','jf_stellvertreter']);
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
  const canManage = hasManagerActionPermission(currentProfile?.role, "groups", "verwalten", ['admin','leader','jf_wart','jf_stellvertreter','betreuer']);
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
  const canManage = hasManagerActionPermission(currentProfile?.role, "lockers", "verwalten", ['admin','leader','jf_wart','jugendsprecher','betreuer']);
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
  const canManage = hasManagerActionPermission(currentProfile?.role, "planning", "verwalten", ['admin','jf_wart','jf_stellvertreter','jugendsprecher','stv_jugendsprecher']);
  const rows = [...allEvents].sort((a,b)=>new Date(b.starts_at)-new Date(a.starts_at)).map(e => [formatDate(e.starts_at), escapeHtml(e.title), escapeHtml(formatTime(e.starts_at)+(e.ends_at?'–'+formatTime(e.ends_at):'')), escapeHtml(e.location||'—'), e.cancelled_at ? badge('Abgesagt','amber') : badge(new Date(e.starts_at) < new Date() ? 'Durchgeführt' : 'Geplant', new Date(e.starts_at) < new Date() ? 'gray' : 'green'), ...(canManage ? ['<button class="secondary-btn" data-edit-event="' + e.id + '">Bearbeiten</button>'] : [])]);
  return heading("STAMMDATEN", "Dienste", "Alle gespeicherten Dienste und Termine aus der gemeinsamen JF Digital-Terminverwaltung.", canManage ? '<button class="primary-btn" data-open-planning>＋ Neuen Dienst erstellen</button>' : '') +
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
  const canManage = hasManagerActionPermission(currentProfile?.role, "planning", "verwalten", ["admin", "jf_wart", "jf_stellvertreter"]);
  const today = new Date().toISOString().slice(0,10);
  const current = serviceYears.find(x => !x.is_archived && x.start_date <= today && x.end_date >= today);
  const rows = serviceYears.map(x => [
    escapeHtml(x.title || String(x.year)),
    escapeHtml(String(x.start_date || "—") + " bis " + String(x.end_date || "—")),
    x.id === current?.id ? badge("Aktuelles Dienstjahr", "green") : badge(x.is_archived ? "Archiviert" : "Geplant", x.is_archived ? "gray" : "blue"),
    ...(canManage ? ['<button class="secondary-btn" data-edit-service-year="' + escapeHtml(x.id) + '">Bearbeiten</button>'] : [])
  ]);
  return heading("DIENSTVERWALTUNG", "Dienstjahre", "Start- und Enddatum festlegen. Dienste und alle daran verknüpften Anwesenheiten, Fehlzeiten, Dienstbuch- und Fegedienstdaten werden automatisch dem passenden Dienstjahr zugeordnet.",
    canManage ? '<button class="primary-btn" id="addServiceYear">＋ Dienstjahr anlegen</button>' : "") +
    (current ? '<section class="panel"><strong>Aktuelles Dienstjahr:</strong> ' + escapeHtml(current.title || current.year) + ' · ' + escapeHtml(current.start_date) + ' bis ' + escapeHtml(current.end_date) + '</section>' : '<section class="panel"><strong>Kein aktuelles Dienstjahr eingerichtet.</strong> Lege einen Zeitraum an, der das heutige Datum umfasst.</section>') +
    (canManage ? '<section class="panel event-create-panel" id="serviceYearEditor" hidden><div class="panel-header"><h2 id="serviceYearEditorTitle">Dienstjahr anlegen</h2><button class="secondary-btn" type="button" id="cancelServiceYearEdit">Schließen</button></div><form id="serviceYearForm" class="event-form"><input type="hidden" name="id"><label>Jahr / Kennung<input name="year" type="number" min="2000" max="2100" required></label><label>Bezeichnung<input name="title" maxlength="120" placeholder="z. B. Dienstjahr 2026/2027"></label><label>Startdatum<input name="start_date" type="date" required></label><label>Enddatum<input name="end_date" type="date" required></label><label class="event-form-wide">Status<select name="is_archived"><option value="false">Aktiv / automatisch gültig</option><option value="true">Archiviert</option></select></label><div class="event-form-wide"><button class="primary-btn" type="submit" id="saveServiceYearButton">Dienstjahr speichern</button> <span id="serviceYearFormMessage" class="stat-note" role="status"></span></div></form></section>' : "") +
    tablePanel("Dienstjahre und Archiv", ["BEZEICHNUNG", "ZEITRAUM", "STATUS", ...(canManage ? ["AKTION"] : [])], rows, "Noch keine Dienstjahre angelegt.");
}
function equipmentView() {
  const rows = clothingItems.map(x => [escapeHtml(x.item), escapeHtml(x.size || "—"), escapeHtml(x.locker_number || "—"), escapeHtml(x.members ? [x.members.first_name,x.members.last_name].filter(Boolean).join(" ") : "—"), escapeHtml(x.status || "—"), escapeHtml(x.qr_code || "—")]);
  const movementRows = clothingMovements.map(x => [formatDate(x.created_at), escapeHtml(x.clothing_item || "—"), escapeHtml(x.action || "—"), escapeHtml(x.previous_locker_number || "—"), escapeHtml(x.new_locker_number || "—"), escapeHtml(x.performed_by_label || "—")]);
  return heading("ORGANISATION", "Material & Ausrüstung", "Ausrüstungsbestand und Bewegungsverlauf aus den bestehenden JF Digital-Tabellen.") +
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
  const canManage=hasManagerActionPermission(currentProfile?.role,"clothing","verwalten",["admin","leader","jf_wart","jf_stellvertreter","betreuer","jugendsprecher"]);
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
  const canManage=hasManagerActionPermission(currentProfile?.role,"clothing","bearbeiten",["admin","jf_wart","jf_stellvertreter","betreuer"]);
  const rows=clothingReports.map(r=>{
    const name=[r.members?.first_name,r.members?.last_name].filter(Boolean).join(" ")||"—";
    const reason=({too_small:"Zu klein",too_large:"Zu groß",lost:"Verloren gegangen",damaged:"Beschädigt"}[r.reason]||r.reason);
    const status=({new:"Neu",in_progress:"In Bearbeitung",completed:"Erledigt"}[r.status]||r.status);
    return '<tr><td>'+formatDate(r.created_at)+'</td><td>'+escapeHtml(name)+'</td><td>'+escapeHtml(r.clothing?.item||"—")+(r.clothing?.size?' · '+escapeHtml(r.clothing.size):"")+'</td><td><strong>'+escapeHtml(reason)+'</strong>'+(r.description?'<small style="display:block;color:var(--muted)">'+escapeHtml(r.description)+'</small>':"")+'</td><td>'+badge(status,r.status==="completed"?"green":r.status==="in_progress"?"blue":"amber")+'</td><td>'+(canManage?'<button class="secondary-btn" type="button" data-edit-clothing-report="'+escapeHtml(r.id)+'">Meldung bearbeiten</button>':"Nur lesbar")+'</td></tr>';
  }).join("");
  const createAction=canManage?'<button class="primary-btn" type="button" id="addClothingReport">＋ Anfrage erstellen</button>':"";
  const memberOptions=members.filter(m=>!m.leave_date).map(m=>'<option value="'+escapeHtml(m.id)+'">'+escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" "))+'</option>').join("");
  const clothingOptions='';
  return heading("MODULE","Bekleidungsanfragen","Eingegangene Meldungen zu Größe, Verlust und Beschädigung prüfen und bearbeiten.",createAction)+
    '<section class="panel clothing-reports-panel"><div class="panel-header clothing-reports-header"><div><h2>Eingegangene Anfragen</h2><p>Alle Meldungen aus JF Digital zentral prüfen und bearbeiten.</p></div><span class="status gray">'+clothingReports.filter(r=>r.status!=="completed").length+' offen</span></div><div class="table-wrap"><table><thead><tr><th>GEMELDET</th><th>MITGLIED</th><th>KLEIDUNG</th><th>MELDUNG</th><th>STATUS</th><th>BEARBEITUNG</th></tr></thead><tbody>'+(rows||'<tr><td colspan="6">Noch keine Bekleidungsanfragen vorhanden.</td></tr>')+'</tbody></table></div></section>'+
    (canManage?'<div class="ticket-modal-backdrop" id="clothingReportModal" hidden><section class="ticket-modal" role="dialog" aria-modal="true" aria-labelledby="clothingReportTitle"><div class="ticket-modal-header"><div><div class="eyebrow">BEKLEIDUNGSANFRAGE</div><h2 id="clothingReportTitle">Anfrage bearbeiten</h2></div><button class="secondary-btn" type="button" id="closeClothingReport">Schließen</button></div><form id="clothingReportForm"><div class="ticket-modal-content"><p id="clothingReportSummary" class="stat-note"></p><label>Status<select name="status" required><option value="new">Neu</option><option value="in_progress">In Bearbeitung</option><option value="completed">Erledigt</option></select></label><label style="display:block;margin-top:14px">Bearbeitungsvermerk<textarea name="resolution_note" rows="4" maxlength="4000" placeholder="z. B. Ersatz bestellt, neue Größe ausgegeben …"></textarea></label><p id="clothingReportMessage" class="stat-note" role="status"></p></div><div class="ticket-modal-footer"><button class="secondary-btn" type="button" id="cancelClothingReport">Abbrechen</button><button class="primary-btn" type="submit" id="saveClothingReport">Änderungen speichern</button></div></form></section></div>'+
    '<div class="ticket-modal-backdrop" id="createClothingReportModal" hidden><section class="ticket-modal" role="dialog" aria-modal="true" aria-labelledby="createClothingReportTitle"><div class="ticket-modal-header"><div><div class="eyebrow">NEUE BEKLEIDUNGSANFRAGE</div><h2 id="createClothingReportTitle">Anfrage erstellen</h2></div><button class="secondary-btn" type="button" id="closeCreateClothingReport">Schließen</button></div><form id="createClothingReportForm"><div class="ticket-modal-content event-form"><label>Mitglied<select name="member_id" required><option value="">Mitglied auswählen …</option>'+memberOptions+'</select></label><label>Bekleidungsstück<select name="clothing_id" required><option value="">Bekleidung auswählen …</option>'+clothingOptions+'</select></label><label>Meldungsgrund<select name="reason" required><option value="">Grund auswählen …</option><option value="too_small">Zu klein</option><option value="too_large">Zu groß</option><option value="lost">Verloren gegangen</option><option value="damaged">Beschädigt</option></select></label><label class="event-form-wide">Beschreibung<textarea name="description" rows="4" maxlength="4000" placeholder="Weitere Angaben zur Anfrage …"></textarea></label><p class="event-form-wide stat-note" id="createClothingReportMessage" role="status"></p></div><div class="ticket-modal-footer"><button class="secondary-btn" type="button" id="cancelCreateClothingReport">Abbrechen</button><button class="primary-btn" type="submit" id="saveNewClothingReport">Anfrage speichern</button></div></form></section></div>':"");
}

function wireClothingReports() {
  const canReview=["admin","jf_wart","jf_stellvertreter","betreuer"].includes(currentProfile?.role);
  if(!canReview)return;
  const modal=document.getElementById("clothingReportModal");
  const form=document.getElementById("clothingReportForm");
  const createModal=document.getElementById("createClothingReportModal");
  const createForm=document.getElementById("createClothingReportForm");
  const memberSelect=createForm?.elements.member_id;
  const clothingSelect=createForm?.elements.clothing_id;
  if(memberSelect&&clothingSelect){
    memberSelect.addEventListener("change",()=>{
      const memberId=String(memberSelect.value||"");
      clothingSelect.innerHTML='<option value="">'+(memberId?"Bekleidung auswählen …":"Zuerst Mitglied auswählen …")+'</option>';
      clothingSelect.disabled=!memberId;
      if(!memberId)return;
      const assignedItems=clothingItems.filter(item=>String(item.member_id)===memberId);
      assignedItems.forEach(item=>{
        const option=document.createElement("option");
        option.value=String(item.id);
        option.textContent=item.item+(item.size?" · "+item.size:"");
        clothingSelect.appendChild(option);
      });
      if(!assignedItems.length){
        clothingSelect.innerHTML='<option value="">Diesem Mitglied ist keine Bekleidung zugeordnet</option>';
      }
    });
    clothingSelect.disabled=true;
  }
  const closeCreate=()=>{if(createModal)createModal.hidden=true;};
  document.getElementById("addClothingReport")?.addEventListener("click",()=>{
    if(!createForm||!createModal)return;
    createForm.reset();
    if(clothingSelect){clothingSelect.innerHTML='<option value="">Zuerst Mitglied auswählen …</option>';clothingSelect.disabled=true;}
    document.getElementById("createClothingReportMessage").textContent="";
    createModal.hidden=false;
  });
  ["closeCreateClothingReport","cancelCreateClothingReport"].forEach(id=>document.getElementById(id)?.addEventListener("click",closeCreate));
  if(createModal)createModal.addEventListener("click",event=>{if(event.target===createModal)closeCreate();});
  if(createForm)createForm.addEventListener("submit",async event=>{
    event.preventDefault();
    const button=document.getElementById("saveNewClothingReport");
    const message=document.getElementById("createClothingReportMessage");
    const values=new FormData(createForm);
    const selectedMemberId=String(values.get("member_id")||"");
    const selectedClothingId=String(values.get("clothing_id")||"");
    const selectedClothing=clothingItems.find(item=>String(item.id)===selectedClothingId&&String(item.member_id)===selectedMemberId);
    if(!selectedMemberId||!selectedClothing){
      message.textContent="Bitte wähle ein Mitglied und ausschließlich ein diesem Mitglied zugeordnetes Kleidungsstück aus.";
      return;
    }
    button.disabled=true;message.textContent="Anfrage wird gespeichert …";
    const {error}=await supabase.from("clothing_reports").insert({
      member_id:String(values.get("member_id")||""),
      clothing_id:String(values.get("clothing_id")||""),
      reason:String(values.get("reason")||""),
      description:String(values.get("description")||"").trim()||null,
      status:"new",
      created_by:activeUserId
    });
    if(error){message.textContent="Erstellen fehlgeschlagen: "+error.message;button.disabled=false;return;}
    await loadData();
    renderModule("clothingReports");
  });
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
    renderModule("clothingReports");
  });
}
function documentsView() {
  const rows = documents.map(d => {
    const url = safeExternalUrl(d.url);
    return [escapeHtml(d.title), escapeHtml(d.description || "—"), escapeHtml(d.audience || "—"), formatDate(d.created_at), url ? '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">Öffnen</a>' : "—"];
  });
  return heading("ORGANISATION", "Dokumente", "Dokumente aus public.documents. Die Sichtbarkeit richtet sich nach der in JF Digital hinterlegten Zielgruppe.") +
    tablePanel("Dokumentenablage", ["TITEL", "BESCHREIBUNG", "ZIELGRUPPE", "ERSTELLT", "LINK"], rows);
}
function legacyReportsView() {
  return heading("AUSWERTUNGEN", "Auswertungen", "Statistiken zu Mitgliedern, Diensten und Anwesenheit aus bis zu 1.000 zuletzt geladenen Anwesenheitseinträgen erstellen und als PDF ausgeben.") +
    '<section class="panel"><div class="panel-header"><h2>Auswertung konfigurieren</h2><span class="status gray">Live-Daten aus JF Digital</span></div><div class="event-form">' +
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
function legacyWireReports() {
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
    (isAdmin ? '<section class="panel"><div class="panel-header"><h2 id="maintenancePeriodFormTitle">Wartungszeitraum erstellen</h2></div><form id="maintenancePeriodForm" class="event-form">' +
      '<label>Bezeichnung<input name="title" required maxlength="120" placeholder="z. B. Systemupdate"></label>' +
      '<label>Beginn<input name="starts_at" type="datetime-local" required></label>' +
      '<label>Ende<input name="ends_at" type="datetime-local" required></label>' +
      '<label class="event-form-wide">Hinweis<input name="message" maxlength="500" placeholder="Währenddessen ist die Anmeldung für reguläre Konten gesperrt."></label>' +
      '<div class="event-form-wide"><button class="primary-btn" id="maintenancePeriodSubmit" type="submit">Zeitraum speichern</button> <button class="secondary-btn" id="maintenancePeriodCancel" type="button" hidden>Bearbeitung abbrechen</button> <span id="maintenancePeriodMessage" class="stat-note" role="status"></span></div></form></section>' +
      '<section class="panel"><div class="panel-header"><h2>Geplante Wartungszeiträume</h2></div><div class="table-wrap"><table><thead><tr><th>ZEITRAUM</th><th>BEGINN</th><th>ENDE</th><th>HINWEIS</th><th>AKTIONEN</th></tr></thead><tbody id="maintenancePeriodsTable"><tr><td colspan="5">Wartungszeiträume werden geladen …</td></tr></tbody></table></div></section>' : '');
}
function accountsView() {
  if (currentProfile?.role !== "admin") return heading("ADMINISTRATION","Accounts","Die Kontoverwaltung ist Administratoren vorbehalten.") + '<section class="panel"><div class="notice">Keine Berechtigung.</div></section>';
  const memberOptions = members.filter(m=>!m.auth_user_id).map(m=>'<option value="' + escapeHtml(m.id) + '">' + escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" ")) + '</option>').join("");
  const roleOptions = '<option value="" selected disabled>Rolle auswählen …</option>' + juvisAccountRoles.filter(([key])=>key!=="leader").map(([key,label])=>'<option value="' + key + '">' + label + '</option>').join("");
  const eligible = profiles.filter(p => managerRoles.includes(p.role) && p.is_active !== false);
  const pinOptions = eligible.map(p => '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.display_name || p.username || p.id) + ' · ' + escapeHtml(p.role) + '</option>').join("");
  return heading("ADMINISTRATION","Accounts & Zugänge","JF Digital-Benutzerkonten erstellen, aktivieren, deaktivieren und löschen. Ein JF-Manager-Zugang wird nur mit ausdrücklicher Freigabe und persönlichem PIN eingerichtet.") +
    '<section class="panel"><div class="panel-header"><h2>Neues JF-Digital-Konto erstellen</h2><span class="status gray">JF Digital-Konto</span></div>' +
    '<form id="accountCreateForm" class="event-form">' +
    '<label>Anzeigename<input name="display_name" required minlength="2" maxlength="100" placeholder="Vorname Nachname"></label>' +
    '<label>Benutzername<input name="username" required minlength="3" maxlength="30" pattern="[A-Za-z0-9._-]+" placeholder="benutzername"></label>' +
    '<label>E-Mail-Adresse<input name="email" type="email" required maxlength="254"></label>' +
    '<label>Startpasswort<input name="password" type="password" required minlength="10" maxlength="256" autocomplete="new-password"></label>' +
    '<label>JF Digital-Rolle<select name="role" id="accountRole" required>' + roleOptions + '</select></label>' +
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
    button.disabled=true;message.textContent="JF Digital-Benutzerkonto wird erstellt …";
    try{
      const {data,error}=await supabase.functions.invoke("juvis-admin-create-user",{body:payload});
      if(error||!data?.success)throw new Error(data?.error||error?.message||"Konto konnte nicht erstellt werden.");
      if(managerEnabled){
        const {data:pinData,error:pinError}=await supabase.functions.invoke("jf-manager-pin-auth",{body:{action:"set_pin",user_id:data.user_id,pin:managerPin}});
        if(pinError||!pinData?.success)throw new Error("JF Digital-Konto wurde erstellt, aber der JF-Manager-PIN konnte nicht eingerichtet werden: "+(pinData?.error||pinError?.message||"Unbekannter Fehler"));
      }
      form.reset();updateFields();message.textContent=managerEnabled?"Konto erstellt und JF Manager ausdrücklich freigeschaltet.":"JF Digital-Konto erstellt. JF Manager bleibt gesperrt, bis Freigabe und PIN eingerichtet werden.";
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
function buildPermissionMatrix(scope, roles, modules, labels) {
  const rows = roles.map(role => modules.map(([moduleKey,moduleLabel]) => {
    const cells = permissionActions.map(([actionKey,actionLabel]) => {
      const key = scope + "." + moduleKey + "." + actionKey;
      const row = rolePermissions.find(p => p.role === role && p.permission_key === key);
      const legacyKey = ({awards:"members",groups:"members",lockers:"equipment",modules:"dashboard",tasks:"dashboard",clothing:"dashboard",lockerInspection:"dashboard",pager:"dashboard"})[moduleKey] || moduleKey;
      const legacy = scope === "jf_manager" && actionKey === "sehen"
        ? rolePermissions.find(p => p.role === role && p.permission_key === legacyKey && p.enabled === true)
        : null;
      const checked = role === "admin" || row?.enabled === true || (!row && !!legacy && actionKey === "sehen");
      const disabled = role === "admin";
      return '<td><label class="role-permission-cell" title="' + escapeHtml(actionLabel) + '"><input type="checkbox" data-role-permission="' + escapeHtml(role + ":" + key) + '" ' + (checked ? "checked" : "") + (disabled ? " disabled" : "") + ' aria-label="' + escapeHtml(labels[role] || role) + ' – ' + escapeHtml(moduleLabel) + ' – ' + escapeHtml(actionLabel) + '"></label></td>';
    }).join("");
    return '<tr><th>' + escapeHtml(labels[role] || role) + '</th><td class="permission-module-name">' + escapeHtml(moduleLabel) + '</td>' + cells + '</tr>';
  })).flat().join("");
  return '<div class="table-wrap"><table class="permissions-table permissions-matrix"><thead><tr><th>ROLLE</th><th>BEREICH</th>' +
    permissionActions.map(([,label]) => '<th>' + escapeHtml(label) + '</th>').join("") +
    '</tr></thead><tbody>' + rows + '</tbody></table></div>';
}
function rolesView() {
  if (currentProfile?.role !== "admin") return heading("ADMINISTRATION","Rechte & Rollen","Nur Administratoren dürfen Rollenrechte konfigurieren.") + '<section class="panel"><div class="notice">Keine Berechtigung.</div></section>';
  return heading("ADMINISTRATION","Rechte & Rollen","Wähle zuerst eine Rolle und anschließend das System und den Bereich, dessen Berechtigungen du einstellen möchtest.") +
    '<section class="panel role-permissions-workspace" id="rolePermissionsWorkspace"><div id="rolePermissionsWizard"></div></section>';
}
function chatView() {
  return heading("KOMMUNIKATION", "Chat", "Einzel- und Gruppenunterhaltungen aus JF Digital. Nachrichten werden gemeinsam in JF Digital gespeichert und in Echtzeit synchronisiert.") +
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

function reportsView() {
  const validAttendance=attendanceRows.filter(row=>row.member_id&&row.event_id);
  const years=[...new Set([...allEvents.map(e=>new Date(e.starts_at).getFullYear()),...validAttendance.map(r=>new Date(r.events?.starts_at||r.created_at).getFullYear())].filter(Number.isFinite))].sort((a,b)=>b-a);
  const selectedYear=String(new Date().getFullYear());
  const membersOptions=members.map(m=>'<option value="'+escapeHtml(m.id)+'">'+escapeHtml([m.first_name,m.last_name].filter(Boolean).join(" "))+'</option>').join("");
  return heading("AUSWERTUNGEN","Statistiken & Analysen","Mitgliederentwicklung, Dienstbeteiligung und individuelle Leistungsübersichten.")+
    '<section class="panel reports-filter-panel"><div class="panel-header"><h2>Auswertung filtern</h2><span class="stat-note">Filter gelten für die dargestellten Kennzahlen</span></div><div class="reports-filters">'+
    '<label>Zeitraum<select id="reportsYear"><option value="all">Gesamter Zeitraum</option>'+years.map(y=>'<option value="'+y+'" '+(String(y)===selectedYear?'selected':'')+'>'+y+'</option>').join("")+'</select></label>'+
    '<label>Mitglied<select id="reportsMember"><option value="all">Alle Mitglieder</option>'+membersOptions+'</select></label>'+
    '</div></section><div class="toolbar reports-actions"><button class="primary-btn" type="button" id="reportsPrint">Drucken / PDF speichern</button></div><div id="reportsContent"></div>';
}
function reportsBarChart(title,labels,values,formatValue=(v)=>String(v)) {
  const max=Math.max(1,...values);
  return '<section class="panel reports-chart-panel"><div class="panel-header"><h2>'+escapeHtml(title)+'</h2></div><div class="reports-bars">'+
    (labels.length?labels.map((label,i)=>'<div class="reports-bar-row"><span class="reports-bar-label" title="'+escapeHtml(label)+'">'+escapeHtml(label)+'</span><span class="reports-bar-track"><span class="reports-bar-fill" style="width:'+Math.max(values[i]>0?2:0,values[i]/max*100)+'%"></span></span><strong>'+escapeHtml(formatValue(values[i]))+'</strong></div>').join(""):'<p class="empty-note">Für diesen Zeitraum liegen keine Daten vor.</p>')+
    '</div></section>';
}
function reportsStat(label,value,note,symbol) {
  return '<div class="stat-card"><div class="stat-top"><span>'+escapeHtml(label)+'</span><span class="stat-symbol">'+symbol+'</span></div><div class="stat-value">'+escapeHtml(String(value))+'</div><div class="stat-note">'+escapeHtml(note)+'</div></div>';
}
function wireReports() {
  const yearSelect=document.getElementById("reportsYear"),memberSelect=document.getElementById("reportsMember"),target=document.getElementById("reportsContent");
  if(!yearSelect||!memberSelect||!target)return;
  document.getElementById("reportsPrint")?.addEventListener("click",()=>window.print());
  const draw=()=>{
    const year=yearSelect.value,memberId=memberSelect.value;
    const inYear=value=>{if(year==="all")return true;const d=new Date(value);return Number.isFinite(d.getTime())&&d.getFullYear()===Number(year);};
    const scopedMembers=(memberId==="all"?members:members.filter(m=>String(m.id)===memberId)).filter(m=>year==="all"||((!m.join_date||m.join_date<=year+"-12-31")&&(!m.leave_date||m.leave_date>=year+"-01-01")));
    const scopedAttendance=attendanceRows.filter(r=>scopedMembers.some(m=>String(m.id)===String(r.member_id))&&inYear(r.events?.starts_at||r.created_at));
    const scopedEvents=allEvents.filter(e=>inYear(e.starts_at)&&!e.cancelled_at);
    const present=scopedAttendance.filter(r=>["present","late"].includes(r.status)).length;
    const absent=scopedAttendance.filter(r=>r.status==="absent").length;
    const excused=scopedAttendance.filter(r=>r.status==="excused").length;
    const participation=scopedAttendance.length?Math.round(present/scopedAttendance.length*100):0;

    const monthly=Array.from({length:12},(_,i)=>({label:new Date(2000,i,1).toLocaleDateString("de-DE",{month:"short"}),total:0,attended:0}));
    scopedAttendance.forEach(r=>{const d=new Date(r.events?.starts_at||r.created_at);if(Number.isFinite(d.getTime())){monthly[d.getMonth()].total++;if(["present","late"].includes(r.status))monthly[d.getMonth()].attended++;}});
    const ageGroups=[["Unter 10",0],["10–12",0],["13–15",0],["16–18",0],["Über 18",0],["Ohne Geburtsdatum",0]];
    const referenceDate=year==="all"?new Date():new Date(Number(year),11,31);
    scopedMembers.forEach(m=>{if(!m.birth_date){ageGroups[5][1]++;return;}const b=new Date(m.birth_date);let age=referenceDate.getFullYear()-b.getFullYear();if(referenceDate.getMonth()<b.getMonth()||(referenceDate.getMonth()===b.getMonth()&&referenceDate.getDate()<b.getDate()))age--;const index=age<10?0:age<=12?1:age<=15?2:age<=18?3:4;ageGroups[index][1]++;});
    const groupCounts=serviceGroups.map(g=>({name:g.name,count:serviceGroupMembers.filter(x=>String(x.group_id)===String(g.id)&&scopedMembers.some(m=>String(m.id)===String(x.member_id))).length})).filter(g=>g.count);
    let html='<div class="stats-grid reports-stats">'+reportsStat("Mitglieder",scopedMembers.length,"Ausgewählte Mitglieder","♙")+reportsStat("Dienste",scopedEvents.length,"Im gewählten Zeitraum","▦")+reportsStat("Dienstbeteiligung",participation+" %",present+" anwesend / verspätet","✓")+reportsStat("Fehlzeiten",absent+excused,absent+" unentschuldigt · "+excused+" entschuldigt","!")+ '</div>';
    if(memberId!=="all"){
      const m=scopedMembers[0],memberAttendance=scopedAttendance;
      const memberAwards=awards.filter(a=>String(a.member_id)===memberId&&inYear(a.awarded_on));
      const memberEvents=new Set(memberAttendance.map(r=>r.event_id)).size;
      const joined=m?.join_date?formatDate(m.join_date):"Nicht hinterlegt";
      html+='<section class="panel"><div class="panel-header"><h2>Mitgliederprofil · '+escapeHtml([m?.first_name,m?.last_name].filter(Boolean).join(" "))+'</h2></div><div class="reports-profile-grid"><div><span>Eintritt</span><strong>'+escapeHtml(joined)+'</strong></div><div><span>Geburtsdatum</span><strong>'+escapeHtml(m?.birth_date?formatDate(m.birth_date):"Nicht hinterlegt")+'</strong></div><div><span>Erfasste Dienste</span><strong>'+memberEvents+'</strong></div><div><span>Abzeichen / Nachweise</span><strong>'+memberAwards.length+'</strong></div></div></section>';
      html+=reportsBarChart("Persönliche Dienstbeteiligung",["Anwesend","Verspätet","Entschuldigt","Unentschuldigt"],[memberAttendance.filter(r=>r.status==="present").length,memberAttendance.filter(r=>r.status==="late").length,excused,absent]);
      html+='<section class="panel"><div class="panel-header"><h2>Erreichte Abzeichen und Leistungsnachweise</h2></div><div class="table-wrap"><table><thead><tr><th>BEZEICHNUNG</th><th>DATUM</th><th>BEMERKUNG</th></tr></thead><tbody>'+ (memberAwards.map(a=>'<tr><td>'+escapeHtml(a.title)+'</td><td>'+escapeHtml(a.awarded_on?formatDate(a.awarded_on):"—")+'</td><td>'+escapeHtml(a.notes||"—")+'</td></tr>').join("")||'<tr><td colspan="3">Keine Nachweise im gewählten Zeitraum.</td></tr>')+'</tbody></table></div></section>';
      html+=reportsBarChart("Monatliche Dienstbeteiligung",monthly.map(x=>x.label),monthly.map(x=>x.total?Math.round(x.attended/x.total*100):0),v=>v+" %");
    } else {
      const entries=members.map(m=>{const rows=scopedAttendance.filter(r=>String(r.member_id)===String(m.id));const attended=rows.filter(r=>["present","late"].includes(r.status)).length;return {name:[m.first_name,m.last_name].filter(Boolean).join(" "),id:m.id,attended,total:rows.length,rate:rows.length?Math.round(attended/rows.length*100):0};}).sort((a,b)=>b.rate-a.rate);
      html+='<div class="reports-chart-grid">'+reportsBarChart("Altersstruktur",ageGroups.map(x=>x[0]),ageGroups.map(x=>x[1]))+reportsBarChart("Mitglieder nach Dienstgruppe",groupCounts.map(x=>x.name),groupCounts.map(x=>x.count))+'</div>';
      const memberYears=[...new Set(members.flatMap(m=>[m.join_date?new Date(m.join_date).getFullYear():null,m.leave_date?new Date(m.leave_date).getFullYear():null]).filter(y=>y&&Number.isFinite(y)))].sort((a,b)=>a-b).slice(-8);
      html+=reportsBarChart("Mitgliederentwicklung · Ein- und Austritte",memberYears.map(String),memberYears.map(y=>members.filter(m=>m.join_date&&new Date(m.join_date).getFullYear()===y&&inYear(m.join_date)).length-members.filter(m=>m.leave_date&&new Date(m.leave_date).getFullYear()===y&&inYear(m.leave_date)).length),v=>(v>0?"+":"")+v);
      const awardCounts=new Map();awards.filter(a=>scopedMembers.some(m=>String(m.id)===String(a.member_id))&&inYear(a.awarded_on)).forEach(a=>awardCounts.set(a.title||"Ohne Bezeichnung",(awardCounts.get(a.title||"Ohne Bezeichnung")||0)+1));
      const awardRows=[...awardCounts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8);
      html+=reportsBarChart("Abzeichen und Leistungsnachweise",awardRows.map(x=>x[0]),awardRows.map(x=>x[1]));
      html+='<div class="reports-chart-grid">'+reportsBarChart("Dienstbeteiligung nach Monat",monthly.map(x=>x.label),monthly.map(x=>x.total?Math.round(x.attended/x.total*100):0),v=>v+" %")+reportsBarChart("Anwesenheitsstatus",["Anwesend","Verspätet","Entschuldigt","Unentschuldigt"],[scopedAttendance.filter(r=>r.status==="present").length,scopedAttendance.filter(r=>r.status==="late").length,excused,absent])+'</div>';
      html+='<section class="panel"><div class="panel-header"><h2>Mitgliedervergleich · Dienstbeteiligung</h2></div><div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>ANWESEND / VERSPÄTET</th><th>ERFASSTE DIENSTE</th><th>BETEILIGUNG</th></tr></thead><tbody>'+entries.map(x=>'<tr><td><button class="reports-member-link" type="button" data-report-member="'+escapeHtml(x.id)+'">'+escapeHtml(x.name)+'</button></td><td>'+x.attended+'</td><td>'+x.total+'</td><td><span class="reports-rate"><span style="width:'+x.rate+'%"></span></span> '+x.rate+' %</td></tr>').join("")+'</tbody></table></div></section>';
    }
    target.innerHTML=html;
    target.querySelectorAll("[data-report-member]").forEach(button=>button.addEventListener("click",()=>{memberSelect.value=button.dataset.reportMember;draw();memberSelect.scrollIntoView({behavior:"smooth",block:"center"});}));
  };
  yearSelect.addEventListener("change",draw);memberSelect.addEventListener("change",draw);draw();
}

function simpleView(view) {
  const defaults = {
    equipment: ["ORGANISATION", "Material & Ausrüstung", "Materialbestand, Prüfungen und Ausgaben."],
    reports: ["AUSWERTUNGEN", "Auswertungen", "Kennzahlen, Dienstbeteiligung und Übersichten."],
    settings: ["KONFIGURATION", "Einstellungen", "Einstellungen für den JF Manager."]
  };
  const data = defaults[view] || ["BEREICH", titles[view] || view, "Dieser Bereich wird schrittweise an die gemeinsame Datenbasis angeschlossen."];
  return heading(data[0], data[1], data[2]) + '<section class="panel"><div class="empty-note">Das Modul ist vorbereitet. Die Datenanbindung erfolgt auf Basis der bereits vorhandenen JF Digital-Tabellen – ohne parallele Datenspeicherung.</div></section>';
}
function organisationView() {
  return heading("ORGANISATION", "Organisation", "Material, Auswertungen und organisatorische Ressourcen.") +
    '<div class="quick-grid"><button class="quick-action" data-go="equipment"><b>Material & Ausrüstung</b><small>Bestände, Prüfungen und Ausgaben</small></button><button class="quick-action" data-go="reports"><b>Auswertungen</b><small>Kennzahlen und Übersichten</small></button></div>';
}
function adminHomeView() {
  const tiles = [
    ["jfInfo","JF-Informationen","Name, Logo, Anschrift und Kontaktdaten der Jugendfeuerwehr zentral verwalten.","info"],
    ["moduleSettings","Module verwalten","Zusatzmodule für die gesamte Jugendfeuerwehr aktivieren oder deaktivieren.","modules"],
    ["requiredFields","Pflichtfelder","Verbindliche Angaben für Formulare und Mitgliederverwaltung festlegen.","list-checks"],
    ["roles","Rechte & Rollen","Zugriffsrechte für alle Rollen konfigurieren.","shield-check"],
    ["accounts","Benutzerkonten","Konten, Zugänge und Zuordnungen verwalten.","users"],
    ["maintenance","Wartungsmodus","Wartungsfenster und Systemhinweise steuern.","wrench"]
  ];
  return heading("JF MANAGER · ZENTRALE VERWALTUNG","Administration","Zentrale Vorgaben und Verwaltungsfunktionen für die gesamte Jugendfeuerwehr.") +
    '<div class="admin-settings-grid">' + tiles.map(([key,title,desc,icon]) =>
      '<button class="admin-settings-tile" type="button" data-admin-open="' + key + '"><span class="admin-settings-icon" aria-hidden="true">' + ({info:"ⓘ","list-checks":"☷","shield-check":"◇",users:"♙",wrench:"⚙"}[icon] || "›") + '</span><span class="admin-settings-copy"><strong>' + title + '</strong><small>' + desc + '</small></span><span class="admin-settings-arrow" aria-hidden="true">›</span></button>'
    ).join("") + '</div><p class="settings-help">Änderungen in diesem Bereich wirken zentral für JF Manager beziehungsweise die angebundene JF Digital-Datenbasis.</p>';
}
function moduleSettingsView() {
  if (currentProfile?.role !== "admin") return heading("ADMINISTRATION","Zugriff verweigert","Nur Administratoren dürfen Zusatzmodule verwalten.") + '<section class="panel"><div class="notice">Keine Berechtigung.</div></section>';
  const enabled = appSettings?.module_visibility || {};
  return heading("ADMINISTRATION · ZENTRALE VORGABEN","Module verwalten","Aktiviere nur die Zusatzmodule, die in deiner Jugendfeuerwehr benötigt werden.") +
    '<form class="panel admin-config-form" id="moduleSettingsForm"><div class="panel-header"><div><h2>Zusatzmodule</h2><p>Deaktivierte Module werden aus dem Bereich „Module“ ausgeblendet und sind auch über direkte Navigation nicht erreichbar. Vorhandene Daten bleiben erhalten.</p></div><button class="secondary-btn" type="button" data-admin-open="adminHome">Zur Administration</button></div>' +
    '<div class="admin-field-options">' + configurableModules.map(([key,label,description]) => '<label class="admin-field-option"><input type="checkbox" name="module_visibility" value="' + key + '"' + (enabled[key] === false ? "" : " checked") + '><span><strong>' + label + '</strong><small>' + description + '</small></span></label>').join("") + '</div>' +
    '<div class="admin-config-actions"><button class="primary-btn" type="submit">Moduleinstellungen speichern</button><span id="adminConfigMessage" role="status" aria-live="polite"></span></div></form>';
}
function wireModuleSettings() {
  if (currentProfile?.role !== "admin") return;
  const form = document.getElementById("moduleSettingsForm");
  if (!form) return;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const message = document.getElementById("adminConfigMessage");
    const visibility = Object.fromEntries(configurableModules.map(([key]) => [key, false]));
    form.querySelectorAll('input[name="module_visibility"]:checked').forEach(input => { visibility[input.value] = true; });
    button.disabled = true;
    message.textContent = "Einstellungen werden gespeichert …";
    try {
      const { error } = await supabase.from("app_settings").update({ module_visibility: visibility, updated_by: activeUserId }).eq("organization_id", currentOrganizationId);
      if (error) throw error;
      await loadData();
      message.textContent = "Moduleinstellungen wurden gespeichert.";
      renderSectionNav("modules", "modulesHome");
    } catch (error) {
      message.textContent = "Speichern fehlgeschlagen: " + (error.message || "Unbekannter Fehler");
    } finally {
      button.disabled = false;
    }
  });
}
function adminConfigPlaceholderView(kind) {
  if (currentProfile?.role !== "admin") return heading("ADMINISTRATION","Zugriff verweigert","Nur Administratoren dürfen zentrale Vorgaben ändern.") + '<section class="panel"><div class="notice">Keine Berechtigung.</div></section>';
  if (kind === "jfInfo") return adminOrgSettingsView();
  if (kind === "moduleSettings") return moduleSettingsView();
  const fields = [["first_name","Vorname"],["last_name","Nachname"],["email","E-Mail-Adresse"],["phone","Telefonnummer"],["birth_date","Geburtsdatum"],["join_date","Eintrittsdatum"],["known_position","Funktion"],["locker_number","Spindnummer"]];
  const selected = Array.isArray(appSettings?.required_member_fields) ? appSettings.required_member_fields : ["first_name","last_name"];
  return heading("ADMINISTRATION · ZENTRALE VORGABEN","Pflichtfelder","Lege fest, welche Angaben bei der Mitgliederverwaltung zwingend ausgefüllt werden müssen.") +
    '<form class="panel admin-config-form" id="requiredFieldsForm"><div class="panel-header"><div><h2>Pflichtangaben für Mitglieder</h2><p>Diese Vorgaben gelten zentral für das Anlegen und Bearbeiten von Mitgliedern.</p></div><button class="secondary-btn" type="button" data-admin-open="adminHome">Zur Administration</button></div>' +
    '<div class="admin-field-options">' + fields.map(([key,label]) => '<label class="admin-field-option"><input type="checkbox" name="required_member_fields" value="' + key + '"' + (selected.includes(key) ? " checked" : "") + '><span><strong>' + label + '</strong><small>Mitgliederdaten</small></span></label>').join("") + '</div>' +
    '<div class="admin-config-actions"><button class="primary-btn" type="submit">Pflichtfelder speichern</button><span id="adminConfigMessage" role="status" aria-live="polite"></span></div></form>';
}
function adminOrgSettingsView() {
  const s = appSettings || {};
  return heading("ADMINISTRATION · ZENTRALE VORGABEN","JF-Informationen","Name, Anschrift und Kontaktdaten der Jugendfeuerwehr zentral hinterlegen.") +
    '<form class="panel admin-config-form" id="jfInfoForm"><div class="panel-header"><div><h2>Angaben zur Jugendfeuerwehr</h2><p>Diese Daten bilden die zentrale Organisationsinformation im JF Manager.</p></div><button class="secondary-btn" type="button" data-admin-open="adminHome">Zur Administration</button></div>' +
    '<div class="admin-config-grid">' +
    '<label>Name der Jugendfeuerwehr<input name="jf_name" required maxlength="160" value="' + escapeHtml(s.jf_name || "") + '"></label>' +
    '<label>Kurzname<input name="jf_short_name" maxlength="80" value="' + escapeHtml(s.jf_short_name || "") + '"></label>' +
    '<label class="admin-field-wide">Straße und Hausnummer<input name="street" maxlength="180" value="' + escapeHtml(s.street || "") + '"></label>' +
    '<label>Postleitzahl<input name="postal_code" maxlength="20" value="' + escapeHtml(s.postal_code || "") + '"></label>' +
    '<label>Ort<input name="city" maxlength="120" value="' + escapeHtml(s.city || "") + '"></label>' +
    '<label>Telefon<input name="phone" type="tel" maxlength="60" value="' + escapeHtml(s.phone || "") + '"></label>' +
    '<label>E-Mail<input name="email" type="email" maxlength="255" value="' + escapeHtml(s.email || "") + '"></label>' +
    '<label>Webseite<input name="website" type="url" maxlength="500" placeholder="https://" value="' + escapeHtml(s.website || "") + '"></label>' +
    '<label class="admin-field-wide">Logo-URL<input name="logo_url" type="url" maxlength="1000" placeholder="https://" value="' + escapeHtml(s.logo_url || "") + '"><small>Öffentlich erreichbare Bildadresse.</small></label>' +
    '</div><div class="admin-config-actions"><button class="primary-btn" type="submit">JF-Informationen speichern</button><span id="adminConfigMessage" role="status" aria-live="polite"></span></div></form>';
}
function wireAdminSettings(kind) {
  if (currentProfile?.role !== "admin") return;
  const form = document.getElementById(kind === "jfInfo" ? "jfInfoForm" : "requiredFieldsForm");
  if (!form) return;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const message = document.getElementById("adminConfigMessage");
    button.disabled = true;
    message.textContent = "Wird gespeichert …";
    let payload;
    if (kind === "jfInfo") {
      const f = new FormData(form);
      payload = Object.fromEntries(["jf_name","jf_short_name","street","postal_code","city","phone","email","website","logo_url"].map(key => [key, String(f.get(key) || "").trim() || null]));
      payload.jf_name = String(f.get("jf_name") || "").trim();
    } else {
      const selected = [...form.querySelectorAll('input[name="required_member_fields"]:checked')].map(input => input.value);
      if (!selected.includes("first_name") || !selected.includes("last_name")) {
        message.textContent = "Vorname und Nachname müssen Pflichtfelder bleiben.";
        button.disabled = false;
        return;
      }
      payload = {required_member_fields:selected};
    }
    const {error} = await supabase.from("app_settings").update({...payload,updated_by:activeUserId}).eq("organization_id",currentOrganizationId);
    if (error) message.textContent = "Speichern fehlgeschlagen: " + error.message;
    else {
      await loadData();
      requiredMemberFields = Array.isArray(appSettings?.required_member_fields) ? appSettings.required_member_fields : ["first_name","last_name"];
      message.textContent = "Änderungen wurden zentral gespeichert.";
    }
    button.disabled = false;
  });
}
function settingsView() {
  const roleLabels = {admin:"Administrator",leader:"Leitung",jf_wart:"Jugendfeuerwehrwart",jf_stellvertreter:"Stellvertretender Jugendfeuerwehrwart",betreuer:"Betreuer",jugendsprecher:"Jugendsprecher",stv_jugendsprecher:"Stellvertretender Jugendsprecher"};
  const displayName = currentProfile?.display_name || currentProfile?.username || currentUser?.email || "Angemeldetes Konto";
  return heading("JF MANAGER · PERSÖNLICHER BEREICH","Einstellungen","Persönliche Einstellungen für Darstellung, Benachrichtigungen, Datenschutz und Anwendung.") +
    '<div class="settings-workspace">' +
      '<section class="panel settings-card"><div class="panel-header"><div><h2>Persönliches Konto</h2><p class="stat-note">Dein angemeldeter Zugang</p></div><span class="status green">Angemeldet</span></div><div class="settings-account"><span class="settings-avatar" aria-hidden="true">♙</span><div><strong>' + escapeHtml(displayName) + '</strong><small>' + escapeHtml(roleLabels[currentProfile?.role] || currentProfile?.role || "Benutzer") + '</small></div></div><p class="settings-help">Zentrale Jugendfeuerwehr-Informationen, Pflichtfelder und Rollen werden weiterhin ausschließlich im Bereich Admin verwaltet.</p></section>' +
      '<section class="panel settings-card"><div class="panel-header"><div><h2>Design und Darstellung</h2><p class="stat-note">Passe die Oberfläche an deine Arbeitsweise an.</p></div></div><div class="settings-form-grid"><label for="settingTheme">Farbschema<select id="settingTheme" data-setting="theme"><option value="light">Hell</option><option value="dark">Dunkel</option><option value="system">Systemeinstellung</option></select></label><label for="settingDensity">Darstellung der Tabellen<select id="settingDensity" data-setting="density"><option value="comfortable">Standard</option><option value="compact">Kompakt</option></select></label></div><p class="settings-help">Diese Einstellungen gelten nur für deinen Zugang und dieses Gerät.</p></section>' +
      '<section class="panel settings-card"><div class="panel-header"><div><h2>Benachrichtigungen</h2><p class="stat-note">Lege fest, welche Hinweise du in der Anwendung bevorzugst.</p></div></div><div class="settings-switch-list">' +
        '<label class="settings-switch"><span><strong>Allgemeine Hinweise</strong><small>Hinweise und Statusmeldungen innerhalb der Anwendung</small></span><input type="checkbox" data-setting="notifyGeneral" checked></label>' +
        '<label class="settings-switch"><span><strong>Terminerinnerungen</strong><small>Persönliche Erinnerungshinweise zu anstehenden Terminen</small></span><input type="checkbox" data-setting="notifyEvents" checked></label>' +
        '<label class="settings-switch"><span><strong>Kommunikationshinweise</strong><small>Hinweise zu neuen Mitteilungen und Umfragen</small></span><input type="checkbox" data-setting="notifyCommunication" checked></label>' +
      '</div><p class="settings-help">Die Auswahl wird zunächst als persönliche Präferenz auf diesem Gerät gespeichert. Sie aktiviert keine zusätzlichen Push- oder E-Mail-Nachrichten.</p></section>' +
      '<section class="panel settings-card"><div class="panel-header"><div><h2>Datenschutz und Sicherheit</h2><p class="stat-note">Informationen zu deiner Sitzung und deinem Zugang.</p></div></div><div class="settings-info-grid"><div><small>Sitzungsstatus</small><strong>Angemeldet</strong></div><div><small>Benutzerrolle</small><strong>' + escapeHtml(roleLabels[currentProfile?.role] || currentProfile?.role || "Benutzer") + '</strong></div><div><small>Datenzugriff</small><strong>Durch JF Digital-Berechtigungen geschützt</strong></div></div><p class="settings-help">Melde dich ab, wenn du das Gerät verlässt. Berechtigungen und Zugriffe werden weiterhin serverseitig durch JF Digital gesteuert.</p><button class="secondary-btn" id="settingsSignOut" type="button">Von JF Manager abmelden</button></section>' +
      '<section class="panel settings-card"><div class="panel-header"><div><h2>System und Anwendung</h2><p class="stat-note">Technische Informationen zu dieser Anwendung.</p></div></div><div class="settings-info-grid"><div><small>Anwendung</small><strong>JF Manager</strong></div><div><small>Datenbasis</small><strong>JF Digital</strong></div><div><small>Verbindung</small><strong>Supabase – aktive Sitzung</strong></div></div><p class="settings-help">Systemweite Konfigurationen und Wartungsfunktionen bleiben im Admin-Bereich. Hier findest du ausschließlich Informationen zu deiner persönlichen Anwendungssitzung.</p></section>' +
      '<p class="settings-save-status" id="settingsSaveStatus" role="status" aria-live="polite">Persönliche Einstellungen werden automatisch gespeichert.</p>' +
    '</div>';
}


const zeltlagerSections = {
  campParticipants: ["Teilnehmeranmeldung","Teilnehmer erfassen und Anmeldestatus nachverfolgen.","Anmeldedaten, Teilnahmezeitraum und Status"],
  campAccommodation: ["Zimmer- & Zeltaufteilung","Teilnehmende und Betreuende Zimmern oder Zelten zuordnen.","Unterkunft, Kapazität und Belegung"],
  campStaff: ["Betreuerplanung","Betreuende einteilen und Zuständigkeiten festlegen.","Betreuer, Schichten und Verantwortlichkeiten"],
  campPacking: ["Packlisten","Packlisten für Teilnehmende und Betreuende zusammenstellen.","Packlisten und mitzubringende Ausrüstung"],
  campMeals: ["Essensplanung","Mahlzeiten planen und Besonderheiten wie Allergien berücksichtigen.","Mahlzeiten, Mengen und Ernährungsbesonderheiten"],
  campConsents: ["Einverständniserklärungen","Erklärungen und erforderliche Freigaben dokumentieren.","Erklärungsstatus und Dokumente"],
  campContacts: ["Notfallkontakte","Erreichbarkeiten und wichtige Notfallinformationen hinterlegen.","Kontaktpersonen und Erreichbarkeit"],
  campCosts: ["Kostenübersicht","Teilnahmebeiträge, Ausgaben und Zahlstatus überblicken.","Kostenpositionen, Beiträge und Zahlstatus"]
};
function eventManagementView() { return '<div id="zeltlagerMount"></div>'; }
function renderZeltlagerSubmoduleHost(key) { return '<div id="zeltlagerMount"></div>'; }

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
    '<section class="panel"><div class="panel-header"><h2>' + escapeHtml(title) + '</h2><span class="status gray">Modul vorbereitet</span></div><div class="empty-note">Die Datenstruktur wird vor der Aktivierung mit den bestehenden JF Digital-Tabellen und Berechtigungen abgeglichen.</div></section>';
}
const sectionMenuIcons = {
  tasks: '<path d="M5 4h14v16H5z"/><path d="m8 9 2 2 4-4M8 15h8"/><path d="M8 2v4M16 2v4"/>',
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
  inventory: '<path d="M3 8h18v12H3z"/><path d="M3 8 5 4h14l2 4M8 12h8M8 16h5"/>',
  training: '<path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H20v17H7.5A3.5 3.5 0 0 0 4 22z"/><path d="M4 5.5V22M8 7h8M8 11h8M8 15h5"/>',
  maintenanceChecks: '<path d="M8 4h8M9 2h6v4H9z"/><rect x="4" y="4" width="16" height="18" rx="2"/><path d="m7 12 2 2 3-4M14 13h3M7 18h2M14 18h3"/>',
  achievements: '<circle cx="12" cy="8" r="5"/><path d="m9 12-1 9 4-2 4 2-1-9M10 8l1.3 1.3L14 6.5"/>',
  clothingReports: '<path d="M8 4 5 6 3 10l3 2 2-2v10h8V10l2 2 3-2-2-4-3-2-2 2h-4L8 4Z"/><path d="m10 14 2 2 4-4"/>',
  pager: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 7h6M9 11h6M10 17h4"/><circle cx="12" cy="14" r=".7"/>',
  serviceYears: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 17h7"/><path d="m16 13 1.5 1.5L20 12"/>',
  eventManagement: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M14 14h3M8 17h8"/>',
  adminHome: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 16v-3M12 16V7M17 16v-6M6 19h12"/>',
  jfInfo: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7h.01"/>',
  requiredFields: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h4M8 16h4M16 12l1 1 2-2"/>',
  clothing: '<path d="M8 4 5 6 3 10l3 2 2-2v10h8V10l2 2 3-2-2-4-3-2-2 2h-4L8 4Z"/>',
  lockerInspection: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 3v18M15 8h.01M15 13l1.5 1.5L19 12"/>',
  polls: '<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h5M8 16h3"/><path d="m15 15 2 2 4-4"/>',
  messages: '<path d="M4 5h16v12H9l-5 4V5Z"/><path d="M8 9h8M8 13h6"/><path d="M16 3h5v5"/>',
  chatHome: '<path d="M4 5h16v12H9l-5 4V5Z"/><path d="M8 9h8M8 13h5"/>',
  serviceBookEntries: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  serviceBookAttendance: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
  serviceBookAbsences: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  serviceBookMemberEntries: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1H3Z"/><path d="M17 8h4M17 12h4M17 16h4"/>',
  systemOverview: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 15v-3M12 15V7M17 15v-5"/>',
  systemOrganizations: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15 16a4.5 4.5 0 0 1 6.5 4"/>',
  systemRequests: '<path d="M3 5h18v14H3z"/><path d="m3 7 9 6 9-6"/>',
  systemReleases: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  systemStatus: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  // Betreuer- und Mitgliederverwaltung
  betreuer: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1H3Z"/><path d="M16 11h5M18.5 8.5v5"/>',
  staffTraining: '<path d="m2 8 10-5 10 5-10 5L2 8Z"/><path d="M6 10v5c3.5 3 8.5 3 12 0v-5M22 8v6"/>',
  memberManagement: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 9h8M8 13h5M8 17h8"/>',
  memberIntake: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1H3Z"/><path d="M19 8v6M16 11h6"/>',
  guardians: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20v-1a7 7 0 0 1 14 0v1H2ZM16 15a5 5 0 0 1 6 5"/>',
  // Finanzen
  cashbooks: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M7 14h4M16 14h1"/>',
  contributions: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5c-.7-.8-1.8-1.2-3.2-1.2-1.7 0-2.8.8-2.8 2s1.1 1.8 2.8 2.2 2.7 1 2.7 2.2-1.1 2.1-3 2.1c-1.3 0-2.5-.5-3.3-1.4M12 5v14"/>',
  financeDocuments: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 12h6M9 16h6"/>',
  // Wettbewerb und Zeltlager
  competition: '<path d="M8 4h8v4a4 4 0 0 1-8 0V4Z"/><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 12v5M8 21h8M10 17h4"/>',
  campParticipants: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20a7 7 0 0 1 14 0M16 15a5 5 0 0 1 6 5"/>',
  campAccommodation: '<path d="M3 20 12 4l9 16H3Z"/><path d="M8 20v-5a4 4 0 0 1 8 0v5"/>',
  campStaff: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1H3Z"/><path d="m17 11 2 2 3-4"/>',
  campPacking: '<path d="M7 7V5a5 5 0 0 1 10 0v2M5 7h14l1 14H4L5 7Z"/><path d="M9 11v2M15 11v2"/>',
  campMeals: '<path d="M4 3v7M7 3v7M4 7h3M5.5 10v11M15 3v18M15 3c4 2 4 7 0 9"/>',
  campConsents: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h3M9 16l2 2 4-5"/>',
  campContacts: '<path d="M7 3h10v18H7z"/><path d="M10 6h4M10 17h4"/><path d="m9 11 2 2 4-4"/>',
  campCosts: '<path d="M4 20V4M4 20h17"/><path d="m7 15 4-4 3 2 6-7"/><path d="M17 6h3v3"/>',
  moduleSettings: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><path d="M17 13v8M13 17h8"/>'
};
function hasManagerPermission(role, key) {
  if (role === "admin") return true;
  if (String(key).startsWith("admin.")) return false;
  const configured = rolePermissions.some(p => p.role === role &&
    p.permission_key.startsWith("jf_manager." + key + "."));
  if (configured) return rolePermissions.some(p => p.role === role &&
    p.permission_key === "jf_manager." + key + ".sehen" && p.enabled === true);
  const legacyKey = ({awards:"members",groups:"members",lockers:"equipment",modules:"dashboard",tasks:"dashboard",inventory:"dashboard",training:"dashboard",maintenanceChecks:"dashboard",achievements:"dashboard",eventManagement:"dashboard",clothing:"dashboard",lockerInspection:"dashboard",pager:"dashboard"})[key] || key;
  return rolePermissions.some(p => p.role === role && p.permission_key === legacyKey && p.enabled === true);
}
function hasManagerActionPermission(role, moduleKey, action, fallbackRoles = []) {
  if (role === "admin") return true;
  const configured = rolePermissions.some(p => p.role === role &&
    p.permission_key.startsWith("jf_manager." + moduleKey + "."));
  if (configured) return rolePermissions.some(p => p.role === role && p.enabled === true &&
    p.permission_key === "jf_manager." + moduleKey + "." + action);
  return fallbackRoles.includes(role);
}
function managerModulePermission(view) {
  return ({
    memberManagement:"members",memberIntake:"members",memberProfile:"members",guardians:"members",members:"members",locations:"members",awards:"awards",masterServices:"planning",groups:"groups",lockers:"lockers",
    planning:"planning",betreuer:"planning",staffManagement:"planning",staffTraining:"planning",serviceList:"planning",serviceYears:"planning",serviceGroups:"planning",
    serviceBookEntries:"serviceBook",serviceBookAttendance:"serviceBook",serviceBookAbsences:"serviceBook",serviceBookMemberEntries:"serviceBook",
    equipment:"equipment",documents:"equipment",cashbooks:"cashbooks",contributions:"contributions",financeDocuments:"financeDocuments",reports:"reports",tickets:"support",supportHome:"support",
    roles:"admin.roles",maintenance:"admin.maintenance",accounts:"admin.accounts",adminHome:"admin.roles",jfInfo:"admin.roles",requiredFields:"admin.roles",moduleSettings:"admin.roles",settings:"dashboard",
    modulesHome:"modules",tasks:"tasks",inventory:"inventory",training:"training",maintenanceChecks:"maintenanceChecks",achievements:"achievements",competition:"tasks",eventManagement:"eventManagement",finance:"cashbooks",cashbooks:"cashbooks",contributions:"contributions",financeDocuments:"financeDocuments",campParticipants:"eventManagement",campAccommodation:"eventManagement",campStaff:"eventManagement",campPacking:"eventManagement",campMeals:"eventManagement",campConsents:"eventManagement",campContacts:"eventManagement",campCosts:"eventManagement",betreuer:"planning",clothing:"clothing",clothingReports:"clothing",lockerInspection:"lockers",pager:"pager",chatHome:"chat",polls:"chat",messages:"chat"
  })[view] || "dashboard";
}
function canOpenManagerSection(section) {
  if(section === "system") return isSystemOwner();
  if(section === "releaseNotes") return true;
  if(currentProfile?.role==="admin") return true;
  if(section==="admin") return ["admin.roles","admin.maintenance","admin.accounts"].some(key=>hasManagerPermission(currentProfile?.role,key));
  const key=({dashboard:"dashboard",members:"members",memberManagement:"members",planning:"planning",dienstverwaltung:"planning",attendance:"attendance",serviceBook:"serviceBook",organisation:"equipment",equipment:"equipment",support:"support",chat:"chat",settings:"dashboard",modules:"dashboard",eventManagement:"eventManagement",finance:"cashbooks",betreuer:"planning"})[section] || "dashboard";
  return hasManagerPermission(currentProfile?.role,key);
}
function wireRolePermissions() {
  const host=document.querySelector("#rolePermissionsWizard");
  if(!host || currentProfile?.role!=="admin")return;
  const labels=Object.fromEntries(juvisAccountRoles.map(([key,label])=>[key,label]));
  const digitalRoles=["admin","jf_wart","jf_stellvertreter","betreuer","jugendsprecher","stv_jugendsprecher","member","erziehungsberechtigte","sonstige_funktion"];
  const state={step:"roles",role:null,scope:null,module:null};
  const groups={
    jf_manager:[
      {title:"Start & Organisation",items:[["dashboard","Startseite"],["members","Stammdaten"],["groups","Dienstgruppen"],["awards","Auszeichnungen"]]},
      {title:"Dienstbetrieb",items:[["planning","Dienstverwaltung"],["attendance","Anwesenheit"],["serviceBook","Dienstbuch"]]},
      {title:"Ausstattung & Auswertung",items:[["equipment","Material & Ausrüstung"],["clothing","Bekleidung"],["lockers","Spindverwaltung"],["lockerInspection","Spindkontrolle"],["reports","Auswertungen"]]},
      {title:"Verwaltung & Finanzen",items:[["cashbooks","Kassen- und Budgetverwaltung"],["contributions","Beitrags- und Kostenverwaltung"],["financeDocuments","Dokumentenmanagement"]]},
      {title:"Kommunikation & Module",items:[["chat","Kommunikation"],["pager","Pager"],["modules","Module"],["inventory","Material- und Inventarverwaltung"],["training","Ausbildungsverwaltung"],["maintenanceChecks","Prüf- und Wartungsverwaltung"],["achievements","Abzeichen und Leistungsnachweise"],["eventManagement","Veranstaltungsmanagement"],["support","Support"]]},
      {title:"Administration",items:[["admin.roles","Rechte & Rollen"],["admin.accounts","Accounts"],["admin.maintenance","Wartungsmodus"]]}
    ],
    jf_digital:[
      {title:"Mitglieder & Profile",items:[["profile","Profil"],["members","Mitglieder"],["children","Kinderverwaltung"],["guardians","Erziehungsberechtigte"],["users","Benutzerkonten"]]},
      {title:"Dienstbetrieb",items:[["services","Dienste"],["attendance","Anwesenheit"],["lockers","Spinde"]]},
      {title:"Kommunikation & Inhalte",items:[["messages","Mitteilungen"],["polls","Umfragen"],["push","Push-Nachrichten"],["documents","Dokumente"],["events","Veranstaltungen"],["pager","Pager"]]},
      {title:"Ausstattung & Auswertung",items:[["clothing","Bekleidung"],["equipment","Material & Ausrüstung"],["reports","Auswertungen"],["youth_rep","Jugendvertretung"]]},
      {title:"Administration",items:[["system","Systemverwaltung"]]}
    ]
  };
  const roles=()=>state.scope==="jf_digital"?digitalRoles:managerRoles;
  const defs=()=>state.scope==="jf_digital"?digitalPermissionDefs:managerPermissionDefs;
  const keyFor=(module,action)=>state.scope+"."+module+"."+action;
  const isConfigured=(module)=>rolePermissions.some(p=>p.role===state.role && p.permission_key.startsWith(state.scope+"."+module+"."));
  const oldManagerKey=module=>({awards:"members",groups:"members",lockers:"equipment",modules:"dashboard",clothing:"dashboard",lockerInspection:"dashboard",pager:"dashboard"})[module]||module;
  const checked=(module,action)=>{
    if(state.role==="admin")return true;
    const key=keyFor(module,action);
    const saved=rolePermissions.find(p=>p.role===state.role&&p.permission_key===key);
    if(saved)return saved.enabled===true;
    if(state.scope==="jf_manager"&&action==="sehen")return rolePermissions.some(p=>p.role===state.role&&p.permission_key===oldManagerKey(module)&&p.enabled===true);
    return false;
  };
  const button=(label,action,extra="")=>'<button type="button" class="secondary-btn role-wizard-button" data-role-action="'+action+'" '+extra+'>'+label+'</button>';
  function render(){
    let html='<div class="role-wizard-top"><div><span class="eyebrow">BERECHTIGUNGEN</span><h2>';
    if(state.step==="roles")html+='Rolle auswählen</h2><p class="stat-note">Für welche Benutzerrolle möchtest du die Rechte festlegen?</p></div></div><div class="role-wizard-grid">';
    if(state.step==="roles"){
      html+=juvisAccountRoles.filter(([r])=>r!=="leader").map(([r,label])=>'<button type="button" class="role-choice-card" data-role-pick="'+r+'"><strong>'+escapeHtml(label)+'</strong><span>Berechtigungen konfigurieren</span><span class="role-choice-arrow">›</span></button>').join("");
      html+='</div>';
    } else if(state.step==="systems"){
      html+=escapeHtml(labels[state.role]||state.role)+'</h2><p class="stat-note">In welchem System sollen die Rechte dieser Rolle eingestellt werden?</p></div>'+button("‹ Alle Rollen","back-roles")+'</div><div class="role-wizard-grid"><button type="button" class="role-choice-card" data-scope-pick="jf_manager"><strong>JF Manager</strong><span>Verwaltungsoberfläche und Administration</span><span class="role-choice-arrow">›</span></button><button type="button" class="role-choice-card" data-scope-pick="jf_digital"><strong>JF Digital</strong><span>Mitglieder- und Elternbereich</span><span class="role-choice-arrow">›</span></button></div>';
    } else if(state.step==="modules"){
      html+=escapeHtml(labels[state.role]||state.role)+' · '+(state.scope==="jf_manager"?"JF Manager":"JF Digital")+'</h2><p class="stat-note">Wähle den Bereich aus, dessen Berechtigungen du bearbeiten möchtest.</p></div>'+button("‹ Zurück zur Systemauswahl","back-systems")+'</div>';
      html+=groups[state.scope].map(group=>'<div class="role-module-group"><h3>'+escapeHtml(group.title)+'</h3><div class="role-module-grid">'+group.items.map(([key,label])=>'<button type="button" class="role-module-card" data-module-pick="'+key+'"><span>'+escapeHtml(label)+'</span><strong>Rechte einstellen</strong><b>›</b></button>').join("")+'</div></div>').join("");
    } else {
      const moduleLabel=defs().find(([key])=>key===state.module)?.[1]||state.module;
      html+=escapeHtml(labels[state.role]||state.role)+' · '+(state.scope==="jf_manager"?"JF Manager":"JF Digital")+'</h2><p class="stat-note">Lege fest, welche Aktionen diese Rolle im Bereich „'+escapeHtml(moduleLabel)+'“ ausführen darf.</p></div>'+button("‹ Zurück zu den Bereichen","back-modules")+'</div>';
      html+='<div class="role-permission-detail"><div class="role-permission-detail-heading"><div><h3>'+escapeHtml(moduleLabel)+'</h3><p class="stat-note">Jede Berechtigungsstufe kann einzeln freigegeben werden.</p></div></div><div class="role-action-list">';
      html+=permissionActions.map(([action,label])=>'<label class="role-action-row"><span><strong>'+escapeHtml(label)+'</strong><small>'+({sehen:"Der Bereich wird im Menü angezeigt.",lesen:"Inhalte und Daten dürfen geöffnet und eingesehen werden.",bearbeiten:"Bestehende Inhalte und Daten dürfen geändert werden.",verwalten:"Einträge dürfen erstellt, zugeordnet und verwaltet werden.",administrieren:"Erweiterte Einstellungen und administrative Funktionen dürfen geändert werden."}[action])+'</small></span><input type="checkbox" data-action-permission="'+action+'" '+(checked(state.module,action)?"checked":"")+(state.role==="admin"?" disabled":"")+'></label>').join("");
      html+='</div><div class="role-permission-footer"><span id="rolePermissionsMessage" class="stat-note" role="status"></span><button type="button" class="primary-btn" id="saveRoleModulePermissions" '+(state.role==="admin"?"disabled":"")+'>Berechtigungen speichern</button></div></div>';
    }
    host.innerHTML=html;
  }
  host.addEventListener("click",event=>{
    const role=event.target.closest("[data-role-pick]");
    const scope=event.target.closest("[data-scope-pick]");
    const module=event.target.closest("[data-module-pick]");
    const action=event.target.closest("[data-role-action]");
    if(role){state.role=role.dataset.rolePick;state.step="systems";render();}
    else if(scope){state.scope=scope.dataset.scopePick;state.step="modules";render();}
    else if(module){state.module=module.dataset.modulePick;state.step="permissions";render();}
    else if(action){
      if(action.dataset.roleAction==="back-roles"){state.step="roles";state.role=null;state.scope=null;}
      if(action.dataset.roleAction==="back-systems"){state.step="systems";state.scope=null;}
      if(action.dataset.roleAction==="back-modules"){state.step="modules";state.module=null;}
      render();
    }
    if(event.target.closest("#saveRoleModulePermissions"))saveCurrentModule();
  });
  async function saveCurrentModule(){
    const message=host.querySelector("#rolePermissionsMessage"),button=host.querySelector("#saveRoleModulePermissions");
    if(!message||!button||!state.module||!state.role||!state.scope)return;
    const rows=[...host.querySelectorAll("[data-action-permission]")].map(input=>({
      organization_id:currentOrganizationId,role:state.role,permission_key:keyFor(state.module,input.dataset.actionPermission),enabled:input.checked,
      updated_by:activeUserId,updated_at:new Date().toISOString()
    }));
    button.disabled=true;message.textContent="Berechtigungen werden gespeichert …";
    try{
      const {error}=await supabase.from("jf_manager_role_permissions").upsert(rows,{onConflict:"organization_id,role,permission_key"});
      if(error)throw error;
      rolePermissions=rolePermissions.filter(p=>!rows.some(row=>row.role===p.role&&row.permission_key===p.permission_key)).concat(rows);
      message.textContent="Berechtigungen gespeichert.";
      renderSectionNav(currentSection,null);
    }catch(error){message.textContent="Speichern fehlgeschlagen: "+(error.message||"Unbekannter Fehler");}
    finally{button.disabled=false;}
  }
  render();
}

let systemOrganizationsCache = [];
let systemRequestsCache = [];
let systemReleaseNotesCache = [];
const requestedOrganizationSlug = new URLSearchParams(window.location.search).get("org")?.trim().toLowerCase() || "";

function systemStatusPill(label, ok) {
  return '<span class="status ' + (ok ? 'green' : 'amber') + '">' + escapeHtml(label) + '</span>';
}
function organizationSlug(value) {
  return String(value || "").toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60);
}
function organizationUrl(slug) {
  const url = new URL(window.location.href);
  let base = url.pathname;
  if (!base.endsWith("/")) base = base.slice(0, base.lastIndexOf("/") + 1);
  url.pathname = (base || "/") + encodeURIComponent(slug) + "/";
  url.search = "";
  url.hash = "";
  return url.href;
}
function systemErrorPanel(error) {
  return '<section class="panel"><div class="notice">Daten konnten nicht geladen werden: ' + escapeHtml(error?.message || "Unbekannter Fehler") + '</div></section>';
}
async function renderSystemModule(view) {
  if (!isSystemOwner()) {
    content.innerHTML = heading("ZUGRIFF GESPERRT","Systemverwaltung","Dieser Bereich ist ausschließlich dem Systeminhaber vorbehalten.");
    return;
  }
  renderSectionNav("system", view);
  breadcrumb.textContent = "System › " + (moduleNames[view] || view);
  try {
    if (view === "systemOverview") return await renderSystemOverview();
    if (view === "systemOrganizations") return await renderSystemOrganizations();
    if (view === "systemRequests") return await renderSystemRequests();
    if (view === "systemReleases") return await renderSystemReleases();
    if (view === "systemStatus") return await renderSystemStatus();
  } catch (error) {
    content.innerHTML = heading("SYSTEM","Systemverwaltung","Beim Laden ist ein Fehler aufgetreten.") + systemErrorPanel(error);
  }
}
async function renderSystemOverview() {
  const [orgs, requests, releases] = await Promise.all([
    supabase.from("jf_platform_organizations").select("id",{count:"exact",head:true}),
    supabase.from("jf_platform_registration_requests").select("id",{count:"exact",head:true}).eq("status","pending"),
    supabase.from("jf_platform_release_notes").select("id",{count:"exact",head:true}).eq("status","published")
  ]);
  for (const result of [orgs,requests,releases]) if (result.error) throw result.error;
  content.innerHTML = heading("SYSTEM","Systemübersicht","Zentrale Verwaltung der registrierten Jugendfeuerwehren und der Plattform.") +
    '<div class="stats-grid">' +
    stat("Jugendfeuerwehren",orgs.count ?? 0,"Zentrale Organisationsverwaltung","▦") +
    stat("Offene Anfragen",requests.count ?? 0,"Noch nicht bearbeitet","✉") +
    stat("Veröffentlichte Release Notes",releases.count ?? 0,"Für alle angemeldeten Wehren","↗") +
    stat("Systemzugriff","begrenzt","Nur Organisations-Metadaten, keine Mitgliederdaten","⌑") +
    '</div><section class="panel"><div class="panel-header"><h2>Systemverwaltung</h2></div><div class="system-shortcuts"><button class="quick-action" data-module="systemOrganizations"><b>Jugendfeuerwehren verwalten</b><small>Organisationen, Status und Zugangslinks</small></button><button class="quick-action" data-module="systemRequests"><b>Registrierungsanfragen</b><small>Anfragen prüfen und freigeben</small></button><button class="quick-action" data-module="systemReleases"><b>Release Notes veröffentlichen</b><small>Neue Funktionen und Verbesserungen mitteilen</small></button><button class="quick-action" data-module="systemStatus"><b>Systemstatus prüfen</b><small>Verbindungen und Datenbankzugriff testen</small></button></div></section>';
  content.querySelectorAll("[data-module]").forEach(button=>button.addEventListener("click",()=>renderModule(button.dataset.module)));
}
async function renderSystemOrganizations(editId = null) {
  const [{data,error},{data:settings,error:settingsError}]=await Promise.all([
    supabase.from("jf_platform_organizations").select("*").order("name"),
    supabase.from("app_settings").select("jf_name").eq("organization_id",currentOrganizationId).maybeSingle()
  ]);
  if(error)throw error;if(settingsError)throw settingsError;
  systemOrganizationsCache=data||[];
  const editing=editId?systemOrganizationsCache.find(item=>item.id===editId):null;
  const isCurrentOrganization=!!editing && editing.id===currentOrganizationId;
  const field=(label,name,value="",type="text",extra="")=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+escapeHtml(value)+'" '+extra+'></label>';
  content.innerHTML = heading("SYSTEMVERWALTUNG","Jugendfeuerwehren","Hier werden ausschließlich Organisations-Stammdaten verwaltet – keine Mitglieder- oder Betriebsdaten.") + '<div class="notice">Neue Organisationen bleiben zunächst in Vorbereitung. Eine Aktivierung ist erst möglich, wenn Datenbankzugriffe und Administrator-Konten vollständig je Jugendfeuerwehr getrennt sind.</div>' +
    '<section class="panel"><div class="panel-header"><h2>'+(editing?"Organisation bearbeiten":"Neue Jugendfeuerwehr anlegen")+'</h2></div><form id="systemOrganizationForm" class="system-form"><input type="hidden" name="id" value="'+escapeHtml(editing?.id||"")+'">' +
    field("Name der Jugendfeuerwehr","name",editing?.name||"","text",'required maxlength="160"') +
    field("URL-Kennung (Slug)","slug",editing?.slug||"","text",'required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxlength="60"') +
    field("Landkreis","district",editing?.district||"") + field("Ort","city",editing?.city||"") +
    field("Ansprechpartner","contact_name",editing?.contact_name||"") +
    field("Kontakt-E-Mail","contact_email",editing?.contact_email||"","email") +
    field("Telefon","contact_phone",editing?.contact_phone||"","tel") +
    '<label>Status<select name="status">'+(isCurrentOrganization?'<option value="active" '+(editing?.status==="active"?"selected":"")+'>Aktiv</option>':'<option value="active" disabled '+(editing?.status==="active"?"selected":"")+'>Aktivierung noch gesperrt</option>')+'<option value="pending" '+(editing?.status==="pending"||!editing?"selected":"")+'>Vorbereitung</option><option value="suspended" '+(editing?.status==="suspended"?"selected":"")+'>Deaktiviert</option></select></label>' +
    '<label class="system-check"><input type="checkbox" name="public_listing" '+(editing?.public_listing?"checked":"")+'> Später im öffentlichen JF-Digital-Verzeichnis auffindbar</label>' +
    '<label class="system-form-wide">Öffentliche Kurzbeschreibung<textarea name="public_description" rows="2" maxlength="600">'+escapeHtml(editing?.public_description||"")+'</textarea></label>' +
    '<div class="system-form-wide system-form-actions"><button class="primary-btn" type="submit">'+(editing?"Änderungen speichern":"Jugendfeuerwehr anlegen")+'</button>'+(editing?'<button class="secondary-btn" type="button" id="cancelOrgEdit">Abbrechen</button>':'')+'<span id="systemOrgMessage" class="stat-note" role="status"></span></div></form></section>' +
    '<section class="panel"><div class="panel-header"><h2>Registrierte Jugendfeuerwehren ('+systemOrganizationsCache.length+')</h2></div><div class="table-wrap"><table><thead><tr><th>JUGENDFEUERWEHR</th><th>ORT</th><th>STATUS</th><th>ZUGANGSLINK</th><th>AKTIONEN</th></tr></thead><tbody>' +
    (systemOrganizationsCache.length?systemOrganizationsCache.map(org=>'<tr><td><strong>'+escapeHtml(org.name)+'</strong><br><small>'+escapeHtml(org.slug)+'</small></td><td>'+escapeHtml(org.city||"—")+'</td><td>'+systemStatusPill(org.status==="active"?"Aktiv":org.status==="pending"?"Vorbereitung":"Deaktiviert",org.status==="active")+'</td><td>'+(org.status==="active"?'<a href="'+escapeHtml(organizationUrl(org.slug))+'" target="_blank" rel="noopener">'+escapeHtml(organizationUrl(org.slug))+'</a>':'<span class="stat-note">'+escapeHtml(organizationUrl(org.slug))+' · noch nicht aktiv</span>')+'</td><td><button class="secondary-btn" data-edit-org="'+org.id+'">Bearbeiten</button> <button class="secondary-btn" data-delete-org="'+org.id+'">Löschen</button>'+(org.status==="pending"?'<details class="system-provision"><summary>Erstadmin einrichten</summary><form data-provision-org="'+org.id+'"><label>E-Mail-Adresse<input name="email" type="email" required maxlength="254"></label><label>Benutzername<input name="username" required minlength="3" maxlength="30" pattern="[a-zA-Z0-9._-]+"></label><label>Name des Administrators<input name="display_name" required minlength="2" maxlength="100"></label><button class="primary-btn" type="submit">Admin anlegen &amp; freischalten</button><span class="stat-note" data-provision-message></span></form></details>':'')+'</td></tr>').join(""):'<tr><td colspan="5" class="empty-note">Noch keine Jugendfeuerwehren angelegt.</td></tr>') +
    '</tbody></table></div></section>';
  const form=document.querySelector("#systemOrganizationForm");
  if(form?.elements.slug && editing) form.elements.slug.dataset.touched="1";
  form?.addEventListener("input",event=>{if(event.target.name==="name"&&!form.elements.slug.dataset.touched)form.elements.slug.value=organizationSlug(event.target.value);if(event.target.name==="slug")form.elements.slug.dataset.touched="1";});
  form?.addEventListener("submit",async event=>{
    event.preventDefault();
    const button=form.querySelector('button[type="submit"]'),message=document.querySelector("#systemOrgMessage");
    const data=Object.fromEntries(new FormData(form).entries());
    data.name=data.name.trim();data.slug=organizationSlug(data.slug);
    data.district=data.district.trim()||null;data.city=data.city.trim()||null;data.contact_name=data.contact_name.trim()||null;
    data.contact_email=data.contact_email.trim()||null;data.contact_phone=data.contact_phone.trim()||null;
    data.public_description=data.public_description.trim()||null;data.public_listing=form.elements.public_listing.checked;
    data.updated_at=new Date().toISOString();
    if(!data.name||data.slug.length<2){message.textContent="Bitte Name und gültige URL-Kennung eintragen.";return;}
    if(data.status==="active"&&!isCurrentOrganization){message.textContent="Neue Jugendfeuerwehren können erst nach Einrichtung der Mandantentrennung aktiviert werden.";return;}
    button.disabled=true;message.textContent="Wird gespeichert …";
    try{
      const id=data.id;delete data.id;
      const result=id?await supabase.from("jf_platform_organizations").update(data).eq("id",id):await supabase.from("jf_platform_organizations").insert(data);
      if(result.error)throw result.error;
      await renderSystemOrganizations();
    }catch(error){message.textContent="Speichern fehlgeschlagen: "+(error.message||"Unbekannter Fehler");button.disabled=false;}
  });
  document.querySelector("#cancelOrgEdit")?.addEventListener("click",()=>renderSystemOrganizations());
  content.querySelectorAll("[data-edit-org]").forEach(button=>button.addEventListener("click",()=>renderSystemOrganizations(button.dataset.editOrg)));
  content.querySelectorAll("[data-provision-org]").forEach(form=>form.addEventListener("submit",async event=>{
    event.preventDefault();
    const button=form.querySelector('button[type="submit"]'),message=form.querySelector("[data-provision-message]");
    const values=Object.fromEntries(new FormData(form).entries());
    button.disabled=true;message.textContent="Administrator wird eingerichtet …";
    try{
      const {data,error}=await supabase.functions.invoke("juvis-admin-create-user",{body:{
        organization_id:form.dataset.provisionOrg,
        email:String(values.email||"").trim(),
        username:String(values.username||"").trim(),
        display_name:String(values.display_name||"").trim(),
        role:"admin"
      }});
      if(error||!data?.success)throw new Error(data?.error||error?.message||"Einrichtung fehlgeschlagen.");
      const organization=systemOrganizationsCache.find(o=>o.id===form.dataset.provisionOrg);
      await jfAlert("Die Jugendfeuerwehr wurde freigeschaltet und der Administrator angelegt.\n\nZugangslink: "+organizationUrl(organization?.slug||"")+
        "\nE-Mail: "+String(values.email||"")+"\nBenutzername: "+String(values.username||"")+"\nEinmaliger Zugangscode: "+String(data.one_time_pin||"—")+
        "\n\nBitte den Zugangscode sicher an den Administrator weitergeben. Er wird nur einmal angezeigt.");
      await renderSystemOrganizations();
    }catch(error){message.textContent=error.message||"Einrichtung fehlgeschlagen.";button.disabled=false;}
  }));
  content.querySelectorAll("[data-delete-org]").forEach(button=>button.addEventListener("click",async()=>{
    const org=systemOrganizationsCache.find(item=>item.id===button.dataset.deleteOrg);
    if(!org||!await jfConfirm("Soll die Organisation '"+org.name+"' wirklich gelöscht werden? Bereits veröffentlichte Release Notes bleiben erhalten." ,{title:"Jugendfeuerwehr löschen",danger:true,confirmLabel:"Löschen"}))return;
    button.disabled=true;
    const {error}=await supabase.from("jf_platform_organizations").delete().eq("id",org.id);
    if(error){await jfAlert("Löschen fehlgeschlagen: "+error.message);button.disabled=false;}else await renderSystemOrganizations();
  }));
}
async function renderSystemRequests() {
  const {data,error}=await supabase.from("jf_platform_registration_requests").select("*").order("created_at",{ascending:false});
  if(error)throw error;
  systemRequestsCache=data||[];
  content.innerHTML=heading("SYSTEMVERWALTUNG","Registrierungsanfragen","Eingehende Anfragen prüfen. Beim Freigeben wird zunächst nur der Organisationseintrag angelegt; ein eigener Datenbereich und Admin-Zugang werden erst nach der Tenant-Absicherung aktiviert.")+
    '<section class="panel"><div class="panel-header"><h2>Anfragen ('+systemRequestsCache.length+')</h2></div><div class="table-wrap"><table><thead><tr><th>JUGENDFEUERWEHR</th><th>KONTAKT</th><th>ORT</th><th>EINGANG</th><th>STATUS</th><th>AKTIONEN</th></tr></thead><tbody>'+
    (systemRequestsCache.length?systemRequestsCache.map(req=>'<tr><td><strong>'+escapeHtml(req.organization_name)+'</strong><br><small>Wunschkennung: '+escapeHtml(req.requested_slug||"—")+'</small><br><small>'+escapeHtml(req.message||"")+'</small></td><td>'+escapeHtml(req.contact_name)+'<br><a href="mailto:'+escapeHtml(req.contact_email)+'">'+escapeHtml(req.contact_email)+'</a><br>'+escapeHtml(req.contact_phone||"")+'</td><td>'+escapeHtml(req.city||"—")+'</td><td>'+escapeHtml(formatDate(req.created_at))+'</td><td>'+systemStatusPill(req.status==="pending"?"Offen":req.status==="approved"?"Freigegeben":"Abgelehnt",req.status!=="pending")+'</td><td>'+(req.status==="pending"?'<button class="primary-btn" data-approve-request="'+req.id+'">Freigeben</button> <button class="secondary-btn" data-reject-request="'+req.id+'">Ablehnen</button> ':'')+'<button class="secondary-btn" data-delete-request="'+req.id+'">Löschen</button></td></tr>').join(""):'<tr><td colspan="6" class="empty-note">Noch keine Registrierungsanfragen eingegangen.</td></tr>')+
    '</tbody></table></div></section>';
  content.querySelectorAll("[data-approve-request]").forEach(button=>button.addEventListener("click",async()=>{
    const req=systemRequestsCache.find(item=>item.id===button.dataset.approveRequest);if(!req)return;
    const base=(organizationSlug(req.requested_slug||req.organization_name)||"jugendfeuerwehr").slice(0,55);
    let slug=base,attempt=1;
    while(true){const check=await supabase.from("jf_platform_organizations").select("id").eq("slug",slug).maybeSingle();if(check.error)throw check.error;if(!check.data)break;attempt++;slug=base+"-"+attempt;}
    button.disabled=true;
    const created=await supabase.from("jf_platform_organizations").insert({name:req.organization_name,slug,city:req.city,status:"pending",contact_name:req.contact_name,contact_email:req.contact_email,contact_phone:req.contact_phone}).select("id").single();
    if(created.error){await jfAlert("Organisation konnte nicht angelegt werden: "+created.error.message);button.disabled=false;return;}
    const updated=await supabase.from("jf_platform_registration_requests").update({status:"approved",organization_id:created.data.id,processed_by:activeUserId,processed_at:new Date().toISOString()}).eq("id",req.id);
    if(updated.error){await jfAlert("Organisation wurde angelegt, aber die Anfrage konnte nicht aktualisiert werden: "+updated.error.message);button.disabled=false;return;}
    await renderSystemRequests();
  }));
  content.querySelectorAll("[data-reject-request]").forEach(button=>button.addEventListener("click",async()=>{
    const req=systemRequestsCache.find(item=>item.id===button.dataset.rejectRequest);if(!req)return;
    const {error}=await supabase.from("jf_platform_registration_requests").update({status:"rejected",processed_by:activeUserId,processed_at:new Date().toISOString()}).eq("id",req.id);
    if(error)await jfAlert("Anfrage konnte nicht abgelehnt werden: "+error.message);else await renderSystemRequests();
  }));
  content.querySelectorAll("[data-delete-request]").forEach(button=>button.addEventListener("click",async()=>{
    if(!await jfConfirm("Diese Registrierungsanfrage endgültig löschen?",{title:"Anfrage löschen",danger:true,confirmLabel:"Löschen"}))return;
    const {error}=await supabase.from("jf_platform_registration_requests").delete().eq("id",button.dataset.deleteRequest);
    if(error)await jfAlert("Löschen fehlgeschlagen: "+error.message);else await renderSystemRequests();
  }));
}
async function renderSystemReleases(editId=null) {
  const {data,error}=await supabase.from("jf_platform_release_notes").select("*").order("created_at",{ascending:false});
  if(error)throw error;
  systemReleaseNotesCache=data||[];
  const item=editId?systemReleaseNotesCache.find(row=>row.id===editId):null;
  const val=(name)=>escapeHtml(item?.[name]||"");
  content.innerHTML=heading("SYSTEMVERWALTUNG","Release Notes verwalten","Einmal veröffentlichen – alle angemeldeten Jugendfeuerwehren sehen dieselben Neuerungen.")+
    '<section class="panel"><div class="panel-header"><h2>'+(item?"Release Note bearbeiten":"Neue Release Note erstellen")+'</h2></div><form id="systemReleaseForm" class="system-form"><input type="hidden" name="id" value="'+val("id")+'">'+
    '<label>Version<input name="version" required maxlength="40" placeholder="z. B. 1.4.0" value="'+val("version")+'"></label>'+
    '<label>Kategorie<select name="category"><option value="feature" '+(item?.category==="feature"?"selected":"")+'>Neue Funktion</option><option value="improvement" '+(!item||item.category==="improvement"?"selected":"")+'>Verbesserung</option><option value="fix" '+(item?.category==="fix"?"selected":"")+'>Fehlerbehebung</option><option value="security" '+(item?.category==="security"?"selected":"")+'>Sicherheit</option></select></label>'+
    '<label class="system-form-wide">Titel<input name="title" required maxlength="180" value="'+val("title")+'"></label>'+
    '<label class="system-form-wide">Kurzbeschreibung<input name="summary" required maxlength="500" value="'+val("summary")+'"></label>'+
    '<label class="system-form-wide">Beschreibung<textarea name="body" rows="5" required maxlength="12000">'+val("body")+'</textarea></label>'+
    '<label>Status<select name="status"><option value="draft" '+(!item||item.status==="draft"?"selected":"")+'>Entwurf</option><option value="published" '+(item?.status==="published"?"selected":"")+'>Veröffentlicht</option></select></label>'+
    '<div class="system-form-wide system-form-actions"><button class="primary-btn" type="submit">Speichern</button>'+(item?'<button class="secondary-btn" type="button" id="cancelReleaseEdit">Abbrechen</button>':'')+'<span id="systemReleaseMessage" class="stat-note" role="status"></span></div></form></section>'+
    '<section class="panel"><div class="panel-header"><h2>Versionshistorie ('+systemReleaseNotesCache.length+')</h2></div><div class="table-wrap"><table><thead><tr><th>VERSION</th><th>TITEL</th><th>KATEGORIE</th><th>STATUS</th><th>DATUM</th><th>AKTIONEN</th></tr></thead><tbody>'+
    (systemReleaseNotesCache.length?systemReleaseNotesCache.map(row=>'<tr><td>'+escapeHtml(row.version)+'</td><td><strong>'+escapeHtml(row.title)+'</strong><br><small>'+escapeHtml(row.summary)+'</small></td><td>'+escapeHtml(({feature:"Neue Funktion",improvement:"Verbesserung",fix:"Fehlerbehebung",security:"Sicherheit"})[row.category]||row.category)+'</td><td>'+systemStatusPill(row.status==="published"?"Veröffentlicht":"Entwurf",row.status==="published")+'</td><td>'+escapeHtml(formatDate(row.published_at||row.created_at))+'</td><td><button class="secondary-btn" data-edit-release="'+row.id+'">Bearbeiten</button> <button class="secondary-btn" data-delete-release="'+row.id+'">Löschen</button></td></tr>').join(""):'<tr><td colspan="6" class="empty-note">Noch keine Release Notes angelegt.</td></tr>')+
    '</tbody></table></div></section>';
  document.querySelector("#systemReleaseForm")?.addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),message=document.querySelector("#systemReleaseMessage");
    const data=Object.fromEntries(new FormData(form).entries());const id=data.id;delete data.id;
    data.version=data.version.trim();data.title=data.title.trim();data.summary=data.summary.trim();data.body=data.body.trim();
    data.updated_at=new Date().toISOString();data.created_by=activeUserId;
    if(data.status==="published")data.published_at=item?.published_at||new Date().toISOString();else data.published_at=null;
    button.disabled=true;message.textContent="Wird gespeichert …";
    const result=id?await supabase.from("jf_platform_release_notes").update(data).eq("id",id):await supabase.from("jf_platform_release_notes").insert(data);
    if(result.error){message.textContent="Speichern fehlgeschlagen: "+result.error.message;button.disabled=false;}else await renderSystemReleases();
  });
  document.querySelector("#cancelReleaseEdit")?.addEventListener("click",()=>renderSystemReleases());
  content.querySelectorAll("[data-edit-release]").forEach(button=>button.addEventListener("click",()=>renderSystemReleases(button.dataset.editRelease)));
  content.querySelectorAll("[data-delete-release]").forEach(button=>button.addEventListener("click",async()=>{
    if(!await jfConfirm("Diese Release Note endgültig löschen?",{title:"Release Note löschen",danger:true,confirmLabel:"Löschen"}))return;
    const {error}=await supabase.from("jf_platform_release_notes").delete().eq("id",button.dataset.deleteRelease);
    if(error)await jfAlert("Löschen fehlgeschlagen: "+error.message);else await renderSystemReleases();
  }));
}
async function renderPublicReleaseNotes() {
  const {data,error}=await supabase.from("jf_platform_release_notes").select("id,version,title,summary,body,category,published_at").eq("status","published").not("published_at","is",null).lte("published_at",new Date().toISOString()).order("published_at",{ascending:false});
  if(error){content.innerHTML=heading("JF MANAGER","Release Notes","Veröffentlichte Neuerungen und Verbesserungen.")+systemErrorPanel(error);return;}
  const rows=data||[];
  content.innerHTML=heading("JF MANAGER","Release Notes","Neue Funktionen, Verbesserungen und Fehlerbehebungen – zentral für alle registrierten Jugendfeuerwehren.")+
    (rows.length?rows.map(row=>'<article class="panel release-note-card"><div class="release-note-meta"><strong>Version '+escapeHtml(row.version)+'</strong><span>'+escapeHtml(formatDate(row.published_at))+'</span><span class="status gray">'+escapeHtml(({feature:"Neue Funktion",improvement:"Verbesserung",fix:"Fehlerbehebung",security:"Sicherheit"})[row.category]||row.category)+'</span></div><h2>'+escapeHtml(row.title)+'</h2><p class="release-note-summary">'+escapeHtml(row.summary)+'</p><div class="release-note-body">'+escapeHtml(row.body).replace(/\\n/g,"<br>")+'</div></article>').join(""):'<section class="panel"><div class="empty-note">Es wurden noch keine Release Notes veröffentlicht.</div></section>');
}
async function renderSystemStatus() {
  content.innerHTML=heading("SYSTEMMONITORING","Systemstatus","Aktuelle Verbindungstests. Es werden ausschließlich technische Statusdaten geprüft.")+'<section class="panel"><div class="empty-note">Verbindungen werden geprüft …</div></section>';
  const started=performance.now();
  const checks=await Promise.all([
    supabase.auth.getSession().then(result=>({name:"Authentifizierung",ok:!result.error&&!!result.data?.session,detail:result.error?.message||"Supabase-Sitzung erreichbar"})),
    supabase.from("app_settings").select("id").eq("organization_id",currentOrganizationId).maybeSingle().then(result=>({name:"JF-Digital-Datenbank",ok:!result.error&&!!result.data,detail:result.error?.message||"Datenbankabfrage erfolgreich"})),
    supabase.from("jf_platform_organizations").select("id",{count:"exact",head:true}).then(result=>({name:"Plattformverwaltung",ok:!result.error,detail:result.error?.message||"Organisationsregister erreichbar"}))
  ]);
  const elapsed=Math.round(performance.now()-started);
  content.innerHTML=heading("SYSTEMMONITORING","Systemstatus","Aktuelle Verbindungstests. Es werden ausschließlich technische Statusdaten geprüft.")+
    '<section class="panel"><div class="panel-header"><h2>Verbindungsprüfungen</h2><span class="stat-note">Antwortzeit: '+elapsed+' ms</span></div><div class="table-wrap"><table><thead><tr><th>KOMPONENTE</th><th>STATUS</th><th>ERGEBNIS</th></tr></thead><tbody>'+
    checks.map(check=>'<tr><td>'+escapeHtml(check.name)+'</td><td>'+systemStatusPill(check.ok?"Erreichbar":"Fehler",check.ok)+'</td><td>'+escapeHtml(check.detail)+'</td></tr>').join("")+
    '</tbody></table></div><div class="toolbar" style="padding:10px"><button class="secondary-btn" id="refreshSystemStatus">Erneut prüfen</button></div></section><p class="stat-note">Diese Prüfungen testen die Erreichbarkeit aus der aktuellen Sitzung. Sie sind kein externer Uptime-Monitor.</p>';
  document.querySelector("#refreshSystemStatus")?.addEventListener("click",()=>renderSystemStatus());
}

function isSystemOwner() {
  return String(currentUser?.email || "").trim().toLowerCase() === "luca.schnieder@icloud.com";
}
function renderSectionNav(section, selected) {
  const host = document.querySelector("#sectionNav");
  if (section === "system" && !isSystemOwner()) { host.innerHTML = ""; return; }
  const items = (sectionMenus[section] || []).filter(([key]) => hasManagerPermission(currentProfile?.role, managerModulePermission(key)) && (section !== "modules" || key === "modulesHome" || isModuleEnabled(key)));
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
  const systemViews = ["systemOverview","systemOrganizations","systemRequests","systemReleases","systemStatus"];
  if (systemViews.includes(view)) { void renderSystemModule(view); return; }
  if (view === "releaseNotes") { renderSectionNav("releaseNotes", view); breadcrumb.textContent = "Release Notes"; void renderPublicReleaseNotes(); return; }
  if (configurableModules.some(([key]) => key === view) && !isModuleEnabled(view)) {
    content.innerHTML = heading("MODUL DEAKTIVIERT",moduleNames[view] || view,"Dieses Zusatzmodul wurde durch die Administration deaktiviert.") + '<section class="panel"><div class="notice">Das Modul ist derzeit nicht verfügbar. Wende dich an die Administration.</div></section>';
    return;
  }
  if (!hasManagerPermission(currentProfile?.role, managerModulePermission(view))) {
    content.innerHTML = heading("ZUGRIFF GESPERRT",moduleNames[view] || view,"Für diesen Bereich ist deine Rolle nicht freigeschaltet.") + '<section class="panel"><div class="notice">Bitte wende dich an die Administration, wenn du Zugriff benötigst.</div></section>';
    return;
  }
  renderSectionNav(currentSection, view);
  breadcrumb.textContent = (titles[currentSection] || "") + (moduleNames[view] ? " › " + moduleNames[view] : "");
  const views = { cashbooks: () => window.JF_FINANCE.view("cashbooks"), contributions: () => window.JF_FINANCE.view("contributions"), financeDocuments: () => window.JF_FINANCE.view("financeDocuments"), betreuer: () => window.JF_STAFF_PLANNER.view(), staffTraining: () => window.JF_TRAINING_PLAN.view(), staffManagement: () => window.JF_STAFF_MANAGEMENT.view(), memberManagement: memberManagementView, memberIntake: memberIntakeView, memberProfile: memberProfileView, guardians: memberGuardiansView, moduleSettings: moduleSettingsView, eventManagement: eventManagementView, campParticipants: () => renderZeltlagerSubmoduleHost("campParticipants"), campAccommodation: () => renderZeltlagerSubmoduleHost("campAccommodation"), campStaff: () => renderZeltlagerSubmoduleHost("campStaff"), campPacking: () => renderZeltlagerSubmoduleHost("campPacking"), campMeals: () => renderZeltlagerSubmoduleHost("campMeals"), campConsents: () => renderZeltlagerSubmoduleHost("campConsents"), campContacts: () => renderZeltlagerSubmoduleHost("campContacts"), campCosts: () => renderZeltlagerSubmoduleHost("campCosts"), tasks: () => window.JF_NEW_MODULES.view("tasks", { canCreate: hasManagerActionPermission(currentProfile?.role,"tasks","verwalten",["admin","jf_wart","jf_stellvertreter"]) }), inventory: () => window.JF_NEW_MODULES.view("inventory"), training: () => window.JF_NEW_MODULES.view("training"), maintenanceChecks: () => window.JF_NEW_MODULES.view("maintenanceChecks"), achievements: () => window.JF_NEW_MODULES.view("achievements"), competition: () => window.JF_COMPETITION_MANAGER.view(), pager: () => window.JF_PAGER_MANAGER.view(), annualReport: () => window.JF_ANNUAL_REPORT.view({ members, attendanceRows, allEvents, serviceBookEntries, exercises, exerciseParticipants, awards, appSettings }), documentGenerator: () => window.JF_DOCUMENT_GENERATOR.view(), lockerInspection: () => window.JF_LOCKER_INSPECTION.view(), clothing: clothingView, clothingReports: clothingReportsView, awards: awardsView, masterServices: masterServicesView, groups: groupsView, serviceGroups: groupsView, lockers: lockersView, serviceList: serviceListView, serviceYears: serviceYearsView, serviceBookEntries: serviceBookEntriesView, serviceBookAttendance: serviceBookAttendanceView, serviceBookAbsences: serviceBookAbsencesView, serviceBookMemberEntries: serviceBookMemberEntriesView, equipment: equipmentView, documents: documentsView, reports: reportsView, tickets: supportView, supportHome: supportHomeView, roles: rolesView, maintenance: maintenanceView, accounts: accountsView, adminHome: adminHomeView, moduleSettings: moduleSettingsView, jfInfo: () => adminConfigPlaceholderView("jfInfo"), requiredFields: () => adminConfigPlaceholderView("requiredFields"), settings: settingsView, chatHome: chatView, polls: () => JF_COMMUNICATION.view("polls", { supabase, user: currentUser, role: currentProfile?.role, displayName: currentProfile?.display_name || currentProfile?.username || "JF Manager" }), messages: () => JF_COMMUNICATION.view("messages", { supabase, user: currentUser, role: currentProfile?.role, displayName: currentProfile?.display_name || currentProfile?.username || "JF Manager" }) };
  content.innerHTML = (view === "members" || view === "memberIntake") ? (view === "memberIntake" ? memberIntakeView() : membersView()) : view === "locations" ? locationsView() : view === "planning" ? planningView() : views[view] ? views[view]() : moduleView(view);
  content.querySelectorAll("[data-camp-module]").forEach(button => button.addEventListener("click", () => renderModule(button.dataset.campModule)));
  if (view === "eventManagement" || Object.prototype.hasOwnProperty.call(zeltlagerSections, view)) window.JF_ZELTLAGER?.init(view === "eventManagement" ? null : view, { supabase, user: currentUser, role: currentProfile?.role, organizationId: currentOrganizationId, members, profiles, navigate: renderModule });
  wireView();
  if (view === "jfInfo" || view === "requiredFields") wireAdminSettings(view);
  if (view === "moduleSettings") wireModuleSettings();
  if (["cashbooks","contributions","financeDocuments"].includes(view)) window.JF_FINANCE.init(view, { supabase, user: currentUser, role: currentProfile?.role, organizationId: currentOrganizationId });
  if (view === "annualReport") window.JF_ANNUAL_REPORT.init({ organizationId: currentOrganizationId, organizationName: appSettings?.jf_name || "Jugendfeuerwehr" });
  if (view === "documentGenerator") window.JF_DOCUMENT_GENERATOR.init({ supabase, user: currentUser, role: currentProfile?.role, organizationId: currentOrganizationId, organizationName: appSettings?.jf_name || "Jugendfeuerwehr" });
  if (view === "competition") window.JF_COMPETITION_MANAGER.init({ supabase, user: currentUser, role: currentProfile?.role, organizationId: currentOrganizationId });
  if (["tasks","inventory","training","maintenanceChecks","achievements"].includes(view)) window.JF_NEW_MODULES.init(view, { supabase, user: currentUser, role: currentProfile?.role, organizationId: currentOrganizationId, canCreate: hasManagerActionPermission(currentProfile?.role,"tasks","verwalten",["admin","jf_wart","jf_stellvertreter"]), canEdit: hasManagerActionPermission(currentProfile?.role,"tasks","bearbeiten",["admin","leader","jf_wart","jf_stellvertreter","betreuer"]), canDelete: hasManagerActionPermission(currentProfile?.role,"tasks","löschen",["admin","jf_wart","jf_stellvertreter"]) });
  if (view === "staffManagement") window.JF_STAFF_MANAGEMENT.init({ supabase, user: currentUser, role: currentProfile?.role, organizationId: currentOrganizationId });
  if (view === "betreuer") window.JF_STAFF_PLANNER.init({ supabase, user: currentUser, role: currentProfile?.role, organizationId: currentOrganizationId });
  if (view === "staffTraining") window.JF_TRAINING_PLAN.init({ supabase, user: currentUser, role: currentProfile?.role, organizationId: currentOrganizationId });
  if (view === "pager") window.JF_PAGER_MANAGER.init({ supabase, user: currentUser, role: currentProfile?.role, profiles });
  if (view === "lockerInspection") window.JF_LOCKER_INSPECTION.init({ supabase, user: currentUser, role: currentProfile?.role });
  if (view === "clothingReports") wireClothingReports();
  if (view === "reports") wireReports();
  if (view === "accounts") { wirePinManagement(); wireAccountsManagement(); }
  if (view === "settings") wireSettings();
  if (view === "reports") wireReports();
  if (view === "roles") wireRolePermissions();
  wireCrudForms();
  if (view === "polls" || view === "messages") JF_COMMUNICATION.init({ supabase, user: currentUser, role: currentProfile?.role, displayName: currentProfile?.display_name || currentProfile?.username || "JF Manager", type: view });
  if (view === "tickets") loadSupportTickets();
  if (view === "maintenance") wireMaintenancePeriods();
  if (view === "chatHome") { window.JUVIS_MESSENGER_UI?.init({ getSupabase: () => supabase, getUser: () => ({ id: activeUserId }), getRole: () => currentProfile?.role }); window.JUVIS_MESSENGER_UI?.load(); }
  if (["serviceBookEntries","serviceBookAttendance","serviceBookAbsences","serviceBookMemberEntries"].includes(view)) wireServiceBook(view);
  wireCalendar();
  if(view==="planning"){startCentralCalendarAutoRefresh();void refreshCentralCalendarSources();}
  const toggle = document.querySelector("#toggleMaintenance");
  if (toggle) toggle.addEventListener("click", async () => {
    toggle.disabled = true;
    const { error } = await supabase.from("app_settings").update({ maintenance_mode: !appSettings?.maintenance_mode, updated_by: activeUserId }).eq("organization_id", currentOrganizationId);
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
  const selected = view === "serviceBook" ? "serviceBookEntries" : view === "memberManagement" ? "memberManagement" : view === "members" ? "members" : view === "planning" || view === "dienstverwaltung" ? "planning" :
    view === "equipment" || view === "documents" || view === "reports" ? view : view === "settings" ? "settings" :
    view === "chat" ? "chatHome" : view === "releaseNotes" ? "releaseNotes" : view === "support" ? "tickets" :
    view === "admin" ? "adminHome" : view === "betreuer" ? "betreuer" : view === "modules" ? "modulesHome" : view === "eventManagement" ? "eventManagement" : view === "finance" ? "cashbooks" : view === "system" ? "systemOverview" : null;
  navButtons.forEach(button => { button.hidden = !canOpenManagerSection(button.dataset.view); });
  renderSectionNav(view, selected);
  if (!canOpenManagerSection(view)) { content.innerHTML = heading("ZUGRIFF GESPERRT",titles[view] || view,"Deine Rolle ist für diesen Bereich nicht freigeschaltet."); return; }
  if (view === "system") { renderModule("systemOverview"); return; }
  if (view === "serviceBook") { renderModule("serviceBookEntries"); return; }
  if (view === "betreuer") { renderModule("betreuer"); return; }
  if (view === "finance") { renderModule("cashbooks"); return; }
  content.innerHTML = view === "dashboard" ? dashboard() : view === "memberManagement" ? memberManagementView() : view === "members" ? membersView() :
    view === "planning" || view === "dienstverwaltung" ? planningView() : view === "attendance" ? attendanceView() :
    view === "organisation" ? organisationView() : view === "admin" ? adminHomeView() :
    view === "support" ? supportView() : view === "settings" ? settingsView() :
    view === "modules" ? moduleView("modulesHome") : view === "reports" ? reportsView() : view === "eventManagement" ? eventManagementView() : view === "chat" ? chatView() : view === "releaseNotes" ? (heading("JF MANAGER","Release Notes","Veröffentlichte Neuerungen und Verbesserungen.") + '<section class="panel"><div class="empty-note">Release Notes werden geladen …</div></section>') : simpleView(view);
  wireView();
  wireCrudForms();
  wireCalendar();
  if (view === "eventManagement") document.querySelector("#openEventPlanning")?.addEventListener("click", () => { render("dienstverwaltung"); document.querySelector("#toggleEventForm")?.click(); });
  if (view === "roles" || view === "admin") wireRolePermissions();
  if (view === "releaseNotes") void renderPublicReleaseNotes();
  if (view === "settings") wireSettings();
  if (view === "support") loadSupportTickets();
  if (view === "chat") { window.JUVIS_MESSENGER_UI?.init({ getSupabase: () => supabase, getUser: () => ({ id: activeUserId }), getRole: () => currentProfile?.role }); window.JUVIS_MESSENGER_UI?.load(); }
}
async function publishServicePlanNotice(title, body) {
  const target_roles=["admin","leader","jf_wart","jf_stellvertreter","betreuer","jugendsprecher","stv_jugendsprecher","member","erziehungsberechtigte","sonstige_funktion"];
  try {
    const {error}=await supabase.from("messages").insert({
      title,body,target_roles,sender_id:activeUserId,
      sender_name:currentProfile?.display_name||currentProfile?.username||"JF Manager",
      sender_role:currentProfile?.role||""
    });
    return error;
  } catch(error) { return error; }
}
function wireCalendar() {
  const prev=document.querySelector("#calendarPrev"),next=document.querySelector("#calendarNext");
  const today=document.querySelector("#calendarToday"),open=document.querySelector("#toggleEventForm");
  const shift=direction=>{
    if(calendarViewMode==="day")calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth(),calendarDate.getDate()+direction,12);
    else if(calendarViewMode==="week")calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth(),calendarDate.getDate()+direction*7,12);
    else calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()+direction,1,12);
    renderModule("planning");
  };
  if(prev)prev.addEventListener("click",()=>shift(-1));
  if(next)next.addEventListener("click",()=>shift(1));
  if(today)today.addEventListener("click",()=>{calendarDate=new Date();calendarViewMode="month";renderModule("planning");});
  if(open)open.addEventListener("click",()=>{const p=document.querySelector("#eventCreatePanel");if(p)p.hidden=!p.hidden;});
  document.querySelectorAll("[data-calendar-view]").forEach(button=>button.addEventListener("click",()=>{calendarViewMode=button.dataset.calendarView;renderModule("planning");}));
  document.querySelectorAll("[data-calendar-filter]").forEach(input=>input.addEventListener("change",()=>{
    const checked=[...document.querySelectorAll("[data-calendar-filter]:checked")].map(x=>x.dataset.calendarFilter);
    calendarTypeFilters=checked.length===7?[]:(checked.length?checked:["__none__"]);
    renderModule("planning");
  }));
  document.querySelectorAll("[data-calendar-date]").forEach(button=>button.addEventListener("click",()=>{
    const [y,m,d]=button.dataset.calendarDate.split("-").map(Number);
    calendarDate=new Date(y,m-1,d,12);calendarViewMode="day";renderModule("planning");
  }));
  document.querySelectorAll("[data-calendar-event]").forEach(button=>button.addEventListener("click",()=>{
    const event=calendarDisplayEvents.find(item=>item.id===button.dataset.calendarEvent);
    if(!event)return;
    const type=JF_CALENDAR.typeInfo(event.type);
    const date=event.allDay?"Ganztägig":new Date(event.startsAt).toLocaleString("de-DE",{dateStyle:"full",timeStyle:"short"});
    const end=event.endsAt?"\nEnde: "+new Date(event.endsAt).toLocaleString("de-DE",{dateStyle:"short",timeStyle:"short"}):"";
    showAppDialog(type.label+"\n"+event.title+"\n\nDatum: "+date+end+(event.location?"\nOrt: "+event.location:"")+(event.description?"\n\n"+event.description:""),{title:"Termindetails"});
  }));
  document.querySelector("#exportYearIcs")?.addEventListener("click",exportAnnualCalendarIcs);
  document.querySelector("#exportYearPdf")?.addEventListener("click",exportAnnualCalendarPdf);
  const form=document.querySelector("#eventCreateForm");
  if(form)form.addEventListener("submit",async e=>{
    e.preventDefault();const f=new FormData(form),msg=document.querySelector("#eventFormMessage"),btn=document.querySelector("#saveEventButton");
    const date=f.get("date"),start=f.get("start"),end=f.get("end"),repeat=f.get("repeat")||"none";
    const baseStart=new Date(date+"T"+start),baseEnd=end?new Date(date+"T"+end):null;
    if(Number.isNaN(baseStart.getTime())){msg.textContent="Bitte ein gültiges Datum und eine Beginnzeit angeben.";return;}
    if(baseEnd && baseEnd<=baseStart){msg.textContent="Das Ende muss nach dem Beginn liegen.";return;}
    const editId=form.dataset.editId;
    const selectedLocationId=String(f.get("location_id")||"");
    const selectedLocation=jfLocations.find(x=>String(x.id)===selectedLocationId);
    const existingEvent=editId?allEvents.find(x=>String(x.id)===String(editId)):null;
    if(selectedLocation&&!selectedLocation.is_active&&String(existingEvent?.location_id||"")!==String(selectedLocation.id)){msg.textContent="Inaktive Standorte können nicht für neue Dienste ausgewählt werden.";return;}
    const dates=[new Date(baseStart)];
    if(!editId && repeat!=="none"){
      const year=baseStart.getFullYear(),last=new Date(year,11,31);
      const step=repeat==="weekly"?7:repeat==="biweekly"?14:0;
      if(step){for(let d=new Date(baseStart);;){d.setDate(d.getDate()+step);if(d>last)break;dates.push(new Date(d));}}
      else {for(let n=1;n<12;n++){const targetMonth=baseStart.getMonth()+n,lastDay=new Date(year,targetMonth+1,0).getDate();const d=new Date(year,targetMonth,Math.min(baseStart.getDate(),lastDay));if(d.getFullYear()===year)dates.push(d);}}
    }
    btn.disabled=true;msg.textContent=editId?"Termin wird gespeichert …":dates.length>1?dates.length+" Termine werden angelegt …":"Termin wird gespeichert …";
    const payloadFor=d=>{
      const starts_at=new Date(d.getFullYear(),d.getMonth(),d.getDate(),baseStart.getHours(),baseStart.getMinutes()).toISOString();
      const ends_at=baseEnd?new Date(d.getFullYear(),d.getMonth(),d.getDate(),baseEnd.getHours(),baseEnd.getMinutes()).toISOString():null;
      const selectedLocation=jfLocations.find(x=>String(x.id)===String(f.get("location_id")||""));
      const customLocation=String(f.get("location")||"").trim();
      return {title:String(f.get("title")).trim(),calendar_category:String(f.get("calendar_category")||"service"),starts_at,ends_at,location_id:selectedLocation?.id||null,location:customLocation||selectedLocation?.name||null,description:String(f.get("description")||"").trim()||null};
    };
    let error=null;
    if(editId){const result=await supabase.from("events").update(payloadFor(baseStart)).eq("id",editId);error=result.error;}
    else {
      const rows=dates.map(d=>({...payloadFor(d),created_by:activeUserId}));
      const result=await supabase.from("events").insert(rows);error=result.error;
    }
    if(error){msg.textContent="Speichern fehlgeschlagen: "+error.message;btn.disabled=false;return;}
    const actionLabel=editId?"Terminänderung":"Neue Dienstplanung";
    const dateLabel=dates.length>1?formatDate(dates[0].toISOString())+" bis "+formatDate(dates[dates.length-1].toISOString()):formatDate(baseStart.toISOString());
    const noticeError=await publishServicePlanNotice(actionLabel+": "+String(f.get("title")).trim(),(editId?"Ein Diensttermin wurde geändert.":"Es wurde ein neuer Dienstplantermin angelegt.")+"\n\nDienst: "+String(f.get("title")).trim()+"\nZeitraum: "+dateLabel+"\nBeginn: "+String(start)+(end?" bis "+String(end):"")+"\nOrt: "+(String(f.get("location")||"").trim()||"—")+"\n\nBitte den aktuellen Dienstplan im JF Manager beachten.");
    delete form.dataset.editId;
    await loadData();renderModule("planning");
    if(noticeError)showAppDialog("Der Dienst wurde gespeichert, aber die automatische Bekanntgabe konnte nicht veröffentlicht werden: "+noticeError.message,{title:"Bekanntgabe fehlgeschlagen"});
  });
}
function exportAnnualCalendarIcs(){
  const year=calendarDate.getFullYear();
  const list=calendarDisplayEvents.filter(e=>e.startsAt.getFullYear()===year);
  const stamp=d=>new Date(d).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
  const dateOnly=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("");
  const esc=v=>String(v||"").replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;");
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//JF Manager//Zentraler Veranstaltungskalender//DE","CALSCALE:GREGORIAN","METHOD:PUBLISH"];
  list.forEach(e=>{
    lines.push("BEGIN:VEVENT","UID:"+esc(e.id)+"@jf-manager","DTSTAMP:"+stamp(new Date()));
    if(e.allDay)lines.push("DTSTART;VALUE=DATE:"+dateOnly(e.startsAt));
    else {lines.push("DTSTART:"+stamp(e.startsAt));if(e.endsAt)lines.push("DTEND:"+stamp(e.endsAt));}
    lines.push("SUMMARY:"+esc(e.title),"DESCRIPTION:"+esc(e.description),"LOCATION:"+esc(e.location),"END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  const blob=new Blob([lines.join("\r\n")],{type:"text/calendar;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="JF-Kalender-"+year+".ics";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}
function exportAnnualCalendarPdf(){
  const year=calendarDate.getFullYear();
  const list=calendarDisplayEvents.filter(e=>e.startsAt.getFullYear()===year).sort((a,b)=>a.startsAt-b.startsAt);
  const rows=list.map(e=>"<tr><td>"+escapeHtml(formatDate(e.startsAt.toISOString()))+"</td><td>"+escapeHtml(e.allDay?"Ganztägig":formatTime(e.startsAt))+"</td><td>"+escapeHtml(JF_CALENDAR.typeInfo(e.type).label)+"</td><td>"+escapeHtml(e.title)+"</td><td>"+escapeHtml(e.location||"—")+"</td></tr>").join("");
  const w=window.open("","_blank");if(!w){showAppDialog("Der Druckdialog wurde vom Browser blockiert. Bitte Pop-ups für den JF Manager erlauben.");return;}
  w.document.write("<!doctype html><html lang='de'><head><meta charset='utf-8'><title>JF Kalender "+year+"</title><style>body{font:12px Arial,sans-serif;color:#14243a;padding:24px}h1{font-size:22px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:8px;border-bottom:1px solid #d8e0e9}th{background:#edf2f8}@media print{body{padding:0}}</style></head><body><h1>Zentraler Veranstaltungskalender "+year+"</h1><p>JF Manager · "+list.length+" Termine</p><table><thead><tr><th>Datum</th><th>Zeit</th><th>Kategorie</th><th>Termin</th><th>Ort</th></tr></thead><tbody>"+(rows||"<tr><td colspan='5'>Keine Termine vorhanden.</td></tr>")+"</tbody></table><script>window.onload=()=>window.print()<\/script></body></html>");
  w.document.close();
}
async function wireMaintenancePeriods() {
  const table=document.querySelector("#maintenancePeriodsTable"),form=document.querySelector("#maintenancePeriodForm");
  const msg=document.querySelector("#maintenancePeriodMessage");
  const submit=document.querySelector("#maintenancePeriodSubmit");
  const cancel=document.querySelector("#maintenancePeriodCancel");
  const formTitle=document.querySelector("#maintenancePeriodFormTitle");
  const toLocalInput=value=>{
    if(!value)return "";
    const d=new Date(value);
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")+"T"+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
  };
  const resetEditor=()=>{
    if(!form)return;
    form.reset();delete form.dataset.editId;
    if(formTitle)formTitle.textContent="Wartungszeitraum erstellen";
    if(submit)submit.textContent="Zeitraum speichern";
    if(cancel)cancel.hidden=true;
    if(msg)msg.textContent="";
  };
  if(table){
    const {data,error}=await supabase.from("jf_manager_maintenance_periods").select("id,title,starts_at,ends_at,message").order("starts_at",{ascending:false});
    table.innerHTML=error?'<tr><td colspan="5">Zeiträume konnten nicht geladen werden: '+escapeHtml(error.message)+'</td></tr>':
      (data||[]).map(p=>'<tr><td>'+escapeHtml(p.title)+'</td><td>'+formatDate(p.starts_at,{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})+'</td><td>'+formatDate(p.ends_at,{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})+'</td><td>'+escapeHtml(p.message||"—")+'</td><td><button type="button" class="secondary-btn" data-edit-maintenance="'+escapeHtml(p.id)+'">Bearbeiten</button> <button type="button" class="secondary-btn" data-delete-maintenance="'+escapeHtml(p.id)+'">Löschen</button></td></tr>').join("")||'<tr><td colspan="5">Noch keine Wartungszeiträume geplant.</td></tr>';
    table.querySelectorAll("[data-edit-maintenance]").forEach(button=>button.addEventListener("click",()=>{
      const record=(data||[]).find(p=>String(p.id)===button.dataset.editMaintenance);
      if(!record||!form)return;
      form.reset();form.dataset.editId=record.id;
      form.elements.title.value=record.title||"";
      form.elements.starts_at.value=toLocalInput(record.starts_at);
      form.elements.ends_at.value=toLocalInput(record.ends_at);
      form.elements.message.value=record.message||"";
      if(formTitle)formTitle.textContent="Wartungszeitraum bearbeiten";
      if(submit)submit.textContent="Änderungen speichern";
      if(cancel)cancel.hidden=false;
      if(msg)msg.textContent="";
      form.scrollIntoView({behavior:"smooth",block:"center"});
    }));
    table.querySelectorAll("[data-delete-maintenance]").forEach(button=>button.addEventListener("click",async()=>{
      if(button.dataset.confirmDelete!=="yes"){
        button.dataset.confirmDelete="yes";
        button.textContent="Wirklich löschen?";
        return;
      }
      button.disabled=true;
      const {error:deleteError}=await supabase.from("jf_manager_maintenance_periods").delete().eq("id",button.dataset.deleteMaintenance);
      if(deleteError){button.disabled=false;button.dataset.confirmDelete="";button.textContent="Löschen";if(msg)msg.textContent="Löschen fehlgeschlagen: "+deleteError.message;return;}
      if(form?.dataset.editId===button.dataset.deleteMaintenance)resetEditor();
      if(msg)msg.textContent="Wartungszeitraum wurde gelöscht.";
      await wireMaintenancePeriods();
    }));
  }
  if(form&&!form.dataset.maintenanceBound){
    form.dataset.maintenanceBound="yes";
    if(cancel)cancel.addEventListener("click",resetEditor);
    form.addEventListener("submit",async e=>{
    e.preventDefault();
    const f=new FormData(form);
    const starts_at=new Date(f.get("starts_at")).toISOString(),ends_at=new Date(f.get("ends_at")).toISOString();
    if(new Date(ends_at)<=new Date(starts_at)){if(msg)msg.textContent="Das Ende muss nach dem Beginn liegen.";return;}
    if(submit)submit.disabled=true;
    const payload={title:String(f.get("title")).trim(),starts_at,ends_at,message:String(f.get("message")||"").trim()||null};
    const editId=form.dataset.editId;
    const result=editId
      ? await supabase.from("jf_manager_maintenance_periods").update(payload).eq("id",editId)
      : await supabase.from("jf_manager_maintenance_periods").insert({...payload,created_by:activeUserId});
    if(result.error){if(msg)msg.textContent=(editId?"Änderungen":"Speichern")+" fehlgeschlagen: "+result.error.message;}
    else{resetEditor();if(msg)msg.textContent=editId?"Wartungszeitraum wurde aktualisiert.":"Wartungszeitraum wurde angelegt.";await wireMaintenancePeriods();}
    if(submit)submit.disabled=false;
    });
  }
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
    if(!id)payload.created_by=activeUserId;
    const fieldLabels = {first_name:"Vorname",last_name:"Nachname",email:"E-Mail-Adresse",phone:"Telefonnummer",birth_date:"Geburtsdatum",join_date:"Eintrittsdatum",known_position:"Funktion",locker_number:"Spindnummer"};
    for (const field of requiredMemberFields) {
      if (!String(payload[field] ?? "").trim()) {
        msg.textContent = "Bitte das Pflichtfeld „" + (fieldLabels[field] || field) + "“ ausfüllen.";
        memberForm.elements.namedItem(field)?.focus();
        return;
      }
    }
    btn.disabled=true;msg.textContent="Speichern …";
    const result=id?await supabase.from("members").update(payload).eq("id",id):await supabase.from("members").insert(payload);
    if(result.error)msg.textContent="Fehler: "+result.error.message;else{await loadData();renderModule(currentSection==="memberManagement"?(id?"memberProfile":"memberManagement"):"members");}btn.disabled=false;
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
    setFormValues(serviceYearEditor.form,{...r,is_archived:String(r.is_archived),start_date:r.start_date||String(r.year)+"-01-01",end_date:r.end_date||String(r.year)+"-12-31"});
    document.getElementById("serviceYearEditorTitle").textContent="Dienstjahr bearbeiten";
    serviceYearEditor.panel.hidden=false;serviceYearEditor.panel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  const serviceYearForm=document.getElementById("serviceYearForm");
  if(serviceYearForm)serviceYearForm.addEventListener("submit",async e=>{
    e.preventDefault();
    const f=new FormData(serviceYearForm),id=f.get("id"),msg=document.getElementById("serviceYearFormMessage"),btn=document.getElementById("saveServiceYearButton");
    const year=Number(f.get("year"));
    if(!Number.isInteger(year)||year<2000||year>2100){msg.textContent="Bitte ein gültiges Jahr zwischen 2000 und 2100 eingeben.";return;}
    const start_date=String(f.get("start_date")||""),end_date=String(f.get("end_date")||"");
    if(!start_date||!end_date||start_date>end_date){msg.textContent="Bitte einen gültigen Zeitraum mit Startdatum vor oder am Enddatum festlegen.";return;}
    const overlap=serviceYears.find(x=>x.id!==id&&!x.is_archived&&start_date<=x.end_date&&end_date>=x.start_date);
    if(f.get("is_archived")!=="true"&&overlap){msg.textContent="Der Zeitraum überschneidet sich mit "+(overlap.title||overlap.year)+".";return;}
    const payload={year,title:String(f.get("title")||"").trim()||null,start_date,end_date,is_archived:f.get("is_archived")==="true",archived_at:f.get("is_archived")==="true"?(serviceYears.find(x=>x.id===id)?.archived_at||new Date().toISOString()):null};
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
        form.elements.start.value=timeValue;form.elements.end.value=endValue;form.elements.location_id.value=r.location_id||"";form.elements.location.value=r.location_id?"":(r.location||"");
        form.elements.description.value=r.description||"";document.querySelector("#eventCreatePanel h2").textContent="Dienst bearbeiten";
        p.hidden=false;p.scrollIntoView({behavior:"smooth",block:"start"});
      },0);
      return;
    }
    const form=document.getElementById("eventCreateForm");form.dataset.editId=r.id;
    form.elements.title.value=r.title||"";form.elements.date.value=dateValue;form.elements.start.value=timeValue;form.elements.end.value=endValue;form.elements.location_id.value=r.location_id||"";form.elements.location.value=r.location_id?"":(r.location||"");form.elements.description.value=r.description||"";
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
    const payload={event_id:f.get("event_id"),topic:String(f.get("topic")||"").trim()||null,entry:String(f.get("entry")||"").trim(),learning_objectives:String(f.get("learning_objectives")||"").trim()||null,activities:String(f.get("activities")||"").trim()||null,responsible_user_ids:f.getAll("responsible_user_ids"),notes:String(f.get("notes")||"").trim()||null,updated_at:new Date().toISOString()};
    if(!id)payload.created_by=activeUserId;
    button.disabled=true;msg.textContent="Dienstbericht wird gespeichert …";
    const {error}=id?await supabase.from("service_book_entries").update(payload).eq("id",id):await supabase.from("service_book_entries").insert(payload);
    if(error){msg.textContent="Speichern fehlgeschlagen: "+error.message;button.disabled=false;return;}
    await loadData();renderModule("serviceBookEntries");
  });
  content.querySelectorAll("[data-edit-service-entry]").forEach(button=>button.addEventListener("click",()=>{
    const row=serviceBookEntries.find(item=>item.id===button.dataset.editServiceEntry);if(!row||!entryForm||!entryPanel)return;
    setFormValues(entryForm,{id:row.id,event_id:row.event_id,topic:row.topic||"",entry:row.entry,learning_objectives:row.learning_objectives||"",activities:row.activities||"",notes:row.notes||""});
    const assigned=new Set((row.responsible_user_ids||[]).map(String));
    [...entryForm.elements.responsible_user_ids.options].forEach(option=>option.selected=assigned.has(String(option.value)));
    document.getElementById("serviceEntryEditorTitle").textContent="Dienstbericht bearbeiten";entryPanel.hidden=false;entryPanel.scrollIntoView({behavior:"smooth",block:"start"});
  }));
  content.querySelectorAll("[data-export-service-entry]").forEach(button=>button.addEventListener("click",()=>exportServiceBookPdf(button.dataset.exportServiceEntry)));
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
function applyOrgIdentity() {
  const name = String(appSettings?.jf_name || "").trim();
  const logo = safeExternalUrl(appSettings?.logo_url);
  const brand = document.querySelector(".brand-logo");
  if (brand) {
    if (!brand.dataset.defaultSrc) brand.dataset.defaultSrc = brand.getAttribute("src") || "";
    brand.src = logo || brand.dataset.defaultSrc;
    brand.alt = name ? name + " – JF Manager" : "JF Manager";
  }
  document.title = name ? "JF Manager · " + name : "JF Manager";
}
function applySavedAppearance() {
  const key = "jf-manager-user-settings:" + String(activeUserId || "local");
  let preferences = {};
  try { preferences = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch { preferences = {}; }
  const theme = preferences.theme || "light";
  const systemDark = theme === "system" && Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  document.body.classList.toggle("jf-theme-dark", theme === "dark" || systemDark);
  document.body.classList.toggle("jf-density-compact", preferences.density === "compact");
  document.documentElement.dataset.jfTheme = theme;
}
function wireSettings() {
  const key = "jf-manager-user-settings:" + String(activeUserId || "local");
  let preferences = {};
  try { preferences = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch { preferences = {}; }
  const defaults = {theme:"light",density:"comfortable",notifyGeneral:true,notifyEvents:true,notifyCommunication:true};
  preferences = {...defaults,...preferences};
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(preferences));
      const status = document.getElementById("settingsSaveStatus");
      if (status) status.textContent = "Gespeichert – " + new Intl.DateTimeFormat("de-DE",{hour:"2-digit",minute:"2-digit"}).format(new Date());
    } catch {
      const status = document.getElementById("settingsSaveStatus");
      if (status) status.textContent = "Speichern auf diesem Gerät ist nicht möglich.";
    }
  };
  const apply = () => {
    const systemDark = preferences.theme === "system" && Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches);
    document.body.classList.toggle("jf-theme-dark", preferences.theme === "dark" || systemDark);
    document.body.classList.toggle("jf-density-compact", preferences.density === "compact");
    document.documentElement.dataset.jfTheme = preferences.theme;
  };
  const theme = document.querySelector('[data-setting="theme"]');
  const density = document.querySelector('[data-setting="density"]');
  if (theme) { theme.value = preferences.theme; theme.addEventListener("change",()=>{preferences.theme=theme.value;apply();save();}); }
  if (density) { density.value = preferences.density; density.addEventListener("change",()=>{preferences.density=density.value;apply();save();}); }
  for (const name of ["notifyGeneral","notifyEvents","notifyCommunication"]) {
    const input = document.querySelector('[data-setting="' + name + '"]');
    if (!input) continue;
    input.checked = Boolean(preferences[name]);
    input.addEventListener("change",()=>{preferences[name]=input.checked;save();});
  }
  const signOut = document.getElementById("settingsSignOut");
  if (signOut) signOut.addEventListener("click",()=>signOutButton?.click());
  apply();
}
function wireView() {
  const locationForm=document.getElementById("locationForm"),locationPanel=document.getElementById("locationEditor");
  document.getElementById("addLocation")?.addEventListener("click",()=>{locationForm?.reset();if(locationForm)locationForm.elements.id.value="";document.getElementById("locationEditorTitle").textContent="Standort anlegen";locationPanel.hidden=false;locationPanel.scrollIntoView({behavior:"smooth",block:"start"});});
  document.getElementById("cancelLocationEdit")?.addEventListener("click",()=>{locationPanel.hidden=true;});
  content.querySelectorAll("[data-edit-location]").forEach(button=>button.addEventListener("click",()=>{const item=jfLocations.find(x=>String(x.id)===button.dataset.editLocation);if(!item||!locationForm)return;locationForm.reset();for(const key of ["id","name","street","postal_code","city","description"])locationForm.elements[key].value=item[key]||"";document.getElementById("locationEditorTitle").textContent="Standort bearbeiten";locationPanel.hidden=false;locationPanel.scrollIntoView({behavior:"smooth",block:"start"});}));
  content.querySelectorAll("[data-toggle-location]").forEach(button=>button.addEventListener("click",async()=>{const item=jfLocations.find(x=>String(x.id)===button.dataset.toggleLocation);if(!item)return;button.disabled=true;const {error}=await supabase.from("jf_locations").update({is_active:!item.is_active,updated_at:new Date().toISOString()}).eq("id",item.id);if(error){window.alert("Standortstatus konnte nicht geändert werden: "+error.message);button.disabled=false;return;}await loadData();renderModule("locations");}));
  if(locationForm)locationForm.addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(locationForm),id=String(f.get("id")||""),msg=document.getElementById("locationFormMessage"),button=document.getElementById("saveLocationButton");const payload={name:String(f.get("name")||"").trim(),street:String(f.get("street")||"").trim()||null,postal_code:String(f.get("postal_code")||"").trim()||null,city:String(f.get("city")||"").trim()||null,description:String(f.get("description")||"").trim()||null};if(!payload.name){msg.textContent="Bitte eine Bezeichnung eingeben.";return;}button.disabled=true;const result=id?await supabase.from("jf_locations").update({...payload,updated_at:new Date().toISOString()}).eq("id",id):await supabase.from("jf_locations").insert({...payload,created_by:activeUserId});if(result.error){msg.textContent="Speichern fehlgeschlagen: "+result.error.message;button.disabled=false;return;}await loadData();renderModule("locations");});
  content.querySelectorAll("[data-open-member-profile]").forEach(button=>button.addEventListener("click",()=>{selectedMemberId=button.dataset.openMemberProfile;renderModule("memberProfile");}));
  document.getElementById("copyIntakeLink")?.addEventListener("click",async()=>{const input=document.getElementById("publicIntakeLink");try{await navigator.clipboard.writeText(input.value);window.alert("Anmeldelink wurde kopiert.");}catch{input.select();document.execCommand("copy");window.alert("Anmeldelink wurde kopiert.");}});
  document.getElementById("downloadIntakeGuide")?.addEventListener("click",openIntakeGuidePdf);
  document.getElementById("intakeStatusFilter")?.addEventListener("change",event=>{const filter=event.target.value;content.querySelectorAll("#intakeApplicationsTable tr").forEach(row=>{const status=row.querySelector(".status")?.textContent||"";row.hidden=!!filter&&status!==({anfrage:"Anfrage",pruefung:"In Prüfung",aufgenommen:"Aufgenommen",abgelehnt:"Abgelehnt"}[filter]);});});
  content.querySelectorAll("[data-application-status]").forEach(button=>button.addEventListener("click",async()=>{const {error}=await supabase.from("jf_member_applications").update({status:button.dataset.status,reviewed_at:new Date().toISOString(),reviewed_by:activeUserId,updated_at:new Date().toISOString()}).eq("id",button.dataset.applicationStatus);if(error){window.alert("Status konnte nicht geändert werden: "+error.message);return;}await loadData();renderModule("memberIntake");}));
  content.querySelectorAll("[data-accept-application]").forEach(button=>button.addEventListener("click",async()=>{if(!await window.jfConfirm("Diese Aufnahmeanfrage in den regulären Mitgliederbestand übernehmen und ein Mitgliederprofil erstellen?"))return;button.disabled=true;const {data,error}=await supabase.rpc("jf_accept_member_application",{p_application_id:button.dataset.acceptApplication});if(error){window.alert("Aufnahme fehlgeschlagen: "+error.message);button.disabled=false;return;}await loadData();selectedMemberId=data;renderModule("memberProfile");}));
  content.querySelectorAll("[data-back-member-list]").forEach(button=>button.addEventListener("click",()=>renderModule("memberManagement")));

  content.querySelectorAll("[data-export-member-pdf]").forEach(button=>button.addEventListener("click",exportMemberProfilePdf));
  const transitionForm=document.getElementById("memberTransitionForm");
  if(transitionForm)transitionForm.addEventListener("submit",async event=>{event.preventDefault();const values=new FormData(transitionForm),message=document.getElementById("memberTransitionMessage"),eventType=String(values.get("event_type")),eventDate=String(values.get("event_date")||"");if(!eventDate){message.textContent="Bitte ein Datum auswählen.";return;}if(!await window.jfConfirm(eventType==="austritt"?"Austritt dokumentieren? Das Mitglied wird als ausgeschieden markiert.":"Übertritt in die Einsatzabteilung dokumentieren?"))return;const {error}=await supabase.rpc("jf_record_member_transition",{p_member_id:selectedMemberId,p_event_type:eventType,p_event_date:eventDate,p_notes:String(values.get("notes")||"").trim()||null});if(error){message.textContent="Speichern fehlgeschlagen: "+error.message;return;}await loadData();renderModule("memberProfile");});
  const guardianPanel=document.getElementById("guardianEditor"),guardianForm=document.getElementById("guardianForm");
  const addGuardian=document.getElementById("addGuardian"),cancelGuardian=document.getElementById("cancelGuardianEdit");
  if(addGuardian&&guardianForm&&guardianPanel)addGuardian.addEventListener("click",()=>{guardianForm.reset();guardianForm.elements.id.value="";document.getElementById("guardianEditorTitle").textContent="Erziehungsberechtigten anlegen";guardianPanel.hidden=false;guardianPanel.scrollIntoView({behavior:"smooth",block:"start"});});
  if(cancelGuardian&&guardianPanel)cancelGuardian.addEventListener("click",()=>guardianPanel.hidden=true);
  content.querySelectorAll("[data-edit-guardian]").forEach(button=>button.addEventListener("click",()=>{const g=jfGuardians.find(x=>String(x.id)===String(button.dataset.editGuardian));if(!g||!guardianForm||!guardianPanel)return;guardianForm.reset();guardianForm.elements.id.value=g.id;for(const key of ["first_name","last_name","relationship","phone","email","street","postal_code","city","notes"])guardianForm.elements[key].value=g[key]||"";const linked=jfGuardianMembers.filter(x=>String(x.guardian_id)===String(g.id));guardianForm.querySelectorAll('input[name="member_id"]').forEach(input=>input.checked=linked.some(x=>String(x.member_id)===String(input.value)));document.getElementById("guardianEditorTitle").textContent="Erziehungsberechtigten bearbeiten";guardianPanel.hidden=false;guardianPanel.scrollIntoView({behavior:"smooth",block:"start"});}));
  if(guardianForm)guardianForm.addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,msg=document.getElementById("guardianFormMessage"),button=document.getElementById("saveGuardianButton"),fd=new FormData(f),id=fd.get("id"),selected=[...f.querySelectorAll('input[name="member_id"]:checked')].map(x=>x.value);if(!selected.length){msg.textContent="Bitte mindestens ein Mitglied zuordnen.";return;}const payload={first_name:String(fd.get("first_name")||"").trim(),last_name:String(fd.get("last_name")||"").trim(),relationship:String(fd.get("relationship")||"").trim()||null,phone:String(fd.get("phone")||"").trim()||null,email:String(fd.get("email")||"").trim()||null,street:String(fd.get("street")||"").trim()||null,postal_code:String(fd.get("postal_code")||"").trim()||null,city:String(fd.get("city")||"").trim()||null,notes:String(fd.get("notes")||"").trim()||null};button.disabled=true;msg.textContent="Erziehungsberechtigter wird gespeichert …";try{let guardianId=id;if(id){const {error}=await supabase.from("jf_guardians").update(payload).eq("id",id);if(error)throw error;}else{const {data,error}=await supabase.from("jf_guardians").insert({...payload,created_by:activeUserId}).select("id").single();if(error)throw error;guardianId=data.id;}const links=selected.map(member_id=>({guardian_id:guardianId,member_id,relationship_label:payload.relationship,is_primary:false}));const {error:linkError}=await supabase.from("jf_guardian_members").upsert(links,{onConflict:"guardian_id,member_id"});if(linkError)throw linkError;let remove=supabase.from("jf_guardian_members").delete().eq("guardian_id",guardianId);remove=remove.not("member_id","in","("+selected.join(",")+")");const {error:removeError}=await remove;if(removeError)throw removeError;await loadData();renderModule("guardians");}catch(error){msg.textContent="Speichern fehlgeschlagen: "+(error.message||"Unbekannter Fehler");}finally{button.disabled=false;}});
  content.querySelectorAll("[data-delete-guardian]").forEach(button=>button.addEventListener("click",async()=>{const g=jfGuardians.find(x=>String(x.id)===String(button.dataset.deleteGuardian));if(!g||!await window.jfConfirm("Erziehungsberechtigten "+guardianDisplayName(g)+" wirklich löschen?",{title:"Erziehungsberechtigten löschen",confirmLabel:"Löschen",danger:true}))return;const {error}=await supabase.from("jf_guardians").delete().eq("id",g.id);if(error){window.alert("Löschen fehlgeschlagen: "+error.message);return;}await loadData();renderModule("guardians");}));
  const guardianSearch=document.getElementById("guardianSearch");if(guardianSearch)guardianSearch.addEventListener("input",()=>{const q=guardianSearch.value.toLocaleLowerCase("de");content.querySelectorAll("#guardianTable tr").forEach(row=>row.hidden=!row.textContent.toLocaleLowerCase("de").includes(q));});

  content.querySelectorAll("[data-edit-member]").forEach(button=>button.addEventListener("click",()=>{if(!document.getElementById("memberForm")){const id=button.dataset.editMember;renderModule("members");const target=[...content.querySelectorAll("[data-edit-member]")].find(x=>x.dataset.editMember===id);target?.click();}}));
  // Delegated deletion handler works in every member view and after table filtering.
  if (!content.dataset.memberDeleteHandlerBound) {
    content.dataset.memberDeleteHandlerBound = "true";
    content.addEventListener("click", async event => {
      const button = event.target.closest("[data-delete-member]");
      if (!button || !content.contains(button)) return;
      const member = members.find(item => String(item.id) === String(button.dataset.deleteMember));
      if (!member) return;
      const fullName = [member.first_name, member.last_name].filter(Boolean).join(" ");
      if (!await window.jfConfirm("Mitglied " + fullName + " wirklich endgültig löschen? Persönliche Daten und personenbezogene Verknüpfungen werden entfernt. Anwesenheitseinträge bleiben ohne Mitgliedszuordnung für Statistiken erhalten. Diese Aktion kann nicht rückgängig gemacht werden.", {title:"Mitglied endgültig löschen", confirmLabel:"Endgültig löschen", danger:true})) return;
      button.disabled = true;
      button.textContent = "Wird gelöscht …";
      try {
        const {error} = await supabase.rpc("jf_delete_member", {p_member_id:member.id});
        if (error) throw error;
        await loadData();
        selectedMemberId = null;
        renderModule("memberManagement");
      } catch (error) {
        window.alert("Mitglied konnte nicht gelöscht werden: " + (error?.message || "Unbekannter Fehler"));
        button.disabled = false;
        button.textContent = "Löschen";
      }
    });
  }
  const memberSearchBox=document.getElementById("memberManagementSearch"),memberStatus=document.getElementById("memberManagementStatus"),memberPosition=document.getElementById("memberManagementPosition");
  const refreshMemberManagement=()=>{const q=(memberSearchBox?.value||"").trim().toLocaleLowerCase("de"),status=memberStatus?.value||"",position=memberPosition?.value||"";const filtered=members.filter(m=>{const hay=[m.first_name,m.last_name,m.email,m.phone,m.known_position].join(" ").toLocaleLowerCase("de");return (!q||hay.includes(q))&&(!status||(status==="active"?!m.leave_date:!!m.leave_date))&&(!position||m.known_position===position);});const body=document.getElementById("memberManagementTable");if(body)body.innerHTML=memberManagementRows(filtered);const count=document.getElementById("memberManagementCount");if(count)count.textContent=filtered.length+" von "+members.length+" Mitgliedern";content.querySelectorAll("[data-open-member-profile]").forEach(button=>button.addEventListener("click",()=>{selectedMemberId=button.dataset.openMemberProfile;renderModule("memberProfile");}));};
  [memberSearchBox,memberStatus,memberPosition].forEach(el=>el?.addEventListener(el===memberSearchBox?"input":"change",refreshMemberManagement));
  const createMember=document.getElementById("openMemberCreate");if(createMember)createMember.addEventListener("click",()=>{renderModule("members");document.getElementById("addMember")?.click();});
  content.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => render(button.dataset.go)));
  content.querySelectorAll("[data-admin-open]").forEach(button => button.addEventListener("click", () => renderModule(button.dataset.adminOpen)));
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
    supabase.from("events").select("id,title,starts_at,ends_at,location,location_id,description,cancelled_at,calendar_category").gte("starts_at", now).is("cancelled_at", null).order("starts_at", { ascending: true }).limit(8),
    supabase.from("attendance").select("id", { count: "exact", head: true }),
    supabase.from("events").select("id", { count: "exact", head: true }).gte("starts_at", now).is("cancelled_at", null),
    supabase.from("attendance").select("id,event_id,member_id,status,notes,late_minutes,excuse_reason,excused_by,excused_at,created_at,events(title,starts_at),members(first_name,last_name)").order("created_at", { ascending: false }).limit(1000),
    supabase.from("member_awards").select("id,member_id,title,awarded_on,notes,members(first_name,last_name)").order("awarded_on", { ascending: false }),
    supabase.from("service_groups").select("id,name,description,is_active").order("name"),
    supabase.from("service_group_members").select("id,group_id,member_id,members(first_name,last_name)"),
    supabase.from("lockers").select("id,locker_number,qr_code,notes,is_active").order("locker_number"),
    supabase.from("exercises").select("id,title,notes,planned_date,service_year_id").order("planned_date", { ascending: false }),
    supabase.from("events").select("id,title,starts_at,ends_at,location,location_id,description,cancelled_at,calendar_category").order("starts_at", { ascending: false }).limit(500),
    supabase.from("service_book_entries").select("id,event_id,topic,entry,learning_objectives,activities,responsible_user_ids,notes,created_at,updated_at,events(title,starts_at)").order("created_at", { ascending: false }).limit(500),
    supabase.from("service_book_member_notes").select("id,event_id,member_id,note,sentiment,created_by,updated_by,created_at,updated_at,events(title,starts_at),members(first_name,last_name)").order("created_at", { ascending: false }).limit(500),
    supabase.from("clothing").select("id,item,size,locker_number,qr_code,status,member_id,members(first_name,last_name)").order("item"),
    supabase.from("clothing_movements").select("id,clothing_item,action,previous_locker_number,new_locker_number,performed_by_label,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("clothing_reports").select("id,member_id,clothing_id,reason,description,status,resolution_note,created_by,reviewed_by,reviewed_at,created_at,updated_at,members(first_name,last_name),clothing(item,size,qr_code)").order("created_at", { ascending: false }).limit(300),
    supabase.from("documents").select("id,title,url,description,audience,created_at").order("created_at", { ascending: false }),
    supabase.from("locker_inspections").select("id,status,inspected_at,completed_at,notes").order("inspected_at", { ascending: false }).limit(50),
    supabase.from("locker_findings").select("id,locker_number,finding_type,description,status,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("service_years").select("id,year,title,is_archived,start_date,end_date,archived_at").order("year", { ascending: false }),
    supabase.from("jf_guardians").select("id,first_name,last_name,relationship,phone,email,street,postal_code,city,notes,created_at").order("last_name"),
    supabase.from("jf_guardian_members").select("id,guardian_id,member_id,relationship_label,is_primary"),
    supabase.from("guardian_member_links").select("id,guardian_user_id,member_id,relationship_label"),
    supabase.from("exercise_participants").select("id,exercise_id,member_id,attendance_status,notes,created_at").order("created_at", { ascending: false }),
    supabase.from("app_settings").select("id,maintenance_mode,maintenance_message,updated_at,updated_by,jf_name,jf_short_name,street,postal_code,city,phone,email,website,logo_url,required_member_fields,module_visibility").eq("organization_id",currentOrganizationId).limit(1),
    supabase.from("profiles").select("id,display_name,username,role,phone,is_active").order("display_name"),
    supabase.from("chat_conversations").select("id,user_one,user_two,created_at,chat_messages(body,created_at)").or("user_one.eq." + activeUserId + ",user_two.eq." + activeUserId).order("created_at", { ascending: false }),
    supabase.from("jf_member_applications").select("id,first_name,last_name,birth_date,email,phone,street,postal_code,city,guardian_name,guardian_email,guardian_phone,notes,status,submitted_at,reviewed_at,member_id,decision_note").order("submitted_at",{ascending:false}),
    supabase.from("jf_member_history").select("id,member_id,event_type,event_date,notes,created_at").order("event_date",{ascending:false}),
    supabase.from("jf_manager_events").select("id,title,category,starts_at,ends_at,location,description,registration_deadline,status").order("starts_at",{ascending:true}).limit(1000),
    supabase.from("jf_tasks").select("id,title,description,status,due_date").order("due_date",{ascending:true}).limit(1000),
    supabase.from("jf_training_plans").select("id,title,learning_goals,repetition_plan,next_review_on,status").order("next_review_on",{ascending:true}).limit(500),
    supabase.from("jf_locations").select("id,name,street,postal_code,city,description,is_active").order("name")
  ]);
  const [mr,er,ac,uc,ar,awr,sgr,sgmr,lr,xr,aer,sber,sbenr,cr,cmr,crr,dr,lir,lfr,syr,jgr,jgmr,gplr,epr,sr,pr,chr,jar,jhr,ccr,ctr,tpr,loc] = results;
  for (const result of [mr,er,ac,uc]) if (result.error) throw result.error;
  members = mr.data || []; events = er.data || []; attendanceCount = ac.count || 0; upcomingCount = uc.count || 0;
  jfLocations = loc.error ? [] : (loc.data || []);
  calendarCompetitions = ccr.error ? [] : (ccr.data || []);
  calendarTasks = ctr.error ? [] : (ctr.data || []);
  calendarTrainingPlans = tpr.error ? [] : (tpr.data || []);
  attendanceRows = ar.error ? [] : (ar.data || []);
  if (!ar.error && attendanceRows.length === 1000) {
    for (let offset = 1000; ; offset += 1000) {
      const page = await supabase.from("attendance").select("id,event_id,member_id,status,notes,late_minutes,excuse_reason,excused_by,excused_at,created_at,events(title,starts_at),members(first_name,last_name)").order("created_at", { ascending: false }).range(offset, offset + 999);
      if (page.error || !page.data?.length) break;
      attendanceRows.push(...page.data);
      if (page.data.length < 1000) break;
    }
  }
  awards = awr.error ? [] : (awr.data || []);
  serviceGroups = sgr.error ? [] : (sgr.data || []);
  serviceGroupMembers = sgmr.error ? [] : (sgmr.data || []);
  lockers = lr.error ? [] : (lr.data || []);
  exercises = xr.error ? [] : (xr.data || []);
  allEvents = aer.error ? [] : (aer.data || []);
  if (!aer.error && allEvents.length === 500) {
    for (let offset = 500; ; offset += 500) {
      const page = await supabase.from("events").select("id,title,starts_at,ends_at,location,location_id,description,cancelled_at,calendar_category").order("starts_at", { ascending: false }).range(offset, offset + 499);
      if (page.error || !page.data?.length) break;
      allEvents.push(...page.data);
      if (page.data.length < 500) break;
    }
  }
  serviceBookEntries = sber.error ? [] : (sber.data || []);
  serviceBookMemberNotes = sbenr.error ? [] : (sbenr.data || []);
  clothingItems = cr.error ? [] : (cr.data || []);
  clothingMovements = cmr.error ? [] : (cmr.data || []);
  clothingReports = crr.error ? [] : (crr.data || []);
  documents = dr.error ? [] : (dr.data || []);
  lockerInspections = lir.error ? [] : (lir.data || []);
  lockerFindings = lfr.error ? [] : (lfr.data || []);
  serviceYears = syr.error ? [] : (syr.data || []);
  jfGuardians = jgr.error ? [] : (jgr.data || []);
  jfGuardianMembers = jgmr.error ? [] : (jgmr.data || []);
  guardianAccountLinks = gplr.error ? [] : (gplr.data || []);
  exerciseParticipants = epr.error ? [] : (epr.data || []);
  appSettings = sr.error ? null : (sr.data || [])[0] || null;
  requiredMemberFields = Array.isArray(appSettings?.required_member_fields) ? appSettings.required_member_fields : ["first_name","last_name"];
  applyOrgIdentity();
  requiredMemberFields = Array.isArray(appSettings?.required_member_fields) ? appSettings.required_member_fields : ["first_name","last_name"];
  profiles = pr.error ? [] : (pr.data || []);
  const permissionResult = await supabase.from("jf_manager_role_permissions").select("role,permission_key,enabled");
  rolePermissions = permissionResult.error ? [] : (permissionResult.data || []);
  conversations = chr.error ? [] : (chr.data || []);
  memberApplications = jar.error ? [] : (jar.data || []);
  memberHistory = jhr.error ? [] : (jhr.data || []);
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
    currentOrganizationId = null;
    showAuth();
    return;
  }
  if (activeUserId === session.user.id && currentOrganizationId) return;
  activeUserId = session.user.id;
  currentUser = session.user;
  currentOrganizationId = null;
  authMessage.textContent = "Organisationszugang wird geprüft …";
  try {
    const { data: membership, error: membershipError } = await supabase
      .from("jf_platform_memberships")
      .select("organization_id,is_active")
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (membershipError) throw membershipError;
    if (!membership || membership.is_active === false) {
      await supabase.auth.signOut();
      activeUserId = null; currentUser = null; currentProfile = null;
      showAuth("Für dieses Konto ist keine aktive Jugendfeuerwehr zugeordnet.");
      return;
    }
    currentOrganizationId = membership.organization_id;
    window.JF_ORGANIZATION_ID = currentOrganizationId;

    const [{ data: organization, error: organizationError }, { data: profile, error: profileError }] = await Promise.all([
      supabase.from("jf_platform_organization_routes").select("name,slug,status").eq("id", currentOrganizationId).maybeSingle(),
      supabase.from("profiles").select("display_name,role,username,is_active").eq("id", session.user.id).maybeSingle()
    ]);
    if (organizationError) throw organizationError;
    if (profileError) throw profileError;
    if (!organization || organization.status !== "active" || (requestedOrganizationSlug && requestedOrganizationSlug !== organization.slug)) {
      await supabase.auth.signOut();
      activeUserId = null; currentUser = null; currentProfile = null; currentOrganizationId = null;
      showAuth("Dieser Organisationszugang ist nicht freigeschaltet oder gehört zu einem anderen Benutzerkonto.");
      return;
    }
    if (!profile || profile.is_active === false) {
      await supabase.auth.signOut();
      activeUserId = null; currentUser = null; currentProfile = null; currentOrganizationId = null;
      showAuth("Dieses JF Digital-Benutzerkonto ist deaktiviert.");
      return;
    }
    if (!allowedRoles.includes(profile.role)) {
      await supabase.auth.signOut();
      activeUserId = null; currentUser = null; currentProfile = null; currentOrganizationId = null;
      showAuth("Für dieses Konto ist kein Verwaltungszugriff im JF Manager freigeschaltet.");
      return;
    }
    currentProfile = profile;
    const now = new Date().toISOString();
    const [{data: maintenance, error: settingsError}, {data: periods, error: periodsError}] = await Promise.all([
      supabase.from("app_settings").select("maintenance_mode,maintenance_message,jf_name,jf_short_name,street,postal_code,city,phone,email,website,logo_url,required_member_fields").eq("organization_id",currentOrganizationId).maybeSingle(),
      supabase.from("jf_manager_maintenance_periods").select("title,message").lte("starts_at",now).gt("ends_at",now).limit(1)
    ]);
    if (settingsError) throw settingsError;
    if (periodsError) throw periodsError;
    activeMaintenancePeriod = periods?.[0] || null;
    if (!maintenance) throw new Error("Die Einstellungen dieser Jugendfeuerwehr konnten nicht geladen werden.");
    if ((maintenance.maintenance_mode || activeMaintenancePeriod) && profile.role !== "admin") {
      const message = activeMaintenancePeriod?.message || maintenance.maintenance_message || "Der JF Manager befindet sich derzeit im Wartungsmodus. Bitte versuche es später erneut.";
      await supabase.auth.signOut();
      activeUserId = null; currentUser = null; currentProfile = null; currentOrganizationId = null;
      showAuth(message);
      return;
    }
    await loadData();
    showApp();
    if (sessionLabel) sessionLabel.textContent = (profile.display_name || profile.username || session.user.email || "Angemeldet") + " · " + profile.role;
    render("dashboard");
    const quickCatalog = [];
    const quickSeen = new Set();
    const addQuickItem = item => { if (!item || !item.id || quickSeen.has(item.id)) return; quickSeen.add(item.id); quickCatalog.push(item); };
    navButtons.forEach(button => { const key=button.dataset.view; if(key && key!=="dashboard") addQuickItem({id:"section:"+key,label:titles[key]||key,icon:"⌂",route:"section",target:key,group:"Hauptbereiche"}); });
    Object.entries(sectionMenus).forEach(([section,items]) => items.forEach(([key,label]) => addQuickItem({id:"module:"+key,label:moduleNames[key]||label,icon:"▦",route:"module",target:key,group:titles[section]||section,section})));
    Object.entries(moduleNames).forEach(([key,label]) => { if(key==="memberProfile") return; const parent=Object.entries(sectionMenus).find(([,items])=>items.some(([id])=>id===key)); const system=key.startsWith("system"); addQuickItem({id:"module:"+key,label,icon:"▦",route:"module",target:key,group:system?"System":parent?(titles[parent[0]]||parent[0]):"Weitere Funktionen",section:system?"system":parent?.[0]||null}); });
    void window.JF_QUICK_ACCESS.init({ db:supabase, user:currentUser, organizationId:currentOrganizationId, role:currentProfile?.role, catalog:quickCatalog, navigate:(target,route)=>route==="module"?renderModule(target):render(target), refresh:refreshAllData, canAccess:item=>{ if(item.section==="system" || item.target==="system") return isSystemOwner(); if(item.route==="section") return canOpenManagerSection(item.target); if(item.section && !canOpenManagerSection(item.section)) return false; const key=item.target; if(configurableModules.some(([id])=>id===key) && !isModuleEnabled(key)) return false; return hasManagerPermission(currentProfile?.role,managerModulePermission(key)); } });
  } catch (error) {
    activeUserId = null;
    currentUser = null;
    currentProfile = null;
    currentOrganizationId = null;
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
    const { data, error } = await supabase.functions.invoke("jf-manager-pin-auth", { body: { action: "login", pin, organization_slug: requestedOrganizationSlug || "ocholt-howiek" } });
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
const registrationRequestForm = document.querySelector("#registrationRequestForm");
registrationRequestForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),message=document.querySelector("#registrationRequestMessage");
  const values=Object.fromEntries(new FormData(form).entries());
  if(values.website){message.textContent="Anfrage konnte nicht übermittelt werden.";return;}
  const payload={
    organization_name:String(values.organization_name||"").trim(),
    requested_slug:organizationSlug(values.requested_slug||values.organization_name)||null,
    city:String(values.city||"").trim()||null,
    contact_name:String(values.contact_name||"").trim(),
    contact_email:String(values.contact_email||"").trim(),
    contact_phone:String(values.contact_phone||"").trim()||null,
    message:String(values.message||"").trim()||null
  };
  button.disabled=true;message.textContent="Anfrage wird übermittelt …";
  try{
    const {error}=await supabase.from("jf_platform_registration_requests").insert(payload);
    if(error)throw error;
    form.reset();message.textContent="Die Registrierungsanfrage wurde übermittelt. Sie wird zentral geprüft.";
  }catch(error){message.textContent="Übermittlung fehlgeschlagen: "+(error.message||"Bitte später erneut versuchen.");}
  finally{button.disabled=false;}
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
      body: { action: "login", pin: pauseUnlockPin.value, organization_slug: requestedOrganizationSlug || "ocholt-howiek" }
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
