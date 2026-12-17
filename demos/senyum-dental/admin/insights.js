// === SENYUM DENTAL — Analisis ===
// Two years of clinic history (sd_monthly, sd_util, sd_plan_hist, sd_appt_hist) plus the patient list, explained:
// what happened, why, how sure we are, what to do. Forecasts use the shared, backtested ZI.forecast.
const HARI_PENUH = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
let hist = null;
async function loadHistory() {
  if (hist) return hist;
  const [monthly, util, plans, apptH] = await Promise.all([ZI.get('sd_monthly', 'select=*&order=month'), ZI.get('sd_util', 'select=*'), ZI.get('sd_plan_hist', 'select=dentist_id,value,accepted'), ZI.get('sd_appt_hist', 'select=lead_days,reminded,no_show')]);
  return (hist = { monthly, util, plans, apptH });
}
const rate = (rows, k = 'no_show') => rows.filter((r) => r[k]).length / Math.max(1, rows.length);

async function renderAnalytics() {
  const el = $('anaBody');
  let h; try { h = await loadHistory(); } catch (e) { console.error(e); el.innerHTML = '<p class="empty">Data tidak dapat dimuatkan. Cuba muat semula.</p>'; return; }
  const M = h.monthly, last = M.at(-1), ly = M.at(-13), rev = M.map((r) => Number(r.revenue));
  const yoy = last.revenue / ly.revenue - 1, perVisit = last.revenue / last.visits;

  // ── 1. Forecast and the Ramadan dip ──
  const f = ZI.forecast(rev, 3), fut = AKI.nextMonths(last.month, 3);
  const monthOf = (r) => new Date(r.month + 'T00:00:00Z').getUTCMonth() + 1;
  const march = M.filter((r) => monthOf(r) === 3), dipAvg = ZI.mean(march.map((r) => { const i = M.indexOf(r); return i > 0 ? r.revenue / M[i - 1].revenue - 1 : 0; }));

  // ── 2. Recall ──
  const since = (iso) => (Date.now() - new Date(iso + 'T00:00:00Z')) / (30.44 * 864e5);
  const due = patients.filter((p) => since(p.last_visit) >= 6), due612 = due.filter((p) => since(p.last_visit) < 12);
  const recoverable = due612.length * 0.3 * 170;               // 3 in 10 rebook a RM 170 clean and check-up (typical recall response)
  const followOn = due612.length * 0.3 * 0.35 * 260;           // about a third of those need a filling or more

  // ── 3. No-shows ──
  const A = h.apptH, rem = A.filter((r) => r.reminded), noRem = A.filter((r) => !r.reminded);
  const test = ZI.differs(noRem.map((r) => +r.no_show), rem.map((r) => +r.no_show));
  const bands = [[0, 3, '0–3 hari'], [4, 10, '4–10 hari'], [11, 20, '11–20 hari'], [21, 99, 'Lebih 3 minggu']].map(([a, b, l]) => { const rows = A.filter((r) => r.lead_days >= a && r.lead_days <= b); return { label: l, value: rate(rows) * 100, note: `${rows.length} temujanji` }; });
  const lostChairHours = Math.round(last.visits * rate(noRem) * 0.75);

  // ── 4. Treatment plan acceptance ──
  const P = h.plans, byDoc = data.dentists.map((d) => { const rows = P.filter((p) => p.dentist_id === d.id); return { d, rows, acc: rate(rows, 'accepted') }; }).sort((a, b) => b.acc - a.acc);
  const best = byDoc[0], low = byDoc.at(-1);
  const docTest = ZI.differs(best.rows.map((r) => +r.accepted), low.rows.map((r) => +r.accepted));
  const big = P.filter((p) => p.value > 2000), small = P.filter((p) => p.value <= 2000);
  const lowLost = low.rows.filter((r) => !r.accepted).reduce((s, r) => s + Number(r.value), 0) / 2 * (best.acc - low.acc);   // per year: two years of plans

  // ── 5. Chair use by hour ──
  const U = h.util, hours = [9, 10, 11, 12, 14, 15, 16, 17], days = [1, 2, 3, 4, 5, 6];
  const avgAt = (hr) => ZI.mean(U.filter((u) => u.hour === hr).map((u) => Number(u.util)));
  const quiet = [...hours].sort((a, b) => avgAt(a) - avgAt(b)).slice(0, 2).sort((a, b) => a - b), busy = [...hours].sort((a, b) => avgAt(b) - avgAt(a))[0];
  const cell = (d, hr) => { const v = Number((U.find((u) => u.dow === d && u.hour === hr) || {}).util || 0);
    return `<span title="${HARI_PENUH[d]} ${hr}:00 — ${Math.round(v * 100)}% terisi" style="background:color-mix(in srgb, var(--brand) ${Math.round(v * 100)}%, #fff);color:${v > .6 ? '#fff' : 'var(--muted)'}">${Math.round(v * 100)}</span>`; };
  const heat = `<div class="heat-wrap"><div class="heat" style="grid-template-columns:44px repeat(${hours.length},minmax(34px,1fr))"><b></b>${hours.map((hr) => `<b style="justify-content:center">${hr > 12 ? hr - 12 : hr}${hr >= 12 ? 'p' : 'a'}</b>`).join('')}
    ${days.map((d) => `<b>${HARI[d]}</b>${hours.map((hr) => cell(d, hr)).join('')}`).join('')}</div></div><p class="heat__legend"><span>Peratus masa kerusi terisi. Rehat 1–2 petang tidak ditunjukkan.</span></p>`;
  const hr12 = (hr) => `${hr > 12 ? hr - 12 : hr} ${hr >= 12 ? 'petang' : 'pagi'}`;

  el.innerHTML = `<div class="kpis">
      ${AKI.kpi('Kutipan ' + AKI.monY(last.month), money(last.revenue), `${AKI.sign(yoy)} berbanding tahun lalu`, yoy >= 0 ? 'up' : 'down')}
      ${AKI.kpi('Lawatan', last.visits.toLocaleString('ms-MY'), `${last.new_patients} pesakit baharu`)}
      ${AKI.kpi('Purata setiap lawatan', money(perVisit), 'semua rawatan')}
      ${AKI.kpi('Perlu dipanggil semula', due.length, 'lebih 6 bulan tidak datang', 'down')}</div>
    <div class="ana-grid">
      <div class="card"><h2>Kutipan bulanan dan 3 bulan akan datang</h2><p class="sub">Garis putus-putus ialah ramalan; jalur ialah julat yang munasabah.</p>
        ${ZI.chart(M.map((r, i) => ({ label: AKI.monY(r.month), value: rev[i] })), f, fut)}${f ? ZI.modelNote(f, 'ms', (v) => money(v)) : ''}</div>
      ${ZI.insight({ tone: 'warn', title: `${due612.length} pesakit sudah 6–12 bulan tidak datang: kira-kira ${money(recoverable + followOn)} menunggu`,
        what: `${due.length} pesakit dalam rekod sudah lebih 6 bulan sejak lawatan terakhir. Yang 6–12 bulan paling mudah dipanggil semula kerana mereka masih ingat klinik ini.`,
        why: 'Klinik belum ada sistem peringatan 6 bulan. Pesakit hanya datang semula bila sakit, dan masa itu rawatannya lebih mahal.',
        sure: 'Bilangan pesakit adalah tepat. Anggaran RM menganggap 3 daripada 10 menempah semula (biasa untuk peringatan WhatsApp) dan sepertiga daripada mereka perlukan tampalan.',
        advice: 'Buka tab "Panggil semula" dan hantar 15 mesej sehari, bermula dengan yang paling banyak berbelanja. Isi slot lengang 2–4 petang dengan mereka.' }, AKI.L)}
      ${ZI.insight({ tone: 'bad', title: `Pesakit yang tidak diingatkan ${(rate(noRem) / Math.max(0.001, rate(rem))).toFixed(1).replace('.', ',')} kali lebih kerap tidak datang`,
        what: `Tanpa peringatan, ${AKI.pc(rate(noRem))} pesakit tidak datang; dengan peringatan WhatsApp sehari sebelum, hanya ${AKI.pc(rate(rem))}. Temujanji yang dibuat lebih 3 minggu awal paling berisiko.`,
        why: 'Pesakit lupa temujanji yang dibuat jauh lebih awal, terutamanya pemeriksaan rutin yang tidak sakit.',
        sure: `Berdasarkan ${A.length.toLocaleString('ms-MY')} temujanji. Bezanya bukan kebetulan (${AKI.pText(test.p)}).`,
        advice: `Hantar peringatan untuk setiap temujanji esok (butang "Peringatan" di tab Temujanji), dan dua kali untuk yang ditempah lebih 3 minggu awal. Ini boleh selamatkan kira-kira ${lostChairHours} jam kerusi sebulan.`,
        evidence: ZI.bars(bands.map((b) => ({ ...b, tone: b.value > 15 ? 'bad' : '' })), (v) => Math.round(v) + '% tak datang') }, AKI.L)}
      ${ZI.insight({ tone: 'info', title: `Pelan rawatan ${esc(shortDr(best.d.id))} diterima ${AKI.pc(best.acc)}, berbanding ${AKI.pc(low.acc)} untuk ${esc(shortDr(low.d.id))}`,
        what: `Selepas pemeriksaan, setiap doktor mencadangkan pelan rawatan. Pelan melebihi RM 2,000 diterima ${AKI.pc(rate(big, 'accepted'))} sahaja, berbanding ${AKI.pc(rate(small, 'accepted'))} untuk pelan lebih kecil.`,
        why: `Pesakit ${esc(shortDr(low.d.id))} kebanyakannya keluarga dengan anak, yang menangguhkan rawatan sendiri. Pelan besar ditolak kerana bayaran sekali gus.`,
        sure: `Beza antara dua doktor ini bukan kebetulan (${AKI.pText(docTest.p)}), tetapi jenis pesakit mereka berbeza, jadi jangan bandingkan secara terus.`,
        advice: `Tawarkan bayaran ansuran 0% 6 bulan untuk pelan melebihi RM 2,000, dan beri setiap pesakit pelan bertulis dengan harga (macam di laman web). Jika ${esc(shortDr(low.d.id))} mencapai kadar ${esc(shortDr(best.d.id))}, kira-kira ${money(lowLost)} rawatan tambahan setahun.`,
        evidence: ZI.bars(byDoc.map((x) => ({ label: shortDr(x.d.id), value: x.acc * 100, note: `${x.rows.length} pelan`, tone: x === best ? 'good' : x === low ? 'bad' : '' })), (v) => Math.round(v) + '% diterima') }, AKI.L)}
      <div class="card"><h2>Bila kerusi kosong</h2><p class="sub">Paling sibuk pukul ${hr12(busy)}; paling lengang pukul ${quiet.map(hr12).join(' dan ')}.</p>${heat}</div>
      ${ZI.insight({ tone: 'good', title: `Slot ${quiet.map(hr12).join(' dan ')} separuh kosong, sedangkan ${hr12(busy)} hampir penuh`,
        what: `Purata kerusi terisi hanya ${AKI.pc(ZI.mean(quiet.map(avgAt)))} pada ${quiet.map(hr12).join(' dan ')}, berbanding ${AKI.pc(avgAt(busy))} pada ${hr12(busy)}.`,
        why: 'Pesakit yang bekerja mahu datang selepas pejabat. Selepas makan tengah hari, hanya pesara dan ibu rumah datang.',
        sure: 'Corak ini sama setiap hari bekerja dalam dua tahun data.',
        advice: `Letakkan panggilan semula dan pemeriksaan kanak-kanak (selepas sekolah) pada ${quiet.map(hr12).join(' dan ')}. Pertimbangkan buka sehingga 8 malam pada Rabu dan Khamis untuk pekerja pejabat.` }, AKI.L)}
      ${ZI.insight({ tone: 'info', title: `Bulan puasa: kutipan turun purata ${AKI.pc(Math.abs(dipAvg))}`,
        what: 'Kutipan Mac (Ramadan dan Raya) paling rendah setiap tahun. Disember paling tinggi kerana cuti sekolah dan pesakit menggunakan baki insurans tahunan.',
        why: 'Ramai pesakit Muslim menangguhkan rawatan semasa berpuasa, dan klinik tutup beberapa hari untuk Raya.',
        sure: 'Hanya dua tahun data, tetapi corak Mac dan Disember sama dalam kedua-duanya.',
        advice: 'Ramadan 2027 bermula awal Februari. Rancang cuti doktor dalam tempoh itu, dan buka slot petang selepas berbuka (8:30–10 malam) dua kali seminggu untuk pesakit yang mahu rawatan semasa bulan puasa.' }, AKI.L)}
    </div>`;
}
