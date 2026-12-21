// === ALI, MUTHU & AH HOCK — public site: live kitchen chit, menu by kitchen, takeaway order with pickup slots ===
const DB = DemoDB('am');
const $ = (id) => document.getElementById(id);
const t = (k, vars = {}) => DemoKit.t(k).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');
const L = () => (DemoKit.lang === 'en' ? 'en' : 'ms');
const UNCLES = ['ali', 'muthu', 'ahhock'], STEP = 15, LEAD = 20;   // 15-minute pickup slots, earliest 20 minutes from now
const BAG_KEY = 'am_bag';
let inOrder = false;   // the floating bag hides while the order form is on screen
let data = null, queue = { waiting: 0, cooking: 0 }, load = {}, pick = { day: null, slot: null };
let bag = (() => { try { return JSON.parse(sessionStorage.getItem(BAG_KEY)) || {}; } catch (e) { return {}; } })();

const nm = (x) => (L() === 'en' ? x.name_en : x.name_ms);
const ds = (x) => (L() === 'en' ? x.desc_en : x.desc_ms);
const item = (id) => data.items.find((x) => x.id === id);
const price = (n) => money(n, 2);
const saveBag = () => { try { sessionStorage.setItem(BAG_KEY, JSON.stringify(bag)); } catch (e) {} };
const bagLines = () => Object.entries(bag).filter(([id, q]) => q > 0 && item(id)?.available);
const bagTotal = () => bagLines().reduce((s, [id, q]) => s + Number(item(id).price) * q, 0);

// ── pickup slots ──
function slotsFor(day) {
  const now = myNow(), open = toMin(data.settings.open_time), close = toMin(data.settings.close_time), out = [];
  for (let m = open + STEP; m <= close - STEP; m += STEP) if (day !== now.day || m >= now.min + LEAD) out.push(toHHMM(m));
  return out;
}
const left = (day, s) => Number(data.settings.slot_cap) - ((load[day] || {})[s] || 0);
async function loadSlots() {
  const now = myNow(), days = [now.day, addDays(now.day, 1)];
  try { const r = await Promise.all(days.map((d) => DB.rpc('slot_load', { p_day: d }))); days.forEach((d, i) => (load[d] = Object.fromEntries(r[i].map((x) => [x.slot, Number(x.n)])))); } catch (e) { load = {}; }
}
const firstFree = (day) => slotsFor(day).find((s) => left(day, s) > 0);

// ── the kitchen chit (hero) ──
async function loadQueue() { try { const [q] = await DB.rpc('queue'); queue = { waiting: Number(q.waiting), cooking: Number(q.cooking) }; } catch (e) {} }
function renderChit() {
  const now = myNow(), open = toMin(data.settings.open_time), close = toMin(data.settings.close_time);
  const isOpen = now.min >= open && now.min < close - STEP, inKitchen = queue.waiting + queue.cooking;
  $('chitNo').textContent = 'No. ' + String(1000 + inKitchen * 7 + (now.min % 97)).slice(-4);
  $('chitWait').textContent = isOpen ? t('chit.waitMin', { n: Math.round(10 + inKitchen * 1.5) }) : t('chit.closed');
  $('chitQueue').textContent = isOpen ? inKitchen : '–';
  const today = firstFree(now.day), tmr = firstFree(addDays(now.day, 1));
  $('chitNext').textContent = today ? time12(today) : tmr ? t('chit.tomorrow', { t: time12(tmr) }) : t('chit.none');
  $('chitHours').textContent = `${time12(data.settings.open_time)} – ${time12(data.settings.close_time)}`;
}

// ── menu: one signboard per kitchen, drinks along the bottom ──
const row = (x) => {
  const q = bag[x.id] || 0, out = !x.available;
  return `<li class="dish${out ? ' is-out' : ''}${q ? ' is-in' : ''}"><div><b>${esc(nm(x))}</b><small>${esc(ds(x))}</small></div>
    <span class="dish__end"><span class="dish__rm">${price(x.price)}</span>${out ? `<span class="tag">${esc(t('item.out'))}</span>`
      : `<button type="button" class="plus" data-add="${x.id}" aria-label="${esc(t('item.add', { x: nm(x) }))}">${q ? q : '+'}</button>`}</span></li>`;
};
function renderMenu() {
  $('boards').innerHTML = UNCLES.map((u) => `<article class="board board--${u}"><header><h3>${esc(t('uncle.' + u))}</h3><p>${esc(t('kitchen.' + u))}</p></header>
    <ul>${data.items.filter((x) => x.uncle === u).map(row).join('')}</ul></article>`).join('');
  $('drinks').innerHTML = `<header><h3>${esc(t('uncle.minum'))}</h3><p>${esc(t('kitchen.minum'))}</p></header><ul>${data.items.filter((x) => x.uncle === 'minum').map(row).join('')}</ul>`;
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-add]'), s = e.target.closest('[data-step]');
  if (a) { bag[a.dataset.add] = (bag[a.dataset.add] || 0) + 1; changed(); }
  else if (s) { const id = s.dataset.step; bag[id] = Math.max(0, Math.min(20, (bag[id] || 0) + Number(s.dataset.d))); if (!bag[id]) delete bag[id]; changed(); }
});
function changed() { saveBag(); renderMenu(); renderCart(); }

// ── order form ──
function renderCart() {
  const lines = bagLines(), n = lines.reduce((s, [, q]) => s + q, 0), total = bagTotal();
  $('cart').innerHTML = lines.length ? lines.map(([id, q]) => { const x = item(id);
    return `<li><span class="cart__name">${esc(nm(x))}<small>${esc(t('uncle.' + x.uncle))}</small></span><span class="stepper">
      <button type="button" data-step="${id}" data-d="-1" aria-label="−">−</button><b>${q}</b><button type="button" data-step="${id}" data-d="1" aria-label="+">+</button></span>
      <span class="cart__rm">${price(Number(x.price) * q)}</span></li>`; }).join('') : `<li class="cart__empty">${esc(t('order.empty'))}</li>`;
  $('total').textContent = price(total);
  $('bag').hidden = !n || inOrder; $('bagCount').textContent = t('bag.items', { n }); $('bagTotal').textContent = price(total);
}
function renderSlots() {
  const now = myNow(), days = [now.day, addDays(now.day, 1)];
  if (!pick.day || !days.includes(pick.day)) pick.day = firstFree(now.day) ? now.day : days[1];
  $('days').innerHTML = days.map((d, i) => `<button type="button" class="chip" role="radio" aria-checked="${d === pick.day}" data-day="${d}">${esc(t(i ? 'order.tomorrow' : 'order.today'))} · ${esc(dayLabel(d, L()))}</button>`).join('');
  const list = slotsFor(pick.day);
  if (pick.slot && (!list.includes(pick.slot) || left(pick.day, pick.slot) <= 0)) pick.slot = null;
  $('slots').innerHTML = list.length ? list.map((s) => { const n = left(pick.day, s);
    return `<button type="button" class="slot" role="radio" aria-checked="${s === pick.slot}" data-slot="${s}" ${n > 0 ? '' : 'disabled'}><b>${time12(s)}</b><small>${n > 0 ? (n <= 2 ? esc(t('order.left', { n })) : '&nbsp;') : esc(t('order.full'))}</small></button>`; }).join('')
    : `<p class="hint">${esc(t('order.noSlots'))}</p>`;
}
$('orderForm').addEventListener('click', (e) => {
  const d = e.target.closest('[data-day]'), s = e.target.closest('[data-slot]');
  if (d) { pick.day = d.dataset.day; pick.slot = null; renderSlots(); } else if (s && !s.disabled) { pick.slot = s.dataset.slot; renderSlots(); }
});
$('orderForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('orderErr'), name = $('fName').value.trim(), ph = $('fPhone').value.trim(), lines = bagLines();
  err.textContent = '';
  if (!lines.length) return (err.textContent = t('order.errEmpty'));
  if (!pick.slot) return (err.textContent = t('order.errSlot'));
  if (!name) return (err.textContent = t('order.errName'));
  if (!phoneOk(ph)) return (err.textContent = t('order.errPhone'));
  const btn = $('orderBtn'); btn.disabled = true; btn.textContent = t('order.sending');
  try {
    await loadSlots();                                              // the slot may have filled while the form was open
    if (left(pick.day, pick.slot) <= 0) { renderSlots(); err.textContent = t('order.errFull'); return; }
    const ref = DB.ref(), total = Math.round(bagTotal() * 100) / 100, day = pick.day, slot = pick.slot;
    await DB.insert('orders', { id: DB.newId(), ref, day, slot, items: lines.map(([id, qty]) => ({ id, qty })), total, name, phone: ph, note: $('fNote').value.trim() || null, status: 'baru' });
    $('orderForm').hidden = true; $('orderDone').hidden = false;
    $('doneRef').textContent = ref;
    $('doneSub').textContent = t('order.doneSub', { day: dayLabel(day, L()), time: time12(slot), ref, total: price(total) });
    $('orderDone').scrollIntoView({ block: 'center' });
    bag = {}; saveBag(); renderMenu(); renderCart();
    await Promise.all([loadSlots(), loadQueue()]); renderChit();
  } catch (ex) { console.error(ex); err.textContent = t('order.errFail'); }
  finally { btn.disabled = false; btn.textContent = t('order.submit'); }
});
$('orderAgain').addEventListener('click', () => { $('orderDone').hidden = true; $('orderForm').hidden = false; $('orderForm').reset(); pick.slot = null; renderSlots(); });

$('burger').addEventListener('click', () => { const o = $('nav').classList.toggle('open'); $('burger').setAttribute('aria-expanded', o); });
$('nav').addEventListener('click', (e) => { if (e.target.closest('a')) { $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', false); } });

new IntersectionObserver(([e]) => { inOrder = e.isIntersecting; if (data) renderCart(); }, { threshold: 0.15 }).observe($('tapau'));

function renderAll() { renderChit(); renderMenu(); renderCart(); renderSlots(); }
document.addEventListener('demo:lang', () => data && renderAll());
(async () => {
  try { data = await DB.loadAll(); } catch (e) { $('chitWait').textContent = 'Tidak dapat dimuatkan. Muat semula halaman.'; return; }
  await Promise.all([loadSlots(), loadQueue()]); renderAll();
  setInterval(async () => { await Promise.all([loadSlots(), loadQueue()]); renderChit(); renderSlots(); }, 60000);
})();
