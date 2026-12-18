const plans=()=>workData.plans||[];
const euro=c=>(c/100).toLocaleString('el-GR',{style:'currency',currency:'EUR'});
const fmt=d=>d.split('-').reverse().join('/');
const paid=p=>p.prior+p.history.length;
function nextDate(d,anchor){
 const dt=parseDate(d),y=dt.getFullYear(),m=dt.getMonth()+1;
 return key(new Date(y,m,Math.min(anchor,new Date(y,m+1,0).getDate())));
}
function validPlans(list){
 const date=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&key(parseDate(d))===d;
 const int=Number.isSafeInteger;
 return Array.isArray(list)&&list.every(p=>p&&typeof p.name==='string'&&date(p.due)&&int(p.anchor)&&p.anchor>0&&p.anchor<=31&&int(p.total)&&p.total>0&&p.total<=1200&&int(p.prior)&&p.prior>=0&&int(p.cents)&&p.cents>0&&Array.isArray(p.history)&&paid(p)<=p.total&&p.history.every(h=>date(h.due)&&date(h.when)&&int(h.cents)&&int(h.anchor)));
}
function commit(list){
 if(!validPlans(list)||!persistWork({...workData,plans:list})){alert('Δεν αποθηκεύτηκαν οι δόσεις. Έλεγξε τα στοιχεία και τον διαθέσιμο χώρο.');return false}
 render();return true
}
function replacePlan(p,next){return commit(plans().map(x=>x===p?next:x))}
function pay(p){
 if(!plans().includes(p)||paid(p)>=p.total)return;
 const due=nextDate(p.due,p.anchor);
 if(!confirm(p.name+' · '+euro(p.cents)+'\nΠληρώθηκε η '+(paid(p)+1)+'η δόση της '+fmt(p.due)+';'))return;
 const h={due:p.due,when:key(new Date()),cents:p.cents,anchor:p.anchor};
 const next={...p,due,history:[...p.history,h]};
 if(!replacePlan(p,next))return;
 if(paid(next)===next.total){toast('Εξοφλήθηκε');return}
 state.selected=parseDate(due);
 setView('calendar');
 window.scrollTo(0,0);
 toast('Επόμενη δόση: '+fmt(due));
}
function undo(p){
 const h=p.history.at(-1);
 if(h&&confirm('Αναίρεση τελευταίας πληρωμής για «'+p.name+'»; Θα επανέλθει η δόση της '+fmt(h.due)+'.'))
 replacePlan(p,{...p,due:h.due,anchor:h.anchor,history:p.history.slice(0,-1)});
}
let editing=null;
function editPlan(p){
 editing=p;$('#pName').value=p?.name||'';$('#pAmount').value=p?(p.cents/100).toFixed(2).replace('.',','):'';
 $('#pTotal').value=p?.total||'';$('#pPaid').value=p?paid(p):0;$('#pPaid').readOnly=!!p?.history.length;
 $('#pDate').value=p?.due||key(state.selected);$('#pDelete').hidden=!p;
 hint();$('#planDialog').showModal()
}
function hint(){
 const left=Number($('#pTotal').value)-Number($('#pPaid').value);
 $('#pHint').textContent=(left>=0&&$('#pTotal').value?'Απομένουν: '+left+' δόσεις. ':'')+(editing?.history.length?'Για διόρθωση πληρωμής πάτησε «Αναίρεση» στην καρτέλα Δόσεις.':'Βάλε τις δόσεις που πλήρωσες πριν από την καταχώριση.');
}
$('#pTotal').oninput=$('#pPaid').oninput=hint;
$('#newPlan').onclick=()=>editPlan(null);
$('#pDelete').onclick=()=>{if(confirm('Διαγραφή της καταχώρισης και όλου του ιστορικού της;')&&commit(plans().filter(x=>x!==editing)))$('#planDialog').close()};
$('#planForm').onsubmit=e=>{
 e.preventDefault();
 const name=$('#pName').value.trim(),raw=$('#pAmount').value.trim().replace(',','.'),due=$('#pDate').value;
 const total=Number($('#pTotal').value),n=Number($('#pPaid').value),history=editing?.history||[];
 if(!name||!/^\d{1,9}(\.\d{1,2})?$/.test(raw)||Number(raw)<=0)return alert('Γράψε περιγραφή και θετικό ποσό, π.χ. 45,90.');
 if(n>total||(!editing&&n===total))return alert('Έλεγξε τις πληρωμένες δόσεις. Για νέα καταχώριση χρειάζεται τουλάχιστον μία απλήρωτη.');
 if(history.length&&due<=history.at(-1).due&&n<total)return alert('Η επόμενη δόση πρέπει να είναι μετά την τελευταία πληρωμένη.');
 const p={name,cents:Math.round(Number(raw)*100),due,total,prior:n-history.length,history,anchor:editing?.due===due?editing.anchor:parseDate(due).getDate()};
 if(editing?replacePlan(editing,p):commit([...plans(),p]))$('#planDialog').close();
};
const daily=document.createElement('section');shiftPanel.after(daily);
const dueList=document.createElement('section');
$('.calendar-toolbar').after(dueList);
$('#calendarGrid').insertAdjacentHTML('afterend','<p id="legend" hidden>€ Απλήρωτη δόση · ✓ Πληρωμένη δόση</p>');
function card(p,h=null,num=0){
 const box=document.createElement('article'),n=paid(p),left=p.total-n;
 box.className='bill';
 const status=h?'✓ Πληρωμένη · '+fmt(h.when):!left?'✓ Εξοφλήθηκε':(p.due<key(new Date())?'Εκπρόθεσμη':'Απλήρωτη')+' · '+fmt(p.due);
 box.innerHTML='<div><strong>'+escapeHtml(p.name)+'</strong><b>'+euro(h?h.cents:p.cents)+'</b></div><p class="'+(h||!left?'good':'pending')+'">'+status+'</p>';
 function btn(label,fn,primary=false){const b=document.createElement('button');b.textContent=label;b.className=primary?'small-btn':'text-btn';b.onclick=fn;box.append(b)}
 if(h){box.insertAdjacentHTML('beforeend','<p>'+num+'η από '+p.total+' · Λήξη '+fmt(h.due)+'</p>');if(h===p.history.at(-1))btn('Αναίρεση πληρωμής',()=>undo(p));return box}
 box.insertAdjacentHTML('beforeend','<progress value="'+n+'" max="'+p.total+'"></progress><p>Πληρωμένες: '+n+' από '+p.total+' · Απομένουν: <b>'+left+'</b></p>');
 if(left)btn('Πλήρωσα την '+(n+1)+'η',()=>pay(p),true);
 btn('Επεξεργασία',()=>editPlan(p));
 if(p.history.length){
 const d=document.createElement('details');d.innerHTML='<summary>Ιστορικό πληρωμών</summary>'+p.history.map((v,i)=>'<p>'+(p.prior+i+1)+'η · '+fmt(v.due)+' · '+euro(v.cents)+'<br>Πληρώθηκε στις '+fmt(v.when)+'</p>').reverse().join('');box.append(d);btn('Αναίρεση τελευταίας πληρωμής',()=>undo(p))
 }
 return box
}
function drawBills(){
 $$(".money").forEach(el=>el.remove());
 const show=state.view==='payments',list=$('#planList'),dates=new Map();
 $('#payments').hidden=!show;daily.hidden=state.view!=='today';leavePanel.hidden=show;if(show)$('#addNote').hidden=true;
 daily.replaceChildren();list.replaceChildren();dueList.replaceChildren();
 if(!plans().length)list.innerHTML='<div class="empty-state"><strong>Δεν έχεις καταχωρίσει δόσεις.</strong>Πάτησε «Νέα δόση» για να ξεκινήσεις.</div>';
 for(const p of [...plans()].sort((a,b)=>Number(paid(a)===a.total)-Number(paid(b)===b.total)||a.due.localeCompare(b.due))){
 if(show)list.append(card(p));
 if(state.view==='calendar' && paid(p)<p.total && p.due===key(state.selected) && p.due.slice(0,7)===key(state.month).slice(0,7)){
  const b=document.createElement('button');
  b.className='due-preview';
  b.textContent=p.name+' · '+euro(p.cents)+' · '+fmt(p.due)+'\nΑπλήρωτη · '+(paid(p)+1)+'η από '+p.total+'   ›';
  b.onclick=()=>setView('today');
  dueList.append(b);
 }
 if(paid(p)<p.total){dates.set(p.due,'€');if(p.due===key(state.selected))daily.append(card(p))}
 p.history.forEach((h,i)=>{if(!dates.has(h.due))dates.set(h.due,'✓');if(h.due===key(state.selected))daily.append(card(p,h,p.prior+i+1))});
 }
 $('#legend').hidden=!dates.size;
 for(const b of $$('.calendar-day,.day-pill')){
 const marker=dates.get(b.dataset.date);
 if(marker){const tag=document.createElement('span');tag.className='money '+(marker==='✓'?'settled':'');tag.textContent=marker;b.append(tag)}
 }
}
const calendarBeforeBills=renderCalendar;
renderCalendar=function(){calendarBeforeBills();drawBills()};
drawBills();
