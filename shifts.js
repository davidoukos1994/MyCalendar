/* One entry per calendar day, transcribed from the four supplied screenshots.
   Nights belong to their starting date and finish the following morning. */
const SHIFT_TYPES={
 morning:{label:'Πρωί',hours:'06:00–14:00'},
 afternoon:{label:'Απόγευμα',hours:'14:00–22:00'},
 night:{label:'Βράδυ',hours:'22:00–06:00 (+1 ημέρα)'},
 off:{label:'Ρεπό',hours:'Ολόκληρη ημέρα'},
 leave:{label:'Άδεια',hours:'Ολόκληρη ημέρα'}
};
const SHIFT_KEY='agenda-shifts-v2';
const seeds={};
function seed(month,type,first,last=first){for(let d=first;d<=last;d++)seeds['2026-'+month+'-'+String(d).padStart(2,'0')]=type;}
seed('09','afternoon',1,3);seed('09','off',4);seed('09','morning',5,11);seed('09','off',12,15);seed('09','morning',16,22);seed('09','off',23,24);seed('09','morning',25);seed('09','afternoon',26,30);
seed('10','afternoon',1);seed('10','off',2);seed('10','morning',3,9);seed('10','off',10,13);seed('10','night',14,20);seed('10','off',21,22);seed('10','afternoon',23,29);seed('10','off',30);seed('10','morning',31);
seed('11','morning',1,6);seed('11','off',7,10);seed('11','night',11,17);seed('11','off',18,19);seed('11','afternoon',20,26);seed('11','off',27);seed('11','morning',28,30);
seed('12','morning',1,4);seed('12','off',5,8);seed('12','night',9,15);seed('12','off',16,17);seed('12','afternoon',18,24);seed('12','off',25);seed('12','morning',26,31);
let workData;
try{workData=JSON.parse(localStorage.getItem(SHIFT_KEY)||'null')}catch{}
if(!workData||!workData.shifts)workData={shifts:{...seeds},leave:''};
function persistWork(next=workData){try{localStorage.setItem(SHIFT_KEY,JSON.stringify(next));workData=next;return true}catch{toast('Δεν αποθηκεύτηκε. Ο χώρος της συσκευής είναι γεμάτος.');return false}}
function withRoster(data){
 if(data.throughAug27)return data;
 // Each group records the last day of a run in the photographed month.
 const runs=[
 'M1 R5 N12 R14 A21 R22 M29 R31',
 'R2 N9 R11 A18 R19 M26 R28',
 'R2 N9 R11 A18 R19 M26 R30 N31',
 'N6 R8 A15 R16 M23 R27 N30',
 'N4 R6 A13 R14 M21 R25 N31',
 'N1 R3 A10 R11 M18 R22 N29 R30',
 'R1 A8 R9 M16 R20 N27 R29 A31',
 'A5 R6 M13 R17 N24 R26 A31'
 ];
 const shifts={...data.shifts};
 runs.forEach((row,m)=>{
  let d=1;
  for(const run of row.split(' ')){
   const type={M:'morning',R:'off',A:'afternoon',N:'night'}[run[0]];
   for(;d<=Number(run.slice(1));d++) shifts[key(new Date(2027,m,d))]??=type;
  }
 });
 return {...data,shifts,throughAug27:true};
}
workData=withRoster(workData);
persistWork();
const shiftPanel=document.createElement('section');shiftPanel.id='shiftPanel';
$('#weekStrip').after(shiftPanel);
const leavePanel=document.createElement('section');leavePanel.className='leave-panel';
leavePanel.innerHTML='<label for="leaveBalance">Υπόλοιπο άδειας (ημέρες)</label><input id="leaveBalance" type="number" min="0" step="0.5" placeholder="Συμπλήρωσε"><button class="small-btn" id="saveLeave">Αποθήκευση</button><small>Χειροκίνητο υπόλοιπο · Δεν αφαιρείται αυτόματα.</small>';
$('#calendarSection').after(leavePanel);
$('#leaveBalance').value=workData.leave;
$('#saveLeave').onclick=()=>{const input=$('#leaveBalance');if(!input.checkValidity()){input.reportValidity();return;}if(persistWork({...workData,leave:input.value}))toast('Το υπόλοιπο άδειας αποθηκεύτηκε');};
const shiftDialog=document.createElement('dialog');shiftDialog.className='sheet-dialog';shiftDialog.id='shiftDialog';
shiftDialog.innerHTML='<form id="shiftForm"><div class="sheet-handle"></div><div class="dialog-head"><h2>Βάρδια ημέρας</h2><button type="button" class="close-btn" id="closeShift" aria-label="Κλείσιμο">×</button></div><label>Ημερομηνία<input id="shiftDate" type="date" required></label><label>Βάρδια<select id="shiftType"><option value="">Χωρίς καταχώριση</option>'+Object.entries(SHIFT_TYPES).map(([value,t])=>'<option value="'+value+'">'+t.label+' · '+t.hours+'</option>').join('')+'</select></label><p>Το βράδυ ξεκινά την επιλεγμένη ημερομηνία και τελειώνει στις 06:00 της επόμενης.</p><button class="primary-btn" type="submit">Αποθήκευση βάρδιας</button></form>';
document.body.append(shiftDialog);
function editShift(){const date=key(state.selected);$('#shiftDate').value=date;$('#shiftType').value=workData.shifts[date]||'';shiftDialog.showModal();}
$('#closeShift').onclick=()=>shiftDialog.close();
$('#shiftDate').onchange=()=>{$('#shiftType').value=workData.shifts[$('#shiftDate').value]||'';};
$('#shiftForm').onsubmit=e=>{e.preventDefault();const date=$('#shiftDate').value;const next={...workData,shifts:{...workData.shifts}};if($('#shiftType').value)next.shifts[date]=$('#shiftType').value;else delete next.shifts[date];if(!persistWork(next))return;state.selected=parseDate(date);shiftDialog.close();render();toast('Η βάρδια αποθηκεύτηκε');};
function renderWork(){
 const type=workData.shifts[key(state.selected)],shift=SHIFT_TYPES[type];
 shiftPanel.innerHTML='<button class="shift-card '+(type||'unset')+'" id="editShift"><span><small>'+state.selected.toLocaleDateString('el-GR',{day:'numeric',month:'long'})+'</small><strong>'+(shift?shift.label:'Πρόσθεσε βάρδια')+'</strong><span>'+(shift?shift.hours:'Επιλογή βάρδιας ή ρεπό')+'</span></span><span class="edit-label">Αλλαγή ✎</span></button>';
 $('#editShift').onclick=editShift;
 $$('.calendar-day').forEach(b=>{const t=workData.shifts[b.dataset.date];if(SHIFT_TYPES[t]){b.classList.add('shift-'+t);const s=document.createElement('small');s.textContent=t==='morning'?'06–14':t==='afternoon'?'14–22':t==='night'?'22–06':SHIFT_TYPES[t].label;b.append(s);b.setAttribute('aria-label',b.dataset.date+' '+SHIFT_TYPES[t].label+' '+SHIFT_TYPES[t].hours);}});
}
const baseRender=render;render=function(){baseRender();};
const baseCalendar=renderCalendar;renderCalendar=function(){baseCalendar();renderWork();};
const baseView=setView;setView=function(view){baseView(view);shiftPanel.hidden=view!=='today';render();};
$$('.nav-item').forEach(b=>b.onclick=()=>{if(b.dataset.view==='today')state.selected=startOfDay(new Date());setView(b.dataset.view);});
// Selecting a calendar date opens that date, not the current date.
const baseWorkCalendar=renderCalendar;renderCalendar=function(){baseWorkCalendar();$$('.calendar-day').forEach(b=>b.onclick=()=>{state.selected=parseDate(b.dataset.date);setView('today');});};
renderWeek=function(){const monday=new Date(state.selected);monday.setDate(monday.getDate()-((monday.getDay()+6)%7));$('#weekStrip').replaceChildren();for(let i=0;i<7;i++){const d=new Date(monday);d.setDate(d.getDate()+i);const b=document.createElement('button');b.dataset.date=key(d);b.className='day-pill '+(isSame(d,state.selected)?'active':'');b.innerHTML='<span>'+greekDays[d.getDay()]+'</span><strong>'+d.getDate()+'</strong>';b.onclick=()=>{state.selected=d;render();};$('#weekStrip').append(b);}};
$('#prevMonth').onclick=()=>{state.month=new Date(state.month.getFullYear(),state.month.getMonth()-1,1);renderCalendar();};
$('#nextMonth').onclick=()=>{state.month=new Date(state.month.getFullYear(),state.month.getMonth()+1,1);renderCalendar();};
$('#exportData').onclick=()=>{const blob=new Blob([JSON.stringify({app:'Η Ατζέντα μου',version:4,notes:state.notes,workData},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='agenda-backup-'+key(new Date())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('#importData').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!Array.isArray(data.notes)||data.notes.some(n=>!n||typeof n.title!=='string'||typeof n.id!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(n.date)))throw Error();if(data.workData&&(!data.workData.shifts||Object.entries(data.workData.shifts).some(([d,t])=>!/^\d{4}-\d{2}-\d{2}$/.test(d)||!SHIFT_TYPES[t])))throw Error();if(data.workData && data.workData.plans!==undefined && !validPlans(data.workData.plans))throw Error();if(confirm('Να γίνει επαναφορά από το αντίγραφο; Οι σημειώσεις θα αντικατασταθούν. Αν περιλαμβάνει βάρδιες, δόσεις και άδεια θα αντικατασταθούν και αυτές.')){localStorage.setItem(STORAGE_KEY,JSON.stringify(data.notes));state.notes=data.notes;if(data.workData)persistWork(withRoster({plans:workData.plans||[],...data.workData}));$('#leaveBalance').value=workData.leave||'';scheduleReminders();render();toast('Το αντίγραφο φορτώθηκε');}}catch{toast('Μη έγκυρο αρχείο ή αδυναμία αποθήκευσης');}e.target.value='';};
render();
