// === SENYUM DENTAL — public site: next free slots, receipt price list, dentists, 4-step booking ===
const DB = DemoDB('sd');
const $ = (id) => document.getElementById(id);
const t = (k, vars = {}) => DemoKit.t(k).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');
const L = () => (DemoKit.lang === 'en' ? 'en' : 'ms');
const DAYS_AHEAD = 14;
let data = null, taken = [], pick = { tr: null, dr: 'any', day: null, time: null, drFor: null };
const tname = (x) => (L() === 'en' ? x.name_en : x.name_ms);
const tdesc = (x) => (L() === 'en' ? x.desc_en : x.desc_ms);
const hours = () => ({ open: data.settings.open_time, close: data.settings.close_time, breaks: [data.settings.lunch], fridayBreak: data.settings.friday_break });
const docs = () => data.dentists.filter((d) => d.active);
const works = (dr, day) => dr.days.includes(dow(day)) && dow(day) !== Number(data.settings.closed_dow);
const tr = (id) => data.treatments.find((x) => x.id === id);
const dr = (id) => data.dentists.find((x) => x.id === id);
const short = (name) => name.replace(/^Dr\. /, 'Dr. ').split(' ').slice(0, 3).join(' ');

/** Free times for one dentist on one day. */
const slotsFor = (d, day, minutes) => (works(d, day) ? freeStarts(hours(), day, taken.filter((x) => x.dentist_id === d.id && x.day === day).map((x) => ({ time: x.slot, minutes: x.minutes })), minutes) : []);
/** Free times across the chosen dentist, or all of them ("any": the least-booked dentist gets the slot). */
function options(day, minutes) {
  const list = pick.dr === 'any' ? docs() : [dr(pick.dr)];
  const load = (d) => taken.filter((x) => x.dentist_id === d.id && x.day === day).length;
  const m = new Map();
  [...list].sort((a, b) => load(a) - load(b)).forEach((d) => slotsFor(d, day, minutes).forEach((s) => { if (!m.has(s)) m.set(s, d.id); }));
  return [...m.entries()].sort(([a], [b]) => toMin(a) - toMin(b));
}
async function loadTaken() { const now = myNow(); try { taken = await DB.rpc('taken', { p_from: now.day, p_to: addDays(now.day, DAYS_AHEAD) }); } catch (e) { taken = []; } }

// ── next free slots (hero) ──
function renderNext() {
  const now = myNow(), check = tr('t01');
  $('nextList').innerHTML = docs().map((d) => {
    let found = null;
    for (let i = 0; i < 7 && !found; i++) { const day = addDays(now.day, i), s = slotsFor(d, day, check.minutes)[0]; if (s) found = { day, s, i }; }
    const when = found ? `${found.i === 0 ? t('next.today') : found.i === 1 ? t('next.tomorrow') : dayLabel(found.day, L())}, ${time12(found.s)}` : t('next.none');
    return `<li class="next__row"><span class="next__when">${esc(when)}</span><small>${esc(t('next.with'))} <b>${esc(short(d.name))}</b> · ${esc(L() === 'en' ? d.title_en : d.title_ms)}</small>
      ${found ? `<a class="btn btn--sm" href="#temujanji" data-quick="${d.id}" data-day="${found.day}" data-time="${found.s}">${esc(t('next.book'))}</a>` : ''}</li>`;
  }).join('');
}
$('nextList').addEventListener('click', (e) => { const a = e.target.closest('[data-quick]'); if (!a) return; pick = { tr: 't01', dr: a.dataset.quick, day: a.dataset.day, time: a.dataset.time }; renderBook(); });

// ── prices ──
function renderPrices() {
  $('priceList').innerHTML = data.treatments.filter((x) => x.active).map((x) => `<li class="price"><b>${esc(tname(x))}</b>
    <span class="price__rm">${x.price_to ? `<small>${esc(t('prices.from'))}</small>` : ''}${money(x.price_from)}${x.price_to ? '–' + Number(x.price_to).toLocaleString('en-MY') : ''}</span>
    <p>${esc(tdesc(x))}</p><span class="price__meta">${esc(t('prices.min', { n: x.minutes }))}${x.bookable ? ` · <a href="#temujanji" data-pricebook="${x.id}">${esc(t('prices.book'))}</a>` : ` · ${esc(t('prices.consult'))}`}</span></li>`).join('');
}
$('priceList').addEventListener('click', (e) => { const a = e.target.closest('[data-pricebook]'); if (a) { pick.tr = a.dataset.pricebook; pick.time = null; renderBook(); } });

// ── dentists ──
function renderDocs() {
  const dn = (n) => (L() === 'en' ? DAYS_EN : HARI)[n];
  $('docs').innerHTML = docs().map((d) => `<article class="doc"><span class="doc__mono" aria-hidden="true">${esc(d.name.replace('Dr. ', '').split(' ').slice(0, 2).map((w) => w[0]).join(''))}</span>
    <h3>${esc(d.name)}</h3><span>${esc(L() === 'en' ? d.title_en : d.title_ms)}</span><p>${esc(L() === 'en' ? d.bio_en : d.bio_ms)}</p><small>${esc(t('team.days', { d: d.days.map(dn).join(', ') }))}</small></article>`).join('');
}

// ── booking ──
function renderBook() {
  const now = myNow(), bookable = data.treatments.filter((x) => x.active && x.bookable);
  if (!pick.tr || !bookable.some((x) => x.id === pick.tr)) pick.tr = bookable[0].id;
  const minutes = tr(pick.tr).minutes;
  $('trOpts').innerHTML = bookable.map((x) => `<button type="button" class="opt" role="radio" aria-checked="${x.id === pick.tr}" data-tr="${x.id}"><b>${esc(tname(x))}</b><small>${x.price_to ? t('prices.from') + ' ' : ''}${money(x.price_from)} · ${esc(t('prices.min', { n: x.minutes }))}</small></button>`).join('');
  $('drOpts').innerHTML = `<button type="button" class="opt" role="radio" aria-checked="${pick.dr === 'any'}" data-dr="any"><b>${esc(t('book.any'))}</b><small>${esc(t('book.anySub'))}</small></button>`
    + docs().map((d) => `<button type="button" class="opt" role="radio" aria-checked="${pick.dr === d.id}" data-dr="${d.id}"><b>${esc(short(d.name))}</b><small>${esc(L() === 'en' ? d.title_en : d.title_ms)}</small></button>`).join('');
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(now.day, i));
  const open = (day) => options(day, minutes).length > 0;
  if (!pick.day || !open(pick.day)) { pick.day = days.find(open) || days[0]; pick.time = null; }
  $('days').innerHTML = days.map((day) => { const d = new Date(day + 'T00:00:00Z'), ok = open(day);
    return `<button type="button" class="day" role="radio" aria-checked="${day === pick.day}" data-day="${day}" ${ok ? '' : 'disabled'}><small>${(L() === 'en' ? DAYS_EN : HARI)[d.getUTCDay()]}</small><b>${d.getUTCDate()}</b><small>${ok ? (L() === 'en' ? MONTHS_EN : BULAN)[d.getUTCMonth()] : esc(t('book.closed'))}</small></button>`; }).join('');
  const opts = options(pick.day, minutes);
  if (pick.time && !opts.some(([s]) => s === pick.time)) pick.time = null;
  pick.drFor = Object.fromEntries(opts);
  $('times').innerHTML = opts.length ? opts.map(([s]) => `<button type="button" class="time" role="radio" aria-checked="${s === pick.time}" data-time="${s}">${time12(s)}</button>`).join('') : `<p class="hint">${esc(t('book.noSlots'))}</p>`;
}
$('bookForm').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tr],[data-dr],[data-day],[data-time]'); if (!b || b.disabled) return;
  if (b.dataset.tr) { pick.tr = b.dataset.tr; pick.time = null; }
  else if (b.dataset.dr) { pick.dr = b.dataset.dr; pick.time = null; }
  else if (b.dataset.day) { pick.day = b.dataset.day; pick.time = null; }
  else pick.time = b.dataset.time;
  renderBook();
});
$('bookForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('bookErr'), nm = $('fName').value.trim(), ph = $('fPhone').value.trim();
  err.textContent = '';
  if (!pick.time) return (err.textContent = t('book.errTime'));
  if (!nm) return (err.textContent = t('book.errName'));
  if (!phoneOk(ph)) return (err.textContent = t('book.errPhone'));
  const btn = $('bookBtn'); btn.disabled = true; btn.textContent = t('book.sending');
  try {
    const who = pick.drFor[pick.time], minutes = tr(pick.tr).minutes, day = pick.day, time = pick.time;
    await loadTaken();                                               // someone may have taken it a moment ago
    if (!slotsFor(dr(who), day, minutes).includes(time)) { renderBook(); err.textContent = t('book.errTaken'); return; }
    const ref = DB.ref();
    await DB.insert('appts', { id: DB.newId(), ref, dentist_id: who, treatment_id: pick.tr, day, time, minutes, name: nm, phone: ph, new_patient: $('fNew').checked, note: $('fNote').value.trim() || null, status: 'booked', source: 'online' });
    $('bookForm').hidden = true; $('bookDone').hidden = false;
    $('bookDoneSub').textContent = t('book.doneSub', { tr: tname(tr(pick.tr)), dr: short(dr(who).name), day: dayLabel(day, L()), time: time12(time), ref }) + ($('fNew').checked ? ' ' + t('book.early') : '');
    $('bookDone').scrollIntoView({ block: 'center' });
    await loadTaken(); renderNext();
  } catch (ex) { console.error(ex); err.textContent = t('book.errFail'); }
  finally { btn.disabled = false; btn.textContent = t('book.submit'); }
});
$('bookAgain').addEventListener('click', () => { $('bookDone').hidden = true; $('bookForm').hidden = false; $('bookForm').reset(); pick.time = null; renderBook(); });

$('burger').addEventListener('click', () => { const open = $('nav').classList.toggle('open'); $('burger').setAttribute('aria-expanded', open); });
$('nav').addEventListener('click', (e) => { if (e.target.closest('a')) { $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', false); } });

function renderAll() { renderNext(); renderPrices(); renderDocs(); renderBook(); }
document.addEventListener('demo:lang', () => data && renderAll());
(async () => {
  try { data = await DB.loadAll(); } catch (e) { $('nextList').innerHTML = '<li class="next__row">Tidak dapat dimuatkan. Muat semula halaman.</li>'; return; }
  await loadTaken(); renderAll();
})();
