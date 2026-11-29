// ============================================================
// ZED STUDIO — Selected Work (data-driven)
// Add a project = add one object to ZED_WORK. Real client work
// (kind: 'client') always renders before demos (kind: 'demo').
// Copy is bilingual inline: { en, ms }. Only publish results the
// client has confirmed.
// ============================================================
window.ZED_WORK = [
  // ── Real client projects go here, e.g.:
  // {
  //   kind: 'client',
  //   name: 'Client Name',
  //   industry: { en: 'Clinic', ms: 'Klinik' },
  //   problem: { en: '…', ms: '…' },
  //   built:   { en: '…', ms: '…' },
  //   result:  { en: '…', ms: '…' },
  //   url: 'https://client-site.com',
  //   image: 'images/client-name.png'
  // },
  {
    kind: 'demo',
    name: 'Pusat Tuisyen Cerdik',
    industry: { en: 'Tuition Centre · 2 branches', ms: 'Pusat Tuisyen · 2 cawangan' },
    problem: { en: 'Parents keep asking on WhatsApp for the timetable, fees and free seats.', ms: 'Ibu bapa asyik bertanya jadual, yuran dan tempat kosong di WhatsApp.' },
    built: { en: 'Live timetable per branch with seats left, clear fees, and trial-class sign-ups the owner manages in one admin panel.', ms: 'Jadual langsung setiap cawangan dengan tempat yang tinggal, yuran yang jelas, dan pendaftaran kelas percubaan yang diurus dalam satu panel admin.' },
    url: 'demos/pusat-cerdik/index.html',
    admin: 'demos/pusat-cerdik/admin/index.html',
    image: 'images/pusat-cerdik.png'
  },
  {
    kind: 'demo',
    name: 'Lorong Coffee',
    industry: { en: 'Café & F&B', ms: 'Kafe & F&B' },
    problem: { en: 'Multi-branch café needs one place for menu, rewards and outlets.', ms: 'Kafe berbilang cawangan perlukan satu tempat untuk menu, ganjaran dan cawangan.' },
    built: { en: 'Menu, store locator, customer rewards and a multi-branch admin panel.', ms: 'Menu, pencari kedai, ganjaran pelanggan dan panel admin berbilang cawangan.' },
    url: 'demos/lorong-coffee/index.html',
    admin: 'demos/lorong-coffee/pages/admin/login.html',
    image: 'images/lorong-coffee.png'
  },
  {
    kind: 'demo',
    name: 'Brek Laju',
    industry: { en: 'Fast Food & Restaurant', ms: 'Makanan Segera & Restoran' },
    problem: { en: 'Promotions change weekly and every outlet needs its own page.', ms: 'Promosi bertukar setiap minggu dan setiap cawangan perlukan halaman sendiri.' },
    built: { en: 'Dynamic menu, outlet pages, promotions and a built-in analytics dashboard.', ms: 'Menu dinamik, halaman cawangan, promosi dan papan pemuka analitik.' },
    url: 'demos/brek-laju/index.html',
    admin: 'demos/brek-laju/admin/index.html',
    image: 'images/brek-laju.png'
  },
  {
    kind: 'demo',
    name: 'MedicMesir',
    industry: { en: 'Education Agency', ms: 'Agensi Pendidikan' },
    problem: { en: 'Students ask the same questions on WhatsApp all day.', ms: 'Pelajar bertanya soalan sama di WhatsApp sepanjang hari.' },
    built: { en: 'Programmes, partner universities, news and an enquiry funnel the owner edits.', ms: 'Program, universiti rakan, berita dan corong pertanyaan yang diurus pemilik.' },
    url: 'demos/medicmesir/index.html',
    admin: 'demos/medicmesir/admin/login.html',
    image: 'images/medicmesir.png'
  }
];

(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const items = () => [...window.ZED_WORK].sort((a, b) => (a.kind === 'client' ? 0 : 1) - (b.kind === 'client' ? 0 : 1));
  const slug = w => w.url.split('/').filter(Boolean).slice(-2, -1)[0] || w.name;

  // ── Selected Work grid ──
  const grid = document.getElementById('workGrid');
  function render(lang) {
    if (!grid) return;
    const t = window.ZED_I18N[lang] || window.ZED_I18N.en;
    const pick = v => (v && (v[lang] || v.en)) || '';
    grid.innerHTML = items().map(w => `
      <article class="work-card">
        <a class="work-card__shot" href="${esc(w.url)}" target="_blank" rel="noopener">
          <span class="browser__bar"><i></i><i></i><i></i><span class="browser__url">${esc(slug(w))}</span></span>
          <span class="work-card__img"><img src="${esc(w.image)}" alt="${esc(w.name)} — ${esc(pick(w.industry))}" loading="lazy"/></span>
        </a>
        <div class="work-card__body">
          <div class="work-card__meta">
            <span>${esc(pick(w.industry))}</span>
            <span class="work-card__tag">${esc(w.kind === 'client' ? t['work.tagClient'] : t['work.tagDemo'])}</span>
          </div>
          <h3>${esc(w.name)}</h3>
          <p class="work-card__problem">“${esc(pick(w.problem))}”</p>
          <p class="work-card__built">${esc(pick(w.built))}</p>
          ${w.result ? `<p class="work-card__result"><strong>${esc(t['work.result'])}:</strong> ${esc(pick(w.result))}</p>` : ''}
          <div class="work-card__links">
            <a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.kind === 'client' ? t['work.visit'] : t['work.open'])}</a>
            ${w.admin ? `<a href="${esc(w.admin)}" target="_blank" rel="noopener">${esc(t['work.admin'])}</a>` : ''}
          </div>
        </div>
      </article>`).join('');
  }
  document.addEventListener('zed:lang', e => render(e.detail));

  // ── Hero showcase: one clean browser window cycling through the work ──
  const view = document.getElementById('heroView');
  if (!view) return;
  const list = items(), dots = document.getElementById('heroDots'), url = document.getElementById('heroUrl');
  view.innerHTML = list.map((w, i) => `<img src="${esc(w.image)}" alt="${esc(w.name)}"${i ? ' loading="lazy"' : ''} class="${i ? '' : 'on'}"/>`).join('');
  dots.innerHTML = list.map((w, i) => `<button aria-label="${esc(w.name)}" class="${i ? '' : 'on'}"></button>`).join('');
  let cur = 0, timer;
  function show(i) {
    cur = (i + list.length) % list.length;
    view.querySelectorAll('img').forEach((im, k) => im.classList.toggle('on', k === cur));
    dots.querySelectorAll('button').forEach((d, k) => d.classList.toggle('on', k === cur));
    url.textContent = slug(list[cur]);
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = () => { if (!reduce) { clearInterval(timer); timer = setInterval(() => show(cur + 1), 4200); } };
  dots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { show([...dots.children].indexOf(b)); play(); } });
  view.addEventListener('click', () => window.open(list[cur].url, '_blank', 'noopener'));
  play();
})();
