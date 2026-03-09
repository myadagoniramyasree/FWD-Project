/* ============================================================
   app.js  —  EMS Shared Logic
   ============================================================ */
'use strict';

/* ── LocalStorage DB ──────────────────────────────────────── */
const DB = {
  get(k, d = []) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v)      { localStorage.setItem(k, JSON.stringify(v)); },
  del(k)         { localStorage.removeItem(k); },
  clearAll() {
    ['ems_employees','ems_attendance','ems_requests'].forEach(k => DB.del(k));
    toast('All data cleared', 'warning');
  }
};

/* ── Seed default users ───────────────────────────────────── */
(function seed() {
  if (!localStorage.getItem('ems_users')) {
    DB.set('ems_users', [
      { id:'ADMIN01', name:'Admin User',  email:'admin@company.com', password:'admin123', role:'admin',    designation:'Manager',   department:'Management', phone:'9000000000', gender:'Male',   location:'Hyderabad', dob:'1985-01-15', joinDate:'2020-01-01', monthlySalary:80000 },
      { id:'EXE0001', name:'Ravi Kumar',  email:'ravi@gmail.com',    password:'emp123',   role:'employee', designation:'Executive', department:'IT',         phone:'9111111111', gender:'Male',   location:'Nizampet',  dob:'1995-03-22', joinDate:'2022-06-01', monthlySalary:35000 },
    ]);
  }
})();

/* ── Auth ─────────────────────────────────────────────────── */
const Auth = {
  current() { return DB.get('ems_currentUser', null); },
  login(email, pwd) {
    const u = DB.get('ems_users',[]).find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === pwd);
    if (u) DB.set('ems_currentUser', u);
    return u || null;
  },
  logout()   { DB.del('ems_currentUser'); location.href = 'index.html'; },
  guard()    { if (!this.current()) { location.href = 'index.html'; return false; } return true; },
  adminOnly(){ if (!this.current() || this.current().role !== 'admin') { location.href = 'dashboard.html'; return false; } return true; }
};

/* ── Employees ────────────────────────────────────────────── */
const Emps = {
  all()       { return DB.get('ems_employees', []); },
  save(l)     { DB.set('ems_employees', l); },
  add(e)      { const l = this.all(); l.push(e); this.save(l); },
  upd(id, d)  { this.save(this.all().map(e => e.id === id ? {...e,...d} : e)); },
  del(id)     { this.save(this.all().filter(e => e.id !== id)); DB.set('ems_attendance', Att.all().filter(a => a.empId !== id)); },
  find(id)    { return this.all().find(e => e.id === id); },
  genCode(des) {
    const map = { Technician:'TCH', Executive:'EXE', Intern:'INT', Trainee:'TRN', Manager:'MGR', Incharge:'INC' };
    const pfx = map[des] || 'EMP';
    const n   = this.all().filter(e => e.id.startsWith(pfx)).length + 1;
    return pfx + String(n).padStart(4,'0');
  }
};

/* ── Attendance ───────────────────────────────────────────── */
const Att = {
  all()            { return DB.get('ems_attendance', []); },
  save(l)          { DB.set('ems_attendance', l); },
  byEmp(id)        { return this.all().filter(a => a.empId === id); },
  byMonth(m)       { return this.all().filter(a => a.month === m); },
  find(empId, mo)  { return this.all().find(a => a.empId === empId && a.month === mo); },
  add(r)           { const l = this.all(); l.push(r); this.save(l); },
  upd(id, d)       { this.save(this.all().map(a => a.id === id ? {...a,...d} : a)); },
  salary(emp, rec) {
    if (!rec || !rec.workingDays) return 0;
    return Math.round((emp.monthlySalary / rec.workingDays) * rec.presentDays);
  }
};

/* ── Requests ─────────────────────────────────────────────── */
const Reqs = {
  all()         { return DB.get('ems_requests', []); },
  save(l)       { DB.set('ems_requests', l); },
  add(r)        { const l = this.all(); l.push(r); this.save(l); },
  upd(id, d)    { this.save(this.all().map(r => r.id === id ? {...r,...d} : r)); },
  del(id)       { this.save(this.all().filter(r => r.id !== id)); },
  byEmp(empId)  { return this.all().filter(r => r.empId === empId); },
};

/* ── Users ────────────────────────────────────────────────── */
const Users = {
  all()        { return DB.get('ems_users', []); },
  save(l)      { DB.set('ems_users', l); },
  add(u)       { const l = this.all(); l.push(u); this.save(l); },
  upd(id, d)   { this.save(this.all().map(u => u.id === id ? {...u,...d} : u)); },
  find(id)     { return this.all().find(u => u.id === id); },
};

/* ── Toast ────────────────────────────────────────────────── */
function toast(msg, type = 'success', ms = 3400) {
  let c = document.getElementById('toasts');
  if (!c) { c = document.createElement('div'); c.id = 'toasts'; document.body.appendChild(c); }
  const icons = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast t-${type}`;
  el.innerHTML = `<span style="font-size:17px">${icons[type]||icons.info}</span><span class="toast-msg">${msg}</span><span class="toast-x" onclick="this.parentElement.remove()">✕</span>`;
  c.appendChild(el);
  setTimeout(() => { el.style.animation='toastOut .3s ease forwards'; setTimeout(()=>el.remove(),300); }, ms);
}

/* ── Modal helpers ────────────────────────────────────────── */
function showModal(id)  { const el=document.getElementById(id); if(el){el.classList.add('show'); document.body.style.overflow='hidden';} }
function hideModal(id)  { const el=document.getElementById(id); if(el){el.classList.remove('show'); document.body.style.overflow='';} }
document.addEventListener('click', e => {
  if (e.target.classList.contains('overlay')) { e.target.classList.remove('show'); document.body.style.overflow=''; }
});

/* ── Confirm ──────────────────────────────────────────────── */
function confirm2(msg, onYes) {
  let ov = document.getElementById('confirm-ov');
  if (!ov) {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="overlay" id="confirm-ov">
        <div class="modal modal-sm">
          <div class="modal-hd">
            <div class="modal-hd-icon">⚠️</div>
            <div class="modal-title">Confirm</div>
            <button class="modal-close" onclick="hideModal('confirm-ov')">✕</button>
          </div>
          <div class="modal-body"><p id="confirm-msg" style="font-size:14px;color:var(--text-3);line-height:1.7"></p></div>
          <div class="modal-ft">
            <button class="btn btn-secondary" onclick="hideModal('confirm-ov')">Cancel</button>
            <button class="btn btn-danger"    id="confirm-yes">Yes, Confirm</button>
          </div>
        </div>
      </div>`);
    ov = document.getElementById('confirm-ov');
  }
  document.getElementById('confirm-msg').textContent = msg;
  showModal('confirm-ov');
  const yBtn = document.getElementById('confirm-yes');
  yBtn.onclick = () => { hideModal('confirm-ov'); onYes(); };
}

/* ── Sidebar renderer ─────────────────────────────────────── */
function renderSidebar(active) {
  const u = Auth.current();
  if (!u) return;
  const pendCount = Reqs.all().filter(r => r.status === 'pending').length;

  const navItems = [
    { id:'dashboard',  icon:'📊', label:'Dashboard',  href:'dashboard.html',  show: true },
    { id:'employees',  icon:'👥', label:'Employees',   href:'employees.html',  show: true },
    { id:'requests',   icon:'📋', label:'Requests',    href:'requests.html',   show: true,
      badge: u.role==='admin' ? pendCount : Reqs.byEmp(u.id).filter(r=>r.status==='pending').length },
    { id:'approvals',  icon:'✅', label:'Approvals',   href:'approvals.html',  show: u.role==='admin',
      badge: u.role==='admin' ? pendCount : 0 },
    { id:'attendance', icon:'📅', label:'Attendance',  href:'attendance.html', show: true },
    { id:'leave',      icon:'🏖️', label:'Leave',       href:'leave.html',      show: true },
    { id:'profile',    icon:'👤', label:'My Profile',  href:'profile.html',    show: true },
  ];

  const el = document.querySelector('.sidebar');
  if (!el) return;
  el.innerHTML = `
    <div class="sidebar-head">
      <div class="s-logo">E</div>
      <div class="s-brand">
        <div class="s-name">EMS Portal</div>
        <div class="s-sub">Employee Management</div>
      </div>
    </div>
    <div class="sidebar-body">
      <div class="nav-group-label">Main Menu</div>
      ${navItems.filter(item => item.show).map(item => `
        <a href="${item.href}" class="nav-item ${active===item.id?'active':''}">
          <div class="ni-icon">${item.icon}</div>
          <span>${item.label}</span>
          ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ''}
        </a>`).join('')}
    </div>
    <div class="sidebar-foot">
      <div class="s-user" onclick="location.href='profile.html'">
        <div class="s-avatar">${u.name.charAt(0)}</div>
        <div class="s-user-info">
          <div class="s-uname">${u.name}</div>
          <div class="s-urole">${u.role==='admin'?'Administrator':u.designation||'Employee'}</div>
        </div>
      </div>
      <button class="s-logout" onclick="Auth.logout()">🚪 Sign Out</button>
    </div>`;
}

function renderTopbar(title) {
  const u  = Auth.current();
  const el = document.querySelector('.topbar');
  if (!el || !u) return;
  el.innerHTML = `
    <div class="topbar-left">
      <div class="tb-page-title">${title}</div>
    </div>
    <div class="topbar-right">
      <button class="tb-icon-btn" onclick="location.href='requests.html'">🔔<span class="tb-notif-dot"></span></button>
      <button class="tb-icon-btn">⚙️</button>
      <div class="tb-user-chip" onclick="location.href='profile.html'">
        <div class="tb-chip-avatar">${u.name.charAt(0)}</div>
        <span class="tb-chip-name">${u.name}</span>
      </div>
    </div>`;
}

/* ── Utils ────────────────────────────────────────────────── */
function uid() { return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
}
function allMonths() {
  const ms = new Set(Att.all().map(a=>a.month));
  const d  = new Date();
  for (let i=0;i<6;i++) { const clone=new Date(d); ms.add(clone.toLocaleString('default',{month:'long'})+' '+clone.getFullYear()); d.setMonth(d.getMonth()-1); }
  return [...ms];
}
function nowMonth() {
  const d = new Date();
  return d.toLocaleString('default',{month:'long'})+' '+d.getFullYear();
}
function desigBadge(d) {
  const m={Manager:'b-blue',Executive:'b-violet',Intern:'b-amber',Trainee:'b-navy',Technician:'b-green',Incharge:'b-red'};
  return m[d]||'b-navy';
}
function statusBadge(s) {
  return {pending:'b-amber',approved:'b-green',rejected:'b-red'}[s]||'b-navy';
}
