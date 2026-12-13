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
  organisation: [["equipment", "Material & Ausrüstung"], ["reports", "Auswertungen"]],
  support: [["tickets", "Support-Tickets"], ["supportHome", "Support aufrufen"]],
  admin: [["roles", "Rechte & Rollen"], ["maintenance", "Wartungsmodus"], ["accounts", "Accounts"]],
  settings: [["settings", "Einstellungen"]],
  modules: [["modulesHome", "Modulübersicht"]],
  chat: [["chatHome", "Chat"]]
};
const moduleNames = {
  members: "Mitglieder", awards: "Auszeichnungen", masterServices: "Dienste", groups: "Dienstgruppen",
  lockers: "Spind", planning: "Dienstplan", serviceList: "Dienste", serviceGroups: "Dienstgruppen",
  equipment: "Material & Ausrüstung", reports: "Auswertungen", tickets: "Support-Tickets",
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

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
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
function showAuth(message = "") {
  if (shell) shell.hidden = true;
  authGate.hidden = false;
  authMessage.textContent = message;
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
  const rows = events.length ? events.map(event => '<tr><td>' + formatDate(event.starts_at) + '</td><td>' + escapeHtml(event.title) + '</td><td>' + escapeHtml(formatTime(event.starts_at) + (event.ends_at ? "–" + formatTime(event.ends_at) : "")) + '</td><td>' + escapeHtml(event.location || "—") + '</td><td>' + badge("Geplant", "green") + '</td></tr>').join("") : '<tr><td colspan="5">Keine anstehenden Termine gefunden.</td></tr>';
  return heading("DIENSTVERWALTUNG", "Dienstplanung", "Bestehende Termine aus der JUViS-Tabelle events.", '<button class="primary-btn" disabled title="Bearbeitung wird separat freigegeben">＋ Dienst anlegen</button>') +
    '<section class="panel"><div class="panel-header"><h2>Anstehende Termine</h2><span class="status gray">Live-Daten</span></div><div class="table-wrap"><table><thead><tr><th>DATUM</th><th>DIENST / VERANSTALTUNG</th><th>ZEIT</th><th>ORT</th><th>STATUS</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>';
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
function chatView() {
  return heading("KOMMUNIKATION", "Chat", "Interner Austausch im JF Manager.") +
    '<section class="panel"><div class="empty-note">Der Chat wird in einem eigenen Schritt an die vorhandenen JUViS-Kommunikationstabellen angeschlossen.</div></section>';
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
  content.innerHTML = view === "members" ? membersView() : view === "planning" ? planningView() :
    view === "equipment" || view === "reports" ? simpleView(view) : view === "chatHome" ? chatView() : moduleView(view);
  wireView();
}
function render(view = "dashboard") {
  currentSection = view;
  breadcrumb.textContent = titles[view] || view;
  navButtons.forEach(button => button.classList.toggle("active", button.dataset.view === view));
  const selected = view === "members" ? "members" : view === "planning" || view === "dienstverwaltung" ? "planning" :
    view === "equipment" || view === "reports" ? view : view === "settings" ? "settings" :
    view === "chat" ? "chatHome" : view === "support" ? "supportHome" :
    view === "admin" ? "roles" : view === "modules" ? "modulesHome" : null;
  renderSectionNav(view, selected);
  content.innerHTML = view === "dashboard" ? dashboard() : view === "members" ? membersView() :
    view === "planning" || view === "dienstverwaltung" ? planningView() : view === "attendance" ? attendanceView() :
    view === "organisation" ? organisationView() : view === "admin" ? moduleView("roles") :
    view === "support" ? moduleView("supportHome") : view === "settings" ? moduleView("settings") :
    view === "modules" ? moduleView("modulesHome") : view === "chat" ? chatView() : simpleView(view);
  wireView();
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
    supabase.from("attendance").select("id,status,created_at,events(title,starts_at),members(first_name,last_name)").order("created_at", { ascending: false }).limit(30)
  ]);
  const [memberResult, eventResult, attendanceCountResult, upcomingCountResult, attendanceResult] = results;
  for (const result of [memberResult, eventResult, attendanceCountResult, upcomingCountResult]) {
    if (result.error) throw result.error;
  }
  members = memberResult.data || [];
  events = eventResult.data || [];
  attendanceCount = attendanceCountResult.count || 0;
  upcomingCount = upcomingCountResult.count || 0;
  attendanceRows = attendanceResult.error ? [] : (attendanceResult.data || []);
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
  const email = document.querySelector("#loginEmail").value.trim();
  const password = document.querySelector("#loginPassword").value;
  const submit = document.querySelector("#loginSubmit");
  submit.disabled = true;
  authMessage.textContent = "Anmeldung läuft …";
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  submit.disabled = false;
  if (error) {
    authMessage.textContent = "Anmeldung fehlgeschlagen. Bitte Zugangsdaten prüfen.";
    return;
  }
  await initializeSession(data.session);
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
