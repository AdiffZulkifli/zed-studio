// === SENYUM DENTAL — admin: today's chairs, appointments, 6-month recall, treatments and prices ===
const DB = DemoDB('sd');
const $ = (id) => document.getElementById(id);
const STATUS = { booked: 'Ditempah', arrived: 'Sudah tiba', done: 'Selesai', no_show: 'Tak datang', cancelled: 'Dibatalkan' };
const SOURCE = { online: 'Dalam talian', telefon: 'Telefon', walkin: 'Walk-in' };
let data = null, appts = [], patients = null, recallMonths = '6';
const trOf = (id) => data.treatments.find((x) => x.id === id) || { name_ms: '–', price_from: 0 };
const drOf = (id) => data.dentists.find((x) => x.id === id) || { name: '–' };
const shortDr = (id) => drOf(id).name.split(' ').slice(0, 3).join(' ');

const AK = AdminKit({ db: DB, onLogin: async () => { data = await DB.loadAll(); await reload(); }, onTab: (tab) => { if (tab === 'ana') renderAnalytics(); if (tab === 'recall') renderRecall(); } });
async function reload() {
  const now = myNow();
  [appts, patients] = await Promise.all([DB.rpc('list_appts', { pw: AK.pw, p_from: now.day, p_to: addDays(now.day, 6) }), DB.rpc('list_patients', { pw: AK.pw })]);
  renderToday(); renderAppts(); renderRecall(); renderPrices();
}
const remind = (a) => `Salam ${a.name.split(' ')[0]}, ini Senyum Dental Bangsar. Peringatan: ${trOf(a.treatment_id).name_ms} dengan ${shortDr(a.dentist_id)}, ${dayLabel(a.day)} pukul ${time12(a.time)}. Balas 1 untuk sahkan, 2 untuk tukar masa.`;

// ── today ──
function renderToday() {
  const now = myNow();
  $('todayTitle').textContent = 'Hari ini, ' + dayLabel(now.day);
  const today = appts.filter((a) => a.day === now.day && a.status !== 'cancelled');
  const value = today.filter((a) => a.status !== 'no_show').reduce((s, a) => s + Number(trOf(a.treatment_id).price_from), 0);
  const open = data.dentists.filter((d) => d.active && d.days.includes(dow(now.day)));
  const bookedMin = today.reduce((s, a) => s + a.minutes, 0), capMin = open.length * 8 * 60;
  $('todayKpis').innerHTML = AKI.kpi('Temujanji', today.length, `${today.filter((a) => a.new_patient).length} pesakit baharu`) + AKI.kpi('Kerusi terisi', capMin ? AKI.pc(bookedMin / capMin) : '–', `${open.length} doktor bertugas`)
    + AKI.kpi('Nilai minimum rawatan', money(value), 'berdasarkan harga "dari"') + AKI.kpi('Sudah selesai', today.filter((a) => a.status === 'done').length, `${today.filter((a) => a.status === 'no_show').length} tak datang`);
  $('docCols').innerHTML = open.map((d) => { const list = today.filter((a) => a.dentist_id === d.id);
    return `<div class="col"><div class="col__head"><div><h3>${esc(d.name)}</h3><small>${esc(d.title_ms)}</small></div><small>${list.length}</small></div><ol>${list.map(job).join('') || '<li class="job"><span></span><span class="job__what">Tiada temujanji.</span></li>'}</ol></div>`; }).join('')
    || '<p class="empty">Klinik tutup hari ini.</p>';
}
function job(a) {
  const closed = ['done', 'no_show'].includes(a.status);
  return `<li class="job${closed ? ' is-closed' : ''}${a.status === 'arrived' ? ' is-live' : ''}"><span class="job__time">${time12(a.time)}</span>
    <span class="job__who">${esc(a.name)} ${a.new_patient ? '<span class="chip chip--info">Baharu</span>' : ''} ${a.status !== 'booked' ? `<span class="chip ${a.status === 'arrived' ? 'chip--live' : a.status === 'no_show' ? 'chip--bad' : 'chip--good'}">${STATUS[a.status]}</span>` : ''}</span>
    <span class="job__what">${esc(trOf(a.treatment_id).name_ms)} · ${a.minutes} min${a.note ? ' · ' + esc(a.note) : ''}</span>
    <span class="job__acts">${a.status === 'booked' ? `<button class="btn btn--sm" data-a="${a.id}" data-st="arrived">Sudah tiba</button><button class="btn btn--sm btn--ghost" data-a="${a.id}" data-st="no_show">Tak datang</button>` : ''}
    ${a.status === 'arrived' ? `<button class="btn btn--sm" data-a="${a.id}" data-st="done">Selesai</button>` : ''}</span></li>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = appts.find((x) => x.id === b.dataset.a);
  if (await AK.save(() => DB.rpc('set_appt', { pw: AK.pw, p_id: a.id, p_status: b.dataset.st }), STATUS[b.dataset.st] + ' ✓')) { a.status = b.dataset.st; renderToday(); renderAppts(); }
});

// ── appointments ──
function renderAppts() {
  let last = null;
  $('apptBody').innerHTML = appts.filter((a) => a.status !== 'cancelled').map((a) => { const head = a.day !== last ? `<tr class="day-row"><td colspan="7">${dayLabel(a.day)}</td></tr>` : ''; last = a.day;
    return head + `<tr><td>${time12(a.time)}</td><td>${esc(a.name)}${a.new_patient ? ' <span class="chip chip--info">Baharu</span>' : ''}<br><small class="hint">${esc(a.phone)}</small></td><td>${esc(trOf(a.treatment_id).name_ms)}</td><td>${esc(shortDr(a.dentist_id))}</td>
      <td><span class="chip">${SOURCE[a.source] || a.source}</span></td><td><span class="chip ${a.status === 'no_show' ? 'chip--bad' : a.status === 'done' ? 'chip--good' : ''}">${STATUS[a.status]}</span></td>
      <td><div class="acts"><a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="${waLink(a.phone, remind(a))}">Peringatan</a>${a.status === 'booked' ? `<button class="btn btn--sm btn--ghost" data-a="${a.id}" data-st="cancelled">Batal</button>` : ''}</div></td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">Tiada temujanji.</td></tr>';
}

// ── recall ──
const monthsSince = (iso) => (Date.now() - new Date(iso + 'T00:00:00Z')) / (30.44 * 864e5);
function renderRecall() {
  if (!patients) return;
  const min = Number(recallMonths), max = min === 6 ? 12 : 99;
  const due = patients.filter((p) => { const m = monthsSince(p.last_visit); return m >= min && m < max; }).sort((a, b) => b.spend - a.spend);
  const all6 = patients.filter((p) => monthsSince(p.last_visit) >= 6).length;
  $('recallCount').textContent = all6;
  AK.seg($('recallSeg'), [['6', '6–12 bulan'], ['12', 'Lebih 12 bulan']], recallMonths, (v) => { recallMonths = v; renderRecall(); });
  $('recallBody').innerHTML = due.slice(0, 60).map((p) => { const msg = `Salam ${p.name.split(' ')[0]}, ini Senyum Dental Bangsar. Sudah ${Math.floor(monthsSince(p.last_visit))} bulan sejak pemeriksaan terakhir anda dengan ${shortDr(p.dentist_id)}. Cuci gigi dan pemeriksaan bulan ini RM 150 (biasa RM 170). Tempah di laman web kami atau balas mesej ini.`;
    return `<tr><td>${esc(p.name)}<br><small class="hint">${esc(p.phone)}</small></td><td>${dayLabel(p.last_visit)} ${new Date(p.last_visit).getFullYear()}<br><small class="hint">${Math.floor(monthsSince(p.last_visit))} bulan lalu</small></td>
      <td class="num">${p.visits}</td><td class="num">${money(p.spend)}</td><td>${esc(shortDr(p.dentist_id))}</td><td><div class="acts"><a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="${waLink(p.phone, msg)}">Hantar WhatsApp</a></div></td></tr>`; }).join('')
    + (due.length > 60 ? `<tr><td colspan="6" class="hint">Menunjukkan 60 pesakit dengan belanja tertinggi daripada ${due.length}.</td></tr>` : '');
}

// ── treatments and prices ──
function renderPrices() {
  $('priceRows').innerHTML = data.treatments.map((x) => `<div class="row"><div class="row__main"><b>${esc(x.name_ms)}</b><small>${esc(x.name_en)} · ${x.minutes} minit</small></div>
    <label for="f_${x.id}">Dari (RM)<input id="f_${x.id}" type="number" min="0" step="10" value="${x.price_from}"/></label>
    <label for="t_${x.id}">Hingga (RM)<input id="t_${x.id}" type="number" min="0" step="10" value="${x.price_to ?? ''}" placeholder="–"/></label>
    <label class="switch"><input type="checkbox" id="b_${x.id}" ${x.bookable ? 'checked' : ''}/><span></span>Boleh tempah</label>
    <button class="btn btn--sm" data-save="${x.id}">Simpan</button></div>`).join('');
}
$('priceRows').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-save]'); if (!b) return;
  const id = b.dataset.save, from = Number($('f_' + id).value), to = $('t_' + id).value === '' ? null : Number($('t_' + id).value), bookable = $('b_' + id).checked;
  if (!(from > 0) || (to != null && to < from)) return AK.toast('Semak harga: "hingga" mesti lebih besar daripada "dari".', true);
  if (await AK.save(() => DB.update('treatments', id, { price_from: from, price_to: to, bookable }), 'Disimpan ✓ Laman web sudah dikemas kini.')) Object.assign(trOf(id), { price_from: from, price_to: to, bookable });
});
