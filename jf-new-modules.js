(function(){
"use strict";
let db=null,user=null,role="member",orgId=null;
const $=id=>document.getElementById(id);
const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const date=value=>value?new Date(value+"T00:00:00").toLocaleDateString("de-DE"):"–";
const staff=()=>["admin","jf_wart","jf_stellvertreter","betreuer","leader"].includes(role);
const stateLabel=value=>({good:"Gut",worn:"Gebraucht",defective:"Defekt",retired:"Ausgesondert",planned:"Geplant",completed:"Durchgeführt",defect:"Mangel festgestellt",registered:"Angemeldet",present:"Anwesend",absent:"Abwesend",excused:"Entschuldigt"}[value]||value||"–");
const modal=(title,body,wide=false)=>{
 let old=$("jfModuleDialog");if(old)old.remove();
 const d=document.createElement("dialog");d.id="jfModuleDialog";d.className="jf-module-dialog"+(wide?" jf-module-dialog-wide":"");
 d.innerHTML='<div class="jf-module-dialog-head"><div><span class="eyebrow">JF MANAGER · VERWALTUNG</span><h2>'+esc(title)+'</h2></div><button type="button" class="icon-btn" data-dialog-close aria-label="Schließen">×</button></div><div class="jf-module-dialog-body">'+body+'</div>'; d.querySelector("[data-dialog-close]").addEventListener("click",()=>d.close());
 document.body.appendChild(d);d.addEventListener("click",e=>{if(e.target===d)d.close();});d.addEventListener("close",()=>d.remove());d.showModal();return d;
};
const shell=(key,title,desc,icon,action,table)=>'<section class="panel jf-new-module"><header class="jf-module-header"><div class="jf-module-heading"><span class="jf-module-icon" aria-hidden="true">'+icon+'</span><div><span class="eyebrow">MODULE · VERWALTUNG</span><h2>'+title+'</h2><p class="stat-note">'+desc+'</p></div></div>'+(staff()?'<button class="primary-btn jf-module-create" data-create="'+key+'">＋ Erstellen</button>':"")+'</header><section class="jf-module-table-wrap"><div class="jf-module-table-toolbar"><strong>'+table+'</strong><span class="jf-module-count" id="jfModuleCount">Wird geladen …</span></div><div id="jfModuleTableHost" class="jf-module-table-host"><div class="empty-note">Wird geladen …</div></div></section></section>';
function view(key){
 if(key==="inventory")return shell(key,"Material- und Inventarverwaltung","Material, Ausrüstung und Bestände zentral verwalten.","▤","create","Inventarübersicht");
 if(key==="training")return shell(key,"Ausbildungsverwaltung","Ausbildungsthemen planen und die Teilnahme der Mitglieder dokumentieren.","▣","create","Ausbildungsübersicht");
 if(key==="maintenanceChecks")return shell(key,"Prüf- und Wartungsverwaltung","Prüfungen direkt einem Inventargegenstand zuordnen und Fristen im Blick behalten.","✓","create","Prüf- und Wartungsübersicht");
 if(key==="achievements")return shell(key,"Abzeichen und Leistungsnachweise","Erworbene Abzeichen einzelnen oder mehreren Mitgliedern gleichzeitig zuweisen.","★","create","Vergebene Nachweise");
 return '<section class="panel"><div class="empty-note">Modul nicht gefunden.</div></section>';
}
function fail(message,error){const el=$("jfModuleMessage");if(el)el.textContent=message+": "+(error?.message||"Unbekannter Fehler");console.error("JF Manager Modul",error);}
function message(text){const el=$("jfModuleMessage");if(el)el.textContent=text;}
function openInventoryForm(){
 const d=modal("Inventargegenstand erstellen",'<form id="jfInventoryForm" class="jf-module-form"><label>Bezeichnung *<input name="name" required maxlength="180" placeholder="z. B. Übungspuppe"></label><label>Marke<input name="brand" maxlength="120" placeholder="Hersteller / Marke"></label><label>Kategorie<input name="category" maxlength="120" placeholder="z. B. Ausbildungsmaterial"></label><label>Anzahl *<input name="quantity" type="number" min="0" step="1" value="1" required></label><label>Zustand<select name="condition"><option value="good">Gut</option><option value="worn">Gebraucht</option><option value="defective">Defekt</option><option value="retired">Ausgesondert</option></select></label><label>Lagerort<input name="storage_location" maxlength="180"></label><label>Nächste Prüfung<input name="next_inspection" type="date"></label><label class="jf-module-wide">Notizen<textarea name="notes" rows="3" maxlength="3000"></textarea></label><p class="jf-module-note jf-module-wide">Die Material-ID wird beim Speichern automatisch vergeben.</p><div class="jf-module-actions jf-module-wide"><button type="button" class="secondary-btn" data-close>Abbrechen</button><button type="submit" class="primary-btn">Inventar speichern</button></div><p id="jfModuleMessage" class="jf-module-message jf-module-wide" role="status"></p></form>');
 d.querySelector("[data-close]").addEventListener("click",()=>d.close());
 d.querySelector("#jfInventoryForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]');b.disabled=true;const x=Object.fromEntries(new FormData(f));x.quantity=Number(x.quantity);x.next_inspection=x.next_inspection||null;x.created_by=user.id;x.organization_id=orgId;delete x.inventory_number;try{const {error}=await db.from("jf_inventory_items").insert(x);if(error)throw error;d.close();await loadInventory();}catch(err){fail("Speichern fehlgeschlagen",err);}finally{b.disabled=false;}});
}

function actionButtons(id){return '<div class="jf-row-actions"><button type="button" class="jf-action-edit" data-edit-row="'+esc(id)+'">Bearbeiten</button><button type="button" class="jf-action-delete" data-delete-row="'+esc(id)+'">Löschen</button></div>';}
const moduleTables={inventory:"jf_inventory_items",training:"exercises",maintenanceChecks:"jf_maintenance_records",achievements:"member_awards"};
const moduleLoaders={inventory:loadInventory,training:loadTraining,maintenanceChecks:loadMaintenance,achievements:loadAchievements};
async function wireRowActions(key){
 const host=$("jfModuleTableHost");if(!host)return;
 host.querySelectorAll("[data-edit-row]").forEach(b=>b.addEventListener("click",()=>editRow(key,b.dataset.editRow)));
 host.querySelectorAll("[data-delete-row]").forEach(b=>b.addEventListener("click",()=>deleteRow(key,b.dataset.deleteRow)));
}
async function deleteRow(key,id){
 if(!window.confirm("Möchtest du diesen Eintrag wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."))return;
 try{const {error}=await db.from(moduleTables[key]).delete().eq("id",id);if(error)throw error;await moduleLoaders[key]();}
 catch(error){window.alert("Löschen fehlgeschlagen: "+(error.message||"Unbekannter Fehler"));}
}
async function editRow(key,id){
 const fields={
 inventory:[["name","Bezeichnung","text"],["brand","Marke","text"],["category","Kategorie","text"],["quantity","Anzahl","number"],["condition","Zustand","select:good|Gut,worn|Gebraucht,defective|Defekt,retired|Ausgesondert"],["storage_location","Lagerort","text"],["next_inspection","Nächste Prüfung","date"],["notes","Notizen","textarea"]],
 training:[["title","Ausbildungsthema","text"],["planned_date","Geplantes Datum","date"],["notes","Inhalte / Lernziele","textarea"]],
 maintenanceChecks:[["title","Prüfung / Wartung","text"],["inspection_date","Prüfdatum","date"],["due_date","Nächster Prüftermin","date"],["status","Status","select:planned|Geplant,completed|Durchgeführt,defect|Mangel festgestellt"],["performed_by","Durchgeführt von","text"],["notes","Prüfvermerk","textarea"]],
 achievements:[["title","Abzeichen / Leistungsnachweis","text"],["awarded_on","Erworben am","date"],["notes","Anmerkungen","textarea"]]
 }[key];
 try{
 const {data,error}=await db.from(moduleTables[key]).select("*").eq("id",id).single();if(error)throw error;
 const inputs=fields.map(([name,label,type])=>{
 let control=type==="textarea"?'<textarea name="'+name+'" rows="3">'+esc(data[name]||"")+'</textarea>':type.startsWith("select:")?'<select name="'+name+'">'+type.slice(7).split(",").map(o=>{const parts=o.split("|");return '<option value="'+parts[0]+'" '+(data[name]===parts[0]?"selected":"")+'>'+parts[1]+'</option>';}).join("")+'</select>':'<input name="'+name+'" type="'+type+'" value="'+esc(data[name]??"")+'" '+(name==="quantity"?'min="0" step="1"':"")+'>';
 return '<label>'+label+control+'</label>';
 }).join("");
 const d=modal("Eintrag bearbeiten",'<form id="jfEditRowForm" class="jf-module-form">'+inputs+'<div class="jf-module-actions jf-module-wide"><button type="button" class="secondary-btn" data-close>Abbrechen</button><button type="submit" class="primary-btn">Änderungen speichern</button></div><p id="jfModuleMessage" class="jf-module-message jf-module-wide" role="status"></p></form>',true);
 d.querySelector("[data-close]").addEventListener("click",()=>d.close());
 d.querySelector("#jfEditRowForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]'),patch=Object.fromEntries(new FormData(f));if("quantity" in patch)patch.quantity=Number(patch.quantity);for(const k of Object.keys(patch))if(patch[k]==="")patch[k]=null;b.disabled=true;try{const {error}=await db.from(moduleTables[key]).update(patch).eq("id",id);if(error)throw error;d.close();await moduleLoaders[key]();}catch(err){fail("Änderungen konnten nicht gespeichert werden",err);}finally{b.disabled=false;}});
 }catch(error){window.alert("Eintrag konnte nicht geladen werden: "+(error.message||"Unbekannter Fehler"));}
}
async function loadInventory(){
 const {data,error}=await db.from("jf_inventory_items").select("id,name,brand,category,inventory_number,quantity,condition,storage_location,next_inspection,notes").order("created_at",{ascending:false}).limit(500);if(error)throw error;
 $("jfModuleCount").textContent=(data||[]).length+" Gegenstände";
 $("jfModuleTableHost").innerHTML=(data||[]).length?'<table class="jf-data-table"><thead><tr><th>ID</th><th>Bezeichnung</th><th>Marke</th><th>Kategorie</th><th>Anzahl</th><th>Zustand</th><th>Lagerort</th><th>Nächste Prüfung</th><th>Aktionen</th></tr></thead><tbody>'+(data||[]).map(x=>'<tr><td><strong class="jf-id">'+esc(x.inventory_number||"–")+'</strong></td><td>'+esc(x.name)+'</td><td>'+esc(x.brand||"–")+'</td><td>'+esc(x.category||"–")+'</td><td>'+esc(x.quantity)+'</td><td><span class="jf-status jf-status-'+esc(x.condition)+'">'+esc(stateLabel(x.condition))+'</span></td><td>'+esc(x.storage_location||"–")+'</td><td>'+esc(date(x.next_inspection))+'</td><td>'+actionButtons(x.id)+'</td></tr>').join("")+'</tbody></table>':'<div class="empty-note">Noch keine Inventargegenstände vorhanden.</div>'; await wireRowActions("inventory");
}
async function openTrainingForm(){
 const d=modal("Ausbildungsthema erstellen",'<form id="jfTrainingForm" class="jf-module-form"><label>Thema / Ausbildungsinhalt *<input name="title" required maxlength="180" placeholder="z. B. Brandbekämpfung"></label><label>Geplantes Datum<input name="planned_date" type="date"></label><label class="jf-module-wide">Inhalte / Lernziele<textarea name="notes" rows="3" maxlength="4000"></textarea></label><div class="jf-module-actions jf-module-wide"><button type="button" class="secondary-btn" data-close>Abbrechen</button><button type="submit" class="primary-btn">Ausbildung speichern</button></div><p id="jfModuleMessage" class="jf-module-message jf-module-wide" role="status"></p></form>');
 d.querySelector("[data-close]").addEventListener("click",()=>d.close());
 d.querySelector("#jfTrainingForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]'),x=Object.fromEntries(new FormData(f));b.disabled=true;try{const {error}=await db.from("exercises").insert({title:x.title.trim(),planned_date:x.planned_date||null,notes:x.notes.trim()||null,created_by:user.id,organization_id:orgId});if(error)throw error;d.close();await loadTraining();}catch(err){fail("Speichern fehlgeschlagen",err);}finally{b.disabled=false;}});
}
async function loadTraining(){
 const {data,error}=await db.from("exercises").select("id,title,planned_date,notes").order("planned_date",{ascending:false}).limit(300);if(error)throw error;
 $("jfModuleCount").textContent=(data||[]).length+" Ausbildungsthemen";
 $("jfModuleTableHost").innerHTML=(data||[]).length?'<table class="jf-data-table"><thead><tr><th>Ausbildungsthema</th><th>Geplantes Datum</th><th>Inhalte / Lernziele</th><th>Teilnahme</th><th>Aktionen</th></tr></thead><tbody>'+(data||[]).map(x=>'<tr><td><strong>'+esc(x.title)+'</strong></td><td>'+esc(date(x.planned_date))+'</td><td>'+esc(x.notes||"–")+'</td><td>'+(staff()?'<button class="secondary-btn jf-small-btn" data-participants="'+esc(x.id)+'">Teilnahme verwalten</button>':'–')+'</td><td>'+actionButtons(x.id)+'</td></tr>').join("")+'</tbody></table>':'<div class="empty-note">Noch keine Ausbildungsthemen vorhanden.</div>'; await wireRowActions("training");
 $("jfModuleTableHost").querySelectorAll("[data-participants]").forEach(b=>b.addEventListener("click",()=>openParticipants(b.dataset.participants)));
}
async function openParticipants(exerciseId){
 const [{data:membersData,error:memberError},{data:current,error:participantError}]=await Promise.all([
 db.from("members").select("id,first_name,last_name").is("leave_date",null).order("last_name"),
 db.from("exercise_participants").select("member_id,attendance_status,notes").eq("exercise_id",exerciseId)
 ]);if(memberError)throw memberError;if(participantError)throw participantError;
 const byMember=new Map((current||[]).map(x=>[x.member_id,x]));
 const rows=(membersData||[]).map(m=>{const p=byMember.get(m.id);return '<label class="jf-participant-row"><input type="checkbox" name="member_id" value="'+esc(m.id)+'" '+(p?"checked":"")+'><span>'+esc(m.last_name+", "+m.first_name)+'</span><select name="status_'+esc(m.id)+'" aria-label="Teilnahmestatus">'+["registered","present","absent","excused"].map(s=>'<option value="'+s+'" '+(p?.attendance_status===s?"selected":"")+'>'+stateLabel(s)+'</option>').join("")+'</select></label>';}).join("");
 const d=modal("Teilnahme verwalten",'<form id="jfParticipantsForm" class="jf-module-form"><p class="jf-module-note jf-module-wide">Mitglieder auswählen und den jeweiligen Teilnahmestatus festlegen. Nicht ausgewählte Zuordnungen werden entfernt.</p><div class="jf-participant-list jf-module-wide">'+(rows||'<p class="empty-note">Keine aktiven Mitglieder gefunden.</p>')+'</div><div class="jf-module-actions jf-module-wide"><button type="button" class="secondary-btn" data-close>Abbrechen</button><button type="submit" class="primary-btn">Teilnahme speichern</button></div><p id="jfModuleMessage" class="jf-module-message jf-module-wide" role="status"></p></form>',true);
 d.querySelector("[data-close]").addEventListener("click",()=>d.close());
 d.querySelector("#jfParticipantsForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]'),selected=[...f.querySelectorAll('input[name="member_id"]:checked')].map(i=>i.value);b.disabled=true;try{
 const payload=selected.map(member_id=>({exercise_id:exerciseId,member_id,attendance_status:f.elements["status_"+member_id].value,organization_id:orgId,created_by:user.id}));
 if(payload.length){const {error}=await db.from("exercise_participants").upsert(payload,{onConflict:"exercise_id,member_id"});if(error)throw error;}
 let del=db.from("exercise_participants").delete().eq("exercise_id",exerciseId);if(selected.length)del=del.not("member_id","in","("+selected.join(",")+")");const {error:deleteError}=await del;if(deleteError)throw deleteError;
 d.close();await loadTraining();
 }catch(err){fail("Teilnahme konnte nicht gespeichert werden",err);}finally{b.disabled=false;}});
}
async function openMaintenanceForm(){
 const {data:items,error}=await db.from("jf_inventory_items").select("id,name,inventory_number,brand").order("name");if(error)throw error;
 const options=(items||[]).map(x=>'<option value="'+esc(x.id)+'">'+esc((x.inventory_number||"ohne ID")+" · "+x.name+(x.brand?" · "+x.brand:""))+'</option>').join("");
 const d=modal("Prüfung / Wartung erstellen",'<form id="jfMaintenanceForm" class="jf-module-form"><label class="jf-module-wide">Inventar / Material<select name="inventory_item_id"><option value="">Allgemeine Prüfung (ohne Inventarzuordnung)</option>'+options+'</select></label><label>Prüfung / Wartung *<input name="title" required maxlength="180" placeholder="z. B. Sichtprüfung"></label><label>Prüfdatum<input name="inspection_date" type="date"></label><label>Nächster Prüftermin<input name="due_date" type="date"></label><label>Status<select name="status"><option value="planned">Geplant</option><option value="completed">Durchgeführt</option><option value="defect">Mangel festgestellt</option></select></label><label>Durchgeführt von<input name="performed_by" maxlength="160"></label><label class="jf-module-wide">Prüfvermerk / Mängel<textarea name="notes" rows="3" maxlength="3000"></textarea></label><div class="jf-module-actions jf-module-wide"><button type="button" class="secondary-btn" data-close>Abbrechen</button><button type="submit" class="primary-btn">Prüfung speichern</button></div><p id="jfModuleMessage" class="jf-module-message jf-module-wide" role="status"></p></form>',true);
 d.querySelector("[data-close]").addEventListener("click",()=>d.close());
 d.querySelector("#jfMaintenanceForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]'),x=Object.fromEntries(new FormData(f));b.disabled=true;try{const {error}=await db.from("jf_maintenance_records").insert({...x,inventory_item_id:x.inventory_item_id||null,inspection_date:x.inspection_date||null,due_date:x.due_date||null,performed_by:x.performed_by.trim()||null,notes:x.notes.trim()||null,created_by:user.id,organization_id:orgId});if(error)throw error;d.close();await loadMaintenance();}catch(err){fail("Speichern fehlgeschlagen",err);}finally{b.disabled=false;}});
}
async function loadMaintenance(){
 const {data,error}=await db.from("jf_maintenance_records").select("id,title,inspection_date,due_date,status,notes,performed_by,inventory_item_id,jf_inventory_items(name,inventory_number,brand)").order("due_date",{ascending:true}).limit(500);if(error)throw error;
 $("jfModuleCount").textContent=(data||[]).length+" Prüfungen";
 $("jfModuleTableHost").innerHTML=(data||[]).length?'<table class="jf-data-table"><thead><tr><th>Material-ID</th><th>Gegenstand</th><th>Prüfung / Wartung</th><th>Prüfdatum</th><th>Nächster Termin</th><th>Status</th><th>Prüfvermerk</th><th>Aktionen</th></tr></thead><tbody>'+(data||[]).map(x=>'<tr><td>'+esc(x.jf_inventory_items?.inventory_number||"–")+'</td><td>'+esc(x.jf_inventory_items?.name||"Allgemein")+'</td><td><strong>'+esc(x.title)+'</strong></td><td>'+esc(date(x.inspection_date))+'</td><td>'+esc(date(x.due_date))+'</td><td><span class="jf-status jf-status-'+esc(x.status)+'">'+esc(stateLabel(x.status))+'</span></td><td>'+esc(x.notes||"–")+'</td><td>'+actionButtons(x.id)+'</td></tr>').join("")+'</tbody></table>':'<div class="empty-note">Noch keine Prüfungen oder Wartungen dokumentiert.</div>'; await wireRowActions("maintenanceChecks");
}
async function openAchievementForm(){
 const {data,error}=await db.from("members").select("id,first_name,last_name").is("leave_date",null).order("last_name");if(error)throw error;
 const d=modal("Abzeichen / Leistungsnachweis vergeben",'<form id="jfAchievementForm" class="jf-module-form"><label class="jf-module-wide">Abzeichen / Leistungsnachweis *<input name="title" required maxlength="180" placeholder="z. B. Jugendflamme Stufe 1"></label><label>Erworben am<input name="awarded_on" type="date"></label><label class="jf-module-wide">Mitglieder auswählen *<input type="search" id="jfMemberSearch" placeholder="Mitglieder filtern …"><div class="jf-award-members" id="jfAwardMembers">'+(data||[]).map(m=>'<label><input type="checkbox" name="member_id" value="'+esc(m.id)+'"><span>'+esc(m.last_name+", "+m.first_name)+'</span></label>').join("")+'</div></label><label class="jf-module-wide">Anmerkungen<textarea name="notes" rows="2" maxlength="2000"></textarea></label><div class="jf-module-actions jf-module-wide"><button type="button" class="secondary-btn" data-close>Abbrechen</button><button type="submit" class="primary-btn">Abzeichen vergeben</button></div><p id="jfModuleMessage" class="jf-module-message jf-module-wide" role="status"></p></form>',true);
 d.querySelector("[data-close]").addEventListener("click",()=>d.close());
 d.querySelector("#jfMemberSearch").addEventListener("input",e=>{const q=e.target.value.toLocaleLowerCase("de");d.querySelectorAll(".jf-award-members label").forEach(l=>l.hidden=!l.textContent.toLocaleLowerCase("de").includes(q));});
 d.querySelector("#jfAchievementForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]'),selected=[...f.querySelectorAll('input[name="member_id"]:checked')].map(x=>x.value),title=f.elements.title.value.trim();if(!selected.length){message("Bitte mindestens ein Mitglied auswählen.");return;}b.disabled=true;try{const payload=selected.map(member_id=>({member_id,title,awarded_on:f.elements.awarded_on.value||null,notes:f.elements.notes.value.trim()||null,created_by:user.id,organization_id:orgId}));const {error}=await db.from("member_awards").insert(payload);if(error)throw error;d.close();await loadAchievements();}catch(err){fail("Vergabe fehlgeschlagen",err);}finally{b.disabled=false;}});
}
async function loadAchievements(){
 const {data,error}=await db.from("member_awards").select("id,member_id,title,awarded_on,notes,members(first_name,last_name)").order("awarded_on",{ascending:false}).limit(500);if(error)throw error;
 $("jfModuleCount").textContent=(data||[]).length+" Nachweise";
 $("jfModuleTableHost").innerHTML=(data||[]).length?'<table class="jf-data-table"><thead><tr><th>Mitglied</th><th>Abzeichen / Leistungsnachweis</th><th>Erworben am</th><th>Anmerkungen</th><th>Aktionen</th></tr></thead><tbody>'+(data||[]).map(x=>'<tr><td>'+esc((x.members?.last_name||"")+" "+(x.members?.first_name||""))+'</td><td><strong>'+esc(x.title)+'</strong></td><td>'+esc(date(x.awarded_on))+'</td><td>'+esc(x.notes||"–")+'</td></tr>').join("")+'</tbody></table>':'<div class="empty-note">Noch keine Abzeichen oder Leistungsnachweise hinterlegt.</div>'; await wireRowActions("achievements");
}
async function init(key,options){
 db=options.supabase;user=options.user;role=options.role||"member";orgId=options.organizationId||window.JF_ORGANIZATION_ID;if(!db||!user)return;
 const loaders={inventory:loadInventory,training:loadTraining,maintenanceChecks:loadMaintenance,achievements:loadAchievements};
 try{await loaders[key]();}catch(error){const host=$("jfModuleTableHost");if(host)host.innerHTML='<div class="notice">Das Modul konnte nicht geladen werden: '+esc(error.message||"Unbekannter Fehler")+'</div>';console.error(error);}
 const create=$("[data-create]");if(create&&staff())create.addEventListener("click",async()=>{try{if(key==="inventory")openInventoryForm();else if(key==="training")openTrainingForm();else if(key==="maintenanceChecks")await openMaintenanceForm();else if(key==="achievements")await openAchievementForm();}catch(error){console.error(error);const host=$("jfModuleTableHost");if(host)host.insertAdjacentHTML("afterbegin",'<div class="notice">Dialog konnte nicht geöffnet werden: '+esc(error.message)+'</div>');}});
}
window.JF_NEW_MODULES={view,init};
})();