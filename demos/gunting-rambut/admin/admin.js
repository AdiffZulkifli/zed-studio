// === GUNTING RAMBUT — admin: today's chairs, bookings, barbers, prices ===
const $ = (id) => document.getElementById(id);
const KEY = 'gl_admin_pw';
const HARI = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
const BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const STATUS = { booked: 'Ditempah', in_chair: 'Di kerusi', done: 'Siap', no_show: 'Tak datang', cancelled: 'Dibatalkan' };
const SOURCE = { online: 'Dalam talian', walkin: 'Walk-in', phone: 'Telefon' };
let pw = null, data = null, bookings = [], branch = null;
const store = { get() { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } }, set(v) { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch (e) {} } };
const dayName = (iso) => { const d = new Date(iso + 'T00:00:00Z'); return `${HARI[d.getUTCDay()]} ${d.getUTCDate()} ${BULAN[d.getUTCMonth()]}`; };
const svcOf = (id) => data.services.find((s) => s.id === id) || { name_ms: '–', price: 0, minutes: 30 };
const barberOf = (id) => data.barbers.find((b) => b.id === id) || { name: '–' };
const rm = (n) => 'RM ' + Math.round(n).toLocaleString('ms-MY');

function toast(msg, bad) { const el = $('toast'); el.textContent = msg; el.className = 'toast show' + (bad ? ' bad' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => (el.className = 'toast'), 2200); }
async function save(fn, ok) { try { await fn(); toast(ok || 'Disimpan ✓'); return true; } catch (e) { console.error(e); toast('Gagal menyimpan. Cuba lagi.', true); return false; } }

// ── login ──
async function login(candidate) {
  if (!(await GL.rpc('gl_admin_login', { pw: candidate }).catch(() => false))) return false;
  pw = candidate; store.set(pw); $('login').hidden = true; $('app').hidden = false;
  data = await GL.loadAll(); branch = data.branches[0].id;
  renderBranchSeg(); await reload(); return true;
}
$('loginForm').addEventListener('submit', async (e) => { e.preventDefault(); $('loginErr').textContent = ''; if (!(await login($('pw').value))) $('loginErr').textContent = 'Kata laluan salah.'; });
$('logout').addEventListener('click', () => { store.set(null); location.reload(); });

async function reload() {
  const now = myNow();
  bookings = await GL.rpc('gl_list_bookings', { pw, p_from: addDays(now.day, -1), p_to: addDays(now.day, 6) });
  renderToday(); renderBookings(); renderBarbers(); renderPrices(); fillWalkin();
}

function renderBranchSeg() {
  $('branchSeg').innerHTML = data.branches.map((b) => `<button type="button" role="radio" aria-checked="${b.id === branch}" data-br="${b.id}">${glEsc(b.area)}</button>`).join('');
}
$('branchSeg').addEventListener('click', (e) => {
  const b = e.target.closest('[data-br]'); if (!b) return;
  branch = b.dataset.br; renderBranchSeg(); renderToday(); renderBookings(); renderBarbers(); fillWalkin();
  if (!document.querySelector('[data-panel="ana"]').hidden) renderAnalytics();
});

// ── tabs ──
$('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  document.querySelectorAll('#tabs button').forEach((x) => x.setAttribute('aria-selected', x === b));
  document.querySelectorAll('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== b.dataset.tab));
  if (b.dataset.tab === 'ana') renderAnalytics();
});

// ── today ──
const waLink = (bk, text) => `https://wa.me/${glWa(bk.phone)}?text=${encodeURIComponent(text)}`;
const remindText = (bk) => `Salam ${bk.name.split(' ')[0]}, ini Gunting Rambut ${data.branches.find((b) => b.id === bk.branch_id).area}. Peringatan: ${svcOf(bk.service_id).name_ms} anda ${dayName(bk.day)} pukul ${glTime12(bk.time)} dengan ${barberOf(bk.barber_id).name}. Balas 1 untuk sahkan, 2 untuk tukar masa.`;

function renderToday() {
  const now = myNow();
  const today = bookings.filter((b) => b.day === now.day && b.branch_id === branch && b.status !== 'cancelled');
  const done = today.filter((b) => b.status === 'done'), noShow = today.filter((b) => b.status === 'no_show');
  const expected = today.filter((b) => b.status !== 'no_show').reduce((s, b) => s + Number(svcOf(b.service_id).price), 0);
  const yest = bookings.filter((b) => b.day === addDays(now.day, -1) && b.branch_id === branch && b.status !== 'cancelled');
  const yNo = yest.length ? Math.round(yest.filter((b) => b.status === 'no_show').length / yest.length * 100) : 0;
  $('todayTitle').textContent = `Hari ini · ${dayName(now.day)}`;
  $('todayKpis').innerHTML = `
    <div class="kpi"><span>Tempahan hari ini</span><b>${today.length}</b><small>${today.filter((b) => b.source === 'online').length} dalam talian</small></div>
    <div class="kpi"><span>Siap</span><b>${done.length}</b><small>${today.length - done.length - noShow.length} lagi menunggu</small></div>
    <div class="kpi"><span>Tak datang semalam</span><b class="${yNo > 8 ? 'down' : ''}">${yNo}%</b><small>${yest.filter((b) => b.status === 'no_show').length} daripada ${yest.length} tempahan</small></div>
    <div class="kpi"><span>Jangkaan hasil hari ini</span><b>${rm(expected)}</b><small>dari semua tempahan</small></div>`;
  const barbers = data.barbers.filter((b) => b.branch_id === branch && b.on_duty);
  $('chairs').innerHTML = barbers.length ? barbers.map((br) => {
    const jobs = today.filter((b) => b.barber_id === br.id).sort((a, b) => toMin(a.time) - toMin(b.time));
    const inChair = jobs.find((j) => j.status === 'in_chair');
    return `<article class="chair"><div class="chair__head"><div><h3>${glEsc(br.name)}</h3><small>${jobs.length} tempahan</small></div>
      <span class="chair__now${inChair ? ' chair__now--busy' : ''}">${inChair ? 'Sedang memotong' : 'Kosong'}</span></div>
      <ol>${jobs.length ? jobs.map((j) => job(j, now)).join('') : '<li class="job"><span></span><span class="job__what">Tiada tempahan lagi. Sedia untuk walk-in.</span></li>'}</ol></article>`;
  }).join('') : '<p class="empty">Tiada tukang gunting bertugas di cawangan ini. Hidupkan di tab Tukang gunting.</p>';
  $('upCount').textContent = bookings.filter((b) => b.day > now.day && b.branch_id === branch && b.status === 'booked').length;
}
function job(j, now) {
  const late = j.status === 'booked' && toMin(j.time) + 10 < now.min;
  const s = svcOf(j.service_id);
  return `<li class="job job--${j.status}${late ? ' job--late' : ''}">
    <span class="job__time">${glEsc(glTime12(j.time))}</span>
    <span class="job__who">${glEsc(j.name)} ${j.source !== 'online' ? `<span class="chip chip--${j.source}">${SOURCE[j.source]}</span>` : ''} ${j.status !== 'booked' ? `<span class="chip chip--${j.status}">${STATUS[j.status]}</span>` : late ? '<span class="chip chip--no_show">Lewat</span>' : ''}</span>
    <span class="job__what">${glEsc(s.name_ms)} · RM ${Number(s.price)} · ${glEsc(j.phone)}</span>
    <span class="job__acts">${j.status === 'booked'
      ? `<button type="button" class="btn btn--sm" data-st="in_chair" data-id="${j.id}">Mula</button><button type="button" class="btn btn--sm btn--ghost" data-st="no_show" data-id="${j.id}">Tak datang</button><a class="btn btn--sm btn--wa" href="${waLink(j, `Salam ${j.name.split(' ')[0]}, kerusi anda di Gunting Rambut sudah sedia untuk ${glTime12(j.time)}. Jumpa nanti!`)}" target="_blank" rel="noopener" aria-label="WhatsApp ${glEsc(j.name)}">WhatsApp</a>`
      : j.status === 'in_chair' ? `<button type="button" class="btn btn--sm btn--red" data-st="done" data-id="${j.id}">Siap · RM ${Number(s.price)}</button>` : ''}</span></li>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-st]'); if (!b) return;
  b.disabled = true;
  const ok = await save(async () => { if (!(await GL.rpc('gl_set_status', { pw, p_id: b.dataset.id, p_status: b.dataset.st }))) throw new Error('not saved'); }, { in_chair: 'Pelanggan di kerusi ✓', done: 'Siap ✓', no_show: 'Ditanda tak datang', cancelled: 'Tempahan dibatalkan' }[b.dataset.st]);
  if (ok) { const bk = bookings.find((x) => x.id === b.dataset.id); if (bk) bk.status = b.dataset.st; renderToday(); renderBookings(); } else b.disabled = false;
});

// ── walk-in: the next free slot from now ──
$('btnWalkin').addEventListener('click', () => { $('walkinForm').hidden = !$('walkinForm').hidden; if (!$('walkinForm').hidden) $('wName').focus(); });
function fillWalkin() {
  $('wService').innerHTML = data.services.filter((s) => s.active).map((s) => `<option value="${s.id}">${glEsc(s.name_ms)} · RM ${Number(s.price)}</option>`).join('');
  $('wBarber').innerHTML = '<option value="any">Sesiapa yang paling cepat</option>' + data.barbers.filter((b) => b.branch_id === branch && b.on_duty).map((b) => `<option value="${b.id}">${glEsc(b.name)}</option>`).join('');
  walkinHint();
}
async function walkinSlot() {
  const now = myNow(), minutes = svcOf($('wService').value).minutes;
  const taken = await GL.taken(branch, now.day);
  const nowish = { ...now, min: now.min - 20 }; // a walk-in can take the slot that is starting now
  const barbers = data.barbers.filter((b) => b.branch_id === branch && b.on_duty);
  const list = $('wBarber').value === 'any' ? freeAny(data.settings, now.day, barbers, taken, minutes, nowish)
    : freeStarts(data.settings, now.day, $('wBarber').value, taken, minutes, nowish).map((time) => ({ time, barberId: $('wBarber').value }));
  return list[0] || null;
}
async function walkinHint() { const s = await walkinSlot(); $('wHint').textContent = s ? `Giliran seterusnya: ${glTime12(s.time)} dengan ${barberOf(s.barberId).name}.` : 'Tiada slot kosong lagi hari ini.'; }
['wService', 'wBarber'].forEach((id) => $(id).addEventListener('change', walkinHint));
$('walkinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('wName').value.trim(), phone = $('wPhone').value.trim() || '-';
  if (name.length < 2) { toast('Isi nama pelanggan.', true); return; }
  const s = await walkinSlot(); if (!s) { toast('Tiada slot kosong lagi hari ini.', true); return; }
  const row = { id: GL.newId(), branch_id: branch, barber_id: s.barberId, service_id: $('wService').value, day: myNow().day, time: s.time, name, phone, source: 'walkin' };
  if (await save(() => GL.insert('gl_bookings', row), `${name}: ${glTime12(s.time)} dengan ${barberOf(s.barberId).name}`)) {
    $('wName').value = ''; $('wPhone').value = ''; $('walkinForm').hidden = true; await reload();
  }
});

// ── bookings, next 7 days ──
function renderBookings() {
  const now = myNow();
  const rows = bookings.filter((b) => b.branch_id === branch && b.day >= now.day).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
  let last = '';
  $('bkBody').innerHTML = rows.length ? rows.map((b) => {
    const head = b.day !== last ? `<tr class="day-row"><td colspan="8">${dayName(b.day)}${b.day === now.day ? ' · hari ini' : ''} <small style="font:600 .8rem var(--body);color:var(--muted)">${rows.filter((r) => r.day === b.day && r.status !== 'cancelled').length} tempahan</small></td></tr>` : '';
    last = b.day;
    const s = svcOf(b.service_id);
    return head + `<tr><td></td><td>${glEsc(glTime12(b.time))}</td><td><b>${glEsc(b.name)}</b><br/><small>${glEsc(b.phone)}</small></td><td>${glEsc(s.name_ms)}</td><td>${glEsc(barberOf(b.barber_id).name)}</td>
      <td><span class="chip chip--${b.source}">${SOURCE[b.source]}</span></td><td><span class="chip chip--${b.status}">${STATUS[b.status]}</span></td>
      <td><div class="acts">${b.status === 'booked' ? `<a class="btn btn--sm btn--wa" href="${waLink(b, remindText(b))}" target="_blank" rel="noopener">Peringatan</a><button type="button" class="btn btn--sm btn--ghost" data-st="cancelled" data-id="${b.id}">Batal</button>` : ''}</div></td></tr>`;
  }).join('') : '<tr><td colspan="8" class="empty">Tiada tempahan.</td></tr>';
}

// ── barbers ──
function renderBarbers() {
  $('barberRows').innerHTML = data.barbers.filter((b) => b.branch_id === branch).map((b) => `
    <div class="row"><div class="row__main"><b>${glEsc(b.name)}</b> · ${glEsc(b.title_ms)}<small>${glEsc(b.specialty_ms)} · ${b.years} tahun</small></div>
      <label class="switch" for="duty_${b.id}"><input type="checkbox" id="duty_${b.id}" data-duty="${b.id}"${b.on_duty ? ' checked' : ''}/><span></span>Bertugas hari ini</label></div>`).join('');
}
$('barberRows').addEventListener('change', async (e) => {
  const id = e.target.dataset.duty; if (!id) return;
  const b = data.barbers.find((x) => x.id === id), on = e.target.checked;
  if (await save(() => GL.update('gl_barbers', id, { on_duty: on }), on ? `${b.name} bertugas ✓` : `${b.name} cuti hari ini`)) { b.on_duty = on; renderToday(); fillWalkin(); } else e.target.checked = !on;
});

// ── prices ──
function renderPrices() {
  $('priceRows').innerHTML = data.services.map((s) => `
    <div class="row"><div class="row__main"><b>${glEsc(s.name_ms)}</b><small>${glEsc(s.name_en)} · ${s.minutes} min</small></div>
      <label for="pr_${s.id}">Harga (RM)<input type="number" id="pr_${s.id}" min="0" step="1" value="${Number(s.price)}"/></label>
      <label class="switch" for="ac_${s.id}"><input type="checkbox" id="ac_${s.id}"${s.active ? ' checked' : ''}/><span></span>Ditawarkan</label>
      <button type="button" class="btn btn--sm" data-price="${s.id}">Simpan</button></div>`).join('');
}
$('priceRows').addEventListener('click', async (e) => {
  const id = e.target.dataset.price; if (!id) return;
  const price = Number($('pr_' + id).value), active = $('ac_' + id).checked;
  if (!(price >= 0)) { toast('Harga tidak sah.', true); return; }
  if (await save(() => GL.update('gl_services', id, { price, active }), 'Harga disimpan ✓ Laman web sudah dikemas kini.')) Object.assign(data.services.find((s) => s.id === id), { price, active });
});

// ── start ──
(async () => { const saved = store.get(); if (saved && !(await login(saved))) store.set(null); })();
setInterval(() => { if (pw && !document.querySelector('[data-panel="today"]').hidden) reload(); }, 60000);
