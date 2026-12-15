(function(){
"use strict";
let db=null,user=null,role="member",orgId=null;
const $=id=>document.getElementById(id);
const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const date=value=>value?new Date(value+"T00:00:00").toLocaleDateString("de-DE"):"–";
const staff=()=>["admin","jf_wart","jf_stellvertreter","betreuer","leader"].includes(role);
const configs={
 inventory:{title:"Material- und Inventarverwaltung",table:"jf_inventory_items",desc:"Ausrüstung, Materialien und Bestände der Jugendfeuerwehr verwalten.",fields:[["name","Bezeichnung","text",true],["category","Kategorie","text",false],["inventory_number","Inventarnummer","text",false],["quantity","Anzahl","number",true],["condition","Zustand","select",false],["storage_location","Lagerort","text",false],["next_inspection","Nächste Prüfung","date",false],["notes","Notizen","textarea",false]]},
 maintenanceChecks:{title:"Prüf- und Wartungsverwaltung",table:"jf_maintenance_records",desc:"Prüfungen, Wartungstermine und festgestellte Mängel dokumentieren.",fields:[["title","Prüfung / Wartung","text",true],["inspection_date","Prüfdatum","date",false],["due_date","Nächster Termin","date",false],["status","Status","select",false],["notes","Prüfvermerk","textarea",false]]}
};
function fieldHtml([key,label,type,required]){
 if(type==="select"&&key==="condition")return '<label>'+label+'<select name="'+key+'"><option value="good">Gut</option><option value="worn">Gebraucht</option><option value="defective">Defekt</option><option value="retired">Ausgesondert</option></select></label>';
 if(type==="select"&&key==="status")return '<label>'+label+'<select name="'+key+'"><option value="planned">Geplant</option><option value="completed">Durchgeführt</option><option value="defect">Mangel festgestellt</option></select></label>';
 if(type==="textarea")return '<label class="jf-new-module-wide">'+label+'<textarea name="'+key+'" rows="2" maxlength="3000"></textarea></label>';
 return '<label>'+label+'<input name="'+key+'" type="'+type+'" '+(required?"required":"")+(key==="quantity"?' min="0" step="1" value="1"':"")+'></label>';
}
function view(key){
 if(key==="training")return '<section class="panel jf-new-module"><span class="eyebrow">MODULE · AUSBILDUNG</span><h2>Ausbildungsverwaltung</h2><p class="stat-note">Ausbildungsthemen und Übungsinhalte zentral erfassen. Die Einträge werden mit den bestehenden Ausbildungsübungen verknüpft.</p><form id="jfTrainingForm" class="jf-new-module-form"><label>Thema / Ausbildungsinhalt<input name="title" required maxlength="180"></label><label>Geplantes Datum<input name="planned_date" type="date"></label><label class="jf-new-module-wide">Inhalte / Lernziele<textarea name="notes" rows="3" maxlength="4000"></textarea></label><div class="jf-new-module-wide"><button class="primary-btn" type="submit">Ausbildungsthema speichern</button><span id="jfNewModuleMessage" role="status"></span></div></form><div id="jfTrainingList" class="jf-new-module-list">Wird geladen …</div></section>';
 if(key==="achievements")return '<section class="panel jf-new-module"><span class="eyebrow">MODULE · NACHWEISE</span><h2>Abzeichen und Leistungsnachweise</h2><p class="stat-note">Erworbene Abzeichen und Leistungsnachweise den Mitgliedern zuordnen. Bestehende Auszeichnungen bleiben erhalten.</p><form id="jfAchievementForm" class="jf-new-module-form"><label>Mitglied<select name="member_id" required id="jfAchievementMember"><option value="">Mitglied auswählen …</option></select></label><label>Abzeichen / Leistungsnachweis<input name="title" required maxlength="180"></label><label>Erworben am<input name="awarded_on" type="date"></label><label class="jf-new-module-wide">Anmerkungen<textarea name="notes" rows="2" maxlength="2000"></textarea></label><div class="jf-new-module-wide"><button class="primary-btn" type="submit">Nachweis speichern</button><span id="jfNewModuleMessage" role="status"></span></div></form><div id="jfAchievementList" class="jf-new-module-list">Wird geladen …</div></section>';
 const cfg=configs[key];if(!cfg)return '<section class="panel"><div class="empty-note">Modul nicht gefunden.</div></section>';
 return '<section class="panel jf-new-module"><span class="eyebrow">MODULE · VERWALTUNG</span><h2>'+cfg.title+'</h2><p class="stat-note">'+cfg.desc+'</p><form id="jfGenericModuleForm" class="jf-new-module-form">'+cfg.fields.map(fieldHtml).join("")+'<div class="jf-new-module-wide"><button class="primary-btn" type="submit">Eintrag speichern</button><span id="jfNewModuleMessage" role="status"></span></div></form><div id="jfGenericModuleList" class="jf-new-module-list">Wird geladen …</div></section>';
}
function fail(message,error){const el=$("jfNewModuleMessage");if(el)el.textContent=message+": "+(error?.message||"Unbekannter Fehler");console.error("JF Manager Modul",error);}
async function init(key,options){
 db=options.supabase;user=options.user;role=options.role||"member";orgId=options.organizationId||window.JF_ORGANIZATION_ID;
 if(!db||!user)return;
 if(configs[key]){
  const cfg=configs[key];const form=$("jfGenericModuleForm");
  await loadGeneric(key);
  if(form&&staff())form.addEventListener("submit",async e=>{e.preventDefault();const button=form.querySelector('button[type="submit"]'),data=Object.fromEntries(new FormData(form));button.disabled=true;try{if(data.quantity!=="")data.quantity=Number(data.quantity);else delete data.quantity;data.created_by=user.id;data.organization_id=orgId;const {error}=await db.from(cfg.table).insert(data);if(error)throw error;form.reset();await loadGeneric(key);$("jfNewModuleMessage").textContent="Eintrag gespeichert.";}catch(error){fail("Speichern fehlgeschlagen",error);}finally{button.disabled=false;}});
  else if(form)form.hidden=true;
 }
 if(key==="training"){
  await loadTraining();const form=$("jfTrainingForm");
  if(form&&staff())form.addEventListener("submit",async e=>{e.preventDefault();const button=form.querySelector('button[type="submit"]'),f=new FormData(form);button.disabled=true;try{const {error}=await db.from("exercises").insert({title:String(f.get("title")).trim(),planned_date:f.get("planned_date")||null,notes:String(f.get("notes")||"").trim()||null,created_by:user.id,organization_id:orgId});if(error)throw error;form.reset();await loadTraining();$("jfNewModuleMessage").textContent="Ausbildungsthema gespeichert.";}catch(error){fail("Speichern fehlgeschlagen",error);}finally{button.disabled=false;}});
  else if(form)form.hidden=true;
 }
 if(key==="achievements"){
  const [m,a]=await Promise.all([db.from("members").select("id,first_name,last_name").is("leave_date",null).order("last_name"),db.from("member_awards").select("id,member_id,title,awarded_on,notes,members(first_name,last_name)").order("awarded_on",{ascending:false}).limit(250)]);
  if(m.error)throw m.error;if(a.error)throw a.error;
  $("jfAchievementMember").innerHTML='<option value="">Mitglied auswählen …</option>'+(m.data||[]).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.last_name+", "+x.first_name)+'</option>').join("");
  $("jfAchievementList").innerHTML=(a.data||[]).length?(a.data||[]).map(x=>'<article class="jf-new-module-row"><strong>'+esc(x.title)+'</strong><span>'+esc((x.members?.first_name||"")+" "+(x.members?.last_name||""))+' · '+esc(date(x.awarded_on))+'</span><small>'+esc(x.notes||"")+'</small></article>').join(""):'<p class="empty-note">Noch keine Abzeichen oder Leistungsnachweise hinterlegt.</p>';
  const form=$("jfAchievementForm");if(form&&staff())form.addEventListener("submit",async e=>{e.preventDefault();const button=form.querySelector('button[type="submit"]'),f=new FormData(form);button.disabled=true;try{const {error}=await db.from("member_awards").insert({member_id:f.get("member_id"),title:String(f.get("title")).trim(),awarded_on:f.get("awarded_on")||null,notes:String(f.get("notes")||"").trim()||null,created_by:user.id,organization_id:orgId});if(error)throw error;form.reset();$("jfNewModuleMessage").textContent="Nachweis gespeichert. Die Liste wird beim erneuten Öffnen aktualisiert.";}catch(error){fail("Speichern fehlgeschlagen",error);}finally{button.disabled=false;}});
  else if(form)form.hidden=true;
 }
}
async function loadGeneric(key){const cfg=configs[key];const {data,error}=await db.from(cfg.table).select("*").order("created_at",{ascending:false}).limit(250);if(error)throw error;const host=$("jfGenericModuleList");host.innerHTML=(data||[]).length?(data||[]).map(x=>'<article class="jf-new-module-row"><strong>'+esc(x.name||x.title)+'</strong><span>'+esc(x.category||x.inventory_number||"")+' · Anzahl: '+esc(x.quantity??"–")+' · '+esc(x.condition||x.status||"")+'</span><small>'+esc(x.storage_location||"")+' '+(x.next_inspection?'· Nächste Prüfung: '+esc(date(x.next_inspection)):'')+'</small><small>'+esc(x.notes||"")+'</small></article>').join(""):'<p class="empty-note">Noch keine Einträge vorhanden.</p>';}
async function loadTraining(){const {data,error}=await db.from("exercises").select("id,title,planned_date,notes").order("planned_date",{ascending:false}).limit(250);if(error)throw error;$("jfTrainingList").innerHTML=(data||[]).length?(data||[]).map(x=>'<article class="jf-new-module-row"><strong>'+esc(x.title)+'</strong><span>'+esc(date(x.planned_date))+'</span><small>'+esc(x.notes||"")+'</small></article>').join(""):'<p class="empty-note">Noch keine Ausbildungsthemen vorhanden.</p>';}
window.JF_NEW_MODULES={view,init};
})();