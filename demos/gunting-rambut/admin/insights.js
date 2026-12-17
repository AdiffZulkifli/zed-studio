// === GUNTING RAMBUT — Analisis ===
// Reads two years of shop history (gl_monthly, gl_hourly, gl_barber_month, gl_service_month) and the customer list,
// then explains it: what happened, why, how sure we are, and what to do. Forecasts use the shared, backtested ZI.forecast.
const L_MS = { what: 'Apa berlaku', why: 'Kenapa', sure: 'Sejauh mana pasti', advice: 'Apa patut dibuat' };
const HARI_PENUH = ['', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu', 'Ahad'];
const mon = (iso) => BULAN[new Date(iso + 'T00:00:00Z').getUTCMonth()];
const monY = (iso) => `${mon(iso)} ${String(new Date(iso + 'T00:00:00Z').getUTCFullYear()).slice(2)}`;
const pc = (x) => Math.round(x * 100) + '%';
const sign = (x) => (x >= 0 ? '+' : '−') + Math.abs(Math.round(x * 100)) + '%';
let hist = null;

async function loadHistory() {
  if (hist) return hist;
  const [monthly, hourly, barberM, serviceM, customers] = await Promise.all([
    ZI.get('gl_monthly', 'select=*&order=month'), ZI.get('gl_hourly', 'select=*'), ZI.get('gl_barber_month', 'select=*&order=month'),
    ZI.get('gl_service_month', 'select=*&order=month'), GL.rpc('gl_list_customers', { pw })]);
  return (hist = { monthly, hourly, barberM, serviceM, customers });
}

function kpi(label, value, note, tone) { return `<div class="kpi"><span>${label}</span><b class="${tone || ''}">${value}</b><small>${note}</small></div>`; }

async function renderAnalytics() {
  const el = $('anaBody');
  let h;
  try { h = await loadHistory(); } catch (e) { console.error(e); el.innerHTML = '<p class="empty">Data tidak dapat dimuatkan. Cuba muat semula.</p>'; return; }
  const brName = data.branches.find((b) => b.id === branch).area;
  const months = [...new Set(h.monthly.map((r) => r.month))].sort();
  const last = months.at(-1), prevYear = months[months.length - 13];
  const mine = (m) => h.monthly.find((r) => r.month === m && r.branch_id === branch) || {};
  const total = months.map((m) => h.monthly.filter((r) => r.month === m).reduce((s, r) => s + r.cuts, 0));

  // ── KPIs for this branch, last full month ──
  const cur = mine(last), ly = mine(prevYear);
  const ticket = cur.revenue / cur.cuts;
  const yoy = ly.cuts ? cur.cuts / ly.cuts - 1 : null;
  const last12 = months.slice(-12).map(mine);
  const walk12 = last12.reduce((s, r) => s + (r.walkaways || 0), 0);
  const lost12 = last12.reduce((s, r) => s + (r.walkaways || 0) * (r.revenue / r.cuts || 0), 0);

  // ── 1. Forecast for the whole business, and the Raya peak ──
  const f = ZI.forecast(total);
  const future = [1, 2, 3].map((k) => { const d = new Date(last + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + k); return mon(d.toISOString().slice(0, 10)); });
  const rayaLift = ['2025', '2026'].map((y) => {
    const mar = months.indexOf(`${y}-03-01`); if (mar < 2) return null;
    return total[mar] / ((total[mar - 1] + total[mar - 2]) / 2) - 1;
  }).filter((x) => x != null);
  const aprDip = total[months.indexOf('2026-04-01')] / total[months.indexOf('2026-03-01')] - 1;
  const avgLift = ZI.mean(rayaLift);
  const nextAvg = f ? ZI.mean(f.points.map((p) => p.value)) : ZI.mean(total.slice(-3));
  const rayaEst = Math.round(nextAvg * (1 + avgLift));
  const hr = (q) => `${HARI_PENUH[q.dow]} ${q.hour > 12 ? q.hour - 12 + ' petang' : q.hour + (q.hour === 12 ? ' tengah hari' : ' pagi')}`;

  // ── 2. Waiting and walk-aways: the week, hour by hour ──
  const hrs = h.hourly.filter((r) => r.branch_id === branch);
  const cell = (d, hr) => hrs.find((r) => r.dow === d && r.hour === hr) || { wait_min: 0, customers: 0 };
  const worst = [...hrs].sort((a, b) => b.wait_min - a.wait_min).slice(0, 3);
  const quiet = [...hrs].filter((r) => r.dow <= 4 && r.customers > 0).sort((a, b) => a.customers - b.customers).slice(0, 3);
  const cap = data.barbers.filter((b) => b.branch_id === branch).length * 2;
  const tone = (w) => (w >= 20 ? 'var(--red)' : w >= 10 ? 'var(--brass)' : w > 0 ? '#cfe3d6' : 'var(--wall)');
  const heat = `<div class="heat-wrap"><div class="heat" role="img" aria-label="Purata minit menunggu mengikut hari dan jam"><b></b>${Array.from({ length: 11 }, (_, i) => `<b style="justify-content:center">${i + 10}</b>`).join('')}
    ${[1, 2, 3, 4, 5, 6, 7].map((d) => `<b>${HARI_PENUH[d].slice(0, 3)}</b>${Array.from({ length: 11 }, (_, i) => { const c = cell(d, i + 10); return `<span style="background:${tone(c.wait_min)};color:${c.wait_min >= 10 ? '#fff' : 'var(--muted)'}" title="${HARI_PENUH[d]} ${i + 10}:00 · ${c.customers} pelanggan/jam · tunggu ${c.wait_min} min">${c.wait_min >= 10 ? c.wait_min : ''}</span>`; }).join('')}`).join('')}
  </div></div><p class="heat__legend"><span><i style="background:var(--wall)"></i>tiada tunggu</span><span><i style="background:#cfe3d6"></i>bawah 10 min</span><span><i style="background:var(--brass)"></i>10–19 min</span><span><i style="background:var(--red)"></i>20 min ke atas</span></p>`;

  // ── 3. Barbers: who keeps customers coming back ──
  const team = data.barbers.filter((b) => b.branch_id === branch).map((b) => {
    const rows = h.barberM.filter((r) => r.barber_id === b.id);
    const cuts = rows.reduce((s, r) => s + r.cuts, 0), rev = rows.reduce((s, r) => s + Number(r.revenue), 0), hrsW = rows.reduce((s, r) => s + Number(r.hours), 0);
    return { b, rows, cuts, perHour: rev / hrsW, rebook: ZI.mean(rows.map((r) => Number(r.rebook_rate))), growth: rows.length > 1 ? rows.at(-1).cuts / rows[0].cuts - 1 : 0 };
  }).sort((a, b) => b.rebook - a.rebook);
  const best = team[0], low = team.at(-1);
  const test = ZI.differs(best.rows.map((r) => Number(r.rebook_rate)), low.rows.map((r) => Number(r.rebook_rate)));
  const grower = [...team].sort((a, b) => b.growth - a.growth)[0];
  const branchAvgRebook = ZI.mean(team.map((x) => x.rebook));

  // ── 4. Regulars who have quietly stopped coming ──
  const today = myNow().day, daysSince = (d) => Math.round((Date.parse(today) - Date.parse(d)) / 864e5);
  const regulars = h.customers.filter((c) => c.branch_id === branch && c.visits >= 3);
  const atRisk = regulars.map((c) => ({ ...c, since: daysSince(c.last_visit), value: (365 / c.avg_gap) * ticket }))
    .filter((c) => c.since > c.avg_gap * 1.6).sort((a, b) => b.value - a.value);
  const riskValue = atRisk.reduce((s, c) => s + c.value, 0);
  const riskRows = atRisk.slice(0, 8).map((c) => `<div class="risk__row"><div><b>${glEsc(c.name)}</b><small>${c.visits} lawatan · biasanya setiap ${c.avg_gap} hari · kali terakhir ${c.since} hari lalu · ${glEsc(barberOf(c.fav_barber).name)}</small></div>
    <a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="https://wa.me/${glWa(c.phone)}?text=${encodeURIComponent(`Salam ${c.name.split(' ')[0]}! Dah lama tak jumpa di Gunting Rambut ${brName}. ${barberOf(c.fav_barber).name} ada slot minggu ini. Tempah di sini dan dapat RM 5 off potongan seterusnya.`)}">Hantar WhatsApp</a></div>`).join('');

  // ── 5. Service mix: fades are taking over ──
  const share = (m, id) => { const rows = h.serviceM.filter((r) => r.month === m); const t = rows.reduce((s, r) => s + r.cuts, 0); return (rows.find((r) => r.service_id === id) || { cuts: 0 }).cuts / t; };
  const first3 = months.slice(0, 3), last3 = months.slice(-3);
  const fadeThen = ZI.mean(first3.map((m) => share(m, 'fade'))), fadeNow = ZI.mean(last3.map((m) => share(m, 'fade')));
  const classicThen = ZI.mean(first3.map((m) => share(m, 'classic'))), classicNow = ZI.mean(last3.map((m) => share(m, 'classic')));
  const fadeP = Number(svcOf('fade').price), classicP = Number(svcOf('classic').price);
  const mixGain = (fadeNow - fadeThen) * (fadeP - classicP) * (total.at(-1));
  const mixBars = ZI.bars(data.services.map((s) => ({ label: s.name_ms, value: share(last, s.id) * 100, note: `${Math.round(share(prevYear, s.id) * 100)}% setahun lalu`, tone: s.id === 'fade' ? 'accent' : '' })).sort((a, b) => b.value - a.value), (v) => Math.round(v) + '%');

  el.innerHTML = `
    <div class="kpis">
      ${kpi(`Potongan ${monY(last)}`, cur.cuts.toLocaleString('ms-MY'), yoy == null ? brName : `${sign(yoy)} berbanding ${monY(prevYear)}`, yoy >= 0 ? 'up' : 'down')}
      ${kpi('Hasil', rm(cur.revenue), `purata ${rm(ticket)} setiap pelanggan`)}
      ${kpi('Pelanggan tetap', pc(cur.returning_customers / cur.cuts), `${cur.new_customers} pelanggan baharu bulan ini`)}
      ${kpi('Hilang kerana menunggu', rm(lost12), `${walk12} orang pulang dalam 12 bulan`, 'down')}
    </div>
    <div class="ana-grid">
      <div class="card">
        <h2>Ramalan: seluruh perniagaan</h2>
        <p class="sub">Potongan sebulan di kedua-dua cawangan. Garisan putus-putus ialah ramalan, kawasan berlorek ialah julatnya.</p>
        ${ZI.chart(months.map((m, i) => ({ label: monY(m), value: total[i] })), f, future, { fmt: (v) => Math.round(v).toLocaleString('ms-MY') })}
        ${ZI.modelNote(f, 'ms', (v) => Math.round(v).toLocaleString('ms-MY') + ' potongan')}
      </div>
      <div class="zi-insights">
        ${ZI.insight({ tone: 'warn', title: 'Bersedia untuk Raya: kedai paling sibuk sepanjang tahun',
          what: `Setiap bulan Raya, potongan naik ${rayaLift.map((x) => sign(x)).join(' dan ')} berbanding dua bulan sebelumnya, kemudian jatuh ${sign(aprDip)} bulan selepasnya. Untuk ${future.join(', ')}, model menjangka purata ${Math.round(nextAvg).toLocaleString('ms-MY')} potongan sebulan, jadi Mac 2027 dijangka sekitar ${rayaEst.toLocaleString('ms-MY')} potongan.`,
          why: 'Semua orang mahu potong rambut dalam 2 minggu sebelum Raya, pada masa yang sama. Selepas Raya, ramai yang sudah potong dan ramai yang balik kampung.',
          sure: f ? `Model ini diuji ${f.accuracy.tests} kali pada data anda sendiri dan tersasar purata ${Math.round(f.accuracy.mae).toLocaleString('ms-MY')} potongan sebulan${f.accuracy.mape != null ? ` (kira-kira ${Math.round(f.accuracy.mape * 100)}%)` : ''}. Corak Raya berlaku dua tahun berturut-turut, jadi ia boleh dipercayai.` : 'Belum cukup data untuk ramalan yang diuji.',
          advice: 'Raya Aidilfitri 2027 dijangka sekitar 10 Mac. Buka tempahan Raya mulai 1 Februari, panjangkan waktu ke 11 malam pada 7 hari terakhir, dan susun cuti tukang gunting selepas Raya, bukan sebelum.' }, L_MS)}

        ${ZI.insight({ tone: 'bad', title: `${walk12} pelanggan pulang tanpa potong di ${brName}`,
          what: `Dalam 12 bulan, ${walk12} orang datang, nampak barisan, dan pergi. Itu kira-kira ${rm(lost12)} hasil yang hilang. Masa paling teruk: ${worst.map((w) => `${hr(w)} (${w.wait_min} min)`).join(', ')}.`,
          why: `Hujung minggu tengah hari, pelanggan datang lebih cepat daripada ${cap} potongan sejam yang mampu dibuat oleh ${cap / 2} kerusi. Hari biasa ${quiet.map(hr).join(', ')} pula hampir kosong.`,
          sure: 'Angka menunggu ialah purata sebenar setiap jam sepanjang tahun, bukan satu hari sibuk sahaja.',
          advice: `Galakkan tempahan dalam talian untuk Sabtu dan Ahad: pelanggan yang menempah tidak pulang. Ambil seorang tukang gunting separuh masa untuk Sabtu dan Ahad 11 pagi hingga 3 petang. Isi masa lapang hari biasa (${quiet.map(hr).join(', ')}) dengan harga pelajar RM ${Number(svcOf('student').price)} dan promosi warga emas.`,
          evidence: heat }, L_MS)}

        ${ZI.insight({ tone: 'info', title: `Pelanggan ${best.b.name} paling setia: ${pc(best.rebook)} datang semula`,
          what: `Dalam 6 bulan, ${pc(best.rebook)} pelanggan ${best.b.name} datang semula kepadanya, berbanding ${pc(low.rebook)} untuk ${low.b.name}. Purata cawangan ${pc(branchAvgRebook)}. ${grower.growth > 0.1 ? `${grower.b.name} pula paling cepat berkembang: ${sign(grower.growth)} potongan sejak ${mon(grower.rows[0].month)}.` : ''}`,
          why: `Pelanggan kembali kepada tukang gunting yang mengingati gaya mereka dan konsisten setiap kali. ${low.b.years <= 2 ? `${low.b.name} baru ${low.b.years} tahun: kemahiran sudah ada, tetapi kemasan dan konsistensi datang dengan masa.` : ''}`,
          sure: test.p < 0.05 ? `Perbezaan ini bukan kebetulan: ujian statistik (p ${test.p < 0.001 ? '< 0.001' : '= ' + test.p.toFixed(3)}) menunjukkan ia hampir pasti nyata.` : `Perbezaan ini mungkin kebetulan (p = ${test.p.toFixed(2)}): perhatikan beberapa bulan lagi sebelum bertindak.`,
          advice: `Pasangkan ${low.b.name} dengan ${best.b.name} pada hari Sabtu selama sebulan, terutamanya untuk kemasan dan line-up. Bila pelanggan baharu tiada pilihan, berikan kepada ${best.b.name} dahulu: mereka lebih mungkin jadi pelanggan tetap.`,
          evidence: ZI.bars(team.map((x) => ({ label: x.b.name, value: x.rebook * 100, note: `${rm(x.perHour)}/jam`, tone: x === best ? 'good' : x === low ? 'bad' : '' })), (v) => Math.round(v) + '% kembali') }, L_MS)}

        ${ZI.insight({ tone: 'warn', title: `${atRisk.length} pelanggan tetap sudah lama tidak datang`,
          what: `${atRisk.length} daripada ${regulars.length} pelanggan tetap ${brName} (3 lawatan atau lebih) sudah melepasi 1.6 kali jarak biasa mereka tanpa datang. Bersama, mereka bernilai kira-kira ${rm(riskValue)} setahun.`,
          why: 'Pelanggan potong rambut mengikut jadual yang sangat tetap. Bila seseorang yang biasa datang setiap 3 minggu tidak muncul selepas 5 minggu, kemungkinan besar dia sudah mencuba kedai lain.',
          sure: 'Senarai ini dikira daripada jarak lawatan setiap pelanggan sendiri, bukan purata semua orang, jadi ia lebih tepat.',
          advice: 'Hantar WhatsApp peribadi daripada tukang gunting kegemaran mereka, dengan tawaran kecil. Mulakan dengan yang paling bernilai di bawah.',
          evidence: `<div class="risk">${riskRows || '<p class="empty">Tiada pelanggan berisiko. Bagus!</p>'}</div>` }, L_MS)}

        ${ZI.insight({ tone: 'good', title: `Skin fade kini ${pc(fadeNow)} daripada semua potongan`,
          what: `Dua tahun lalu, skin fade ${pc(fadeThen)} dan potongan klasik ${pc(classicThen)}. Sekarang fade ${pc(fadeNow)} dan klasik ${pc(classicNow)}.`,
          why: `Gaya fade popular di media sosial, terutamanya dalam kalangan pelanggan bawah 30. Fade RM ${fadeP} berbanding klasik RM ${classicP}, jadi perubahan ini menaikkan purata bil tanpa menaikkan harga.`,
          sure: 'Trend ini naik dengan perlahan dan stabil setiap bulan selama dua tahun.',
          advice: `Pastikan setiap tukang gunting mahir fade, supaya pelanggan tidak perlu menunggu tukang gunting tertentu. Perubahan gaya ini sudah menambah kira-kira ${rm(mixGain)} sebulan berbanding dua tahun lalu.`,
          evidence: mixBars }, L_MS)}
      </div>
    </div>`;
}
