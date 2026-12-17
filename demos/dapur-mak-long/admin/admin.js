// === DAPUR MAK LONG — admin: dish counter, today's tables, reservations, catering leads, menu ===
const DB = DemoDB('dm');
const $ = (id) => document.getElementById(id);
const RSTATUS = { booked: 'Ditempah', seated: 'Sudah duduk', done: 'Selesai', no_show: 'Tak datang', cancelled: 'Dibatalkan' };
const PIPE = [['baru', 'Baru'], ['sebut_harga', 'Sebut harga dihantar'], ['sah', 'Disahkan'], ['batal', 'Tidak jadi']];
const PKG = { pejabat: 'Jamuan pejabat', kenduri: 'Kenduri', hari_jadi: 'Hari jadi / kesyukuran' };
let data = null, resv = [], leads = [];

const AK = AdminKit({ db: DB, onLogin: async () => { data = await DB.loadAll(); await reload(); }, onTab: (tab) => tab === 'ana' && renderAnalytics() });

async function reload() {
  const now = myNow();
  [resv, leads] = await Promise.all([DB.rpc('list_resv', { pw: AK.pw, p_from: now.day, p_to: addDays(now.day, 6) }), DB.rpc('list_catering', { pw: AK.pw })]);
  renderToday(); renderResv(); renderPipe(); renderMenu();
}
const remind = (r) => `Salam ${r.name.split(' ')[0]}, ini Dapur Mak Long. Peringatan: meja untuk ${r.pax} orang, ${dayLabel(r.day)} pukul ${time12(r.time)}. Balas 1 untuk sahkan, 2 jika tidak jadi. Terima kasih!`;

// ── today ──
function renderToday() {
  const now = myNow();
  $('todayTitle').textContent = 'Hari ini, ' + dayLabel(now.day);
  const today = resv.filter((r) => r.day === now.day && r.status !== 'cancelled');
  const pax = today.reduce((s, r) => s + r.pax, 0), big = today.filter((r) => r.pax >= 8).length;
  const out = data.dishes.filter((d) => d.active && d.status === 'habis').length, low = data.dishes.filter((d) => d.active && d.status === 'sikit').length;
  const newLeads = leads.filter((l) => l.status === 'baru').length;
  $('newLeads').textContent = newLeads; $('newLeads').hidden = !newLeads;
  $('todayKpis').innerHTML = AKI.kpi('Meja ditempah', today.length, `${pax} orang`) + AKI.kpi('Kumpulan 8+', big, 'sediakan meja panjang')
    + AKI.kpi('Lauk habis / sikit', `${out} / ${low}`, 'kemas kini bila berubah') + AKI.kpi('Permintaan katering baharu', newLeads, 'balas dalam 2 jam', newLeads ? 'down' : '');
  $('board').innerHTML = data.dishes.filter((d) => d.active).map((d) => `<div class="dish"><b>${esc(d.name_ms)}</b>
    <div class="seg3" role="group" aria-label="Status ${esc(d.name_ms)}">${['ada', 'sikit', 'habis'].map((s) => `<button type="button" data-dish="${d.id}" data-s="${s}" aria-pressed="${d.status === s}">${{ ada: 'Ada', sikit: 'Sikit', habis: 'Habis' }[s]}</button>`).join('')}</div></div>`).join('');
  const col = (title, list) => `<div class="col"><div class="col__head"><h3>${title}</h3><small>${list.reduce((s, r) => s + r.pax, 0)} orang</small></div><ol>${list.length ? list.map(job).join('') : '<li class="job"><span></span><span class="job__what">Tiada tempahan.</span></li>'}</ol></div>`;
  const lunch = today.filter((r) => toMin(r.time) < 16 * 60), dinner = today.filter((r) => toMin(r.time) >= 16 * 60);
  $('todayCols').innerHTML = col('Tengah hari', lunch) + col('Malam', dinner);
}
function job(r) {
  const closed = ['done', 'no_show', 'cancelled'].includes(r.status);
  return `<li class="job${closed ? ' is-closed' : ''}${r.status === 'seated' ? ' is-live' : ''}"><span class="job__time">${time12(r.time)}</span>
    <span class="job__who">${esc(r.name)} · ${r.pax} orang ${r.status !== 'booked' ? `<span class="chip ${r.status === 'seated' ? 'chip--live' : r.status === 'no_show' ? 'chip--bad' : 'chip--good'}">${RSTATUS[r.status]}</span>` : ''}</span>
    <span class="job__what">${esc(r.note || '')}</span>
    <span class="job__acts">${r.status === 'booked' ? `<button class="btn btn--sm" data-r="${r.id}" data-st="seated">Sudah sampai</button><button class="btn btn--sm btn--ghost" data-r="${r.id}" data-st="no_show">Tak datang</button>` : ''}
    ${r.status === 'seated' ? `<button class="btn btn--sm" data-r="${r.id}" data-st="done">Selesai</button>` : ''}</span></li>`;
}
$('board').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-dish]'); if (!b) return;
  const d = data.dishes.find((x) => x.id === b.dataset.dish);
  if (await AK.save(() => DB.update('dishes', d.id, { status: b.dataset.s }), `${d.name_ms}: ${b.textContent} ✓`)) { d.status = b.dataset.s; renderToday(); }
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-r]'); if (!b) return;
  const r = resv.find((x) => x.id === b.dataset.r);
  if (await AK.save(() => DB.rpc('set_resv', { pw: AK.pw, p_id: r.id, p_status: b.dataset.st }), RSTATUS[b.dataset.st] + ' ✓')) { r.status = b.dataset.st; renderToday(); renderResv(); }
});

// ── reservations ──
function renderResv() {
  const rows = resv.filter((r) => r.status !== 'cancelled');
  let last = null;
  $('resvBody').innerHTML = rows.map((r) => {
    const head = r.day !== last ? `<tr class="day-row"><td colspan="6">${dayLabel(r.day)}</td></tr>` : ''; last = r.day;
    return head + `<tr><td>${time12(r.time)}</td><td>${esc(r.name)}<br><small class="hint">${esc(r.phone)}</small></td><td class="num">${r.pax}</td><td>${esc(r.note || '')}</td>
      <td><span class="chip ${r.status === 'no_show' ? 'chip--bad' : ''}">${RSTATUS[r.status]}</span></td>
      <td><div class="acts"><a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="${waLink(r.phone, remind(r))}">Peringatan</a>
      ${r.status === 'booked' ? `<button class="btn btn--sm btn--ghost" data-r="${r.id}" data-st="cancelled">Batal</button>` : ''}</div></td></tr>`;
  }).join('') || '<tr><td colspan="6" class="empty">Tiada tempahan.</td></tr>';
}

// ── catering pipeline ──
const quoteOf = (l) => l.quote || DM_PACKAGES[l.package].price * l.pax;
function renderPipe() {
  $('pipe').innerHTML = PIPE.map(([st, label]) => {
    const list = leads.filter((l) => l.status === st), sum = list.reduce((s, l) => s + Number(quoteOf(l)), 0);
    return `<div class="col"><div class="col__head"><h3>${label}</h3><small>${list.length} · ${money(sum)}</small></div><div>${list.map((l) => {
      const ageH = (Date.now() - new Date(l.created_at)) / 36e5;
      const msg = `Salam ${l.name.split(' ')[0]}, terima kasih kerana menghubungi Dapur Mak Long. Untuk ${PKG[l.package].toLowerCase()} ${l.pax} orang pada ${dayLabel(l.event_day)}, harga kami ${money(quoteOf(l))} (${money(quoteOf(l) / l.pax, 2)} seorang), termasuk penghantaran dan susun atur. Deposit 30% untuk sahkan tarikh.`;
      return `<div class="lead"><b>${esc(l.name)}</b><small>${PKG[l.package]} · ${l.pax} orang · ${dayLabel(l.event_day)}${l.place ? ' · ' + esc(l.place) : ''}</small>
        ${l.note ? `<small>“${esc(l.note)}”</small>` : ''}
        ${st === 'baru' ? `<small class="${ageH > 2 ? 'err' : ''}">Masuk ${ageH < 1 ? 'kurang sejam' : Math.round(ageH) + ' jam'} lalu</small>
          <label>Sebut harga (RM)<input type="number" min="0" step="10" value="${Math.round(quoteOf(l))}" data-q="${l.id}"/></label>` : `<small>${money(quoteOf(l))}</small>`}
        <div class="acts">${st === 'baru' ? `<a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="${waLink(l.phone, msg)}" data-sent="${l.id}">Hantar sebut harga</a>` : ''}
        ${st === 'sebut_harga' ? `<button class="btn btn--sm" data-lead="${l.id}" data-st="sah">Disahkan</button><button class="btn btn--sm btn--ghost" data-lead="${l.id}" data-st="batal">Tidak jadi</button>` : ''}</div></div>`;
    }).join('') || '<p class="empty" style="padding:14px 16px">Kosong.</p>'}</div></div>`;
  }).join('');
}
$('pipe').addEventListener('input', (e) => { const i = e.target.closest('[data-q]'); if (i) leads.find((l) => l.id === i.dataset.q).quote = Number(i.value) || null; });
$('pipe').addEventListener('click', async (e) => {
  const sent = e.target.closest('[data-sent]');
  if (sent) { const l = leads.find((x) => x.id === sent.dataset.sent); if (await AK.save(() => DB.rpc('set_catering', { pw: AK.pw, p_id: l.id, p_status: 'sebut_harga', p_quote: quoteOf(l) }), 'Dipindah ke "Sebut harga dihantar" ✓')) { l.status = 'sebut_harga'; renderPipe(); renderToday(); } return; }
  const b = e.target.closest('[data-lead]'); if (!b) return;
  const l = leads.find((x) => x.id === b.dataset.lead);
  if (await AK.save(() => DB.rpc('set_catering', { pw: AK.pw, p_id: l.id, p_status: b.dataset.st, p_quote: null }))) { l.status = b.dataset.st; renderPipe(); }
});

// ── menu ──
function renderMenu() {
  $('menuRows').innerHTML = data.dishes.map((d) => `<div class="row"><div class="row__main"><b>${esc(d.name_ms)}</b><small>${esc(d.name_en)} · kos bahan ${money(d.cost, 2)}</small></div>
    <label for="p_${d.id}">Harga (RM)<input id="p_${d.id}" type="number" min="0" step="0.5" value="${d.price}"/></label>
    <label class="switch"><input type="checkbox" id="a_${d.id}" ${d.active ? 'checked' : ''}/><span></span>Dijual</label>
    <button class="btn btn--sm" data-save="${d.id}">Simpan</button></div>`).join('');
}
$('menuRows').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-save]'); if (!b) return;
  const id = b.dataset.save, price = Number($('p_' + id).value), active = $('a_' + id).checked;
  if (!(price > 0)) return AK.toast('Harga mesti lebih dari 0.', true);
  if (await AK.save(() => DB.update('dishes', id, { price, active }), 'Disimpan ✓ Laman web sudah dikemas kini.')) { Object.assign(data.dishes.find((d) => d.id === id), { price, active }); renderToday(); }
});
