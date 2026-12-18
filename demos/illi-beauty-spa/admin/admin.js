// === SERI AYU — admin: today per therapist (finish + rebook), 7-day bookings, lapsed regulars, prices ===
const DB = DemoDB('sa');
const $ = (id) => document.getElementById(id);
const STATUS = { booked: 'Ditempah', arrived: 'Sudah tiba', done: 'Selesai', no_show: 'Tak datang', cancelled: 'Dibatalkan' };
// How soon each kind of treatment is usually repeated (weeks): what "Tempah semula" suggests.
const REPEAT_WEEKS = { rambut: 6, muka: 4, badan: 4, pakej: 8 };
let data = null, appts = [], clients = null, lapse = '60';
const svOf = (id) => data.services.find((x) => x.id === id) || { name_ms: '–', price: 0, cat: 'rambut' };
const stOf = (id) => data.stylists.find((x) => x.id === id) || { name: '–' };

const AK = AdminKit({ db: DB, onLogin: async () => { data = await DB.loadAll(); await reload(); }, onTab: (tab) => { if (tab === 'ana') renderAnalytics(); if (tab === 'recall') renderRecall(); } });
async function reload() {
  const now = myNow();
  [appts, clients] = await Promise.all([DB.rpc('list_bookings', { pw: AK.pw, p_from: now.day, p_to: addDays(now.day, 6) }), DB.rpc('list_clients', { pw: AK.pw })]);
  renderToday(); renderAppts(); renderRecall(); renderPrices();
}
const first = (n) => n.split(' ')[0];
const remind = (a) => `Salam ${first(a.name)}, ini Illi Beauty Spa Wangsa Maju. Peringatan: ${svOf(a.service_id).name_ms} dengan ${stOf(a.stylist_id).name}, ${dayLabel(a.day)} pukul ${time12(a.time)}. Balas 1 untuk sahkan, 2 untuk tukar masa.`;
const rebook = (a) => { const w = REPEAT_WEEKS[svOf(a.service_id).cat], next = addDays(a.day, w * 7);
  return `Terima kasih ${first(a.name)} kerana datang hari ini. Untuk hasil terbaik, ${svOf(a.service_id).name_ms} sebaiknya diulang dalam ${w} minggu, sekitar ${dayLabel(next)}. Balas dengan masa yang sesuai dan kami simpan slot untuk anda. — ${stOf(a.stylist_id).name}, Illi Beauty Spa`; };

// ── today ──
function renderToday() {
  const now = myNow();
  $('todayTitle').textContent = 'Hari ini, ' + dayLabel(now.day);
  const today = appts.filter((a) => a.day === now.day && a.status !== 'cancelled');
  const value = today.filter((a) => a.status !== 'no_show').reduce((s, a) => s + Number(svOf(a.service_id).price), 0);
  const isOpen = dow(now.day) !== Number(data.settings.closed_dow);
  const bookedMin = today.reduce((s, a) => s + a.minutes, 0), capMin = isOpen ? data.stylists.filter((s) => s.active).length * 9 * 60 : 0;
  $('todayKpis').innerHTML = AKI.kpi('Tempahan', today.length, `${today.filter((a) => a.status === 'done').length} sudah selesai`) + AKI.kpi('Masa terisi', capMin ? AKI.pc(bookedMin / capMin) : '–', 'semua juruterapi')
    + AKI.kpi('Jualan dijangka', money(value), 'ikut harga rawatan') + AKI.kpi('Tak datang', today.filter((a) => a.status === 'no_show').length, 'hari ini', today.some((a) => a.status === 'no_show') ? 'down' : '');
  $('docCols').innerHTML = isOpen ? data.stylists.filter((s) => s.active).map((s) => { const list = today.filter((a) => a.stylist_id === s.id);
    return `<div class="col"><div class="col__head"><div><h3>${esc(s.name)}</h3><small>${esc(s.role_ms)}</small></div><small>${list.length}</small></div><ol>${list.map(job).join('') || '<li class="job"><span></span><span class="job__what">Tiada tempahan.</span></li>'}</ol></div>`; }).join('')
    : '<p class="empty">Salon tutup hari ini (Selasa).</p>';
}
function job(a) {
  const closed = ['done', 'no_show'].includes(a.status);
  return `<li class="job${closed ? ' is-closed' : ''}${a.status === 'arrived' ? ' is-live' : ''}"><span class="job__time">${time12(a.time)}</span>
    <span class="job__who">${esc(a.name)} ${a.status !== 'booked' ? `<span class="chip ${a.status === 'arrived' ? 'chip--live' : a.status === 'no_show' ? 'chip--bad' : 'chip--good'}">${STATUS[a.status]}</span>` : ''}</span>
    <span class="job__what">${esc(svOf(a.service_id).name_ms)} · ${a.minutes} min · ${money(svOf(a.service_id).price)}${a.note ? ' · ' + esc(a.note) : ''}</span>
    <span class="job__acts">${a.status === 'booked' ? `<button class="btn btn--sm" data-a="${a.id}" data-st="arrived">Sudah tiba</button><button class="btn btn--sm btn--ghost" data-a="${a.id}" data-st="no_show">Tak datang</button>` : ''}
    ${a.status === 'arrived' ? `<button class="btn btn--sm" data-a="${a.id}" data-st="done" data-rebook="1">Selesai + tempah semula</button>` : ''}
    ${a.status === 'done' ? `<a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="${waLink(a.phone, rebook(a))}">Hantar tarikh seterusnya</a>` : ''}</span></li>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = appts.find((x) => x.id === b.dataset.a);
  if (b.dataset.rebook) window.open(waLink(a.phone, rebook(a)), '_blank', 'noopener');   // open WhatsApp in the same tap, while the client is still at the counter
  if (await AK.save(() => DB.rpc('set_booking', { pw: AK.pw, p_id: a.id, p_status: b.dataset.st }), STATUS[b.dataset.st] + ' ✓')) { a.status = b.dataset.st; renderToday(); renderAppts(); }
});

// ── bookings ──
function renderAppts() {
  let last = null;
  $('apptBody').innerHTML = appts.filter((a) => a.status !== 'cancelled').map((a) => { const head = a.day !== last ? `<tr class="day-row"><td colspan="7">${dayLabel(a.day)}</td></tr>` : ''; last = a.day;
    return head + `<tr><td>${time12(a.time)}</td><td>${esc(a.name)}<br><small class="hint">${esc(a.phone)}</small></td><td>${esc(svOf(a.service_id).name_ms)}</td><td>${esc(stOf(a.stylist_id).name)}</td>
      <td class="num">${money(svOf(a.service_id).price)}</td><td><span class="chip ${a.status === 'no_show' ? 'chip--bad' : a.status === 'done' ? 'chip--good' : ''}">${STATUS[a.status]}</span></td>
      <td><div class="acts"><a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="${waLink(a.phone, remind(a))}">Peringatan</a>${a.status === 'booked' ? `<button class="btn btn--sm btn--ghost" data-a="${a.id}" data-st="cancelled">Batal</button>` : ''}</div></td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">Tiada tempahan.</td></tr>';
}

// ── lapsed regulars ──
const daysSince = (iso) => Math.floor((Date.now() - new Date(iso + 'T00:00:00Z')) / 864e5);
function renderRecall() {
  if (!clients) return;
  const min = Number(lapse), max = min === 60 ? 120 : 9999;
  const regular = clients.filter((c) => c.visits >= 3);
  const due = regular.filter((c) => { const d = daysSince(c.last_visit); return d >= min && d < max; }).sort((a, b) => b.spend - a.spend);
  $('recallCount').textContent = regular.filter((c) => daysSince(c.last_visit) >= 60).length;
  AK.seg($('recallSeg'), [['60', '2–4 bulan'], ['120', 'Lebih 4 bulan']], lapse, (v) => { lapse = v; renderRecall(); });
  $('recallBody').innerHTML = due.map((c) => { const fav = svOf(c.fav_service);
    const msg = `Salam ${first(c.name)}, Illi Beauty Spa di sini. Lama tak jumpa! Bulan ini ${fav.name_ms} untuk pelanggan tetap kami RM ${Math.round(fav.price * 0.85)} (biasa RM ${fav.price}). Nak kami simpankan slot hujung minggu ni?`;
    return `<tr><td>${esc(c.name)}<br><small class="hint">${esc(c.phone)}</small></td><td>${dayLabel(c.last_visit)}<br><small class="hint">${daysSince(c.last_visit)} hari lalu</small></td>
      <td class="num">${c.visits}</td><td class="num">${money(c.spend)}</td><td>${esc(fav.name_ms)}</td><td><div class="acts"><a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="${waLink(c.phone, msg)}">Hantar WhatsApp</a></div></td></tr>`; }).join('')
    || '<tr><td colspan="6" class="empty">Tiada pelanggan tetap dalam tempoh ini.</td></tr>';
}

// ── prices ──
function renderPrices() {
  $('priceRows').innerHTML = data.services.map((x) => `<div class="row"><div class="row__main"><b>${esc(x.name_ms)}</b><small>${esc(x.name_en)} · ${x.minutes} minit</small></div>
    <label for="p_${x.id}">Harga (RM)<input id="p_${x.id}" type="number" min="0" step="5" value="${x.price}"/></label>
    <label class="switch"><input type="checkbox" id="a_${x.id}" ${x.active ? 'checked' : ''}/><span></span>Ditawarkan</label>
    <button class="btn btn--sm" data-save="${x.id}">Simpan</button></div>`).join('');
}
$('priceRows').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-save]'); if (!b) return;
  const id = b.dataset.save, price = Number($('p_' + id).value), active = $('a_' + id).checked;
  if (!(price > 0)) return AK.toast('Masukkan harga yang betul.', true);
  if (await AK.save(() => DB.update('services', id, { price, active }), 'Disimpan ✓ Laman web sudah dikemas kini.')) Object.assign(svOf(id), { price, active });
});
