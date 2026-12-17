// === SERI AYU — public site: Raya countdown arch, treatment menu by category, therapists, booking ===
const DB = DemoDB('sa');
const $ = (id) => document.getElementById(id);
const t = (k, vars = {}) => DemoKit.t(k).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');
const L = () => (DemoKit.lang === 'en' ? 'en' : 'ms');
const DAYS_AHEAD = 14, CATS = ['rambut', 'muka', 'badan', 'pakej'];
// Who can do what: Kak Ros does hair, Mira face and body, Aina everything (she runs the packages and bridal work).
const SKILLS = { s1: ['rambut', 'pakej'], s2: ['rambut', 'muka', 'badan', 'pakej'], s3: ['muka', 'badan', 'pakej'] };
let data = null, taken = [], cat = 'rambut', pick = { sv: null, st: 'any', day: null, time: null, stFor: {} };
const nm = (x) => (L() === 'en' ? x.name_en : x.name_ms);
const sv = (id) => data.services.find((x) => x.id === id);
const st = (id) => data.stylists.find((x) => x.id === id);
const hours = () => ({ open: data.settings.open_time, close: data.settings.close_time, breaks: [], fridayBreak: data.settings.friday_break });
const open = (day) => dow(day) !== Number(data.settings.closed_dow);
const can = (s, svc) => s.active && (SKILLS[s.id] || []).includes(svc.cat);
const slotsFor = (s, day, minutes) => (open(day) ? freeStarts(hours(), day, taken.filter((x) => x.stylist_id === s.id && x.day === day).map((x) => ({ time: x.slot, minutes: x.minutes })), minutes) : []);
function options(day) {
  const svc = sv(pick.sv), list = (pick.st === 'any' ? data.stylists : [st(pick.st)]).filter((s) => can(s, svc));
  const load = (s) => taken.filter((x) => x.stylist_id === s.id && x.day === day).length;
  const m = new Map();
  [...list].sort((a, b) => load(a) - load(b)).forEach((s) => slotsFor(s, day, svc.minutes).forEach((h) => { if (!m.has(h)) m.set(h, s.id); }));
  return [...m.entries()].sort(([a], [b]) => toMin(a) - toMin(b));
}
async function loadTaken() { const now = myNow(); try { taken = await DB.rpc('taken', { p_from: now.day, p_to: addDays(now.day, DAYS_AHEAD) }); } catch (e) { taken = []; } }

// ── Raya countdown (demo: slots taken grow as Raya approaches) ──
function renderRaya() {
  const now = myNow(), days = Math.max(0, Math.round((new Date(window.SA_RAYA + 'T00:00:00Z') - new Date(now.day + 'T00:00:00Z')) / 864e5));
  const total = window.SA_RAYA_SLOTS, used = Math.min(total - 6, Math.round(total * Math.max(0.18, 1 - days / 110)));
  $('rayaDays').textContent = t('raya.days', { n: days });
  $('rayaLeft').textContent = t('raya.left', { n: total - used, t: total });
  requestAnimationFrame(() => { $('rayaBar').style.width = `${(used / total) * 100}%`; });
}
$('rayaBook').addEventListener('click', () => { pick.sv = 'v10'; pick.time = null; renderBook(); });

// ── menu ──
function renderMenu() {
  $('cats').innerHTML = CATS.map((c) => `<button type="button" class="cat" role="tab" aria-selected="${c === cat}" data-cat="${c}">${esc(t('cat.' + c))}</button>`).join('');
  $('menu').innerHTML = data.services.filter((x) => x.active && x.cat === cat).map((x) => `<li class="item"><b>${esc(nm(x))}</b><span class="item__rm">${money(x.price)}</span>
    <p>${esc(L() === 'en' ? x.desc_en : x.desc_ms)}</p><span class="item__meta">${esc(t('svc.min', { n: x.minutes }))} · <a href="#tempah" data-book="${x.id}">${esc(t('svc.book'))}</a></span></li>`).join('');
}
$('cats').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; renderMenu(); } });
$('menu').addEventListener('click', (e) => { const a = e.target.closest('[data-book]'); if (a) { pick.sv = a.dataset.book; pick.time = null; renderBook(); } });

function renderPeople() {
  $('people').innerHTML = data.stylists.filter((s) => s.active).map((s) => `<article class="person"><span class="person__mono" aria-hidden="true">${esc(s.name.replace('Kak ', '')[0])}</span>
    <h3>${esc(s.name)}</h3><p>${esc(L() === 'en' ? s.role_en : s.role_ms)}</p></article>`).join('');
}

// ── booking ──
function renderBook() {
  const now = myNow(), list = data.services.filter((x) => x.active);
  if (!pick.sv || !sv(pick.sv)) pick.sv = list[0].id;
  const svc = sv(pick.sv);
  if (pick.st !== 'any' && !can(st(pick.st), svc)) pick.st = 'any';
  $('svOpts').innerHTML = list.map((x) => `<button type="button" class="opt" role="radio" aria-checked="${x.id === pick.sv}" data-sv="${x.id}"><b>${esc(nm(x))}</b><small>${money(x.price)} · ${esc(t('svc.min', { n: x.minutes }))}</small></button>`).join('');
  $('stOpts').innerHTML = `<button type="button" class="opt" role="radio" aria-checked="${pick.st === 'any'}" data-st="any"><b>${esc(t('book.any'))}</b><small>${esc(t('book.anySub'))}</small></button>`
    + data.stylists.filter((s) => can(s, svc)).map((s) => `<button type="button" class="opt" role="radio" aria-checked="${pick.st === s.id}" data-st="${s.id}"><b>${esc(s.name)}</b><small>${esc(L() === 'en' ? s.role_en : s.role_ms)}</small></button>`).join('');
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(now.day, i));
  const has = (day) => options(day).length > 0;
  if (!pick.day || !has(pick.day)) { pick.day = days.find(has) || days[0]; pick.time = null; }
  $('days').innerHTML = days.map((day) => { const d = new Date(day + 'T00:00:00Z'), ok = has(day);
    return `<button type="button" class="day" role="radio" aria-checked="${day === pick.day}" data-day="${day}" ${ok ? '' : 'disabled'}><small>${(L() === 'en' ? DAYS_EN : HARI)[d.getUTCDay()]}</small><b>${d.getUTCDate()}</b><small>${ok ? (L() === 'en' ? MONTHS_EN : BULAN)[d.getUTCMonth()] : esc(t('book.closed'))}</small></button>`; }).join('');
  const opts = options(pick.day);
  if (pick.time && !opts.some(([h]) => h === pick.time)) pick.time = null;
  pick.stFor = Object.fromEntries(opts);
  $('times').innerHTML = opts.length ? opts.map(([h]) => `<button type="button" class="time" role="radio" aria-checked="${h === pick.time}" data-time="${h}">${time12(h)}</button>`).join('') : `<p class="hint">${esc(t('book.noSlots'))}</p>`;
}
$('bookForm').addEventListener('click', (e) => {
  const b = e.target.closest('[data-sv],[data-st],[data-day],[data-time]'); if (!b || b.disabled) return;
  if (b.dataset.sv) { pick.sv = b.dataset.sv; pick.time = null; }
  else if (b.dataset.st) { pick.st = b.dataset.st; pick.time = null; }
  else if (b.dataset.day) { pick.day = b.dataset.day; pick.time = null; }
  else pick.time = b.dataset.time;
  renderBook();
});
$('bookForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('bookErr'), name = $('fName').value.trim(), ph = $('fPhone').value.trim();
  err.textContent = '';
  if (!pick.time) return (err.textContent = t('book.errTime'));
  if (!name) return (err.textContent = t('book.errName'));
  if (!phoneOk(ph)) return (err.textContent = t('book.errPhone'));
  const btn = $('bookBtn'); btn.disabled = true; btn.textContent = t('book.sending');
  try {
    const who = pick.stFor[pick.time], svc = sv(pick.sv), day = pick.day, time = pick.time;
    await loadTaken();                                               // someone may have taken it a moment ago
    if (!slotsFor(st(who), day, svc.minutes).includes(time)) { renderBook(); err.textContent = t('book.errTaken'); return; }
    const ref = DB.ref();
    await DB.insert('bookings', { id: DB.newId(), ref, stylist_id: who, service_id: svc.id, day, time, minutes: svc.minutes, name, phone: ph, note: $('fNote').value.trim() || null, status: 'booked' });
    $('bookForm').hidden = true; $('bookDone').hidden = false;
    $('bookDoneSub').textContent = t('book.doneSub', { sv: nm(svc), st: st(who).name, day: dayLabel(day, L()), time: time12(time), ref });
    $('bookDone').scrollIntoView({ block: 'center' });
    await loadTaken();
  } catch (ex) { console.error(ex); err.textContent = t('book.errFail'); }
  finally { btn.disabled = false; btn.textContent = t('book.submit'); }
});
$('bookAgain').addEventListener('click', () => { $('bookDone').hidden = true; $('bookForm').hidden = false; $('bookForm').reset(); pick.time = null; renderBook(); });

$('burger').addEventListener('click', () => { const o = $('nav').classList.toggle('open'); $('burger').setAttribute('aria-expanded', o); });
$('nav').addEventListener('click', (e) => { if (e.target.closest('a')) { $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', false); } });

function renderAll() { renderRaya(); renderMenu(); renderPeople(); renderBook(); }
document.addEventListener('demo:lang', () => data && renderAll());
(async () => {
  try { data = await DB.loadAll(); } catch (e) { $('rayaDays').textContent = 'Tidak dapat dimuatkan. Muat semula halaman.'; return; }
  await loadTaken(); renderAll();
})();
