const TYPES = {
  service: { label: "Dienste", color: "blue" },
  event: { label: "Veranstaltungen", color: "teal" },
  competition: { label: "Wettbewerbe", color: "orange" },
  birthday: { label: "Geburtstage", color: "pink" },
  task: { label: "Aufgaben / Fristen", color: "purple" },
  training: { label: "Lehrgänge / Fortbildungen", color: "green" },
  deadline: { label: "Fristen", color: "gray" }
};
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const localDate = value => {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    const [y,m,d] = String(value).split("-").map(Number);
    return new Date(y,m-1,d,12);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};
const dayKey = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
const formatDate = date => date.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit",year:"numeric"});
const formatTime = date => date.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"});
const isSameDay = (a,b) => dayKey(a)===dayKey(b);

export function collect({ events=[], competitions=[], tasks=[], training=[], members=[], year, canViewBirthdays=false }={}) {
  const result = [];
  for (const e of events) {
    if (!e.starts_at || e.cancelled_at) continue;
    const start = localDate(e.starts_at); if (!start) continue;
    result.push({ id:"event:"+e.id, sourceId:e.id, source:"event", type:e.calendar_category==="event"?"event":"service", title:e.title||"Dienst", startsAt:start, endsAt:localDate(e.ends_at), location:e.location||"", description:e.description||"", allDay:false, editable:true });
  }
  for (const e of competitions) {
    if (!e.starts_at || e.status==="cancelled") continue;
    const start=localDate(e.starts_at); if(!start)continue;
    const category=String(e.category||"").toLowerCase();
    const isCompetition=category.includes("wettbewerb")||category.includes("competition");
    result.push({id:"manager-event:"+e.id,sourceId:e.id,source:"manager-event",type:isCompetition?"competition":"event",title:e.title||"Veranstaltung",startsAt:start,endsAt:localDate(e.ends_at),location:e.location||"",description:e.description||"",allDay:false,editable:false});
    if(e.registration_deadline){
      const deadline=localDate(e.registration_deadline);
      if(deadline)result.push({id:"registration-deadline:"+e.id,sourceId:e.id,source:"manager-event",type:"deadline",title:"Anmeldeschluss: "+(e.title||"Veranstaltung"),startsAt:deadline,endsAt:null,location:"",description:"Anmeldeschluss für "+(e.title||"Veranstaltung"),allDay:true,editable:false});
    }
  }
  for (const t of tasks) {
    if (!t.due_date || ["done","cancelled"].includes(t.status)) continue;
    const start=localDate(t.due_date); if(!start)continue;
    result.push({id:"task:"+t.id,sourceId:t.id,source:"task",type:"task",title:"Frist: "+(t.title||"Aufgabe"),startsAt:start,endsAt:null,location:"",description:t.description||"",allDay:true,editable:false});
  }
  for (const p of training) {
    if (!p.next_review_on || p.status==="completed") continue;
    const start=localDate(p.next_review_on); if(!start)continue;
    result.push({id:"training:"+p.id,sourceId:p.id,source:"training",type:"training",title:"Fortbildung: "+(p.title||"Ausbildungsplan"),startsAt:start,endsAt:null,location:"",description:p.learning_goals||p.repetition_plan||"",allDay:true,editable:false});
  }
  if (canViewBirthdays) for (const m of members) {
    if (!m.birth_date || m.leave_date) continue;
    const birth=localDate(m.birth_date); if(!birth)continue;
    const date=new Date(year,birth.getMonth(),birth.getDate(),12);
    const age=year-birth.getFullYear();
    result.push({id:"birthday:"+m.id+":"+year,sourceId:m.id,source:"birthday",type:"birthday",title:"Geburtstag: "+[m.first_name,m.last_name].filter(Boolean).join(" "),startsAt:date,endsAt:null,location:"",description:"Wird "+age+" Jahre alt.",allDay:true,editable:false,age});
  }
  return result.sort((a,b)=>a.startsAt-b.startsAt || a.title.localeCompare(b.title,"de"));
}

export function render({ events=[], date=new Date(), view="month", filters=[] }={}) {
  const active = events.filter(e=>!filters.length||filters.includes(e.type));
  const year=date.getFullYear(),month=date.getMonth();
  const first=new Date(year,month,1,12), mondayOffset=(first.getDay()+6)%7;
  const start=new Date(year,month,1-mondayOffset,12);
  const dayList=view==="day"?[new Date(date.getFullYear(),date.getMonth(),date.getDate(),12)]
    :view==="week"?Array.from({length:7},(_,i)=>new Date(date.getFullYear(),date.getMonth(),date.getDate()-((date.getDay()+6)%7)+i,12))
    :Array.from({length:42},(_,i)=>new Date(start.getFullYear(),start.getMonth(),start.getDate()+i,12));
  const typeOptions=Object.entries(TYPES).map(([key,v])=>'<label class="jf-cal-filter"><input type="checkbox" data-calendar-filter="'+key+'" '+(!filters.length||filters.includes(key)?"checked":"")+'> <span class="jf-cal-dot jf-cal-'+v.color+'"></span>'+v.label+'</label>').join("");
  const eventHtml=e=>'<button type="button" class="jf-calendar-event jf-cal-'+TYPES[e.type].color+'" data-calendar-event="'+esc(e.id)+'" title="'+esc(e.title)+'"><strong>'+esc(e.title)+'</strong><small>'+(e.allDay?"Ganztägig":formatTime(e.startsAt))+(e.location?" · "+esc(e.location):"")+'</small></button>';
  const daysHtml=dayList.map(day=>{
    const list=active.filter(e=>isSameDay(e.startsAt,day));
    return '<section class="jf-calendar-day '+(view==="month"&&day.getMonth()!==month?"outside-month":"")+(isSameDay(day,new Date())?" today":"")+'"><button class="jf-calendar-day-head" type="button" data-calendar-date="'+dayKey(day)+'">'+day.getDate()+'<small>'+day.toLocaleDateString("de-DE",{weekday:"short"})+'</small></button><div class="jf-calendar-day-events">'+list.map(eventHtml).join("")+'</div></section>';
  }).join("");
  const title=view==="month"?new Intl.DateTimeFormat("de-DE",{month:"long",year:"numeric"}).format(date):view==="week"?"Woche "+formatDate(dayList[0])+" – "+formatDate(dayList[6]):formatDate(dayList[0]);
  const count=active.filter(e=>dayList.some(d=>isSameDay(d,e.startsAt))).length;
  return '<section class="panel jf-central-calendar"><div class="jf-cal-toolbar"><div class="jf-cal-nav"><button class="secondary-btn" id="calendarPrev" aria-label="Zurück">‹</button><strong>'+title+'</strong><button class="secondary-btn" id="calendarNext" aria-label="Weiter">›</button><button class="subtle-link" id="calendarToday">Heute</button></div><div class="jf-cal-views"><button type="button" data-calendar-view="month" class="'+(view==="month"?"active":"")+'">Monat</button><button type="button" data-calendar-view="week" class="'+(view==="week"?"active":"")+'">Woche</button><button type="button" data-calendar-view="day" class="'+(view==="day"?"active":"")+'">Tag</button></div></div><div class="jf-cal-filterbar"><strong>Terminarten</strong>'+typeOptions+'</div><div class="jf-cal-weekdays">'+["Mo","Di","Mi","Do","Fr","Sa","So"].map(x=>'<span>'+x+'</span>').join("")+'</div><div class="jf-cal-grid jf-cal-grid-'+view+'">'+daysHtml+'</div><p class="stat-note">'+count+' Termine im angezeigten Zeitraum · Termine öffnen für Details</p></section>';
}
export function typeInfo(type){return TYPES[type]||TYPES.event;}
export function formatEventDate(date){return date?date.toLocaleString("de-DE",{dateStyle:"full",timeStyle:"short"}):"Ganztägig";}
