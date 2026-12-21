// === ALI, MUTHU & AH HOCK — admin: kitchen board for takeaway orders, tomorrow's list, menu prices and sold-out switch ===
const DB = DemoDB('am');
const $ = (id) => document.getElementById(id);
const OSTATUS = { baru: 'Baru', masak: 'Dimasak', siap: 'Siap', ambil: 'Diambil', batal: 'Dibatalkan' };
const NEXT = { baru: ['masak', 'Mula masak'], masak: ['siap', 'Siap'], siap: ['ambil', 'Sudah diambil'] };
const UNCLE = { ali: 'Ali', muthu: 'Muthu', ahhock: 'Ah Hock', minum: 'Minuman' };
let data = null, orders = [];
const item = (id) => data.items.find((x) => x.id === id) || { name_ms: '–', uncle: 'minum' };

const AK = AdminKit({ db: DB, onLogin: async () => { data = await DB.loadAll(); await reload(); setInterval(reload, 30000); }, onTab: (tab) => tab === 'ana' && renderAnalytics() });
async function reload() {
  const now = myNow();
  orders = await DB.rpc('list_orders', { pw: AK.pw, p_from: now.day, p_to: addDays(now.day, 1) });
  renderKitchen(); renderTomorrow(); renderMenu();
}
$('refresh').addEventListener('click', () => AK.save(reload, 'Dikemas kini ✓'));
const lines = (o) => o.items.map((l) => ({ ...l, x: item(l.id) }));
const short = (o) => lines(o).map((l) => `${l.qty}× ${l.x.name_ms}`).join(', ');
const readyMsg = (o) => `Salam ${o.name.split(' ')[0]}, pesanan tapau anda (${o.ref}) sudah siap di kaunter Ali, Muthu & Ah Hock Wangsa Maju. Jumlah ${money(o.total, 2)}, bayar semasa ambil. Terima kasih!`;

// ── kitchen board ──
function renderKitchen() {
  const now = myNow(), today = orders.filter((o) => o.day === now.day && o.status !== 'batal');
  $('kTitle').textContent = 'Dapur hari ini, ' + dayLabel(now.day);
  const waiting = today.filter((o) => o.status === 'baru'), late = today.filter((o) => ['baru', 'masak'].includes(o.status) && toMin(o.slot) < now.min);
  const next = today.filter((o) => ['baru', 'masak'].includes(o.status)).sort((a, b) => toMin(a.slot) - toMin(b.slot))[0];
  $('newOrders').textContent = waiting.length; $('newOrders').hidden = !waiting.length;
  $('kKpis').innerHTML = AKI.kpi('Pesanan tapau hari ini', today.length, money(today.reduce((s, o) => s + Number(o.total), 0), 2))
    + AKI.kpi('Belum dimasak', waiting.length, next ? `slot terdekat ${time12(next.slot)}` : 'tiada')
    + AKI.kpi('Lewat dari slot', late.length, late.length ? 'pelanggan mungkin sudah menunggu' : 'semua ikut masa', late.length ? 'down' : '')
    + AKI.kpi('Sudah diambil', today.filter((o) => o.status === 'ambil').length, `daripada ${today.length}`);
  const col = (st, title) => { const list = today.filter((o) => o.status === st).sort((a, b) => toMin(a.slot) - toMin(b.slot));
    return `<div class="col"><div class="col__head"><h3>${title}</h3><small>${list.length}</small></div><ol>${list.map((o) => job(o, now)).join('') || '<li class="job"><span></span><span class="job__what">Tiada.</span></li>'}</ol></div>`; };
  $('kCols').innerHTML = col('baru', 'Baru masuk') + col('masak', 'Dalam dapur') + col('siap', 'Siap, tunggu diambil') + col('ambil', 'Sudah diambil');
}
function job(o, now) {
  const nx = NEXT[o.status], isLate = ['baru', 'masak'].includes(o.status) && toMin(o.slot) < now.min;
  return `<li class="job${o.status === 'ambil' ? ' is-closed' : ''}${o.status === 'masak' ? ' is-live' : ''}${isLate ? ' is-late' : ''}"><span class="job__time">${time12(o.slot)}</span>
    <span class="job__who">${esc(o.name)} · <b>${esc(o.ref)}</b></span>
    <span class="job__what"><ul>${lines(o).map((l) => `<li><b>${l.qty}×</b> ${esc(l.x.name_ms)} <small class="k-${l.x.uncle}">${UNCLE[l.x.uncle]}</small></li>`).join('')}</ul>${o.note ? `“${esc(o.note)}” · ` : ''}${money(o.total, 2)}</span>
    <span class="job__acts">${nx ? `<button class="btn btn--sm" data-o="${o.id}" data-st="${nx[0]}">${nx[1]}</button>` : ''}
    ${o.status === 'siap' ? `<a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="${waLink(o.phone, readyMsg(o))}">WhatsApp siap</a>` : ''}
    ${o.status === 'baru' ? `<button class="btn btn--sm btn--ghost" data-o="${o.id}" data-st="batal">Batal</button>` : ''}</span></li>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-o]'); if (!b) return;
  const o = orders.find((x) => x.id === b.dataset.o), st = b.dataset.st;
  if (await AK.save(() => DB.rpc('set_order', { pw: AK.pw, p_id: o.id, p_status: st }), OSTATUS[st] + ' ✓')) {
    o.status = st; renderKitchen();
  }
});

function renderTomorrow() {
  const d = addDays(myNow().day, 1), list = orders.filter((o) => o.day === d && o.status !== 'batal');
  $('tmrBody').innerHTML = list.map((o) => `<tr><td>${time12(o.slot)}</td><td>${esc(o.ref)}</td><td>${esc(o.name)}<br><small class="hint">${esc(o.phone)}</small></td><td>${esc(short(o))}</td><td class="num">${money(o.total, 2)}</td></tr>`).join('')
    || '<tr><td colspan="5" class="empty">Belum ada pesanan untuk esok.</td></tr>';
}

// ── menu ──
function renderMenu() {
  $('menuRows').innerHTML = data.items.map((x) => `<div class="row"><div class="row__main"><b>${esc(x.name_ms)} <small class="k-${x.uncle}">${UNCLE[x.uncle]}</small></b>
      <small>${esc(x.name_en)} · kos ${money(x.cost, 2)} · untung ${AKI.pc(1 - x.cost / x.price)}${x.available ? '' : ' · <span class="tag-out">HABIS di laman web</span>'}</small></div>
    <label for="p_${x.id}">Harga (RM)<input id="p_${x.id}" type="number" min="0" step="0.1" value="${x.price}"/></label>
    <label class="switch"><input type="checkbox" id="a_${x.id}" ${x.available ? 'checked' : ''}/><span></span>Ada</label>
    <button class="btn btn--sm" data-save="${x.id}">Simpan</button></div>`).join('');
}
$('menuRows').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-save]'); if (!b) return;
  const id = b.dataset.save, price = Number($('p_' + id).value), available = $('a_' + id).checked;
  if (!(price > 0)) return AK.toast('Harga mesti lebih dari 0.', true);
  const ok = await AK.save(async () => { if (!(await DB.rpc('set_item', { pw: AK.pw, p_id: id, p_price: price, p_available: available }))) throw new Error('refused'); }, 'Disimpan ✓ Laman web sudah dikemas kini.');
  if (ok) { Object.assign(item(id), { price, available }); renderMenu(); }
});
