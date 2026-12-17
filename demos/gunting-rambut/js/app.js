// === GUNTING RAMBUT BARBERSHOP — public site ===
// Everything on the page comes from Supabase (gl_ tables), so changes in the admin show here straight away.
const $ = (id) => document.getElementById(id);
const t = (k, vars = {}) => Object.entries(vars).reduce((s, [a, b]) => s.replace(`{${a}}`, b), DemoKit.t(k));
const L = () => DemoKit.lang;
const nm = (row, base) => row[`${base}_${L()}`] || row[`${base}_en`] || row[`${base}_ms`] || '';
let data = null;
const takenCache = {};
async function takenFor(branch, day, fresh) {
  const k = branch + day;
  if (fresh || !takenCache[k]) takenCache[k] = await GL.taken(branch, day);
  return takenCache[k];
}
const onDuty = (branch) => data.barbers.filter((b) => b.branch_id === branch && b.on_duty);
const dayLabel = (iso) => { const d = new Date(iso + 'T00:00:00Z'); return { dow: t('days').split(',')[d.getUTCDay()], num: d.getUTCDate(), mon: t('months').split(',')[d.getUTCMonth()] }; };

// ── menu ──
$('burger').addEventListener('click', () => {
  const open = $('nav').classList.toggle('open');
  $('burger').setAttribute('aria-expanded', open);
});
$('nav').addEventListener('click', (e) => { if (e.target.closest('a')) { $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', false); } });

// ── the board: next free chair at each branch ──
async function renderBoard() {
  const now = myNow();
  const rows = await Promise.all(data.branches.map(async (br) => {
    const barbers = onDuty(br.id);
    for (const [offset, label] of [[0, t('board.today')], [1, t('board.tomorrow')]]) {
      const day = addDays(now.day, offset);
      const slots = freeAny(data.settings, day, barbers, await takenFor(br.id, day), SLOT, now);
      const left = barbers.reduce((n, b) => n + freeStarts(data.settings, day, b.id, takenCache[br.id + day], SLOT, now).length, 0);
      if (slots.length) return { br, when: glTime12(slots[0].time), label, left, offset, barbers: barbers.length };
    }
    return { br, full: true, barbers: barbers.length };
  }));
  $('board').innerHTML = rows.map((r) => `
    <div class="board__row${r.full ? ' board__row--full' : ''}">
      <span class="board__area">${glEsc(r.br.area)}</span>
      <span class="board__when">${r.full ? glEsc(t('board.full')) : `${glEsc(r.when)}<small>${glEsc(r.label)}</small>`}</span>
      <span class="board__meta">${r.full ? '' : `${r.left} ${glEsc(t(r.offset ? 'board.leftTmr' : 'board.left'))} · `}${r.barbers} ${glEsc(t('board.onDuty'))}</span>
    </div>`).join('');
}

// ── prices, barbers, branches ──
function renderStatic() {
  $('pricelist').innerHTML = data.services.filter((s) => s.active).map((s) => `
    <li><div class="price__row"><span class="price__name">${glEsc(nm(s, 'name'))}</span><span class="price__dots"></span><span class="price__amt">RM ${Number(s.price)}</span></div>
      <p class="price__desc">${glEsc(nm(s, 'desc'))} <span>· ${s.minutes} ${glEsc(t('prices.min'))}</span></p></li>`).join('');
  $('barberList').innerHTML = data.branches.map((br) => `
    <p class="br-label">${glEsc(br.area)}</p>
    <div class="barber-grid">${data.barbers.filter((b) => b.branch_id === br.id).map((b) => `
      <article class="barber">
        <span class="barber__mono" aria-hidden="true">${glEsc(b.name.replace(/^Pak /, '')[0])}</span>
        <h3>${glEsc(b.name)}</h3>
        <p class="barber__title">${glEsc(nm(b, 'title'))}</p>
        <p class="barber__spec">${glEsc(nm(b, 'specialty'))}</p>
        <div class="barber__foot"><span>${glEsc(t('barbers.years', { n: b.years }))}</span>
          <span class="duty${b.on_duty ? '' : ' duty--off'}">${glEsc(t(b.on_duty ? 'barbers.on' : 'barbers.off'))}</span></div>
      </article>`).join('')}</div>`).join('');
  $('branchList').innerHTML = data.branches.map((br) => `
    <article class="branch"><h3>${glEsc(br.area)}</h3><p>${glEsc(br.address)}</p><p>${glEsc(nm(br, 'hours'))}</p>
      <div class="branch__acts"><a class="btn btn--line btn--sm" href="tel:${br.phone.replace(/\D/g, '')}">${glEsc(t('br.call'))} ${glEsc(br.phone)}</a>
      <a class="btn btn--line btn--sm" href="${glEsc(br.maps_url)}" target="_blank" rel="noopener">${glEsc(t('br.dir'))}</a></div></article>`).join('');
  $('fridayNote').textContent = nm(data.settings, 'note');
}

// ── booking: four steps on one ticket ──
const bk = { step: 0, branch: null, service: null, barber: 'any', day: null, time: null, assigned: null };
const radio = (name, value, checked, inner) => `<label class="opt"><input type="radio" name="${name}" value="${glEsc(value)}"${checked ? ' checked' : ''}/><span>${inner}</span></label>`;
const svc = () => data.services.find((s) => s.id === bk.service);

function renderStep0() {
  $('optBranch').innerHTML = data.branches.map((b) => radio('branch', b.id, b.id === bk.branch, glEsc(b.area))).join('');
  $('optService').innerHTML = data.services.filter((s) => s.active).map((s) => radio('service', s.id, s.id === bk.service,
    `<b>${glEsc(nm(s, 'name'))}</b><small>RM ${Number(s.price)} · ${s.minutes} ${glEsc(t('prices.min'))}</small>`)).join('');
}
function renderStep1() {
  $('optBarber').innerHTML = radio('barber', 'any', bk.barber === 'any', `<b>${glEsc(t('book.any'))}</b><small>${glEsc(t('book.anyNote'))}</small>`)
    + onDuty(bk.branch).map((b) => radio('barber', b.id, b.id === bk.barber, `<b>${glEsc(b.name)}</b><small>${glEsc(nm(b, 'specialty'))}</small>`)).join('');
}
async function renderStep2() {
  const now = myNow();
  if (!bk.day) bk.day = now.day;
  $('optDay').innerHTML = Array.from({ length: 7 }, (_, i) => addDays(now.day, i)).map((d) => {
    const l = dayLabel(d);
    return radio('day', d, d === bk.day, `<small>${glEsc(l.dow)}</small><b>${l.num}</b><small>${glEsc(l.mon)}</small>`);
  }).join('');
  $('friNote').hidden = dow(bk.day) !== 5;
  $('optTime').innerHTML = `<p class="empty">${glEsc(t('board.loading'))}</p>`;
  const taken = await takenFor(bk.branch, bk.day, true);
  const minutes = svc().minutes;
  const list = bk.barber === 'any'
    ? freeAny(data.settings, bk.day, onDuty(bk.branch), taken, minutes, now)
    : freeStarts(data.settings, bk.day, bk.barber, taken, minutes, now).map((time) => ({ time, barberId: bk.barber }));
  if (!list.some((s) => s.time === bk.time)) bk.time = null;
  $('optTime').innerHTML = list.length
    ? list.map((s) => radio('time', s.time, s.time === bk.time, glEsc(glTime12(s.time)))).join('')
    : `<p class="empty">${glEsc(t('book.noSlots'))}</p>`;
  $('optTime').dataset.map = JSON.stringify(Object.fromEntries(list.map((s) => [s.time, s.barberId])));
}
function renderStep3() {
  const b = data.barbers.find((x) => x.id === bk.assigned), l = dayLabel(bk.day), s = svc();
  $('summary').innerHTML = `<b>${glEsc(nm(s, 'name'))}</b> · RM ${Number(s.price)}<br/>${glEsc(l.dow)} ${l.num} ${glEsc(l.mon)}, ${glEsc(t('book.at'))} <b>${glEsc(glTime12(bk.time))}</b> ${glEsc(t('book.with'))} <b>${glEsc(b ? b.name : '')}</b><br/>${glEsc(data.branches.find((x) => x.id === bk.branch).name)}`;
}

function show(step) {
  bk.step = step;
  document.querySelectorAll('#bookForm fieldset').forEach((f) => (f.hidden = Number(f.dataset.step) !== step));
  document.querySelectorAll('#steps li').forEach((li, i) => { li.className = i === step ? 'on' : i < step ? 'ok' : ''; if (i === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  $('btnBack').hidden = step === 0;
  $('btnNext').textContent = t(step === 3 ? 'book.confirm' : 'book.next');
  $('bookErr').textContent = '';
  [renderStep0, renderStep1, renderStep2, renderStep3][step]();
}

$('bookForm').addEventListener('change', (e) => {
  const { name, value } = e.target;
  if (name === 'branch') { bk.branch = value; bk.barber = 'any'; }
  if (name === 'service') bk.service = value;
  if (name === 'barber') bk.barber = value;
  if (name === 'day') { bk.day = value; bk.time = null; renderStep2(); }
  if (name === 'time') { bk.time = value; bk.assigned = JSON.parse($('optTime').dataset.map || '{}')[value]; }
  $('bookErr').textContent = '';
});
$('btnBack').addEventListener('click', () => show(bk.step - 1));
$('btnNext').addEventListener('click', async () => {
  if (bk.step === 2 && !bk.time) { $('bookErr').textContent = t('book.errPick'); return; }
  if (bk.step < 3) { show(bk.step + 1); return; }
  const name = $('fName').value.trim(), phone = $('fPhone').value.trim();
  if (name.length < 2) { $('bookErr').textContent = t('book.errName'); $('fName').focus(); return; }
  if (!glPhoneOk(phone)) { $('bookErr').textContent = t('book.errPhone'); $('fPhone').focus(); return; }
  $('btnNext').disabled = true;
  try {
    // Check once more that nobody took the slot while this visitor was typing.
    const taken = await takenFor(bk.branch, bk.day, true);
    if (!freeStarts(data.settings, bk.day, bk.assigned, taken, svc().minutes).includes(bk.time)) {
      $('bookErr').textContent = t('book.errTaken'); bk.time = null; show(2); return;
    }
    const id = GL.newId();
    await GL.insert('gl_bookings', { id, branch_id: bk.branch, barber_id: bk.assigned, service_id: bk.service, day: bk.day, time: bk.time, name, phone, source: 'online' });
    booked(id);
    delete takenCache[bk.branch + bk.day]; renderBoard();
  } catch (e) { console.error(e); $('bookErr').textContent = t('book.errFail'); }
  finally { $('btnNext').disabled = false; }
});

function booked(id) {
  const b = data.barbers.find((x) => x.id === bk.assigned), l = dayLabel(bk.day);
  document.querySelectorAll('#bookForm fieldset').forEach((f) => (f.hidden = true));
  $('bookNav').hidden = true;
  document.querySelectorAll('#steps li').forEach((li) => (li.className = 'ok'));
  $('done').hidden = false;
  $('done').innerHTML = `<p class="done__no">${glEsc(glTime12(bk.time))}</p>
    <h3>${glEsc(t('book.done'))}</h3>
    <p>${glEsc(l.dow)} ${l.num} ${glEsc(l.mon)} · ${glEsc(b ? b.name : '')} · ${glEsc(data.branches.find((x) => x.id === bk.branch).area)}</p>
    <p>${glEsc(t('book.doneSub'))}</p>
    <p>${glEsc(t('book.ref'))}: <b>${glEsc(id.slice(-6).toUpperCase())}</b> · <a href="admin/index.html">${glEsc(t('book.adminHint'))}</a></p>
    <button type="button" class="btn btn--line" id="btnAgain">${glEsc(t('book.again'))}</button>`;
  $('done').focus();
  $('btnAgain').addEventListener('click', () => {
    Object.assign(bk, { time: null, assigned: null }); $('fName').value = ''; $('fPhone').value = '';
    $('done').hidden = true; $('bookNav').hidden = false; show(0);
  });
}

// ── start ──
async function start() {
  try { data = await GL.loadAll(); }
  catch (e) { $('board').innerHTML = '<p class="board__loading">Data could not be loaded. Please refresh.</p>'; return; }
  bk.branch = data.branches[0].id; bk.service = data.services.find((s) => s.active).id;
  renderStatic(); show(0); renderBoard();
  setInterval(() => { Object.keys(takenCache).forEach((k) => delete takenCache[k]); renderBoard(); }, 60000);
}
document.addEventListener('demo:lang', () => { if (!data) return; renderStatic(); renderBoard(); if ($('done').hidden) show(bk.step); });
start();
