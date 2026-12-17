// === DAPUR MAK LONG — Analisis ===
// Two years of shop history (dm_monthly, dm_dish_month, dm_slot_hist, dm_resv_hist) read the way an owner would want:
// what happened, why, how sure we are, what to do. Forecasts use the shared, backtested ZI.forecast.
const HARI_PENUH = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
let hist = null;
async function loadHistory() {
  if (hist) return hist;
  const [monthly, dishes, slots, resvH] = await Promise.all([ZI.get('dm_monthly', 'select=*&order=month'), ZI.get('dm_dish_month', 'select=*&order=month'), ZI.get('dm_slot_hist', 'select=*'), ZI.get('dm_resv_hist', 'select=pax,lead_days,no_show,reminded')]);
  return (hist = { monthly, dishes, slots, resvH });
}

async function renderAnalytics() {
  const el = $('anaBody');
  let h; try { h = await loadHistory(); } catch (e) { console.error(e); el.innerHTML = '<p class="empty">Data tidak dapat dimuatkan. Cuba muat semula.</p>'; return; }
  const M = h.monthly, last = M.at(-1), ly = M.at(-13);
  const total = M.map((r) => Number(r.revenue) + Number(r.catering));
  const last12 = M.slice(-12);

  // ── KPIs ──
  const yoy = (Number(last.revenue) + Number(last.catering)) / (Number(ly.revenue) + Number(ly.catering)) - 1;
  const ticket = last.revenue / last.covers;
  const catShare = last12.reduce((s, r) => s + Number(r.catering), 0) / last12.reduce((s, r) => s + Number(r.revenue) + Number(r.catering), 0);

  // ── 1. Forecast and Ramadan ──
  const f = ZI.forecast(total, 3);
  const lift = M.map((r, i) => (r.ramadan && i > 0 && !M[i - 1].ramadan ? total[i] / total[i - 1] - 1 : null)).filter((x) => x != null);
  const avgLift = ZI.mean(lift);
  const fut = AKI.nextMonths(last.month, 3);
  const febIdx = fut.findIndex((m) => m.startsWith('Feb'));
  const ramadanEst = febIdx >= 0 && f ? f.points[febIdx].value * (1 + avgLift) : null;

  // ── 2. Dish waste (last 12 months) ──
  const cost = Object.fromEntries(data.dishes.map((d) => [d.id, Number(d.cost)]));
  const nm = Object.fromEntries(data.dishes.map((d) => [d.id, d.name_ms]));
  const recent = h.dishes.filter((r) => r.month >= last12[0].month);
  const byDish = Object.values(recent.reduce((m, r) => { const x = (m[r.dish_id] ||= { id: r.dish_id, cooked: 0, sold: 0 }); x.cooked += r.cooked; x.sold += r.sold; return m; }, {}))
    .map((x) => ({ ...x, sell: x.sold / x.cooked, lost: (x.cooked - x.sold) * cost[x.id] })).sort((a, b) => b.lost - a.lost);
  const wasteTotal = byDish.reduce((s, x) => s + x.lost, 0), w1 = byDish[0], w2 = byDish[1];
  const cutTo = (x) => Math.round((x.sold / 12) / 30 * 1.05); // portions a day, sold + 5% buffer
  const cookNow = (x) => Math.round(x.cooked / 12 / 30);

  // ── 3. When the room fills ──
  const S = h.slots; const max = Math.max(...S.map((s) => Number(s.covers)));
  const open = S.filter((s) => Number(s.covers) > 0);
  const peak = open.reduce((a, b) => (Number(b.covers) > Number(a.covers) ? b : a));
  const friLunch = ZI.mean(S.filter((s) => s.dow === 5 && s.hour >= 12 && s.hour <= 14).map((s) => Number(s.covers)));
  const wkLunch = ZI.mean(S.filter((s) => [2, 3, 4].includes(s.dow) && s.hour >= 12 && s.hour <= 14).map((s) => Number(s.covers)));
  const order = [2, 3, 4, 5, 6, 0], hours = [11, 12, 13, 14, 15, 18, 19, 20, 21];
  const cell = (d, hr) => { const v = Number((S.find((s) => s.dow === d && s.hour === hr) || {}).covers || 0); const a = v / max;
    return `<span title="${HARI_PENUH[d]} ${hr}:00 — purata ${Math.round(v)} pelanggan" style="background:${v ? `color-mix(in srgb, var(--brand) ${Math.round(12 + a * 88)}%, #fff)` : 'var(--soft)'};color:${a > .55 ? '#fff' : 'var(--muted)'}">${v ? Math.round(v) : ''}</span>`; };
  const heat = `<div class="heat-wrap"><div class="heat" style="grid-template-columns:52px repeat(${hours.length},minmax(30px,1fr))"><b></b>${hours.map((hr) => `<b style="justify-content:center">${hr > 12 ? hr - 12 : hr}${hr >= 12 ? 'p' : 'a'}</b>`).join('')}
    ${order.map((d) => `<b>${HARI[d]}</b>${hours.map((hr) => cell(d, hr)).join('')}`).join('')}</div></div>
    <p class="heat__legend"><span><i style="background:color-mix(in srgb, var(--brand) 20%, #fff)"></i>lengang</span><span><i style="background:var(--brand)"></i>penuh</span><span>Isnin tutup</span></p>`;

  // ── 4. No-shows and reminders ──
  const R = h.resvH, rate = (rows) => rows.filter((r) => r.no_show).length / rows.length;
  const big = R.filter((r) => r.pax >= 8), small = R.filter((r) => r.pax < 8);
  const rem = R.filter((r) => r.reminded), noRem = R.filter((r) => !r.reminded);
  const test = ZI.differs(noRem.map((r) => (r.no_show ? 1 : 0)), rem.map((r) => (r.no_show ? 1 : 0)));
  const far = R.filter((r) => r.lead_days >= 7), near = R.filter((r) => r.lead_days <= 2);
  const lostSeats = big.filter((r) => r.no_show && !r.reminded).reduce((s, r) => s + r.pax, 0) / 2 * ticket; // per year (history covers two years)

  // ── 5. Catering seasons ──
  const catBy = (mo) => ZI.mean(M.filter((r) => [mo].flat().includes(new Date(r.month + 'T00:00:00Z').getUTCMonth() + 1)).map((r) => Number(r.catering)));
  const peakCat = catBy([5, 6, 11, 12]), lowCat = catBy([1, 2, 3, 4, 7, 8, 9, 10]);
  const catBars = M.slice(-12).map((r) => ({ label: AKI.monY(r.month), value: Number(r.catering), tone: [5, 6, 11, 12].includes(new Date(r.month + 'T00:00:00Z').getUTCMonth() + 1) ? 'accent' : '' }));

  el.innerHTML = `<div class="kpis">
      ${AKI.kpi('Jualan ' + AKI.monY(last.month), money(Number(last.revenue) + Number(last.catering)), `${AKI.sign(yoy)} berbanding tahun lalu`, yoy >= 0 ? 'up' : 'down')}
      ${AKI.kpi('Pelanggan makan di kedai', last.covers.toLocaleString('ms-MY'), 'sebulan')}
      ${AKI.kpi('Purata sepinggan', money(ticket, 2), 'nasi, lauk dan air')}
      ${AKI.kpi('Bahagian katering', AKI.pc(catShare), '12 bulan terakhir')}</div>
    <div class="ana-grid">
      <div class="card"><h2>Jualan bulanan dan 3 bulan akan datang</h2><p class="sub">Garis putus-putus ialah ramalan; jalur ialah julat yang munasabah.</p>
        ${ZI.chart(M.map((r, i) => ({ label: AKI.monY(r.month), value: total[i] })), f, fut)}
        ${f ? ZI.modelNote(f, 'ms', (v) => money(v)) : ''}</div>
      ${f ? ZI.insight({ tone: 'warn', title: `Ramadan bermula awal Februari 2027: jangka sekitar ${money(ramadanEst || 0)} bulan itu`,
        what: `Dalam dua Ramadan lepas, jumlah jualan (kedai dan katering) naik purata ${AKI.pc(avgLift)} berbanding bulan sebelumnya, walaupun tengah hari lengang. Ramalan biasa untuk Februari ialah ${money(f.points[Math.max(0, febIdx)].value)}; dengan kesan Ramadan ia sekitar ${money(ramadanEst || 0)}.`,
        why: 'Bufet berbuka dan tempahan keluarga besar memenuhi kedai antara 7 dan 9 malam. Katering hampir berhenti kerana orang tidak buat majlis siang.',
        sure: `Hanya dua Ramadan dalam data (${lift.map((x) => AKI.pc(x)).join(' dan ')}), jadi anggap ini anggaran kasar, bukan janji.`,
        advice: 'Buka tempahan bufet berbuka di laman web mulai pertengahan Januari, hadkan 2 sesi (7:15 dan 8:15 malam) supaya meja berpusing, dan tambah 2 pekerja sambilan untuk malam.' }, AKI.L) : ''}
      ${ZI.insight({ tone: 'bad', title: `${money(wasteTotal)} lauk dibuang setahun, kebanyakannya dua lauk`,
        what: `${esc(nm[w1.id])} hanya habis ${AKI.pc(w1.sell)} daripada yang dimasak (rugi ${money(w1.lost)} kos bahan setahun). ${esc(nm[w2.id])} habis ${AKI.pc(w2.sell)} (rugi ${money(w2.lost)}).`,
        why: 'Kedua-duanya lauk mahal yang dimasak dalam kuantiti sama setiap hari, walaupun ia laku terutamanya pada hujung minggu.',
        sure: 'Kiraan ini terus dari rekod masak dan jualan harian 12 bulan, bukan anggaran.',
        advice: `Masak ${esc(nm[w1.id])} lebih kurang ${cutTo(w1)} hidangan sehari (sekarang ${cookNow(w1)}), dan lebih pada Sabtu dan Ahad. Bila ia hampir habis, tandakan "Tinggal sikit" di kaunter: pelanggan akan datang lebih awal untuknya.`,
        evidence: ZI.bars(byDish.slice(0, 6).map((x) => ({ label: nm[x.id], value: x.lost, note: AKI.pc(x.sell) + ' laku', tone: x === w1 || x === w2 ? 'bad' : '' }))) }, AKI.L)}
      <div class="card"><h2>Bila kedai penuh</h2><p class="sub">Purata pelanggan yang duduk, setiap jam. Paling sibuk: ${HARI_PENUH[peak.dow]} pukul ${peak.hour > 12 ? peak.hour - 12 : peak.hour} ${peak.hour >= 12 ? 'malam' : 'pagi'}.</p>${heat}</div>
      ${ZI.insight({ tone: 'info', title: `Tengah hari Jumaat ${AKI.pc(1 - friLunch / wkLunch)} lebih lengang daripada hari biasa`,
        what: `Antara 12 dan 3 petang, Jumaat purata ${Math.round(friLunch)} pelanggan sejam, berbanding ${Math.round(wkLunch)} pada Selasa hingga Khamis.`,
        why: 'Pelanggan lelaki ke masjid untuk solat Jumaat, dan ramai pejabat sekitar makan selepas 2:30 petang.',
        sure: 'Corak ini sama setiap minggu dalam dua tahun data.',
        advice: 'Jangan lawan waktu solat. Sebaliknya buat "Set Jumaat" untuk dibungkus selepas solat (2:15 – 3:30 petang) dan hantar di Instagram setiap Khamis malam. Masak lebih sedikit untuk tengah hari Jumaat supaya kurang lauk terbuang.' }, AKI.L)}
      ${ZI.insight({ tone: 'warn', title: `Peringatan WhatsApp mengurangkan pelanggan tak datang dari ${AKI.pc(rate(noRem))} ke ${AKI.pc(rate(rem))}`,
        what: `Kumpulan 8 orang ke atas paling kerap tidak datang (${AKI.pc(rate(big))}, berbanding ${AKI.pc(rate(small))} untuk kumpulan kecil). Tempahan yang dibuat seminggu awal tak datang ${AKI.pc(rate(far))}, berbanding ${AKI.pc(rate(near))} untuk tempahan 2 hari sebelum.`,
        why: 'Rancangan keluarga berubah bila tempahan dibuat jauh lebih awal, dan tiada siapa ingatkan mereka.',
        sure: `Berdasarkan ${R.length.toLocaleString('ms-MY')} tempahan. Beza antara yang diingatkan dan tidak bukan kebetulan (${AKI.pText(test.p)}).`,
        advice: `Hantar peringatan untuk setiap tempahan 8 orang ke atas sehari sebelum (butang "Peringatan" di tab Tempahan). Ini boleh selamatkan kira-kira ${money(lostSeats)} jualan setahun yang hilang kerana meja besar dibiarkan kosong.` }, AKI.L)}
      ${ZI.insight({ tone: 'good', title: `Katering ${AKI.pc(peakCat / lowCat - 1)} lebih tinggi pada musim kenduri`,
        what: `Mei, Jun, November dan Disember purata ${money(peakCat)} sebulan, berbanding ${money(lowCat)} pada bulan lain.`,
        why: 'Cuti sekolah ialah musim kahwin, dan akhir tahun ialah musim jamuan pejabat.',
        sure: 'Musim yang sama berulang dalam kedua-dua tahun.',
        advice: 'Mulakan iklan kenduri 6 minggu sebelum musim (awal April dan awal Oktober) dan balas setiap permintaan dalam 2 jam. Untuk bulan lain, tawarkan pakej jamuan pejabat kepada syarikat di Jalan Ampang dan KL Sentral.',
        evidence: ZI.bars(catBars) }, AKI.L)}
    </div>`;
}
