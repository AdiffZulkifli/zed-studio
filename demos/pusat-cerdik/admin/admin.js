// === PUSAT TUISYEN CERDIK — admin ===
const $ = id => document.getElementById(id);
const DAYS = ['', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu', 'Ahad'];
const LEVELS = ['P4', 'P5', 'P6', 'F1', 'F2', 'F3', 'F4', 'F5'];
const lvl = c => c.startsWith('P') ? `Tahun ${c.slice(1)}` : `Tingkatan ${c.slice(1)}`;
const KEY = 'pc_admin_pw';
let pw = null, data = null, regs = [];

const store = {
  get() { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } },
  set(v) { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch (e) {} }
};

function toast(msg, bad) {
  const el = $('toast'); el.textContent = msg; el.className = 'toast show' + (bad ? ' bad' : '');
  clearTimeout(toast.t); toast.t = setTimeout(() => (el.className = 'toast'), 2200);
}
async function save(fn, okMsg) {
  try { await fn(); toast(okMsg || 'Disimpan ✓'); return true; }
  catch (e) { console.error(e); toast('Gagal menyimpan. Cuba lagi.', true); return false; }
}
const opts = (list, sel) => list.map(([v, l]) => `<option value="${pcEsc(v)}"${v === sel ? ' selected' : ''}>${pcEsc(l)}</option>`).join('');
const subjName = id => (data.subjects.find(s => s.id === id) || {}).name_ms || id;
const branchArea = id => (data.branches.find(b => b.id === id) || {}).area || '–';

// ── Login ──
async function login(candidate) {
  const ok = await PC.rpc('pc_admin_login', { pw: candidate }).catch(() => false);
  if (!ok) return false;
  pw = candidate; store.set(pw);
  $('login').hidden = true; $('app').hidden = false;
  await reload();
  return true;
}
$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('loginErr').textContent = '';
  if (!(await login($('pw').value))) $('loginErr').textContent = 'Kata laluan salah.';
});
$('logout').addEventListener('click', () => { store.set(null); location.reload(); });

async function reload() {
  [data, regs] = await Promise.all([PC.loadAll(), PC.rpc('pc_list_registrations', { pw })]);
  renderStats(); renderRegs(); renderClasses(); renderFees(); renderNews(); fillAddForm();
}

// ── Tabs ──
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  document.querySelectorAll('#tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  document.querySelectorAll('[data-panel]').forEach(p => (p.hidden = p.dataset.panel !== b.dataset.tab));
  $('stats').hidden = b.dataset.tab === 'ana';
  if (b.dataset.tab === 'ana') renderAnalytics();
});

// ── Stats ──
function renderStats() {
  const seats = data.classes.reduce((a, c) => a + (c.seats_total || 0), 0);
  const taken = data.classes.reduce((a, c) => a + (c.seats_taken || 0), 0);
  const full = data.classes.filter(c => c.seats_taken >= c.seats_total).length;
  $('stats').innerHTML = [
    ['Pendaftaran baharu', regs.length], ['Kelas aktif', data.classes.length],
    ['Kelas penuh', full], ['Tempat terisi', `${Math.round(taken / Math.max(seats, 1) * 100)}%`]
  ].map(([l, v]) => `<div class="stat"><span>${l}</span><strong>${v}</strong></div>`).join('');
  $('regCount').textContent = regs.length;
}

// ── Registrations ──
function renderRegs() {
  if (!regs.length) { $('regBody').innerHTML = `<tr><td colspan="7" class="empty">Belum ada pendaftaran. Cuba isi borang di laman web demo.</td></tr>`; return; }
  $('regBody').innerHTML = regs.map(r => {
    const phone = (r.phone || '').replace(/\D/g, '').replace(/^0/, '60');
    const msg = encodeURIComponent(`Assalamualaikum/Hai ${r.parent_name}, terima kasih mendaftar kelas percubaan di Pusat Tuisyen Cerdik.`);
    return `<tr>
      <td>${new Date(r.created_at).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short' })}</td>
      <td><strong>${pcEsc(r.parent_name)}</strong><br/><small>${pcEsc(r.phone)}</small></td>
      <td>${pcEsc(r.child_name || '–')}</td><td>${r.level ? lvl(r.level) : '–'}</td><td>${pcEsc(branchArea(r.branch_id))}</td>
      <td>${(r.subjects || '').split(',').filter(Boolean).map(s => pcEsc(subjName(s))).join(', ') || '–'}</td>
      <td><a class="wa" href="https://wa.me/${pcEsc(phone)}?text=${msg}" target="_blank" rel="noopener">WhatsApp</a></td>
    </tr>`;
  }).join('');
}

// ── Classes ──
let clsBranch = null;
function renderClasses() {
  clsBranch = clsBranch || data.branches[0]?.id;
  $('clsBranch').innerHTML = opts(data.branches.map(b => [b.id, b.name]), clsBranch);
  const rows = data.classes.filter(c => c.branch_id === clsBranch);
  $('clsBody').innerHTML = rows.map(c => `<tr data-id="${pcEsc(c.id)}">
    <td>${DAYS[c.day]}</td><td>${pcEsc(c.start_time)}–${pcEsc(c.end_time)}</td><td>${pcEsc(subjName(c.subject_id))}</td><td>${lvl(c.level)}</td>
    <td>${pcEsc((data.teachers.find(t => t.id === c.teacher_id) || {}).name || '–')}</td>
    <td><div class="stepper"><button data-act="dec" aria-label="Kurang">−</button><span>${c.seats_taken}/${c.seats_total}</span><button data-act="inc" aria-label="Tambah">+</button></div></td>
    <td><button class="link danger" data-act="del">Padam</button></td></tr>`).join('');
}
$('clsBranch').addEventListener('change', e => { clsBranch = e.target.value; renderClasses(); });
$('clsBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const id = b.closest('tr').dataset.id, c = data.classes.find(x => x.id === id);
  if (b.dataset.act === 'del') {
    if (!confirm('Padam kelas ini?')) return;
    if (await save(() => PC.remove('pc_classes', id), 'Kelas dipadam')) { data.classes = data.classes.filter(x => x.id !== id); renderClasses(); renderStats(); }
    return;
  }
  const next = Math.min(c.seats_total, Math.max(0, c.seats_taken + (b.dataset.act === 'inc' ? 1 : -1)));
  if (next === c.seats_taken) return;
  if (await save(() => PC.update('pc_classes', id, { seats_taken: next }))) { c.seats_taken = next; renderClasses(); renderStats(); }
});
function fillAddForm() {
  const f = $('clsAdd');
  f.day.innerHTML = opts(DAYS.slice(1).map((d, i) => [String(i + 1), d]));
  f.subject_id.innerHTML = opts(data.subjects.map(s => [s.id, s.name_ms]));
  f.level.innerHTML = opts(LEVELS.map(l => [l, lvl(l)]));
  f.teacher_id.innerHTML = opts(data.teachers.map(t => [t.id, t.name]));
}
$('clsAdd').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  const row = { id: PC.newId('c'), branch_id: clsBranch, subject_id: f.subject_id.value, level: f.level.value, day: Number(f.day.value),
    start_time: f.start_time.value, end_time: f.end_time.value, teacher_id: f.teacher_id.value, seats_total: 12, seats_taken: 0 };
  if (await save(() => PC.insert('pc_classes', row), 'Kelas ditambah')) {
    data.classes.push(row); data.classes.sort((a, b) => a.day - b.day || a.start_time.localeCompare(b.start_time));
    renderClasses(); renderStats();
  }
});

// ── Fees ──
function renderFees() {
  $('feesBody').innerHTML = data.fees.map(f => `<form class="fee" data-id="${pcEsc(f.id)}">
    <h3>${pcEsc(f.label_ms)}</h3>
    <label>Harga (RM)<input name="price" type="number" min="0" step="1" value="${Number(f.price)}"/></label>
    <label>Nota<input name="note_ms" value="${pcEsc(f.note_ms)}" maxlength="120"/></label>
    <label class="check"><input name="highlight" type="checkbox"${f.highlight ? ' checked' : ''}/> Tandakan "Paling popular"</label>
    <button class="btn btn--sm" type="submit">Simpan</button></form>`).join('');
}
$('feesBody').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, id = f.dataset.id;
  const patch = { price: Number(f.price.value) || 0, note_ms: f.note_ms.value.trim(), highlight: f.highlight.checked };
  if (await save(() => PC.update('pc_fees', id, patch))) Object.assign(data.fees.find(x => x.id === id), patch);
});

// ── Announcements ──
function renderNews() {
  $('newsBody').innerHTML = data.announcements.map(a => `<li data-id="${pcEsc(a.id)}">
    <div><strong>${a.pinned ? '📌 ' : ''}${pcEsc(a.title_ms)}</strong><p>${pcEsc(a.body_ms || '')}</p></div>
    <div class="news__act"><button class="link" data-act="pin">${a.pinned ? 'Nyahsemat' : 'Semat'}</button><button class="link danger" data-act="del">Padam</button></div></li>`).join('')
    || '<li class="empty">Tiada pengumuman.</li>';
}
$('newsAdd').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  const row = { id: PC.newId('a'), title_ms: f.title_ms.value.trim(), title_en: f.title_en.value.trim(), body_ms: f.body_ms.value.trim(), body_en: f.body_en.value.trim(), pinned: false };
  if (await save(() => PC.insert('pc_announcements', row), 'Pengumuman diterbitkan')) { f.reset(); data = await PC.loadAll(); renderNews(); }
});
$('newsBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const id = b.closest('li').dataset.id, a = data.announcements.find(x => x.id === id);
  if (b.dataset.act === 'del') {
    if (!confirm('Padam pengumuman ini?')) return;
    if (await save(() => PC.remove('pc_announcements', id), 'Dipadam')) { data.announcements = data.announcements.filter(x => x.id !== id); renderNews(); }
  } else {
    // Only one pinned announcement at a time
    const ok = await save(async () => {
      if (!a.pinned) for (const x of data.announcements.filter(x => x.pinned)) await PC.update('pc_announcements', x.id, { pinned: false });
      await PC.update('pc_announcements', id, { pinned: !a.pinned });
    });
    if (ok) { data = await PC.loadAll(); renderNews(); }
  }
});

// Auto-login if this tab already signed in
const saved = store.get();
if (saved) login(saved);
