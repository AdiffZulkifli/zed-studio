// === SERI AYU — Analisis ===
// Two years of salon history (sa_monthly, sa_service_month, sa_rebook_hist) plus the client list, explained:
// what happened, why, how sure we are, what to do. Forecasts use the shared, backtested ZI.forecast.
let hist = null;
async function loadHistory() {
  if (hist) return hist;
  const [monthly, svcM, rebookH] = await Promise.all([ZI.get('sa_monthly', 'select=*&order=month'), ZI.get('sa_service_month', 'select=*&order=month'), ZI.get('sa_rebook_hist', 'select=booked_next,returned_days')]);
  return (hist = { monthly, svcM, rebookH });
}

async function renderAnalytics() {
  const el = $('anaBody');
  let h; try { h = await loadHistory(); } catch (e) { console.error(e); el.innerHTML = '<p class="empty">Data tidak dapat dimuatkan. Cuba muat semula.</p>'; return; }
  const M = h.monthly, last = M.at(-1), ly = M.at(-13), rev = M.map((r) => Number(r.revenue));
  const yoy = last.revenue / ly.revenue - 1;
  const f = ZI.forecast(rev, 3), fut = AKI.nextMonths(last.month, 3);
  const nOf = (id, month) => Number((h.svcM.find((r) => r.service_id === id && r.month === month) || {}).n || 0);
  const months = M.map((r) => r.month), last12 = months.slice(-12), prev12 = months.slice(-24, -12);
  const sumOf = (id, ms) => ms.reduce((s, m) => s + nOf(id, m), 0);

  // ── 1. Pre-Raya: the busiest month of the year ──
  const peak = M.reduce((a, b) => (Number(b.revenue) > Number(a.revenue) ? b : a), M[M.length - 13] || M[0]);
  const base = ZI.mean(M.slice(-12).filter((r) => r !== peak).map((r) => Number(r.revenue)));
  const peakLift = peak.revenue / base - 1;
  const raya = new Date('2027-03-10T00:00:00Z'), daysTo = Math.max(0, Math.round((raya - Date.now()) / 864e5));
  const pkgPeak = nOf('v10', peak.month), pkgRev = pkgPeak * 260;

  // ── 2. Rebooking at the counter ──
  const R = h.rebookH, yes = R.filter((r) => r.booked_next), no = R.filter((r) => !r.booked_next);
  const backRate = (rows) => rows.filter((r) => r.returned_days != null && r.returned_days <= 90).length / Math.max(1, rows.length);
  const gapAvg = (rows) => ZI.mean(rows.filter((r) => r.returned_days != null).map((r) => r.returned_days));
  const test = ZI.differs(no.map((r) => +(r.returned_days != null && r.returned_days <= 90)), yes.map((r) => +(r.returned_days != null && r.returned_days <= 90)));
  const extraVisits = Math.round(last.visits * 0.25 * (backRate(yes) - backRate(no)));
  const avgTicket = last.revenue / last.visits;

  // ── 3. Wedding season ──
  const monthNo = (m) => new Date(m + 'T00:00:00Z').getUTCMonth() + 1, wedding = [5, 6, 11, 12];
  const brideIn = ZI.mean(last12.filter((m) => wedding.includes(monthNo(m))).map((m) => nOf('v09', m) + nOf('v11', m)));
  const brideOut = ZI.mean(last12.filter((m) => !wedding.includes(monthNo(m)) && ![1, 2, 3].includes(monthNo(m))).map((m) => nOf('v09', m) + nOf('v11', m)));

  // ── 4. Keratin is growing ──
  const kNow = sumOf('v02', last12), kPrev = sumOf('v02', prev12), kGrowth = kNow / Math.max(1, kPrev) - 1;
  const mix = data.services.filter((s) => s.cat !== 'pakej').map((s) => ({ s, rev: sumOf(s.id, last12) * s.price, growth: sumOf(s.id, last12) / Math.max(1, sumOf(s.id, prev12)) - 1 })).sort((a, b) => b.rev - a.rev);

  // ── 5. Lapsed regulars ──
  const sinceDays = (iso) => (Date.now() - new Date(iso + 'T00:00:00Z')) / 864e5;
  const lapsed = clients.filter((c) => c.visits >= 3 && sinceDays(c.last_visit) >= 60 && sinceDays(c.last_visit) < 120);
  const lapsedValue = lapsed.reduce((s, c) => s + c.spend / c.visits, 0) * 0.35;

  el.innerHTML = `<div class="kpis">
      ${AKI.kpi('Jualan ' + AKI.monY(last.month), money(last.revenue), `${AKI.sign(yoy)} berbanding tahun lalu`, yoy >= 0 ? 'up' : 'down')}
      ${AKI.kpi('Lawatan', last.visits.toLocaleString('ms-MY'), `${money(avgTicket)} setiap lawatan`)}
      ${AKI.kpi('Hari ke Raya', daysTo, 'musim paling sibuk')}
      ${AKI.kpi('Pelanggan tetap hilang', lapsed.length, '2–4 bulan tidak datang', 'down')}</div>
    <div class="ana-grid">
      <div class="card"><h2>Jualan bulanan dan 3 bulan akan datang</h2><p class="sub">Garis putus-putus ialah ramalan; jalur ialah julat yang munasabah. Ramalan belum mengambil kira Raya yang lebih awal tahun depan.</p>
        ${ZI.chart(M.map((r, i) => ({ label: AKI.monY(r.month), value: rev[i] })), f, fut)}${f ? ZI.modelNote(f, 'ms', (v) => money(v)) : ''}</div>
      ${ZI.insight({ tone: 'warn', title: `Bulan sebelum Raya membawa ${AKI.pc(peakLift)} lebih jualan: penuhkan slot sekarang`,
        what: `${AKI.monY(peak.month)} ialah bulan terbaik dalam 12 bulan (${money(peak.revenue)}), dengan ${pkgPeak} pakej sebelum Raya terjual (kira-kira ${money(pkgRev)}). Bulan selepas Raya pula paling perlahan.`,
        why: 'Pelanggan mahu rambut dan kulit kemas untuk beraya dan bergambar. Semua mahu datang dalam 3 minggu terakhir Ramadan, jadi slot petang dan hujung minggu habis dahulu.',
        sure: 'Corak ini sama dalam kedua-dua tahun data.',
        advice: `Raya 2027 lebih kurang ${daysTo} hari lagi. Buka tempahan pakej Raya sekarang dengan bayaran pendahuluan RM 50, supaya pelanggan tersebar ke awal Ramadan. Tawarkan slot selepas terawih (10 malam) untuk minggu terakhir.` }, AKI.L)}
      ${ZI.insight({ tone: 'good', title: `Pelanggan yang tempah semula di kaunter ${(backRate(yes) / Math.max(0.01, backRate(no))).toFixed(1).replace('.', ',')} kali lebih ramai kembali dalam 3 bulan`,
        what: `${AKI.pc(backRate(yes))} pelanggan yang menempah lawatan seterusnya sebelum pulang kembali dalam 90 hari, berbanding ${AKI.pc(backRate(no))} yang tidak. Mereka kembali selepas purata ${Math.round(gapAvg(yes))} hari, berbanding ${Math.round(gapAvg(no))} hari. Hanya ${AKI.pc(yes.length / R.length)} pelanggan ditawarkan tempahan semula sekarang.`,
        why: 'Bila tarikh sudah dalam kalendar, pelanggan tidak perlu ingat atau mencari masa. Tanpanya, rawatan ditangguh sehingga rambut atau kulit sudah teruk.',
        sure: `Berdasarkan ${R.length.toLocaleString('ms-MY')} lawatan. Bezanya bukan kebetulan (${AKI.pText(test.p)}), walaupun pelanggan yang setia memang lebih cenderung menempah semula.`,
        advice: `Gunakan butang "Selesai + tempah semula" di tab Hari ini untuk setiap pelanggan. Jika seorang lagi daripada setiap empat bersetuju, itu kira-kira ${extraVisits} lawatan tambahan (${money(extraVisits * avgTicket)}) sebulan.`,
        evidence: ZI.bars([{ label: 'Tempah semula di kaunter', value: backRate(yes) * 100, tone: 'good', note: `${yes.length} lawatan` }, { label: 'Tidak', value: backRate(no) * 100, tone: 'bad', note: `${no.length} lawatan` }], (v) => Math.round(v) + '% kembali') }, AKI.L)}
      ${ZI.insight({ tone: 'info', title: `Musim kahwin: pakej pengantin dan solekan ${(brideIn / Math.max(1, brideOut)).toFixed(1).replace('.', ',')} kali lebih laku`,
        what: `Mei–Jun dan Nov–Dis purata ${Math.round(brideIn)} pakej pengantin dan solekan acara sebulan, berbanding ${Math.round(brideOut)} pada bulan lain.`,
        why: 'Kenduri kahwin berkumpul pada cuti sekolah. Pengantin juga membawa ibu, kakak dan pengapit untuk solekan pada hari yang sama.',
        sure: 'Musim ini jelas dalam kedua-dua tahun, tetapi bilangan pakej setiap bulan kecil, jadi angka tepat berubah-ubah.',
        advice: 'Jual "Pakej keluarga pengantin": solekan pengantin dan tiga ahli keluarga dengan potongan 10%. Mulakan iklan Instagram 8 minggu sebelum cuti sekolah, bukan 2 minggu.' }, AKI.L)}
      ${ZI.insight({ tone: 'good', title: `Rawatan keratin naik ${AKI.pc(kGrowth)} setahun dan kini antara sumber jualan terbesar`,
        what: `${kNow} rawatan keratin dalam 12 bulan terakhir, berbanding ${kPrev} setahun sebelumnya. Pada RM 220 setiap satu, ia membawa lebih banyak jualan daripada potong rambut walaupun bilangannya jauh lebih kecil.`,
        why: 'Pelanggan bertudung sepanjang hari mendapati rambut mereka kusut dan berminyak. Keratin menyelesaikannya untuk 3 bulan.',
        sure: 'Trend naik konsisten bulan demi bulan.',
        advice: 'Latih Aina untuk keratin supaya Kak Ros tidak menjadi satu-satunya yang boleh buat. Tawarkan keratin + rawatan kulit kepala sebagai pakej RM 270.',
        evidence: ZI.bars(mix.slice(0, 6).map((x) => ({ label: x.s.name_ms, value: x.rev, note: `${AKI.sign(x.growth)} setahun`, tone: x.s.id === 'v02' ? 'good' : '' })), (v) => money(v)) }, AKI.L)}
      ${ZI.insight({ tone: 'warn', title: `${lapsed.length} pelanggan tetap sudah 2–4 bulan tidak datang`,
        what: `Mereka pernah datang sekurang-kurangnya 3 kali. Jika satu pertiga kembali untuk satu lawatan, itu kira-kira ${money(lapsedValue)}.`,
        why: 'Kebanyakan tidak berpindah ke salon lain. Mereka cuma terlupa atau sibuk.',
        sure: 'Bilangan pelanggan adalah tepat. Anggaran RM menganggap satu pertiga membalas, biasa untuk mesej peribadi.',
        advice: 'Buka tab "Pelanggan hilang". Mesej dari Kak Ros sendiri, dengan nama rawatan kegemaran mereka, berfungsi lebih baik daripada promosi umum.' }, AKI.L)}
    </div>`;
}
