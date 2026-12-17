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
  //   image: 'images/client-name.webp (WebP, ~1440px wide)'
  // },
  {
    kind: 'demo',
    name: 'Gunting Rambut Barbershop',
    industry: { en: 'Barbershop · 2 branches', ms: 'Kedai Gunting · 2 cawangan' },
    problem: { en: 'Weekend queues send customers home, and regulars drift away without anyone noticing.', ms: 'Barisan hujung minggu membuat pelanggan pulang, dan pelanggan tetap hilang tanpa disedari.' },
    built: { en: 'Live next-free-chair board, online booking by barber, a chair board for the shop counter, and insights that show lost walk-aways and which regulars to win back.', ms: 'Papan kerusi kosong secara langsung, tempahan dalam talian mengikut tukang gunting, papan kerusi untuk kaunter, dan analisis yang menunjukkan pelanggan yang pulang dan pelanggan tetap yang perlu dipanggil semula.' },
    url: 'demos/gunting-rambut/index.html',
    admin: 'demos/gunting-rambut/admin/index.html',
    image: 'images/gunting-rambut.webp'
  },
  {
    kind: 'demo',
    name: 'Dapur Mak Long',
    industry: { en: 'Malay family restaurant · Kampung Baru', ms: 'Restoran keluarga Melayu · Kampung Baru' },
    problem: { en: 'Regulars call to ask what lauk is left, tables are double-booked, and kenduri enquiries get lost in WhatsApp.', ms: 'Pelanggan tetap menelefon bertanya lauk apa yang tinggal, meja ditempah dua kali, dan pertanyaan kenduri hilang dalam WhatsApp.' },
    built: { en: 'Live "lauk hari ini" tray counter, table booking that knows the seats left, catering quotes with package minimums, and insights on dish waste, no-shows and the Ramadan dip.', ms: 'Kaunter dulang "lauk hari ini" secara langsung, tempahan meja yang tahu tempat yang tinggal, sebut harga katering dengan minimum pakej, dan analisis lauk terbuang, pelanggan tak datang dan penurunan Ramadan.' },
    url: 'demos/dapur-mak-long/index.html',
    admin: 'demos/dapur-mak-long/admin/index.html',
    image: 'images/dapur-mak-long.webp'
  },
  {
    kind: 'demo',
    name: 'Hana Bakehouse',
    industry: { en: 'Bakery · Shah Alam', ms: 'Kedai roti · Shah Alam' },
    problem: { en: 'Croissants sell out by 10 am while sourdough is thrown away, and cake orders arrive on days that are already full.', ms: 'Croissant habis sebelum 10 pagi sementara sourdough dibuang, dan tempahan kek masuk pada hari yang sudah penuh.' },
    built: { en: 'A live oven timeline showing what comes out next and what is left, cake pre-orders that respect daily capacity, and a bake-quantity table that tells the baker how many of each to make.', ms: 'Jadual oven langsung yang menunjukkan apa yang keluar seterusnya dan baki di rak, tempahan kek yang ikut kapasiti harian, dan jadual kuantiti bakar yang memberitahu berapa banyak setiap roti patut dibuat.' },
    url: 'demos/hana-bakehouse/index.html',
    admin: 'demos/hana-bakehouse/admin/index.html',
    image: 'images/hana-bakehouse.webp'
  },
  {
    kind: 'demo',
    name: 'Senyum Dental',
    industry: { en: 'Dental clinic · Bangsar', ms: 'Klinik pergigian · Bangsar' },
    problem: { en: 'Patients avoid the dentist because they fear the bill, and half of them never come back for their 6-month check-up.', ms: 'Pesakit mengelak doktor gigi kerana takut bil, dan separuh tidak kembali untuk pemeriksaan 6 bulan.' },
    built: { en: 'Every price on a printed-receipt list, booking by dentist with the next free slot up front, a recall list with ready WhatsApp messages, and insights on no-shows, plan acceptance and empty chair hours.', ms: 'Setiap harga dalam senarai gaya resit, tempahan mengikut doktor dengan slot terdekat di depan, senarai panggil semula dengan mesej WhatsApp sedia, dan analisis pesakit tak datang, penerimaan pelan rawatan dan jam kerusi kosong.' },
    url: 'demos/senyum-dental/index.html',
    admin: 'demos/senyum-dental/admin/index.html',
    image: 'images/senyum-dental.webp'
  },
  {
    kind: 'demo',
    name: 'Seri Ayu',
    industry: { en: 'Muslimah salon · Bangi', ms: 'Salon muslimah · Bangi' },
    problem: { en: 'Everyone wants a slot in the last two weeks before Raya, and regulars drift away between visits.', ms: 'Semua mahu slot dalam dua minggu terakhir sebelum Raya, dan pelanggan tetap hilang antara lawatan.' },
    built: { en: 'A Raya countdown with package slots left, booking by therapist and skill, a finish-and-rebook button that sends the next date on WhatsApp, and insights on the Raya rush, wedding season and lapsed regulars.', ms: 'Kiraan detik Raya dengan baki slot pakej, tempahan mengikut juruterapi dan kemahiran, butang selesai-dan-tempah-semula yang menghantar tarikh seterusnya di WhatsApp, dan analisis musim Raya, musim kahwin dan pelanggan tetap yang hilang.' },
    url: 'demos/seri-ayu/index.html',
    admin: 'demos/seri-ayu/admin/index.html',
    image: 'images/seri-ayu.webp'
  },
  {
    kind: 'demo',
    name: 'Pusat Tuisyen Cerdik',
    industry: { en: 'Tuition Centre · 2 branches', ms: 'Pusat Tuisyen · 2 cawangan' },
    problem: { en: 'Parents keep asking on WhatsApp for the timetable, fees and free seats.', ms: 'Ibu bapa asyik bertanya jadual, yuran dan tempat kosong di WhatsApp.' },
    built: { en: 'Live timetable per branch with seats left, clear fees, and trial-class sign-ups the owner manages in one admin panel.', ms: 'Jadual langsung setiap cawangan dengan tempat yang tinggal, yuran yang jelas, dan pendaftaran kelas percubaan yang diurus dalam satu panel admin.' },
    url: 'demos/pusat-cerdik/index.html',
    admin: 'demos/pusat-cerdik/admin/index.html',
    image: 'images/pusat-cerdik.webp'
  },
  {
    kind: 'demo',
    name: 'Serambi Coffee',
    industry: { en: 'Café & F&B', ms: 'Kafe & F&B' },
    problem: { en: 'Multi-branch café needs one place for menu, rewards and outlets.', ms: 'Kafe berbilang cawangan perlukan satu tempat untuk menu, ganjaran dan cawangan.' },
    built: { en: 'Menu, store locator, customer rewards and a multi-branch admin panel.', ms: 'Menu, pencari kedai, ganjaran pelanggan dan panel admin berbilang cawangan.' },
    url: 'demos/serambi-coffee/index.html',
    admin: 'demos/serambi-coffee/pages/admin/login.html',
    image: 'images/serambi-coffee.webp'
  },
  {
    kind: 'demo',
    name: 'Garing Express',
    industry: { en: 'Fast Food & Restaurant', ms: 'Makanan Segera & Restoran' },
    problem: { en: 'Promotions change weekly and every outlet needs its own page.', ms: 'Promosi bertukar setiap minggu dan setiap cawangan perlukan halaman sendiri.' },
    built: { en: 'Dynamic menu, outlet pages, promotions and a built-in analytics dashboard.', ms: 'Menu dinamik, halaman cawangan, promosi dan papan pemuka analitik.' },
    url: 'demos/garing-express/index.html',
    admin: 'demos/garing-express/admin/index.html',
    image: 'images/garing-express.webp'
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

  // ── Hero showcase: drag / swipe slider through the work ──
  const view = document.getElementById('heroView');
  if (!view) return;
  const list = items(), dots = document.getElementById('heroDots'), url = document.getElementById('heroUrl');
  const open = document.getElementById('heroOpen'), label = document.getElementById('heroLabel');
  view.innerHTML = `<div class="slides" id="heroSlides">${list.map((w, i) =>
    `<div class="slide"><img src="${esc(w.image)}" alt="${esc(w.name)}" draggable="false"${i ? ' loading="lazy"' : ''}/></div>`).join('')}</div>`;
  dots.innerHTML = list.map((w, i) => `<button aria-label="${esc(w.name)}" class="${i ? '' : 'on'}"></button>`).join('');
  const track = document.getElementById('heroSlides');
  let cur = 0, timer, lang = document.documentElement.lang === 'ms' ? 'ms' : 'en';
  const pick = v => (v && (v[lang] || v.en)) || '';
  function show(i, instant) {
    cur = (i + list.length) % list.length;
    track.style.transition = instant ? 'none' : '';
    track.style.transform = `translateX(${-cur * 100}%)`;
    dots.querySelectorAll('button').forEach((d, k) => d.classList.toggle('on', k === cur));
    const w = list[cur];
    url.textContent = slug(w);
    open.href = w.url;
    label.innerHTML = `<strong>${esc(w.name)}</strong><span>${esc(pick(w.industry))}</span>`;
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => show(cur + 1), 5000); };
  dots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { show([...dots.children].indexOf(b)); play(); } });
  document.getElementById('heroPrev').addEventListener('click', () => { show(cur - 1); play(); });
  document.getElementById('heroNext').addEventListener('click', () => { show(cur + 1); play(); });

  // Drag with mouse, swipe with finger
  let startX = null, dx = 0;
  view.addEventListener('pointerdown', e => {
    startX = e.clientX; dx = 0; clearInterval(timer);
    view.setPointerCapture(e.pointerId); view.classList.add('dragging');
    track.style.transition = 'none';
  });
  view.addEventListener('pointermove', e => {
    if (startX === null) return;
    dx = e.clientX - startX;
    const edge = (cur === 0 && dx > 0) || (cur === list.length - 1 && dx < 0) ? 0.35 : 1; // rubber-band at ends
    track.style.transform = `translateX(calc(${-cur * 100}% + ${dx * edge}px))`;
  });
  const end = () => {
    if (startX === null) return;
    view.classList.remove('dragging');
    const limit = view.offsetWidth * 0.15;
    const next = dx < -limit ? Math.min(cur + 1, list.length - 1) : dx > limit ? Math.max(cur - 1, 0) : cur;
    startX = null; show(next); play();
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);
  document.addEventListener('zed:lang', e => { lang = e.detail; show(cur, true); });
  show(0, true); play();
})();
