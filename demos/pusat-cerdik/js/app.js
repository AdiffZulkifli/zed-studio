// === PUSAT TUISYEN CERDIK — public site ===
const T = {
  ms: {
    brandSub: 'Pusat Tuisyen', navTimetable: 'Jadual', navFees: 'Yuran', navTeachers: 'Guru', navBranches: 'Cawangan', navCta: 'Kelas percubaan',
    heroNote: 'Shah Alam · Bangi · sejak 2014', heroT1: 'Kelas kecil.', heroT2: 'Guru yang kenal', heroT3: 'nama anak anda.',
    heroSub: 'Maksimum 12 pelajar sekelas, dari Tahun 4 hingga SPM. Anak anda tidak akan tenggelam di belakang kelas.',
    heroCta: 'Daftar kelas percubaan percuma', heroCta2: 'Lihat jadual', reportHead: 'Kad laporan kami',
    subjTitle: 'Subjek yang kami ajar', ttTitle: 'Jadual kelas',
    ttSub: 'Pilih cawangan dan tahap. Tempat yang tinggal dikemas kini oleh pusat setiap hari.',
    allLevels: 'Semua tahap', seatsLeft: n => `${n} tempat lagi`, full: 'Penuh', noClasses: 'Tiada kelas untuk pilihan ini.',
    feesTitle: 'Yuran yang jelas', feesSub: 'Tiada caj tersembunyi. Yuran pendaftaran RM 30 sekali sahaja.', popular: 'Paling popular',
    teachTitle: 'Kenali guru kami', years: n => `${n} tahun mengajar`,
    brTitle: 'Dua cawangan, satu standard', directions: 'Arah ke sini →', call: 'Telefon',
    faqTitle: 'Soalan ibu bapa', regTitle: 'Cuba satu kelas, percuma.',
    regSub: 'Isi borang ini dan kami akan WhatsApp anda untuk tetapkan masa. Tiada komitmen.',
    regDemo: 'Ini laman demo: jangan masukkan maklumat sebenar. Data demo dipadam setiap malam.',
    fParent: 'Nama ibu/bapa', fPhone: 'No. telefon', fChild: 'Nama anak', fLevel: 'Tahap', fBranch: 'Cawangan',
    fSubjects: 'Subjek (pilih satu atau lebih)', fSubmit: 'Hantar pendaftaran',
    regOk: 'Terima kasih! Pendaftaran diterima. (Demo: anda boleh lihatnya dalam panel admin.)',
    regErr: 'Sila isi nama dan nombor telefon.', phoneErr: 'Sila masukkan nombor telefon yang sah, contoh 012-345 6789.', dayPick: 'Pilih hari', regFail: 'Maaf, tidak dapat dihantar. Cuba lagi.',
    footLine: 'Kelas kecil, keputusan besar.', footAdmin: 'Log masuk admin', lang: 'EN',
    days: ['', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu', 'Ahad'],
    level: c => c.startsWith('P') ? `Tahun ${c.slice(1)}` : `Tingkatan ${c.slice(1)}`,
    waText: 'Hai Zed Studio, saya lihat demo Pusat Tuisyen Cerdik dan nak laman web macam ini.',
    faq: [
      ['Berapa ramai pelajar dalam satu kelas?', 'Maksimum 12. Bila kelas penuh, kami buka kelas baharu dan bukan menambah kerusi.'],
      ['Boleh cuba dulu sebelum daftar?', 'Boleh. Kelas percubaan pertama percuma untuk setiap subjek.'],
      ['Bagaimana saya tahu perkembangan anak?', 'Laporan ringkas dihantar melalui WhatsApp setiap bulan, termasuk markah ujian kelas.'],
      ['Ada kelas dalam talian?', 'Kelas utama secara bersemuka. Kelas ganti dalam talian disediakan jika anak tidak dapat hadir.']
    ]
  },
  en: {
    brandSub: 'Tuition Centre', navTimetable: 'Timetable', navFees: 'Fees', navTeachers: 'Teachers', navBranches: 'Branches', navCta: 'Trial class',
    heroNote: 'Shah Alam · Bangi · since 2014', heroT1: 'Small classes.', heroT2: 'Teachers who know', heroT3: 'your child by name.',
    heroSub: 'At most 12 students per class, from Year 4 to SPM. Your child never gets lost at the back of the room.',
    heroCta: 'Book a free trial class', heroCta2: 'See the timetable', reportHead: 'Our report card',
    subjTitle: 'Subjects we teach', ttTitle: 'Class timetable',
    ttSub: 'Choose a branch and level. Seats left are updated by the centre every day.',
    allLevels: 'All levels', seatsLeft: n => n === 1 ? '1 seat left' : `${n} seats left`, full: 'Full', noClasses: 'No classes for this selection.',
    feesTitle: 'Clear, simple fees', feesSub: 'No hidden charges. A one-time RM 30 registration fee.', popular: 'Most popular',
    teachTitle: 'Meet our teachers', years: n => `${n} years teaching`,
    brTitle: 'Two branches, one standard', directions: 'Get directions →', call: 'Call',
    faqTitle: 'Parents ask', regTitle: 'Try one class, free.',
    regSub: 'Fill in this form and we will WhatsApp you to set a time. No commitment.',
    regDemo: 'This is a demo site: do not enter real details. Demo data is deleted every night.',
    fParent: "Parent's name", fPhone: 'Phone number', fChild: "Child's name", fLevel: 'Level', fBranch: 'Branch',
    fSubjects: 'Subjects (choose one or more)', fSubmit: 'Send registration',
    regOk: 'Thank you! Registration received. (Demo: you can see it in the admin panel.)',
    regErr: 'Please fill in a name and phone number.', phoneErr: 'Please enter a valid phone number, e.g. 012-345 6789.', dayPick: 'Choose a day', regFail: 'Sorry, it could not be sent. Please try again.',
    footLine: 'Small classes, big results.', footAdmin: 'Admin login', lang: 'BM',
    days: ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    level: c => c.startsWith('P') ? `Year ${c.slice(1)}` : `Form ${c.slice(1)}`,
    waText: 'Hi Zed Studio, I saw the Pusat Tuisyen Cerdik demo and want a website like this.',
    faq: [
      ['How many students are in a class?', 'At most 12. When a class fills up we open a new one instead of adding chairs.'],
      ['Can we try before registering?', 'Yes. The first trial class is free for every subject.'],
      ['How will I know how my child is doing?', 'A short report is sent on WhatsApp every month, including class test marks.'],
      ['Are there online classes?', 'Main classes are face to face. Online replacement classes are available if your child misses one.']
    ]
  }
};
const LEVELS = ['P4', 'P5', 'P6', 'F1', 'F2', 'F3', 'F4', 'F5'];

let lang = 'ms';
try { lang = localStorage.getItem('pc_lang') || 'ms'; } catch (e) {}
let data = null;
const view = { branch: null, level: '', day: null };
const $ = id => document.getElementById(id);
const t = () => T[lang];
const pick = (row, f) => row[`${f}_${lang}`] || row[`${f}_ms`] || '';

function applyStatic() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(el => {
    const v = t()[el.dataset.t];
    if (typeof v === 'string') el.textContent = v;
  });
  $('lang').textContent = t().lang;
  $('waFloat').href = `https://wa.me/${data?.settings?.whatsapp || '601163293004'}?text=${encodeURIComponent(t().waText)}`;
  if (window.DemoKit) DemoKit.setLang(lang); // keep the Zed Studio ribbon in the same language
}

function subjectName(id) {
  const s = data.subjects.find(x => x.id === id);
  return s ? pick(s, 'name') : id;
}

function renderResults() {
  $('results').innerHTML = data.results.map(r =>
    `<div><dt>${pcEsc(r.value)}</dt><dd>${pcEsc(pick(r, 'label'))}</dd></div>`).join('');
}

function renderAnnouncements() {
  const a = data.announcements.find(x => x.pinned) || data.announcements[0];
  const el = $('announcements');
  if (!a) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="wrap notice-strip__in"><span class="pin">📌</span><strong>${pcEsc(pick(a, 'title'))}</strong><span>${pcEsc(pick(a, 'body'))}</span></div>`;
}

function renderSubjects() {
  $('subjects').innerHTML = data.subjects.map(s => {
    const [from, to] = (s.levels || '').split('-');
    const range = from && to ? `${t().level(from)} – ${t().level(to)}` : '';
    return `<li><span class="subjects__name">${pcEsc(pick(s, 'name'))}</span><span class="subjects__lv">${pcEsc(range)}</span></li>`;
  }).join('');
}

function renderFilters() {
  if (!view.branch) view.branch = data.branches[0]?.id;
  $('fBranch').innerHTML = data.branches.map(b =>
    `<button role="tab" aria-selected="${b.id === view.branch}" data-b="${pcEsc(b.id)}">${pcEsc(b.area)}</button>`).join('');
  $('fLevel').innerHTML = `<option value="">${t().allLevels}</option>` +
    LEVELS.map(l => `<option value="${l}"${l === view.level ? ' selected' : ''}>${t().level(l)}</option>`).join('');
}

function renderTimetable() {
  const rows = data.classes.filter(c => c.branch_id === view.branch && (!view.level || c.level === view.level));
  if (!rows.length) { $('timetable').innerHTML = `<p class="empty">${t().noClasses}</p>`; return; }
  const byDay = {};
  rows.forEach(c => (byDay[c.day] = byDay[c.day] || []).push(c));
  const days = Object.keys(byDay).sort();
  if (!days.includes(view.day)) view.day = days[0];
  // On phones only one day shows at a time; these tabs pick it (hidden on wider screens).
  const tabs = `<div class="daytabs" role="tablist" aria-label="${t().dayPick}">${days.map(d =>
    `<button type="button" role="tab" aria-selected="${d === view.day}" data-d="${d}">${t().days[d]}</button>`).join('')}</div>`;
  $('timetable').innerHTML = tabs + days.map(d => `
    <div class="day${d === view.day ? ' day--on' : ''}">
      <h3 class="day__name">${t().days[d]}</h3>
      ${byDay[d].map(c => {
        const left = Math.max(0, (c.seats_total || 0) - (c.seats_taken || 0));
        const teacher = data.teachers.find(x => x.id === c.teacher_id);
        return `<article class="slot${left === 0 ? ' slot--full' : ''}">
          <p class="slot__time">${pcEsc(c.start_time)}–${pcEsc(c.end_time)}</p>
          <p class="slot__subj">${pcEsc(subjectName(c.subject_id))}</p>
          <p class="slot__meta">${t().level(c.level)}${teacher ? ' · ' + pcEsc(teacher.name) : ''}</p>
          <p class="slot__seats">${left === 0 ? t().full : t().seatsLeft(left)}</p>
        </article>`;
      }).join('')}
    </div>`).join('');
}

function renderFees() {
  $('fees').innerHTML = data.fees.map(f => `
    <article class="fee${f.highlight ? ' fee--hl' : ''}">
      ${f.highlight ? `<span class="fee__tag">${t().popular}</span>` : ''}
      <h3>${pcEsc(pick(f, 'label'))}</h3>
      <p class="fee__price">RM ${Number(f.price).toLocaleString('en-MY')}<small> / ${pcEsc(pick(f, 'per'))}</small></p>
      <p class="fee__note">${pcEsc(pick(f, 'note'))}</p>
    </article>`).join('');
}

function renderTeachers() {
  $('teachers').innerHTML = data.teachers.map(p => `
    <article class="teacher">
      <span class="teacher__avatar" aria-hidden="true">${pcEsc(p.initials)}</span>
      <div>
        <h3>${pcEsc(p.name)}</h3>
        <p class="teacher__subj">${(p.subjects || '').split(',').map(s => pcEsc(subjectName(s.trim()))).join(' · ')}</p>
        <p class="teacher__bio">${pcEsc(pick(p, 'bio'))}</p>
        ${p.years ? `<p class="teacher__yrs">${t().years(p.years)}</p>` : ''}
      </div>
    </article>`).join('');
}

function renderBranches() {
  $('branches').innerHTML = data.branches.map(b => `
    <article class="branch">
      <p class="note">${pcEsc(b.area)}</p>
      <h3>${pcEsc(b.name)}</h3>
      <p>${pcEsc(b.address)}</p>
      <p class="branch__hours">${pcEsc(pick(b, 'hours'))}</p>
      <div class="branch__links">
        <a href="${pcEsc(b.map_url)}" target="_blank" rel="noopener">${t().directions}</a>
        <a href="tel:${pcEsc((b.phone || '').replace(/\s/g, ''))}">${t().call} ${pcEsc(b.phone)}</a>
      </div>
    </article>`).join('');
}

function renderFaq() {
  $('faq').innerHTML = t().faq.map(([q, a]) => `<details><summary>${pcEsc(q)}</summary><p>${pcEsc(a)}</p></details>`).join('');
}

function renderForm() {
  $('regLevel').innerHTML = LEVELS.map(l => `<option value="${l}">${t().level(l)}</option>`).join('');
  $('regBranch').innerHTML = data.branches.map(b => `<option value="${pcEsc(b.id)}">${pcEsc(b.area)}</option>`).join('');
  $('regSubjects').innerHTML = data.subjects.map(s =>
    `<label class="chip"><input type="checkbox" value="${pcEsc(s.id)}"/><span>${pcEsc(pick(s, 'name'))}</span></label>`).join('');
}

function renderAll() {
  applyStatic(); renderResults(); renderAnnouncements(); renderSubjects();
  renderFilters(); renderTimetable(); renderFees(); renderTeachers(); renderBranches(); renderFaq(); renderForm();
}

// ── Events ──
$('lang').addEventListener('click', () => {
  lang = lang === 'ms' ? 'en' : 'ms';
  try { localStorage.setItem('pc_lang', lang); } catch (e) {}
  renderAll();
});
$('fBranch').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  view.branch = b.dataset.b; renderFilters(); renderTimetable();
});
$('timetable').addEventListener('click', e => {
  const b = e.target.closest('.daytabs button'); if (!b) return;
  view.day = b.dataset.d; renderTimetable();
});
$('fLevel').addEventListener('change', e => { view.level = e.target.value; renderTimetable(); });
$('burger').addEventListener('click', () => $('nav').classList.toggle('open'));
$('nav').addEventListener('click', e => { if (e.target.tagName === 'A') $('nav').classList.remove('open'); });

$('regForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, msg = $('regMsg');
  const row = {
    parent_name: f.parent_name.value.trim(), phone: f.phone.value.trim(), child_name: f.child_name.value.trim(),
    level: f.level.value, branch_id: f.branch_id.value,
    subjects: [...f.querySelectorAll('#regSubjects input:checked')].map(i => i.value).join(',')
  };
  if (!row.parent_name || !row.phone) { msg.textContent = t().regErr; msg.className = 'form__msg err'; return; }
  if (!/^(\+?60|0)1\d{8,9}$/.test(row.phone.replace(/[\s-]/g, ''))) { msg.textContent = t().phoneErr; msg.className = 'form__msg err'; f.phone.focus(); return; }
  const btn = f.querySelector('button'); btn.disabled = true;
  try {
    await PC.insert('pc_registrations', row);
    msg.textContent = t().regOk; msg.className = 'form__msg ok'; f.reset();
  } catch (err) {
    console.error(err); msg.textContent = t().regFail; msg.className = 'form__msg err';
  } finally { btn.disabled = false; }
});

// ── Load ──
PC.loadAll().then(d => { data = d; renderAll(); document.body.classList.add('ready'); })
  .catch(err => { console.error(err); applyStatic(); });
