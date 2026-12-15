(() => {
"use strict";
const BUCKET="juvis-locker-evidence";
let db=null,user=null,role="member",members=[],activeId=null;
const staff=["admin","leader","jf_wart","jf_stellvertreter","betreuer"];
const $=id=>document.getElementById(id);
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const staffAccess=()=>staff.includes(role);
const statusText=s=>s==="resolved"?"Behoben":s==="in_progress"?"In Bearbeitung":"Offen";
const dateText=v=>v?new Date(v).toLocaleString("de-DE"):"–";
function view(){
return '<section class="locker-module">'+
'<section class="panel locker-panel"><div class="locker-head"><div><span class="eyebrow">MODULE · VERWALTUNG</span><h2>Spindkontrolle</h2><p class="stat-note">Kontrollgänge einem Dienst zuordnen, Auffälligkeiten erfassen und deren Bearbeitung dokumentieren.</p></div></div>'+
'<div id="lockerStartWrap" class="locker-start-grid"><label>Dienst auswählen<select id="lockerEvent"><option value="">Dienste werden geladen …</option></select></label><button class="primary-btn" id="lockerStart" type="button">Kontrollgang starten</button></div><p id="lockerMessage" class="locker-message" role="status" aria-live="polite"></p></section>'+
'<section class="panel locker-panel"><div class="panel-header"><h2 id="lockerListHeading">Kontrollgänge</h2><button class="secondary-btn" id="lockerRefresh" type="button">Aktualisieren</button></div><div id="lockerList" class="locker-grid"><p class="empty-note">Wird geladen …</p></div></section>'+
'<section class="locker-dialog-overlay" id="lockerDetail" role="dialog" aria-modal="true" aria-labelledby="lockerDetailTitle" hidden><div class="panel locker-panel locker-dialog"><div class="panel-header"><div><span class="eyebrow">SPINDKONTROLLE · BEARBEITUNG</span><h2 id="lockerDetailTitle">Kontrollgang</h2><p id="lockerDetailMeta" class="stat-note"></p></div><button class="secondary-btn" id="lockerBack" type="button" aria-label="Bearbeitungsmaske schließen">Schließen ✕</button></div>'+
'<div id="lockerFormWrap"><h3>Auffälligkeit dokumentieren</h3><form id="lockerFindingForm" class="locker-form">'+
'<label>Mitglied<select id="lockerMember" required><option value="">Mitglied auswählen …</option></select></label>'+
'<label>Spindnummer<input id="lockerNumber" maxlength="40" required placeholder="Spindnummer"></label>'+
'<label>Art der Auffälligkeit<select id="lockerType"><option value="disorder">Unordnung</option><option value="defect">Schaden / sonstiger Mangel</option></select></label>'+
'<label class="locker-full">Beschreibung<textarea id="lockerDescription" rows="3" maxlength="2000" required placeholder="Was wurde festgestellt?"></textarea></label>'+
'<label class="locker-full">Fotos (optional, max. 10 MB je Foto)<input id="lockerPhotos" type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple></label>'+
'<div class="locker-full"><button class="primary-btn" id="lockerSave" type="submit">Befund speichern</button></div></form></div>'+
'<div class="locker-findings-heading"><h3>Dokumentierte Auffälligkeiten</h3><span id="lockerCount" class="stat-note"></span></div><div id="lockerFindings"><p class="empty-note">Noch keine Auffälligkeiten dokumentiert.</p></div>'+
'<div class="locker-complete"><button class="primary-btn" id="lockerComplete" type="button">Kontrollgang abschließen</button></div></section></section>';
}
function message(t,error){const el=$("lockerMessage");if(el){el.textContent=t;el.classList.toggle("is-error",!!error);}}
function fail(action,e){console.error("JF Manager Spindkontrolle – "+action,e);message(action+" fehlgeschlagen: "+(e?.message||"Unbekannter Fehler"),true);}
async function loadEvents(){
const {data,error}=await db.from("events").select("id,title,starts_at").order("starts_at",{ascending:false}).limit(150);
if(error)throw error;
$("lockerEvent").innerHTML='<option value="">Dienst auswählen …</option>'+(data||[]).map(x=>'<option value="'+esc(x.id)+'">'+esc(dateText(x.starts_at))+' · '+esc(x.title)+'</option>').join("");
}
async function loadMembers(){
const {data,error}=await db.from("members").select("id,first_name,last_name,locker_number,auth_user_id").is("leave_date",null).order("last_name").order("first_name");
if(error)throw error;
members=data||[];
const select=$("lockerMember");
if(select)select.innerHTML='<option value="">Mitglied auswählen …</option>'+members.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.last_name+", "+m.first_name)+(m.locker_number?" · Spind "+esc(m.locker_number):"")+'</option>').join("");
}
async function loadInspections(){
const {data,error}=await db.from("locker_inspections").select("id,event_id,inspected_at,status,completed_at,events(title,starts_at),locker_findings(id)").order("inspected_at",{ascending:false}).limit(100);
if(error)throw error;
const list=$("lockerList"),rows=data||[];
if(!rows.length){list.innerHTML='<p class="empty-note">Noch keine Kontrollgänge vorhanden.</p>';return;}
list.innerHTML=rows.map(x=>'<article class="locker-card"><div class="locker-card-top"><strong>'+esc(x.events?.title||"Dienst")+'</strong><span class="locker-pill '+(x.status==="completed"?"done":"active")+'">'+(x.status==="completed"?"Abgeschlossen":"In Bearbeitung")+'</span></div><small>'+esc(dateText(x.inspected_at))+'</small><p>'+(x.locker_findings?.length||0)+' Befunde</p><button class="secondary-btn" type="button" data-open-inspection="'+esc(x.id)+'">Kontrollgang öffnen</button></article>').join("");
}
async function loadOwnFindings(){
$("lockerStartWrap").hidden=true;$("lockerRefresh").hidden=true;$("lockerListHeading").textContent="Meine Spindkontrolle";
const member=members.find(x=>x.auth_user_id===user.id);
if(!member){$("lockerList").innerHTML='<p class="empty-note">Dein Mitgliedsprofil ist noch nicht mit diesem Benutzerkonto verknüpft.</p>';return;}
const {data,error}=await db.from("locker_findings").select("id,locker_number,finding_type,description,status,resolution_note,created_at,locker_inspections(inspected_at),locker_finding_photos(id)").eq("member_id",member.id).order("created_at",{ascending:false});
if(error)throw error;
const rows=data||[];
if(!rows.length){$("lockerList").innerHTML='<p class="empty-note">Für deinen Spind sind keine Auffälligkeiten dokumentiert.</p>';return;}
$("lockerList").innerHTML=rows.map(x=>'<article class="locker-card"><strong>Spind '+esc(x.locker_number)+' · '+(x.finding_type==="disorder"?"Unordnung":"Schaden / sonstiger Mangel")+'</strong><small>'+esc(dateText(x.locker_inspections?.inspected_at||x.created_at))+' · '+statusText(x.status)+'</small><p>'+esc(x.description)+'</p>'+(x.resolution_note?'<p><strong>Rückmeldung:</strong> '+esc(x.resolution_note)+'</p>':"")+'<small>'+(x.locker_finding_photos?.length||0)+' Foto(s) hinterlegt</small></article>').join("");
}
function closeInspection(){$("lockerDetail").hidden=true;activeId=null;}
async function openInspection(id){
if(!staffAccess())return;
activeId=id;$("lockerDetail").hidden=false;$("lockerFindings").innerHTML='<p class="empty-note">Befunde werden geladen …</p>';
const {data,error}=await db.from("locker_inspections").select("id,status,inspected_at,events(title)").eq("id",id).single();
if(error)throw error;
$("lockerDetailTitle").textContent=data.events?.title||"Kontrollgang";
$("lockerDetailMeta").textContent=dateText(data.inspected_at)+(data.status==="completed"?" · Abgeschlossen":" · In Bearbeitung");
$("lockerFormWrap").hidden=data.status==="completed";$("lockerComplete").hidden=data.status==="completed";
await loadFindings(id);$("lockerDetail").scrollIntoView({behavior:"smooth",block:"start"});
}
async function loadFindings(id){
const {data,error}=await db.from("locker_findings").select("id,member_id,locker_number,finding_type,description,status,resolution_note,created_at,locker_finding_photos(id,storage_path)").eq("inspection_id",id).order("created_at");
if(error)throw error;
const rows=data||[];$("lockerCount").textContent=rows.length+" Einträge";
if(!rows.length){$("lockerFindings").innerHTML='<p class="empty-note">Noch keine Auffälligkeiten dokumentiert.</p>';return;}
$("lockerFindings").innerHTML=rows.map(f=>{
const m=members.find(x=>x.id===f.member_id),photos=f.locker_finding_photos||[];
return '<article class="locker-finding" data-finding="'+esc(f.id)+'"><div class="locker-card-top"><div><strong>'+esc(m?m.first_name+" "+m.last_name:"Mitglied")+'</strong><small>Spind '+esc(f.locker_number)+' · '+(f.finding_type==="disorder"?"Unordnung":"Schaden / sonstiger Mangel")+'</small></div><span class="locker-pill '+(f.status==="resolved"?"done":"active")+'">'+statusText(f.status)+'</span></div><p>'+esc(f.description)+'</p>'+(photos.length?'<div class="locker-photos" data-photo-list="'+esc(f.id)+'">Fotos werden geladen …</div>':"")+
'<label>Bearbeitungsstatus<select id="lockerStatus-'+esc(f.id)+'"><option value="open" '+(f.status==="open"?"selected":"")+'>Offen</option><option value="in_progress" '+(f.status==="in_progress"?"selected":"")+'>In Bearbeitung</option><option value="resolved" '+(f.status==="resolved"?"selected":"")+'>Behoben</option></select></label>'+
'<label>Lösungsvermerk<textarea id="lockerResolution-'+esc(f.id)+'" rows="2" maxlength="2000">'+esc(f.resolution_note||"")+'</textarea></label><button class="secondary-btn" type="button" data-save-finding="'+esc(f.id)+'">Änderung speichern</button></article>';
}).join("");
for(const f of rows){for(const p of (f.locker_finding_photos||[])){const {data:signed,error:signedError}=await db.storage.from(BUCKET).createSignedUrl(p.storage_path,3600);const target=document.querySelector('[data-photo-list="'+CSS.escape(f.id)+'"]');if(target){target.innerHTML=signedError?"Foto nicht verfügbar":'<a href="'+esc(signed.signedUrl)+'" target="_blank" rel="noopener">Foto ansehen</a>';}}}
}
async function startInspection(){
const eventId=$("lockerEvent").value;if(!eventId){message("Bitte zuerst einen Dienst auswählen.",true);return;}
const btn=$("lockerStart");btn.disabled=true;
try{const {data,error}=await db.from("locker_inspections").insert({event_id:eventId,created_by:user.id}).select("id").single();if(error)throw error;message("Kontrollgang wurde gestartet.");await loadInspections();await openInspection(data.id);}
catch(e){fail("Kontrollgang starten",e);}finally{btn.disabled=false;}
}
async function saveFinding(e){
e.preventDefault();const memberId=$("lockerMember").value,member=members.find(x=>x.id===memberId),number=$("lockerNumber").value.trim(),description=$("lockerDescription").value.trim(),files=Array.from($("lockerPhotos").files||[]);
if(!member||!number||!description){message("Bitte Mitglied, Spindnummer und Beschreibung vollständig angeben.",true);return;}
if(files.some(f=>!["image/jpeg","image/png","image/webp","image/heic"].includes(f.type)||f.size>10*1024*1024)){message("Nur JPG, PNG, WebP oder HEIC bis jeweils 10 MB sind erlaubt.",true);return;}
const btn=$("lockerSave");btn.disabled=true;let findingId=null;
try{
const {data:inspection,error:ie}=await db.from("locker_inspections").select("status").eq("id",activeId).single();if(ie)throw ie;if(inspection.status!=="in_progress")throw new Error("Der Kontrollgang ist bereits abgeschlossen.");
const {data,error}=await db.from("locker_findings").insert({inspection_id:activeId,member_id:memberId,locker_number:number,finding_type:$("lockerType").value,description,created_by:user.id}).select("id").single();if(error)throw error;findingId=data.id;
const photoErrors=[];
for(const file of files){const organizationId=window.JF_ORGANIZATION_ID;if(!organizationId)throw new Error("Organisationszugang fehlt. Bitte erneut anmelden.");const path=organizationId+"/"+activeId+"/"+findingId+"/"+crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const up=await db.storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false});if(up.error){photoErrors.push(file.name+": "+up.error.message);continue;}const row=await db.from("locker_finding_photos").insert({finding_id:findingId,storage_path:path,uploaded_by:user.id});if(row.error){await db.storage.from(BUCKET).remove([path]);photoErrors.push(file.name+": "+row.error.message);}}
$("lockerFindingForm").reset();$("lockerNumber").value="";message(photoErrors.length?"Befund gespeichert; Foto-Fehler: "+photoErrors.join(" | "):"Befund gespeichert.",photoErrors.length>0);await loadFindings(activeId);await loadInspections();
}catch(err){fail(findingId?"Befund gespeichert, Fotoverarbeitung fehlgeschlagen":"Befund speichern",err);}finally{btn.disabled=false;}
}
async function saveFindingStatus(id){
const btn=document.querySelector('[data-save-finding="'+CSS.escape(id)+'"]');if(btn)btn.disabled=true;
try{const status=$("lockerStatus-"+id).value,note=$("lockerResolution-"+id).value.trim();const {data,error}=await db.from("locker_findings").update({status,resolution_note:note||null,resolved_at:status==="resolved"?new Date().toISOString():null,resolved_by:status==="resolved"?user.id:null}).eq("id",id).eq("inspection_id",activeId).select("id").maybeSingle();if(error)throw error;if(!data)throw new Error("Befund nicht gefunden oder nicht zu diesem Kontrollgang gehörig.");message("Befund aktualisiert.");await loadFindings(activeId);await loadInspections();}
catch(e){fail("Befund aktualisieren",e);}finally{if(btn)btn.disabled=false;}
}
async function completeInspection(){
if(!(await window.jfConfirm("Kontrollgang wirklich abschließen? Danach können keine weiteren Befunde hinzugefügt werden.",{title:"Kontrollgang abschließen",confirmLabel:"Kontrollgang abschließen"})))return;
const btn=$("lockerComplete");btn.disabled=true;
try{const {data,error}=await db.from("locker_inspections").update({status:"completed",completed_at:new Date().toISOString()}).eq("id",activeId).eq("status","in_progress").select("id").maybeSingle();if(error)throw error;if(!data)throw new Error("Kontrollgang wurde bereits abgeschlossen oder existiert nicht mehr.");message("Kontrollgang abgeschlossen.");await loadInspections();await openInspection(activeId);}
catch(e){fail("Kontrollgang abschließen",e);}finally{btn.disabled=false;}
}
async function init(options){
db=options.supabase;user=options.user;role=options.role||"member";
try{
if(!db||!user)throw new Error("Datenbankverbindung oder Anmeldung fehlt.");
if(!staffAccess()){
if(!["member","sonstige_funktion","jugendsprecher","stv_jugendsprecher"].includes(role))throw new Error("Keine Berechtigung für die Spindkontrolle.");
await loadMembers();await loadOwnFindings();return;
}
$("lockerStartWrap").hidden=false;
await Promise.all([loadEvents(),loadMembers(),loadInspections()]);
$("lockerStart").addEventListener("click",startInspection);
$("lockerFindingForm").addEventListener("submit",saveFinding);
$("lockerMember").addEventListener("change",()=>{const m=members.find(x=>x.id===$("lockerMember").value);$("lockerNumber").value=m?.locker_number||"";});
$("lockerList").addEventListener("click",e=>{const b=e.target.closest("[data-open-inspection]");if(b)openInspection(b.dataset.openInspection).catch(x=>fail("Kontrollgang öffnen",x));});
$("lockerFindings").addEventListener("click",e=>{const b=e.target.closest("[data-save-finding]");if(b)saveFindingStatus(b.dataset.saveFinding);});
$("lockerComplete").addEventListener("click",completeInspection);
$("lockerBack").addEventListener("click",closeInspection);$("lockerDetail").addEventListener("click",e=>{if(e.target===$("lockerDetail"))closeInspection();});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("lockerDetail").hidden)closeInspection();});
$("lockerRefresh").addEventListener("click",()=>loadInspections().catch(x=>fail("Aktualisieren",x)));
}catch(e){fail("Modul laden",e);}
}
window.JF_LOCKER_INSPECTION={view,init};
})();