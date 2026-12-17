// === DAPUR MAK LONG — public site: live dish counter, menu, table booking, catering quote ===
const DB = DemoDB('dm');
const $ = (id) => document.getElementById(id);
const t = (k, vars = {}) => DemoKit.t(k).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');
const L = () => (DemoKit.lang === 'en' ? 'en' : 'ms');
const FOOD = { lauk: '#a8321f', sayur: '#5c8f3c', nasi: '#e1a73a', minum: '#c96d8a', pencuci: '#7a5a3a' };
const ONLINE_SHARE = 0.75;   // a quarter of the seats always stay free for walk-ins
const SITTING = 90;          // a family meal takes about 90 minutes
let data = null, pick = { day: null, time: null }, load = [];

const name = (d) => (L() === 'en' ? d.name_en : d.name_ms);
const desc = (d) => (L() === 'en' ? d.desc_en : d.desc_ms);
const isClosed = (iso) => dow(iso) === Number(data.settings.closed_dow);

// ── counter (hero) ──
function renderTrays() {
  const now = myNow();
  $('trayDay').textContent = dayLabel(now.day, L());
  if (isClosed(now.day)) { $('trays').innerHTML = `<li class="trays__closed">${esc(t('tray.closed'))}</li>`; return; }
  const shown = data.dishes.filter((d) => d.active && ['lauk', 'sayur'].includes(d.cat));
  $('trays').innerHTML = shown.map((d) => `<li class="tray tray--${d.status}" style="--food:${FOOD[d.cat]}">
    <b>${esc(name(d))}</b><span class="tray__foot"><span class="tray__price">${money(d.price)}</span><span class="pill">${esc(t('tray.' + d.status))}</span></span></li>`).join('');
}

// ── menu ──
function renderMenu() {
  const cats = ['lauk', 'sayur', 'nasi', 'minum', 'pencuci'];
  $('menuList').innerHTML = cats.map((c) => {
    const items = data.dishes.filter((d) => d.cat === c && d.active);
    if (!items.length) return '';
    return `<div class="menu__group"><h3>${esc(t('cat.' + c))}</h3><ul>${items.map((d) => `<li class="menu__item${d.status === 'habis' ? ' is-out' : ''}">
      <b>${esc(name(d))}${d.status === 'habis' ? `<span class="tag">${esc(t('tray.habis'))}</span>` : ''}</b><span>${money(d.price, d.price % 1 ? 2 : 0)}</span>
      ${desc(d) ? `<small>${esc(desc(d))}</small>` : ''}</li>`).join('')}</ul></div>`;
  }).join('');
}

// ── booking ──
const sittingSlots = (range) => { const [a, b] = range.split('-').map(toMin); const out = []; for (let s = a + 30; s + 60 <= b; s += 30) out.push(toHHMM(s)); return out; };
function seatsLeft(slot) {
  const s = toMin(slot), cap = Math.floor(Number(data.settings.seats) * ONLINE_SHARE);
  const used = load.filter((r) => toMin(r.slot) > s - SITTING && toMin(r.slot) <= s).reduce((n, r) => n + Number(r.pax), 0);
  return Math.max(0, cap - used);
}
function renderDays() {
  const now = myNow();
  const days = Array.from({ length: 10 }, (_, i) => addDays(now.day, i));
  if (!pick.day || isClosed(pick.day)) pick.day = days.find((d) => !isClosed(d));
  $('days').innerHTML = days.map((d) => { const x = new Date(d + 'T00:00:00Z');
    return `<button type="button" class="day" role="radio" aria-checked="${d === pick.day}" data-day="${d}" ${isClosed(d) ? 'disabled' : ''}>
      <small>${(L() === 'en' ? DAYS_EN : HARI)[x.getUTCDay()]}</small><b>${x.getUTCDate()}</b><small>${(L() === 'en' ? MONTHS_EN : BULAN)[x.getUTCMonth()]}</small></button>`; }).join('');
}
async function loadDay() {
  $('times').innerHTML = '<p class="hint">…</p>';
  try { load = await DB.rpc('load', { p_day: pick.day }); } catch (e) { load = []; }
  renderTimes();
}
function renderTimes() {
  const pax = Number($('fPax').value) || 1, now = myNow();
  const group = (label, range) => `<p class="slots__label">${esc(label)}</p><div class="slots" role="radiogroup">${sittingSlots(range).map((s) => {
    const left = seatsLeft(s), past = pick.day === now.day && toMin(s) < now.min + 30, off = past || left < pax;
    if (pick.time === s && off) pick.time = null;
    return `<button type="button" class="slot" role="radio" aria-checked="${pick.time === s}" data-time="${s}" ${off ? 'disabled' : ''}><b>${time12(s)}</b><small>${past ? '–' : left < pax ? t('book.full') : t('book.seats', { n: left })}</small></button>`;
  }).join('')}</div>`;
  $('times').innerHTML = group(t('book.lunch'), data.settings.lunch) + group(t('book.dinner'), data.settings.dinner);
}
$('days').addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (!b || b.disabled) return; pick = { day: b.dataset.day, time: null }; renderDays(); loadDay(); });
$('times').addEventListener('click', (e) => { const b = e.target.closest('[data-time]'); if (!b || b.disabled) return; pick.time = b.dataset.time; renderTimes(); });
$('fPax').addEventListener('input', () => { $('bigHint').hidden = Number($('fPax').value) <= 20; renderTimes(); });

$('bookForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('bookErr'), pax = Math.min(20, Math.max(1, Number($('fPax').value) || 1));
  const nm = $('fName').value.trim(), ph = $('fPhone').value.trim();
  err.textContent = '';
  if (!pick.time) return (err.textContent = t('book.errTime'));
  if (!nm) return (err.textContent = t('book.errName'));
  if (!phoneOk(ph)) return (err.textContent = t('book.errPhone'));
  const btn = $('bookBtn'); btn.disabled = true; btn.textContent = t('book.sending');
  try {
    load = await DB.rpc('load', { p_day: pick.day });                     // someone may have booked a moment ago
    if (seatsLeft(pick.time) < pax) { renderTimes(); err.textContent = t('book.errFull'); return; }
    const ref = DB.ref();
    await DB.insert('reservations', { id: DB.newId(), ref, day: pick.day, time: pick.time, pax, name: nm, phone: ph, note: $('fNote').value.trim() || null, status: 'booked' });
    $('bookForm').hidden = true; $('bookDone').hidden = false;
    $('bookDoneSub').textContent = t('book.doneSub', { pax, day: dayLabel(pick.day, L()), time: time12(pick.time), ref });
    $('bookDone').scrollIntoView({ block: 'center' });
  } catch (ex) { console.error(ex); err.textContent = t('book.errFail'); }
  finally { btn.disabled = false; btn.textContent = t('book.submit'); }
});
$('bookAgain').addEventListener('click', () => { $('bookDone').hidden = true; $('bookForm').hidden = false; pick.time = null; $('bookForm').reset(); loadDay(); });

// ── catering ──
const PKG_KEY = { pejabat: 'k.p1', kenduri: 'k.p2', hari_jadi: 'k.p3' };
function renderPkgs() {
  $('pkgs').innerHTML = Object.entries(DM_PACKAGES).map(([id, p]) => `<article class="pkg"><h3>${esc(t(PKG_KEY[id]))}</h3><p>${esc(t(PKG_KEY[id] + 'd'))}</p><b>${money(p.price)}<small>${esc(t('k.per'))}</small></b></article>`).join('');
  const cur = $('kPkg').value || 'kenduri';
  $('kPkg').innerHTML = Object.keys(DM_PACKAGES).map((id) => `<option value="${id}"${id === cur ? ' selected' : ''}>${esc(t(PKG_KEY[id]))}</option>`).join('');
  $('kDay').min = addDays(myNow().day, 3);
  estimate();
}
function estimate() { const p = DM_PACKAGES[$('kPkg').value]; const pax = Number($('kPax').value) || 0; $('kEst').textContent = p && pax >= p.min ? t('k.est', { rm: money(p.price * pax) }) : ''; }
['kPkg', 'kPax'].forEach((id) => $(id).addEventListener('input', estimate));
$('kForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('kErr'), pkg = $('kPkg').value, p = DM_PACKAGES[pkg], pax = Number($('kPax').value) || 0, day = $('kDay').value;
  err.textContent = '';
  if (!day || day < addDays(myNow().day, 3)) return (err.textContent = t('k.errDay'));
  if (pax < p.min) return (err.textContent = t('k.errPax', { n: p.min }));
  if (!$('kName').value.trim()) return (err.textContent = t('book.errName'));
  if (!phoneOk($('kPhone').value)) return (err.textContent = t('book.errPhone'));
  try {
    const ref = DB.ref();
    await DB.insert('catering', { id: DB.newId(), ref, event_day: day, pax: Math.min(pax, 800), package: pkg, name: $('kName').value.trim(), phone: $('kPhone').value.trim(), place: $('kPlace').value.trim() || null, note: $('kNote').value.trim() || null, status: 'baru' });
    $('kForm').hidden = true; $('kDone').hidden = false; $('kDoneSub').textContent = t('k.doneSub', { ref });
  } catch (ex) { console.error(ex); err.textContent = t('book.errFail'); }
});

// ── nav ──
$('burger').addEventListener('click', () => { const open = $('nav').classList.toggle('open'); $('burger').setAttribute('aria-expanded', open); });
$('nav').addEventListener('click', (e) => { if (e.target.closest('a')) { $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', false); } });

function renderAll() { renderTrays(); renderMenu(); renderDays(); renderTimes(); renderPkgs(); }
document.addEventListener('demo:lang', () => data && renderAll());
(async () => {
  try { data = await DB.loadAll(); } catch (e) { $('trays').innerHTML = '<li class="trays__closed">Tidak dapat dimuatkan. Muat semula halaman.</li>'; return; }
  renderAll(); loadDay();
  setInterval(async () => { try { data.dishes = (await DB.loadAll()).dishes; renderTrays(); renderMenu(); } catch (e) {} }, 60000);
})();
