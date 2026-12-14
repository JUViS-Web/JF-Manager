import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";

(() => {
  const URL = "https://qtoggqoxggzcxvkocoap.supabase.co";
  const KEY = "sb_publishable_fPiwo7_vH1pv1j6UJYuVdQ_Hqi-1IkG";
  const sb = createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  const nav = document.getElementById("sectionNav");
  const content = document.getElementById("appContent");
  const canManage = role => ["admin", "jf_wart", "jf_stellvertreter"].includes(role);
  let profile = null, user = null, members = [], events = [], records = [], assignments = [];
  let activeView = "fegedienst";
  let loading = false;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const date = value => value ? new Date(value).toLocaleDateString("de-DE") : "Ohne Datum";
  const name = m => [m?.first_name,m?.last_name].filter(Boolean).join(" ") || "Unbekanntes Mitglied";
  const role = () => profile?.role || "";

  function addNavItems() {
    if (!document.querySelector('.nav-item[data-view="modules"].active')) return;
    const items = [["fegedienst","Fegedienst"],["fegedienstStats","Fegedienst Statistik"]];
    items.forEach(([key,label]) => {
      if (nav.querySelector('[data-jf-fegedienst="'+key+'"]')) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "subnav-item";
      button.dataset.jfFegedienst = key;
      button.innerHTML = '<svg class="subnav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19h16M6 16l2-8h8l2 8M9 8V5h6v3M4 12h2m12 0h2"/></svg><span>'+label+'</span>';
      button.addEventListener("click", () => show(key));
      nav.appendChild(button);
    });
    syncNav();
  }
  function syncNav() {
    nav.querySelectorAll("[data-jf-fegedienst]").forEach(b => b.classList.toggle("active", b.dataset.jfFegedienst === activeView));
  }
  function panel(title, body) {
    return '<section class="panel fegedienst-panel"><div class="panel-header"><h2>'+title+'</h2></div>'+body+'</section>';
  }
  function heading(title, desc, action = "") {
    return '<div class="page-heading"><div><div class="eyebrow">MODULE · FEGEDIENST</div><h1>'+title+'</h1><p>'+desc+'</p></div>'+action+'</div>';
  }
  async function load() {
    if (loading) return;
    loading = true;
    try {
      const sessionResult = await sb.auth.getSession();
      user = sessionResult.data?.session?.user || null;
      if (!user) throw new Error("Bitte melde dich erneut im JF Manager an.");
      const [{data:p,error:pe},{data:m,error:me},{data:e,error:ee},{data:r,error:re},{data:a,error:ae}] = await Promise.all([
        sb.from("profiles").select("display_name,role,is_active").eq("id",user.id).maybeSingle(),
        sb.from("members").select("id,first_name,last_name,leave_date").order("last_name"),
        sb.from("events").select("id,title,starts_at,cancelled_at").order("starts_at",{ascending:false}).limit(500),
        sb.from("fegedienst_records").select("id,event_id,nobody_swept,notes,recorded_by,created_at,updated_at"),
        sb.from("fegedienst_members").select("id,record_id,member_id,created_at")
      ]);
      if (pe) throw pe;
      if (me) throw me;
      if (ee) throw ee;
      if (re) throw re;
      if (ae) throw ae;
      profile = p;
      if (!profile || profile.is_active === false) throw new Error("Benutzerkonto ist nicht aktiv.");
      members=m||[]; events=e||[]; records=r||[]; assignments=a||[];
    } finally { loading = false; }
  }
  function memberCount(recordId) {
    return assignments.filter(a=>a.record_id===recordId).length;
  }
  function renderDuty() {
    const allowed = canManage(role());
    const sortedEvents = events.filter(e=>!e.cancelled_at).slice().sort((a,b)=>new Date(b.starts_at)-new Date(a.starts_at));
    const activeMembers = members.filter(m=>!m.leave_date).slice().sort((a,b)=>name(a).localeCompare(name(b),"de"));
    const selectedRecord = null;
    const existing = document.getElementById("fegedienstEvent")?.value;
    const options = sortedEvents.map(e=>'<option value="'+esc(e.id)+'">'+esc(date(e.starts_at))+' – '+esc(e.title)+'</option>').join("");
    const history = records.slice().sort((a,b)=>{
      const ea=events.find(e=>e.id===a.event_id), eb=events.find(e=>e.id===b.event_id);
      return new Date(eb?.starts_at||0)-new Date(ea?.starts_at||0);
    }).map(r=>{
      const ev=events.find(e=>e.id===r.event_id);
      const assigned=assignments.filter(a=>a.record_id===r.id).map(a=>members.find(m=>m.id===a.member_id)).filter(Boolean);
      return '<div class="fegedienst-history-row"><div class="fegedienst-history-icon">✓</div><div class="fegedienst-grow"><strong>'+esc(ev?.title||"Unbekannter Dienst")+'</strong><small>'+esc(date(ev?.starts_at))+'<br>'+esc(r.nobody_swept?"Niemand hat gefegt":assigned.map(name).join(", ")||"Keine Mitglieder eingetragen")+(r.notes?"<br>"+esc(r.notes):"")+'</small></div><span class="status '+(r.nobody_swept?"gray":"green")+'">'+(r.nobody_swept?"Nicht gefegt":"Erfasst")+'</span></div>';
    }).join("") || '<div class="empty-note">Noch keine Fegedienste erfasst.</div>';
    const counts = activeMembers.map(m=>{
      const done=assignments.filter(a=>a.member_id===m.id && records.some(r=>r.id===a.record_id&&!r.nobody_swept));
      const last=done.map(a=>events.find(e=>e.id===records.find(r=>r.id===a.record_id)?.event_id)?.starts_at).filter(Boolean).sort().at(-1);
      return {id:m.id,name:name(m),count:done.length,last};
    }).sort((a,b)=>a.count-b.count || new Date(a.last||0)-new Date(b.last||0) || a.name.localeCompare(b.name,"de"));
    const stats = counts.slice(0,3).map((m,i)=>'<div class="fegedienst-recommendation"><span class="fegedienst-rank">'+(i+1)+'</span><div class="fegedienst-grow"><strong>'+esc(m.name)+'</strong><small>'+m.count+' Fegedienste · Zuletzt: '+esc(date(m.last))+'</small></div></div>').join("") || '<p class="stat-note">Keine aktiven Mitglieder vorhanden.</p>';
    content.innerHTML = heading("Fegedienst","Fegedienste je Dienst erfassen und die Verteilung nachvollziehen.")+
      '<div class="stats-grid"><article class="stat-card"><div class="stat-top"><span>Erfasste Dienste</span><span class="stat-symbol">✓</span></div><div class="stat-value">'+records.length+'</div><div class="stat-note">Alle gespeicherten Einträge</div></article><article class="stat-card"><div class="stat-top"><span>Aktive Mitglieder</span><span class="stat-symbol">♙</span></div><div class="stat-value">'+activeMembers.length+'</div><div class="stat-note">Für die Zuordnung</div></article><article class="stat-card"><div class="stat-top"><span>Gefegte Zuordnungen</span><span class="stat-symbol">#</span></div><div class="stat-value">'+assignments.filter(a=>records.some(r=>r.id===a.record_id&&!r.nobody_swept)).length+'</div><div class="stat-note">Mitglied × Fegedienst</div></article></div>'+
      (allowed?panel("Fegedienst dokumentieren",'<form id="fegedienstForm" class="event-form"><label class="event-form-wide">Dienst<select id="fegedienstEvent" name="event_id" required><option value="">Bitte Dienst auswählen</option>'+options+'</select></label><div class="event-form-wide"><div class="fegedienst-label-row"><strong>Mitglieder auswählen</strong><span class="stat-note">Mehrfachauswahl möglich</span></div><div id="fegedienstMemberList" class="fegedienst-member-grid">'+activeMembers.map(m=>'<label class="fegedienst-member"><input type="checkbox" name="fegedienst_member" value="'+esc(m.id)+'">'+esc(name(m))+'</label>').join("")+'</div></div><label class="event-form-wide fegedienst-nobody"><input type="checkbox" id="fegedienstNobody"> Niemand hat gefegt</label><label class="event-form-wide">Bemerkungen<textarea id="fegedienstNotes" name="notes" rows="3" maxlength="4000" placeholder="Optionale Hinweise zum Fegedienst …"></textarea></label><div class="event-form-wide"><button class="primary-btn" type="submit" id="saveFegedienst">Fegedienst speichern</button> <span id="fegedienstMessage" class="stat-note" role="status"></span></div></form>'):'')+
      '<div class="fegedienst-grid">'+panel("Nächste Empfehlung",'<p class="stat-note">Die Mitglieder mit den bisher wenigsten Fegediensten stehen oben. Die Auswahl bleibt manuell.</p>'+stats)+panel("Bisherige Fegedienste",'<div class="fegedienst-history">'+history+'</div>')+'</div>';
    const form=document.getElementById("fegedienstForm");
    if (!form) return;
    const eventSelect=form.elements.event_id, nobody=document.getElementById("fegedienstNobody"), memberList=document.getElementById("fegedienstMemberList");
    const updateMembers=()=>{
      memberList.querySelectorAll('input[name="fegedienst_member"]').forEach(c=>{c.disabled=nobody.checked;c.checked=nobody.checked?false:c.checked;});
    };
    nobody.addEventListener("change",updateMembers);
    memberList.addEventListener("change",ev=>{if(ev.target.matches('input[name="fegedienst_member"]')&&ev.target.checked){nobody.checked=false;updateMembers();}});
    eventSelect.addEventListener("change",()=>{
      const record=records.find(r=>r.event_id===eventSelect.value);
      nobody.checked=!!record?.nobody_swept;
      form.elements.notes.value=record?.notes||"";
      memberList.querySelectorAll('input[name="fegedienst_member"]').forEach(c=>{c.checked=assignments.some(a=>a.record_id===record?.id&&a.member_id===c.value);});
      updateMembers();
      document.getElementById("saveFegedienst").textContent=record?"Eintrag aktualisieren":"Fegedienst speichern";
    });
    form.addEventListener("submit",async ev=>{
      ev.preventDefault();
      if(!allowed)return;
      const eventId=eventSelect.value, nobodySwept=nobody.checked, notes=form.elements.notes.value.trim();
      const selected=[...memberList.querySelectorAll('input[name="fegedienst_member"]:checked')].map(c=>c.value);
      const message=document.getElementById("fegedienstMessage"),button=document.getElementById("saveFegedienst");
      if(!eventId){message.textContent="Bitte wähle einen Dienst aus.";return;}
      if(!nobodySwept&&!selected.length){message.textContent="Wähle mindestens ein Mitglied oder „Niemand hat gefegt“.";return;}
      button.disabled=true;message.textContent="Wird gespeichert …";
      try {
        const old=records.find(r=>r.event_id===eventId);
        let recordId=old?.id;
        if(old){
          const {error}=await sb.from("fegedienst_records").update({nobody_swept:nobodySwept,notes:notes||null,recorded_by:user.id,updated_at:new Date().toISOString()}).eq("id",old.id);
          if(error)throw error;
          const {error:delError}=await sb.from("fegedienst_members").delete().eq("record_id",old.id);
          if(delError)throw delError;
        } else {
          const {data,error}=await sb.from("fegedienst_records").insert({event_id:eventId,nobody_swept:nobodySwept,notes:notes||null,recorded_by:user.id}).select("id").single();
          if(error)throw error;recordId=data.id;
        }
        if(selected.length){
          const {error}=await sb.from("fegedienst_members").insert(selected.map(member_id=>({record_id:recordId,member_id})));
          if(error)throw error;
        }
        await load();show("fegedienst");
      } catch(error){message.textContent="Speichern fehlgeschlagen: "+error.message;button.disabled=false;}
    });
    if(existing){eventSelect.value=existing;eventSelect.dispatchEvent(new Event("change"));}
  }
  function renderStats() {
    const from=document.getElementById("fegedienstStatsFrom")?.value||"";
    const to=document.getElementById("fegedienstStatsTo")?.value||"";
    const filteredRecords=records.filter(r=>{
      const ev=events.find(e=>e.id===r.event_id);if(!ev?.starts_at)return false;
      const d=String(ev.starts_at).slice(0,10);return (!from||d>=from)&&(!to||d<=to);
    });
    const filteredAssignments=assignments.filter(a=>filteredRecords.some(r=>r.id===a.record_id&&!r.nobody_swept));
    const totals=members.filter(m=>!m.leave_date).map(m=>({id:m.id,name:name(m),count:filteredAssignments.filter(a=>a.member_id===m.id).length})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,"de"));
    const max=Math.max(1,...totals.map(x=>x.count));
    const bars=totals.map(x=>'<div class="fegedienst-bar-row"><span>'+esc(x.name)+'</span><div class="fegedienst-bar-track"><div class="fegedienst-bar-fill" style="width:'+(x.count/max*100)+'%"></div></div><strong>'+x.count+'</strong></div>').join("")||'<p class="stat-note">Keine Mitglieder vorhanden.</p>';
    const months=new Map();
    filteredRecords.forEach(r=>{const ev=events.find(e=>e.id===r.event_id);if(!ev?.starts_at)return;const d=new Date(ev.starts_at);const key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");months.set(key,(months.get(key)||0)+1);});
    const monthRows=[...months.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-12);
    const maxMonth=Math.max(1,...monthRows.map(x=>x[1]));
    const monthBars=monthRows.map(([k,v])=>'<div class="fegedienst-month-col"><div class="fegedienst-month-value">'+v+'</div><div class="fegedienst-month-track"><div class="fegedienst-month-fill" style="height:'+(v/maxMonth*100)+'%"></div></div><small>'+esc(k.slice(5)+"/"+k.slice(2,4))+'</small></div>').join("")||'<p class="stat-note">Keine Einträge im gewählten Zeitraum.</p>';
    const rows=totals.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+x.count+'</td><td>'+(filteredRecords.length?Math.round(x.count/Math.max(1,filteredAssignments.length)*100):0)+' %</td></tr>').join("")||'<tr><td colspan="3">Keine Daten vorhanden.</td></tr>';
    content.innerHTML=heading("Fegedienst Statistik","Auswertung der Fegedienste je Mitglied und Zeitraum.")+
      '<section class="panel"><div class="toolbar fegedienst-filters"><label>Von<input id="fegedienstStatsFrom" type="date" value="'+esc(from)+'"></label><label>Bis<input id="fegedienstStatsTo" type="date" value="'+esc(to)+'"></label><button class="secondary-btn" id="resetFegedienstStats" type="button">Filter zurücksetzen</button></div><p class="stat-note">Berücksichtigt werden ausschließlich gespeicherte Zuordnungen. „Niemand hat gefegt“ zählt nicht als Fegedienst eines Mitglieds.</p></section>'+
      '<div class="stats-grid"><article class="stat-card"><div class="stat-top"><span>Fegedienste im Zeitraum</span><span class="stat-symbol">✓</span></div><div class="stat-value">'+filteredRecords.length+'</div><div class="stat-note">Dokumentierte Dienste</div></article><article class="stat-card"><div class="stat-top"><span>Mitglieds-Zuordnungen</span><span class="stat-symbol">#</span></div><div class="stat-value">'+filteredAssignments.length+'</div><div class="stat-note">Durchgeführte Fegedienste</div></article><article class="stat-card"><div class="stat-top"><span>Aktive Mitglieder</span><span class="stat-symbol">♙</span></div><div class="stat-value">'+totals.filter(x=>x.count>0).length+'</div><div class="stat-note">Mit mindestens einem Eintrag</div></article></div>'+
      '<div class="fegedienst-grid">'+panel("Fegedienste je Mitglied",'<div class="fegedienst-bars">'+bars+'</div>')+panel("Monatlicher Verlauf",'<div class="fegedienst-month-chart">'+monthBars+'</div>')+'</div>'+
      panel("Detailübersicht",'<div class="table-wrap"><table><thead><tr><th>MITGLIED</th><th>ANZAHL</th><th>ANTEIL</th></tr></thead><tbody>'+rows+'</tbody></table></div>');
    document.getElementById("fegedienstStatsFrom")?.addEventListener("change",renderStats);
    document.getElementById("fegedienstStatsTo")?.addEventListener("change",renderStats);
    document.getElementById("resetFegedienstStats")?.addEventListener("click",()=>{const f=document.getElementById("fegedienstStatsFrom"),t=document.getElementById("fegedienstStatsTo");if(f)f.value="";if(t)t.value="";renderStats();});
  }
  async function show(view, reset=false) {
    activeView=view;syncNav();
    const crumb=document.getElementById("breadcrumbCurrent");if(crumb)crumb.textContent="Module › "+(view==="fegedienstStats"?"Fegedienst Statistik":"Fegedienst");
    try { if(reset||!members.length) await load(); }
    catch(error){content.innerHTML='<section class="panel"><div class="notice">'+esc(error.message)+'</div></section>';return;}
    if(view==="fegedienst")renderDuty();else renderStats();
  }
  const observer = new MutationObserver(()=>addNavItems());
  observer.observe(nav,{childList:true});
  document.querySelectorAll('.nav-item[data-view="modules"]').forEach(b=>b.addEventListener("click",()=>setTimeout(addNavItems,0)));
  addNavItems();
  window.addEventListener("jf-manager-fegedienst-refresh",()=>show(activeView,true));
})();