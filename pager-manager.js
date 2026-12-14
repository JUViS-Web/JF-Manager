const ROLE_LABELS = {
  admin: "Administrator", leader: "Leitung", jf_wart: "Jugendfeuerwehrwart",
  jf_stellvertreter: "Stellvertretender Jugendfeuerwehrwart", betreuer: "Betreuer",
  jugendsprecher: "Jugendsprecher", stv_jugendsprecher: "Stellvertretender Jugendsprecher",
  member: "Mitglied", erziehungsberechtigte: "Erziehungsberechtigte", sonstige_funktion: "Sonstige Funktion"
};
const PRIORITY_LABELS = { normal: "Normal", high: "Hoch", critical: "Kritisch" };
let api = null, activeUser = null, activeRole = "", profileRows = [], alarms = [], recipientRows = [];

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}
function personName(profile) {
  return profile?.display_name || profile?.username || "Unbekanntes Konto";
}
function pagerHeading() {
  return '<div class="page-heading"><div><div class="eyebrow">MODULE · ALARMIERUNG</div><h1>Pager</h1><p>Pager-Mitteilungen an ausgewählte JF Digital-Konten senden und Rückmeldungen verfolgen.</p></div><button class="secondary-btn" id="pagerRefresh" type="button">Aktualisieren</button></div>';
}
function view() {
  const canSend = ["admin", "jf_wart", "jf_stellvertreter"].includes(activeRole);
  const recipients = profileRows.filter(p => p.is_active && p.id !== activeUser?.id);
  const recipientOptions = recipients.map(p =>
    '<label class="pager-recipient-option"><input type="checkbox" name="pagerRecipient" value="' + esc(p.id) + '"><span><strong>' + esc(personName(p)) + '</strong><small>' + esc(ROLE_LABELS[p.role] || p.role || "Ohne Rolle") + '</small></span></label>'
  ).join("");
  return pagerHeading() +
    (canSend ? '<section class="panel pager-compose"><div class="panel-header"><div><h2>Neue Pager-Mitteilung</h2><p class="stat-note">Der Versand erfolgt über die vorhandene JF Digital-Pager-Funktion.</p></div><span class="status green">Versand freigegeben</span></div>' +
      '<form id="pagerSendForm" class="event-form">' +
      '<label class="event-form-wide">Alarmstichwort / Titel<input name="title" maxlength="100" required placeholder="z. B. Einsatzübung"></label>' +
      '<label class="event-form-wide">Meldung<textarea name="message" rows="4" maxlength="1000" required placeholder="Meldungstext eingeben …"></textarea><small class="stat-note">Maximal 1.000 Zeichen.</small></label>' +
      '<label>Priorität<select name="priority"><option value="normal">Normal</option><option value="high">Hoch</option><option value="critical">Kritisch</option></select></label>' +
      '<label>Erinnerung nach<select name="remind"><option value="5">5 Minuten</option><option value="10">10 Minuten</option><option value="15">15 Minuten</option><option value="30">30 Minuten</option><option value="60">60 Minuten</option></select></label>' +
      '<div class="event-form-wide"><div class="pager-recipient-header"><strong>Empfänger auswählen</strong><span class="stat-note">Du selbst wirst automatisch als Absender und Empfänger eingetragen.</span></div>' +
      '<div class="pager-recipient-tools"><label class="pager-select-all"><input type="checkbox" id="pagerSelectAll"> Alle aktiven Konten auswählen</label><span id="pagerSelectedCount" class="stat-note">0 Empfänger ausgewählt</span></div>' +
      '<div class="pager-recipient-list">' + (recipientOptions || '<p class="empty-note">Keine weiteren aktiven Konten vorhanden.</p>') + '</div></div>' +
      '<div class="event-form-wide pager-form-footer"><span id="pagerSendMessage" class="stat-note" role="status"></span><button class="primary-btn" id="pagerSendButton" type="submit">Pager-Mitteilung versenden</button></div>' +
      '</form></section>' :
      '<section class="panel"><div class="notice">Deine Rolle darf Pager-Mitteilungen ansehen, aber nicht auslösen. Der Versand ist auf Administratoren und die Jugendfeuerwehrleitung beschränkt.</div></section>') +
    '<section class="panel"><div class="panel-header"><div><h2>Versandhistorie</h2><p class="stat-note">Aktuelle und abgeschlossene Pager-Mitteilungen einschließlich Rückmeldungen.</p></div><span class="status gray" id="pagerHistoryCount">Wird geladen …</span></div>' +
    '<div id="pagerHistory" class="pager-history"><div class="empty-note">Pager-Historie wird geladen …</div></div></section>';
}
function updateSelectedCount() {
  const checked = [...document.querySelectorAll('input[name="pagerRecipient"]:checked')];
  const count = document.getElementById("pagerSelectedCount");
  const all = document.getElementById("pagerSelectAll");
  const total = document.querySelectorAll('input[name="pagerRecipient"]').length;
  if (count) count.textContent = checked.length + " Empfänger ausgewählt";
  if (all) { all.checked = total > 0 && checked.length === total; all.indeterminate = checked.length > 0 && checked.length < total; }
}
function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : new Intl.DateTimeFormat("de-DE", { dateStyle: "short", timeStyle: "short" }).format(d);
}
function renderHistory() {
  const host = document.getElementById("pagerHistory");
  const count = document.getElementById("pagerHistoryCount");
  if (!host) return;
  if (count) count.textContent = alarms.length + " Mitteilungen";
  if (!alarms.length) { host.innerHTML = '<div class="empty-note">Noch keine Pager-Mitteilungen vorhanden.</div>'; return; }
  host.innerHTML = alarms.map(alarm => {
    const rows = recipientRows.filter(r => r.alarm_id === alarm.id);
    const yes = rows.filter(r => r.response === "yes").length;
    const no = rows.filter(r => r.response === "no").length;
    const pending = rows.length - yes - no;
    const own = alarm.created_by === activeUser?.id;
    const recipients = rows.map(r => {
      const p = profileRows.find(x => x.id === r.user_id);
      const response = r.response === "yes" ? '<span class="status green">Zugesagt</span>' :
        r.response === "no" ? '<span class="status red">Abgesagt</span>' : '<span class="status amber">Offen</span>';
      return '<div class="pager-response-row"><span><strong>' + esc(personName(p)) + '</strong><small>' + esc(ROLE_LABELS[p?.role] || p?.role || "") + '</small></span>' + response + '</div>';
    }).join("");
    return '<article class="pager-alarm-card ' + (alarm.status === "closed" ? "is-closed" : "") + '">' +
      '<div class="pager-alarm-top"><div><div class="pager-alarm-meta"><span class="status ' + (alarm.priority === "critical" ? "red" : alarm.priority === "high" ? "amber" : "gray") + '">' + esc(PRIORITY_LABELS[alarm.priority] || alarm.priority) + '</span><span class="status ' + (alarm.status === "active" ? "green" : "gray") + '">' + (alarm.status === "active" ? "Aktiv" : "Abgeschlossen") + '</span></div><h3>' + esc(alarm.title) + '</h3><p>' + esc(alarm.message) + '</p></div>' +
      (own && alarm.status === "active" ? '<button class="secondary-btn" type="button" data-pager-close="' + esc(alarm.id) + '">Alarm abschließen</button>' : '') + '</div>' +
      '<div class="pager-alarm-foot"><span>Erstellt: ' + formatDate(alarm.created_at) + '</span><span>' + rows.length + ' Empfänger</span><span>' + yes + ' zugesagt · ' + no + ' abgesagt · ' + pending + ' offen</span></div>' +
      '<details class="pager-response-details"><summary>Rückmeldungen anzeigen (' + rows.length + ')</summary><div class="pager-response-list">' + (recipients || '<p class="stat-note">Keine Empfängerinformationen vorhanden.</p>') + '</div></details></article>';
  }).join("");
  host.querySelectorAll("[data-pager-close]").forEach(button => button.addEventListener("click", async () => {
    if (!window.jfConfirm || !await window.jfConfirm("Soll diese Pager-Mitteilung wirklich abgeschlossen werden?", { title: "Pager abschließen", confirmLabel: "Abschließen" })) return;
    button.disabled = true;
    const { error } = await api.rpc("juvis_close_pager_alarm", { p_alarm_id: button.dataset.pagerClose });
    if (error) { window.jfAlert?.("Der Pager konnte nicht abgeschlossen werden: " + error.message); button.disabled = false; return; }
    await loadHistory();
  }));
}
async function loadHistory() {
  const host = document.getElementById("pagerHistory");
  if (host) host.innerHTML = '<div class="empty-note">Pager-Historie wird geladen …</div>';
  const { data, error } = await api.from("pager_alarms").select("id,title,message,priority,status,created_by,created_at,closed_at,remind_after_minutes").order("created_at", { ascending: false }).limit(100);
  if (error) {
    if (host) host.innerHTML = '<div class="notice notice-warning">Pager-Historie konnte nicht geladen werden: ' + esc(error.message) + '</div>';
    return;
  }
  alarms = data || [];
  const ids = alarms.map(a => a.id);
  if (ids.length) {
    const result = await api.from("pager_alarm_recipients").select("id,alarm_id,user_id,response,response_at,created_at").in("alarm_id", ids);
    if (result.error) {
      recipientRows = [];
      if (host) host.innerHTML = '<div class="notice notice-warning">Empfängerrückmeldungen konnten nicht geladen werden: ' + esc(result.error.message) + '</div>';
      return;
    }
    recipientRows = result.data || [];
  } else recipientRows = [];
  renderHistory();
}
async function submitPager(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.getElementById("pagerSendMessage");
  const button = document.getElementById("pagerSendButton");
  const selected = [...form.querySelectorAll('input[name="pagerRecipient"]:checked')].map(input => input.value);
  const data = new FormData(form);
  const title = String(data.get("title") || "").trim();
  const body = String(data.get("message") || "").trim();
  if (!selected.length) { message.textContent = "Bitte mindestens einen Empfänger auswählen."; return; }
  if (!title || !body) { message.textContent = "Titel und Meldungstext sind erforderlich."; return; }
  button.disabled = true;
  message.textContent = "Pager-Mitteilung wird versendet …";
  const { data: result, error } = await api.rpc("juvis_create_pager_alarm", {
    p_title: title,
    p_message: body,
    p_priority: String(data.get("priority") || "normal"),
    p_target_type: "users",
    p_target_roles: null,
    p_target_user_ids: selected,
    p_remind_after_minutes: Number(data.get("remind") || 5)
  });
  if (error) {
    message.textContent = "Versand fehlgeschlagen: " + error.message;
    button.disabled = false;
    return;
  }
  message.textContent = "Pager-Mitteilung wurde angelegt. " + (result?.recipient_count ?? selected.length + 1) + " Empfänger wurden berücksichtigt.";
  form.reset();
  updateSelectedCount();
  await loadHistory();
  button.disabled = false;
}
function init(options) {
  api = options.supabase;
  activeUser = options.user || null;
  activeRole = options.role || "";
  profileRows = Array.isArray(options.profiles) ? options.profiles : [];
  document.getElementById("pagerSendForm")?.addEventListener("submit", submitPager);
  document.getElementById("pagerRefresh")?.addEventListener("click", loadHistory);
  document.getElementById("pagerSelectAll")?.addEventListener("change", event => {
    document.querySelectorAll('input[name="pagerRecipient"]').forEach(input => { input.checked = event.target.checked; });
    updateSelectedCount();
  });
  document.querySelectorAll('input[name="pagerRecipient"]').forEach(input => input.addEventListener("change", updateSelectedCount));
  updateSelectedCount();
  void loadHistory();
}
window.JF_PAGER_MANAGER = { view, init };
