// === HANA BAKEHOUSE — admin: shelf counts, today's cake pickups, cake orders and bake list, products ===
const DB = DemoDB('hb');
const $ = (id) => document.getElementById(id);
const OSTATUS = { baru: 'Baru', dibuat: 'Dalam oven', siap: 'Siap', diambil: 'Diambil', batal: 'Dibatalkan' };
const NEXT = { baru: ['dibuat', 'Mula bakar'], dibuat: ['siap', 'Siap'], siap: ['diambil', 'Sudah diambil'] };
let data = null, orders = [];
const prod = (id) => data.products.find((p) => p.id === id) || { name_ms: '–' };

const AK = AdminKit({ db: DB, onLogin: async () => { data = await DB.loadAll(); await reload(); }, onTab: (tab) => tab === 'ana' && renderAnalytics() });
async function reload() {
  const now = myNow();
  orders = await DB.rpc('list_orders', { pw: AK.pw, p_from: now.day, p_to: addDays(now.day, 14) });
  renderToday(); renderOrders(); renderMenu();
}
const readyMsg = (o) => `Salam ${o.name.split(' ')[0]}, ${prod(o.product_id).name_ms} (${o.size}) anda sudah siap di Hana Bakehouse, Seksyen 7. Boleh ambil mulai ${time12(o.pickup_time)}. Rujukan ${o.ref}. Terima kasih!`;

// ── today ──
function renderToday() {
  const now = myNow();
  $('todayTitle').textContent = 'Hari ini, ' + dayLabel(now.day);
  const baked = data.bakes.filter((b) => toMin(b.time) <= now.min);
  const made = baked.reduce((s, b) => s + b.qty, 0), left = baked.reduce((s, b) => s + b.left_qty, 0);
  const shelfRm = baked.reduce((s, b) => s + (b.qty - b.left_qty) * Number(prod(b.product_id).price), 0);
  const today = orders.filter((o) => o.pickup_day === now.day && o.status !== 'batal');
  const fresh = orders.filter((o) => o.status === 'baru' && o.pickup_day <= addDays(now.day, 1)).length;   // only what must go in the oven soon
  $('newOrders').textContent = fresh; $('newOrders').hidden = !fresh;
  $('todayKpis').innerHTML = AKI.kpi('Jualan rak setakat ini', money(shelfRm), `${made - left} daripada ${made} biji`) + AKI.kpi('Masih di rak', left, 'semua kelompok yang sudah keluar')
    + AKI.kpi('Kek diambil hari ini', `${today.filter((o) => o.status === 'diambil').length} / ${today.length}`, money(today.reduce((s, o) => s + Number(o.total), 0)))
    + AKI.kpi('Kek belum dibakar', fresh, 'untuk hari ini dan esok', fresh ? 'down' : '');
  $('bakeRows').innerHTML = data.bakes.map((b) => { const p = prod(b.product_id), soon = toMin(b.time) > now.min;
    return `<div class="row"><div class="row__main"><b>${esc(p.name_ms)}</b><small>Keluar ${time12(b.time)} · ${b.qty} biji${soon ? ' · belum keluar' : ''}</small></div>
      <span class="meter" aria-hidden="true"><i style="width:${(b.left_qty / b.qty) * 100}%"></i></span>
      <span class="stepper"><button class="btn btn--sm btn--ghost" data-bake="${b.id}" data-d="-6" aria-label="Tolak 6">−6</button><button class="btn btn--sm btn--ghost" data-bake="${b.id}" data-d="-1" aria-label="Tolak 1">−1</button>
      <b aria-label="Baki">${b.left_qty}</b><button class="btn btn--sm btn--ghost" data-bake="${b.id}" data-d="1" aria-label="Tambah 1">+1</button></span>
      <button class="btn btn--sm ${b.left_qty ? 'btn--accent' : 'btn--ghost'}" data-bake="${b.id}" data-d="out" ${b.left_qty ? '' : 'disabled'}>Habis</button></div>`; }).join('');
  const col = (st, title) => { const list = today.filter((o) => o.status === st); return `<div class="col"><div class="col__head"><h3>${title}</h3><small>${list.length}</small></div><ol>${list.map(job).join('') || '<li class="job"><span></span><span class="job__what">Tiada.</span></li>'}</ol></div>`; };
  $('pickCols').innerHTML = col('baru', 'Belum bakar') + col('dibuat', 'Dalam oven') + col('siap', 'Siap, tunggu diambil') + col('diambil', 'Sudah diambil');
}
function job(o) {
  const nx = NEXT[o.status], p = prod(o.product_id);
  return `<li class="job${o.status === 'diambil' ? ' is-closed' : ''}${o.status === 'dibuat' ? ' is-live' : ''}"><span class="job__time">${time12(o.pickup_time)}</span>
    <span class="job__who">${esc(o.name)}</span><span class="job__what">${esc(p.name_ms)}, ${esc(o.size)}${o.message ? ` · “${esc(o.message)}”` : ''}</span>
    <span class="job__acts">${nx ? `<button class="btn btn--sm" data-o="${o.id}" data-st="${nx[0]}">${nx[1]}</button>` : ''}
    ${o.status === 'siap' ? `<a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="${waLink(o.phone, readyMsg(o))}">Beritahu siap</a>` : ''}</span></li>`;
}
$('bakeRows').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-bake]'); if (!b) return;
  const bk = data.bakes.find((x) => x.id === b.dataset.bake);
  const left = b.dataset.d === 'out' ? 0 : Math.min(bk.qty, Math.max(0, bk.left_qty + Number(b.dataset.d)));
  if (await AK.save(() => DB.update('bakes', bk.id, { left_qty: left }), left ? `Baki ${left} ✓` : `${prod(bk.product_id).name_ms} habis ✓`)) { bk.left_qty = left; renderToday(); }
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-o]'); if (!b) return;
  const o = orders.find((x) => x.id === b.dataset.o);
  if (await AK.save(() => DB.rpc('set_order', { pw: AK.pw, p_id: o.id, p_status: b.dataset.st }), OSTATUS[b.dataset.st] + ' ✓')) { o.status = b.dataset.st; renderToday(); renderOrders(); }
});

// ── orders + bake list ──
function renderOrders() {
  const now = myNow(), live = orders.filter((o) => o.status !== 'batal');
  $('bakeList').innerHTML = `<div class="bakelist">${[0, 1, 2].map((i) => { const d = addDays(now.day, i);
    const sum = live.filter((o) => o.pickup_day === d && ['baru', 'dibuat'].includes(o.status)).reduce((m, o) => { const k = `${prod(o.product_id).name_ms} ${o.size}`; m[k] = (m[k] || 0) + o.qty; return m; }, {});
    const rows = Object.entries(sum).sort();
    return `<div><h3>${i === 0 ? 'Hari ini' : i === 1 ? 'Esok' : dayLabel(d)}</h3><ul>${rows.map(([k, n]) => `<li><span>${esc(k)}</span><b>${n}</b></li>`).join('') || '<li><span class="hint">Tiada yang perlu dibakar.</span></li>'}</ul></div>`; }).join('')}</div>`;
  let last = null;
  $('orderBody').innerHTML = live.map((o) => { const head = o.pickup_day !== last ? `<tr class="day-row"><td colspan="7">${dayLabel(o.pickup_day)}</td></tr>` : ''; last = o.pickup_day; const nx = NEXT[o.status];
    return head + `<tr><td>${time12(o.pickup_time)}</td><td>${esc(o.name)}<br><small class="hint">${esc(o.phone)}</small></td><td>${esc(prod(o.product_id).name_ms)}, ${esc(o.size)}</td><td>${esc(o.message || '')}</td>
      <td class="num">${money(o.total)}</td><td><span class="chip ${o.status === 'diambil' ? 'chip--good' : o.status === 'dibuat' ? 'chip--live' : ''}">${OSTATUS[o.status]}</span></td>
      <td><div class="acts">${nx ? `<button class="btn btn--sm" data-o="${o.id}" data-st="${nx[0]}">${nx[1]}</button>` : ''}${o.status === 'baru' ? `<button class="btn btn--sm btn--ghost" data-o="${o.id}" data-st="batal">Batal</button>` : ''}</div></td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">Tiada pesanan.</td></tr>';
}

// ── products ──
function renderMenu() {
  $('menuRows').innerHTML = data.products.map((p) => `<div class="row"><div class="row__main"><b>${esc(p.name_ms)}</b><small>${esc(p.name_en)} · kos ${money(p.cost, 2)} · untung ${AKI.pc(1 - p.cost / p.price)}</small></div>
    <label for="p_${p.id}">Harga (RM)<input id="p_${p.id}" type="number" min="0" step="0.5" value="${p.price}"/></label>
    <label class="switch"><input type="checkbox" id="a_${p.id}" ${p.active ? 'checked' : ''}/><span></span>Dijual</label>
    <button class="btn btn--sm" data-save="${p.id}">Simpan</button></div>`).join('');
}
$('menuRows').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-save]'); if (!b) return;
  const id = b.dataset.save, price = Number($('p_' + id).value), active = $('a_' + id).checked;
  if (!(price > 0)) return AK.toast('Harga mesti lebih dari 0.', true);
  if (await AK.save(() => DB.update('products', id, { price, active }), 'Disimpan ✓ Laman web sudah dikemas kini.')) Object.assign(prod(id), { price, active });
});
