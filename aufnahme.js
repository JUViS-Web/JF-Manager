import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";
const SUPABASE_URL="https://qtoggqoxggzcxvkocoap.supabase.co";
const SUPABASE_PUBLISHABLE_KEY="sb_publishable_fPiwo7_vH1pv1j6UJYuVdQ_Hqi-1IkG";
const supabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const params=new URLSearchParams(location.search);
const organizationId=params.get("org");
const form=document.getElementById("applicationForm"),message=document.getElementById("formMessage"),button=document.getElementById("submitButton");
if(!organizationId){form.hidden=true;message.textContent="Dieser Anmeldelink ist unvollständig. Bitte fordere einen aktuellen Link bei der Jugendfeuerwehr an.";}
form.addEventListener("submit",async event=>{
 event.preventDefault();const values=new FormData(form);
 if(values.get("website"))return;
 const payload={p_organization_id:organizationId,p_first_name:String(values.get("first_name")||"").trim(),p_last_name:String(values.get("last_name")||"").trim(),p_birth_date:values.get("birth_date")||null,p_email:String(values.get("email")||"").trim()||null,p_phone:String(values.get("phone")||"").trim()||null,p_street:String(values.get("street")||"").trim()||null,p_postal_code:String(values.get("postal_code")||"").trim()||null,p_city:String(values.get("city")||"").trim()||null,p_guardian_name:String(values.get("guardian_name")||"").trim()||null,p_guardian_email:String(values.get("guardian_email")||"").trim()||null,p_guardian_phone:String(values.get("guardian_phone")||"").trim()||null,p_notes:String(values.get("notes")||"").trim()||null};
 button.disabled=true;message.textContent="Anfrage wird übermittelt …";
 const {data,error}=await supabase.rpc("jf_submit_member_application",payload);
 if(error){message.textContent="Die Anfrage konnte nicht übermittelt werden. Bitte prüfe deine Verbindung oder wende dich direkt an die Jugendfeuerwehr.";button.disabled=false;return;}
 form.reset();form.hidden=true;message.textContent="Vielen Dank! Deine Aufnahmeanfrage wurde erfolgreich übermittelt. Die Jugendfeuerwehr wird sich bei dir melden.";
});
