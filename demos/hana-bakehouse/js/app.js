// === HANA BAKEHOUSE — public site: live oven timeline, menu, cake pre-order with daily capacity ===
const DB = DemoDB('hb');
const $ = (id) => document.getElementById(id);
const t = (k, vars = {}) => DemoKit.t(k).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');
const L = () => (DemoKit.lang === 'en' ? 'en' : 'ms');
const T0 = 7 * 60, T1 = 20 * 60;            // the timeline runs 7 am – 8 pm
const PICKUP = ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
let data = null, load = {}, pick = { cake: null, size: null, day: null };
const name = (p) => (L() === 'en' ? p.name_en : p.name_ms);
const desc = (p) => (L() === 'en' ? p.desc_en : p.desc_ms);
const prod = (id) => data.products.find((p) => p.id === id);

// ── oven timeline ──
function renderOven() {
  const now = myNow();
  const closed = now.min >= T1 || now.min < 6 * 60;          // after closing, the day's batches stay on show
  $('ovenDay').textContent = dayLabel(now.day, L()) + (closed ? ' · ' + t(now.min < 6 * 60 ? 'oven.early' : 'oven.closed') : '');
  const track = $('ovenTrack');
  const x = (m) => ((m - T0) / (T1 - T0)) * 100;
  const lanes = [];                                       // batches close together stack in rows
  const cards = data.bakes.map((b) => {
    const m = toMin(b.time); let lane = lanes.findIndex((end) => end <= m); if (lane < 0) { lane = lanes.length; lanes.push(0); } lanes[lane] = m + 85;
    const p = prod(b.product_id), soon = m > now.min, out = !soon && b.left_qty <= 0, fresh = !soon && !out && now.min - m < 45;
    const cls = soon ? 'batch--soon' : out ? 'batch--out' : fresh ? 'batch--fresh' : '';
    const state = soon ? t('oven.soon') : out ? t('oven.out') : (fresh ? t('oven.fresh') + ' · ' : '') + t('oven.left', { n: b.left_qty });
    return `<div class="batch ${cls}" style="left:${x(m)}%;top:${6 + lane * 80}px"><b>${esc(name(p))}</b><small>${time12(b.time)} · ${esc(state)}</small>
      ${soon ? '' : `<span class="batch__bar"><i style="width:${Math.max(0, b.left_qty / b.qty) * 100}%"></i></span>`}</div>`;
  }).join('');
  const ticks = Array.from({ length: 14 }, (_, i) => T0 + i * 60).map((m) => `<span class="tick" style="left:${x(m)}%">${time12(toHHMM(m))}</span>`).join('');
  track.innerHTML = ticks + cards + (!closed && now.min >= T0 ? `<div class="now" style="left:${x(now.min)}%"><span>${esc(t('oven.now'))} ${time12(toHHMM(now.min))}</span></div>` : '');
  const scroller = track.parentElement;                   // keep "now" in view on phones
  if (scroller.scrollWidth > scroller.clientWidth && !renderOven.scrolled) { scroller.scrollLeft = Math.max(0, (x(now.min) / 100) * track.offsetWidth - scroller.clientWidth / 3); renderOven.scrolled = true; }
}

// ── menu ──
function renderShelf() {
  $('shelf').innerHTML = ['roti', 'pastri', 'kek', 'kuih_raya'].map((c) => `<div class="shelf__group"><h3>${esc(t('cat.' + c))}</h3><ul>${data.products.filter((p) => p.cat === c && p.active).map((p) =>
    `<li class="shelf__item"><b>${esc(name(p))}</b><span>${money(p.price, p.price % 1 ? 2 : 0)}</span><small>${esc(desc(p))}</small></li>`).join('')}</ul></div>`).join('');
}

// ── cake order ──
const cakes = () => data.products.filter((p) => p.cat === 'kek' && p.active);
const priceOf = () => { const p = pick.cake && prod(pick.cake); return p ? Number(p.price) + Number((p.sizes || {})[pick.size] || 0) : 0; };
async function loadCapacity() {
  const now = myNow();
  try { load = Object.fromEntries((await DB.rpc('cake_load', { p_from: now.day, p_to: addDays(now.day, 21) })).map((r) => [r.day, Number(r.n)])); } catch (e) { load = {}; }
}
function renderOrder() {
  const now = myNow(), cap = Number(data.settings.cakes_per_day), lead = Number(data.settings.lead_days);
  if (!pick.cake || !prod(pick.cake)?.active) pick.cake = cakes()[0]?.id;
  const p = prod(pick.cake), sizes = Object.keys(p.sizes || { '': 0 });
  if (!sizes.includes(pick.size)) pick.size = sizes[0];
  $('cakePick').innerHTML = cakes().map((c) => `<button type="button" class="cakeopt" role="radio" aria-checked="${c.id === pick.cake}" data-cake="${c.id}"><b>${esc(name(c))}</b><small>${esc(desc(c))}</small><span>${L() === 'en' ? 'from' : 'dari'} ${money(c.price)}</span></button>`).join('');
  $('sizes').innerHTML = sizes.map((s) => `<button type="button" class="chip" role="radio" aria-checked="${s === pick.size}" data-size="${esc(s)}">${esc(L() === 'en' ? s.replace('inci', 'inch') : s)} · ${money(Number(p.price) + Number(p.sizes[s] || 0))}</button>`).join('');
  const days = Array.from({ length: 14 }, (_, i) => addDays(now.day, lead + i));
  if (pick.day && (load[pick.day] || 0) >= cap) pick.day = null;
  $('days').innerHTML = days.map((d) => { const left = cap - (load[d] || 0), dt = new Date(d + 'T00:00:00Z');
    return `<button type="button" class="day" role="radio" aria-checked="${d === pick.day}" data-day="${d}" ${left <= 0 ? 'disabled' : ''}><small>${(L() === 'en' ? DAYS_EN : HARI)[dt.getUTCDay()]}</small><b>${dt.getUTCDate()}</b><small>${left <= 0 ? t('cake.full') : t('cake.left', { n: left })}</small></button>`; }).join('');
  const cur = $('fTime').value;
  $('fTime').innerHTML = PICKUP.map((h) => `<option value="${h}"${h === cur ? ' selected' : ''}>${time12(h)}</option>`).join('');
  $('total').textContent = money(priceOf());
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-cake]'), s = e.target.closest('[data-size]'), d = e.target.closest('[data-day]');
  if (c) { pick.cake = c.dataset.cake; renderOrder(); } else if (s) { pick.size = s.dataset.size; renderOrder(); } else if (d && !d.disabled) { pick.day = d.dataset.day; renderOrder(); }
});
$('cakeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('cakeErr'), nm = $('fName').value.trim(), ph = $('fPhone').value.trim();
  err.textContent = '';
  if (!pick.day) return (err.textContent = t('cake.errDay'));
  if (!nm) return (err.textContent = t('cake.errName'));
  if (!phoneOk(ph)) return (err.textContent = t('cake.errPhone'));
  const btn = $('cakeBtn'); btn.disabled = true; btn.textContent = t('cake.sending');
  try {
    await loadCapacity();                                       // the day may have filled while the form was open
    if ((load[pick.day] || 0) >= Number(data.settings.cakes_per_day)) { renderOrder(); err.textContent = t('cake.errFull'); return; }
    const ref = DB.ref(), time = $('fTime').value;
    await DB.insert('orders', { id: DB.newId(), ref, product_id: pick.cake, size: pick.size, qty: 1, pickup_day: pick.day, pickup_time: time, message: $('fMsg').value.trim() || null, name: nm, phone: ph, total: priceOf(), status: 'baru' });
    $('cakeForm').hidden = true; $('cakeDone').hidden = false;
    $('cakeDoneSub').textContent = t('cake.doneSub', { cake: name(prod(pick.cake)), size: pick.size, day: dayLabel(pick.day, L()), time: time12(time), ref });
    $('cakeDone').scrollIntoView({ block: 'center' });
  } catch (ex) { console.error(ex); err.textContent = t('cake.errFail'); }
  finally { btn.disabled = false; btn.textContent = t('cake.submit'); }
});
$('cakeAgain').addEventListener('click', async () => { $('cakeDone').hidden = true; $('cakeForm').hidden = false; $('cakeForm').reset(); pick.day = null; await loadCapacity(); renderOrder(); });

$('burger').addEventListener('click', () => { const open = $('nav').classList.toggle('open'); $('burger').setAttribute('aria-expanded', open); });
$('nav').addEventListener('click', (e) => { if (e.target.closest('a')) { $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', false); } });

document.addEventListener('demo:lang', () => data && (renderOven(), renderShelf(), renderOrder()));
(async () => {
  try { data = await DB.loadAll(); } catch (e) { $('ovenTrack').innerHTML = '<p class="oven__msg">Tidak dapat dimuatkan. Muat semula halaman.</p>'; return; }
  await loadCapacity(); renderOven(); renderShelf(); renderOrder();
  setInterval(async () => { try { data.bakes = (await DB.loadAll()).bakes; renderOven(); } catch (e) {} }, 60000);
})();
