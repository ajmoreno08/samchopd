<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Clinic Booking — Ready</title>
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  body{font-family:Inter,Arial,Helvetica,sans-serif;margin:12px;background:#071025;color:#e6eef8}
  .wrap{max-width:1100px;margin:0 auto;display:grid;grid-template-columns:1fr 420px;gap:12px}
  .card{background:#0b1b2b;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,.03)}
  .calendar{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}
  .day{padding:10px;border-radius:8px;background:rgba(255,255,255,.02);text-align:center;cursor:pointer}
  .day.selected{outline:2px solid #6c5cff}
  .slots{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:8px;max-height:420px;overflow:auto}
  .slot{display:flex;justify-content:space-between;align-items:center;padding:8px;border-radius:8px;background:linear-gradient(180deg,rgba(255,255,255,.01),transparent)}
  .slot.booked{background:#3b1b1b;color:#fff}
  input,select,button{padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,.04);background:transparent;color:inherit;width:100%}
  .btn{background:#6c5cff;color:white;border:none;cursor:pointer}
  .danger{background:#ef4444}
  table{width:100%;border-collapse:collapse;margin-top:8px}
  th,td{border:1px solid rgba(255,255,255,.03);padding:6px;text-align:left}
  th{background:#122a44}
  .small{font-size:12px;color:#9fb0d1}
  @media(max-width:980px){.wrap{grid-template-columns:1fr}}
</style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h2>Clinic Booking — OPD • OB-FIRST VISIT • IM • PEDIA • OB • GYNE</h2>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <button id="prev" class="btn">◀</button>
          <button id="next" class="btn">▶</button>
          <button id="today" class="btn">Today</button>
        </div>
        <div id="monthTitle" class="small"></div>
      </div>

      <div style="margin-top:10px" class="small">Click a day to load availability for that date.</div>
      <div style="height:12px"></div>
      <div id="calendar" class="calendar"></div>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong>Book / Manage</strong>
        <span class="small">10 slots per day</span>
      </div>

      <div style="margin-top:8px">
        <label class="small">Department</label>
        <select id="department"></select>
        <label class="small">Date</label>
        <input type="date" id="date">
        <label class="small">Patient Name</label>
        <input id="name" placeholder="Juan Dela Cruz">
        <label class="small">Contact</label>
        <input id="contact" placeholder="09xxxxxxxxx">
      </div>

      <div style="font-weight:700;margin-top:8px">Available Slots</div>
      <div id="slots" class="slots" aria-live="polite"></div>

      <div style="margin-top:10px;display:flex;gap:8px">
        <button id="btnExport" class="btn">Export CSV</button>
        <button id="btnPrint" class="btn">Print Day</button>
        <button id="btnClearLocal" class="btn danger">Clear Local</button>
      </div>

      <hr style="margin:10px 0;border:none;border-top:1px solid rgba(255,255,255,.03)">

      <div style="font-weight:700">Staff — Cancel & Audit</div>
      <div class="small">Login to enable cancellations (stored in session only)</div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <input id="staffPass" type="password" placeholder="Staff password">
        <button id="btnStaffLogin" class="btn">Login</button>
      </div>

      <div style="margin-top:10px">
        <div class="small">Search bookings by name or contact:</div>
        <div style="display:flex;gap:8px;margin-top:6px">
          <input id="q" placeholder="Search...">
          <button id="btnSearch" class="btn">Search</button>
        </div>
        <div id="results" style="margin-top:8px"></div>
      </div>
    </div>
  </div>

<script>
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxeBJdHY-NCs78piHp1Sfw-jNKnhLQ-3hi2vLzGucMzFTCBNe4iEYclmt4805AblJi_/exec"; // injected
const DEPARTMENTS = ['OPD','OB-FIRST VISIT','IM','PEDIA','OB','GYNE'];
const SLOT_COUNT = 10;
const SLOTS = Array.from({length:SLOT_COUNT},(_,i)=>`S${String(i+1).padStart(2,'0')}`);

let viewDate = new Date();
let selectedISO = null;
let staffLogged = false;

/* DOM */
const calendarEl = document.getElementById('calendar');
const monthTitle = document.getElementById('monthTitle');
const deptEl = document.getElementById('department');
const dateEl = document.getElementById('date');
const nameEl = document.getElementById('name');
const contactEl = document.getElementById('contact');
const slotsEl = document.getElementById('slots');
const staffPassEl = document.getElementById('staffPass');
const btnStaffLogin = document.getElementById('btnStaffLogin');
const btnSearch = document.getElementById('btnSearch');
const resultsEl = document.getElementById('results');

function iso(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }

function init(){
  DEPARTMENTS.forEach(d=>{ const o=document.createElement('option'); o.value=d; o.textContent=d; deptEl.appendChild(o); });
  renderCalendar(viewDate);
  dateEl.value = iso(new Date());
  selectedISO = dateEl.value;
  refreshSlots();

  document.getElementById('prev').addEventListener('click', ()=>{ viewDate=new Date(viewDate.getFullYear(),viewDate.getMonth()-1,1); renderCalendar(viewDate); });
  document.getElementById('next').addEventListener('click', ()=>{ viewDate=new Date(viewDate.getFullYear(),viewDate.getMonth()+1,1); renderCalendar(viewDate); });
  document.getElementById('today').addEventListener('click', ()=>{ viewDate=new Date(); renderCalendar(viewDate); dateEl.value=iso(new Date()); selectedISO=dateEl.value; refreshSlots(); });

  deptEl.addEventListener('change', refreshSlots);
  dateEl.addEventListener('change', ()=>{ selectedISO = dateEl.value; refreshSlots(); });
  document.getElementById('btnExport').addEventListener('click', exportCSV);
  document.getElementById('btnPrint').addEventListener('click', ()=>printDay(selectedISO));
  document.getElementById('btnClearLocal').addEventListener('click', ()=>{ if(confirm('Clear local bookings?')){ localStorage.removeItem('clinic_bookings'); refreshSlots(); }});
  btnStaffLogin.addEventListener('click', ()=>{ const p=staffPassEl.value.trim(); if(!p) return alert('Enter password'); sessionStorage.setItem('staffPass', p); staffLogged=true; alert('Staff logged in'); refreshSlots(); });
  btnSearch.addEventListener('click', doSearch);

  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') refreshSlots(); });
}

/* Calendar */
function renderCalendar(d){
  calendarEl.innerHTML='';
  monthTitle.textContent = d.toLocaleString(undefined,{month:'long', year:'numeric'});
  const y=d.getFullYear(), m=d.getMonth();
  const first=new Date(y,m,1), start=first.getDay();
  const days=new Date(y,m+1,0).getDate();
  for(let i=0;i<start;i++){ calendarEl.appendChild(document.createElement('div')); }
  for(let day=1; day<=days; day++){
    const dt=new Date(y,m,day);
    const isoStr=iso(dt);
    const cell=document.createElement('div'); cell.className='day'; cell.textContent=day;
    if(isoStr===selectedISO) cell.classList.add('selected');
    cell.addEventListener('click', ()=>{ selectedISO=isoStr; dateEl.value=isoStr; refreshSlots(); document.querySelectorAll('.day').forEach(x=>x.classList.remove('selected')); cell.classList.add('selected'); });
    calendarEl.appendChild(cell);
  }
}

/* Local storage */
function loadLocal(){ try{ return JSON.parse(localStorage.getItem('clinic_bookings')||'{}'); }catch(e){return{};} }
function saveLocal(db){ localStorage.setItem('clinic_bookings', JSON.stringify(db)); }

/* Fetch booked slots from server */
async function fetchBooked(date, dept){
  if(WEB_APP_URL.includes('https://script.google.com/macros/s/AKfycbxeBJdHY-NCs78piHp1Sfw-jNKnhLQ-3hi2vLzGucMzFTCBNe4iEYclmt4805AblJi_/exec')) return [];
  try{
    const res = await fetch(`${WEB_APP_URL}?date=${encodeURIComponent(date)}&department=${encodeURIComponent(dept)}`, {cache:'no-store'});
    const j = await res.json();
    if(Array.isArray(j)) return j.map(x=>x.slot);
    if(j.booked) return j.booked;
    if(j.data) return j.data.map(x=>x.slot);
    return [];
  }catch(e){ console.error(e); return []; }
}

async function refreshSlots(){
  const date = selectedISO || dateEl.value || iso(new Date());
  const dept = deptEl.value;
  const booked = await fetchBooked(date, dept);
  const local = loadLocal();
  const localList = (local[date] && local[date][dept]) ? Object.keys(local[date][dept]) : [];
  const merged = new Set([...booked, ...localList]);
  renderSlots(Array.from(merged));
}

function renderSlots(booked){
  slotsEl.innerHTML='';
  for(const s of SLOTS){
    const box=document.createElement('div'); box.className='slot';
    const left=document.createElement('div'); left.innerHTML=`<strong>${s}</strong><div class="small">${booked.includes(s)? 'Booked' : 'Available'}</div>`;
    const btn=document.createElement('button'); btn.textContent = booked.includes(s)? 'Booked' : 'Book'; btn.disabled=booked.includes(s); btn.className=booked.includes(s)?'disabled':'btn';
    btn.addEventListener('click', ()=>attemptBook(s));
    box.appendChild(left); box.appendChild(btn);
    if(booked.includes(s) && staffLogged){
      const cancelBtn=document.createElement('button'); cancelBtn.textContent='Cancel'; cancelBtn.className='btn danger'; cancelBtn.style.marginLeft='8px';
      cancelBtn.addEventListener('click', ()=>attemptCancelBySlot(selectedISO, deptEl.value, s));
      box.appendChild(cancelBtn);
    }
    slotsEl.appendChild(box);
  }
}

/* Book slot */
async function attemptBook(slot){
  const date = selectedISO || dateEl.value;
  const dept = deptEl.value; const name = nameEl.value.trim(); const contact = contactEl.value.trim();
  if(!date || !dept || !name) return alert('Enter date, department, and patient name.');

  // optimistic local save
  const db = loadLocal(); if(!db[date]) db[date]={}; if(!db[date][dept]) db[date][dept]={}; if(db[date][dept][slot]) return alert('Already reserved locally');
  db[date][dept][slot] = { name, contact, ts: new Date().toISOString() }; saveLocal(db); refreshSlots();

  if(WEB_APP_URL.includes('https://script.google.com/macros/s/AKfycbxeBJdHY-NCs78piHp1Sfw-jNKnhLQ-3hi2vLzGucMzFTCBNe4iEYclmt4805AblJi_/exec')){ alert('WEB_APP_URL not set'); return; }

  try{
    const payload = { action:'book', date, department:dept, slot, patient:name, contact };
    const res = await fetch(WEB_APP_URL, { method:'POST', body: JSON.stringify(payload) });
    const j = await res.json();
    if(j.status==='success'){ alert('Booked — Queue: '+j.queue); const db2 = loadLocal(); if(db2[date] && db2[date][dept]) delete db2[date][dept][slot]; saveLocal(db2); refreshSlots(); }
    else { alert('Server error: '+j.message); const db2 = loadLocal(); if(db2[date] && db2[date][dept]) delete db2[date][dept][slot]; saveLocal(db2); refreshSlots(); }
  }catch(err){ console.error(err); alert('Network error; booking saved locally.'); }
}

/* Cancel by slot: find server booking id and call cancel */
async function attemptCancelBySlot(date, dept, slot){
  if(!staffLogged) return alert('Staff must login to cancel.');
  if(WEB_APP_URL.includes('https://script.google.com/macros/s/AKfycbxeBJdHY-NCs78piHp1Sfw-jNKnhLQ-3hi2vLzGucMzFTCBNe4iEYclmt4805AblJi_/exec')) return alert('WEB_APP_URL not set');

  try{
    const res = await fetch(`${WEB_APP_URL}?date=${encodeURIComponent(date)}&department=${encodeURIComponent(dept)}`, {cache:'no-store'});
    const j = await res.json();
    const found = j.find(x=>x.slot===slot || (x.slot && x.slot===slot));
    if(!found) return alert('Booking not found on server.');
    const staffPass = sessionStorage.getItem('staffPass') || staffPassEl.value;
    const payload = { action:'cancel', id: found.id, staffPass: staffPass, staff: 'staff_user' };
    const r2 = await fetch(WEB_APP_URL, { method:'POST', body: JSON.stringify(payload) });
    const j2 = await r2.json();
    if(j2.status==='success'){ alert('Cancelled and queues re-numbered.'); refreshSlots(); } else { alert('Cancel error: '+j2.message); }
  }catch(e){ console.error(e); alert('Cancel failed'); }
}

/* Search */
async function doSearch(){
  const q = document.getElementById('q').value.trim();
  if(!q) return alert('Enter query'); if(WEB_APP_URL.includes('https://script.google.com/macros/s/AKfycbxeBJdHY-NCs78piHp1Sfw-jNKnhLQ-3hi2vLzGucMzFTCBNe4iEYclmt4805AblJi_/exec')) return alert('WEB_APP_URL not set');
  try{
    const res = await fetch(`${WEB_APP_URL}?query=${encodeURIComponent(q)}`, {cache:'no-store'});
    const j = await res.json();
    const arr = j.data || [];
    if(arr.length===0){ resultsEl.innerHTML = '<div class="small">No results</div>'; return; }
    let html = '<table><thead><tr><th>Date</th><th>Dept</th><th>Slot</th><th>Queue</th><th>Patient</th><th>Contact</th></tr></thead><tbody>';
    arr.forEach(r=> html += `<tr><td>${r.date}</td><td>${r.department}</td><td>${r.slot}</td><td>${r.queue||''}</td><td>${r.patient||''}</td><td>${r.contact||''}</td></tr>`);
    html += '</tbody></table>'; resultsEl.innerHTML = html;
  }catch(e){ console.error(e); resultsEl.innerHTML = '<div class="small">Search failed</div>'; }
}

/* Export CSV */
async function exportCSV(){
  if(WEB_APP_URL.includes('https://script.google.com/macros/s/AKfycbxeBJdHY-NCs78piHp1Sfw-jNKnhLQ-3hi2vLzGucMzFTCBNe4iEYclmt4805AblJi_/exec')) return alert('WEB_APP_URL not set');
  try{
    const res = await fetch(WEB_APP_URL, {cache:'no-store'});
    const j = await res.json();
    const rows = [['Date','Department','Slot','Patient','Contact','Queue']];
    (j.data||[]).forEach(r=> rows.push([r.date, r.department, r.slot, r.patient, r.contact, r.queue]));
    const csv = rows.map(r=> r.map(c=>`"${String(c||'').replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], {type:'text/csv'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='clinic_bookings.csv'; a.click();
  }catch(e){ alert('Export failed'); }
}

/* Print day */
async function printDay(date){
  if(!date) return alert('Pick date');
  if(WEB_APP_URL.includes('https://script.google.com/macros/s/AKfycbxeBJdHY-NCs78piHp1Sfw-jNKnhLQ-3hi2vLzGucMzFTCBNe4iEYclmt4805AblJi_/exec')) return alert('WEB_APP_URL not set');
  try{
    const res = await fetch(`${WEB_APP_URL}?date=${encodeURIComponent(date)}`, {cache:'no-store'});
    const j = await res.json();
    const list = j.data || [];
    let html = `<h3>Appointments ${date}</h3><table border="1" style="border-collapse:collapse"><tr><th>#</th><th>Dept</th><th>Slot</th><th>Queue</th><th>Patient</th><th>Contact</th></tr>`;
    list.forEach((r,i)=> html+= `<tr><td>${i+1}</td><td>${r.department}</td><td>${r.slot}</td><td>${r.queue||''}</td><td>${r.patient||''}</td><td>${r.contact||''}</td></tr>`);
    html += '</table>'; const w=window.open('','_blank'); w.document.write(html); w.document.close(); w.print();
  }catch(e){ alert('Print failed'); }
}

init();
</script>
</body>
</html>
