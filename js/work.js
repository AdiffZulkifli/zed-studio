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
  const grid = document.getElementById('workGrid');
  if (!grid) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function render(lang) {
    const t = window.ZED_I18N[lang] || window.ZED_I18N.en;
    const pick = v => (v && (v[lang] || v.en)) || '';
    const items = [...window.ZED_WORK].sort((a, b) => (a.kind === 'client' ? 0 : 1) - (b.kind === 'client' ? 0 : 1));
    grid.innerHTML = items.map((w, i) => `
      <article class="work-card${i === 0 ? ' work-card--lead' : ''}">
        <a class="work-card__shot" href="${esc(w.url)}" target="_blank" rel="noopener">
          <img src="${esc(w.image)}" alt="${esc(w.name)} — ${esc(pick(w.industry))}" loading="lazy"/>
          <span class="work-card__tag">${esc(w.kind === 'client' ? t['work.tagClient'] : t['work.tagDemo'])}</span>
        </a>
        <div class="work-card__body">
          <p class="work-card__industry">${esc(pick(w.industry))}</p>
          <h3>${esc(w.name)}</h3>
          <dl class="work-card__story">
            <div><dt>${esc(t['work.problem'])}</dt><dd>${esc(pick(w.problem))}</dd></div>
            <div><dt>${esc(t['work.built'])}</dt><dd>${esc(pick(w.built))}</dd></div>
            ${w.result ? `<div><dt>${esc(t['work.result'])}</dt><dd>${esc(pick(w.result))}</dd></div>` : ''}
          </dl>
          <div class="work-card__links">
            <a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.kind === 'client' ? t['work.visit'] : t['work.open'])}</a>
            ${w.admin ? `<a href="${esc(w.admin)}" target="_blank" rel="noopener">${esc(t['work.admin'])}</a>` : ''}
          </div>
        </div>
      </article>`).join('');
  }

  document.addEventListener('zed:lang', e => render(e.detail));
})();
