// === HANA BAKEHOUSE — Analisis ===
// Shelf records (hb_daily), cake capacity (hb_cake_days) and two years of sales (hb_monthly), explained:
// what happened, why, how sure we are, what to do. Bake quantities use the classic "newsvendor" rule,
// with demand on sold-out days estimated from how early the tray emptied.
const HARI_PENUH = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
let hist = null;
async function loadHistory() {
  if (hist) return hist;
  const [monthly, daily, cakeDays] = await Promise.all([ZI.get('hb_monthly', 'select=*&order=month'), ZI.get('hb_daily', 'select=*&order=day'), ZI.get('hb_cake_days', 'select=*&order=day')]);
  return (hist = { monthly, daily, cakeDays });
}
const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };

/** Real demand for one shelf day: what sold, or, if the tray emptied, what would have sold at that pace. */
function demandOf(r) {
  if (!r.sold_out_at) return r.sold;
  const frac = Math.max(0.15, (toMin(r.sold_out_at) - 8 * 60) / (12 * 60));
  return Math.round(r.baked * 0.85 / frac);
}

function planFor(rows, p) {
  const price = Number(p.price), cost = Number(p.cost), ratio = (price - cost) / price;      // newsvendor critical ratio
  const profit = (q, ds) => ZI.mean(ds.map((d) => price * Math.min(q, d) - cost * q));
  const split = (weekend) => rows.filter((r) => [0, 6].includes(dow(r.day)) === weekend).map(demandOf);
  const wk = split(false), we = split(true), baked = rows[0].baked;
  const qWk = Math.round(quantile(wk, ratio)), qWe = Math.round(quantile(we, ratio));
  const gain = (profit(qWk, wk) - profit(baked, wk)) * 22 + (profit(qWe, we) - profit(baked, we)) * 8;   // a month: ~22 weekdays, ~8 weekend days
  const soldOut = rows.filter((r) => r.sold_out_at).length / rows.length, leftover = ZI.mean(rows.map((r) => r.baked - r.sold));
  return { p, baked, qWk, qWe, gain, soldOut, leftover, ratio };
}

async function renderAnalytics() {
  const el = $('anaBody');
  let h; try { h = await loadHistory(); } catch (e) { console.error(e); el.innerHTML = '<p class="empty">Data tidak dapat dimuatkan. Cuba muat semula.</p>'; return; }
  const M = h.monthly, last = M.at(-1), ly = M.at(-13);
  const tot = (r) => Number(r.bread) + Number(r.cakes) + Number(r.cookies);
  const total = M.map(tot), yoy = tot(last) / tot(ly) - 1;

  // ── 1. Forecast and Raya cookies ──
  const f = ZI.forecast(total, 3), fut = AKI.nextMonths(last.month, 3);
  const seasons = [M.filter((r) => r.month.startsWith('2025-0') && Number(r.cookies) > 0), M.filter((r) => r.month.startsWith('2026-0') && Number(r.cookies) > 0)].map((s) => s.reduce((a, r) => a + Number(r.cookies), 0));
  const cookieJar = ZI.mean(data.products.filter((p) => p.cat === 'kuih_raya').map((p) => Number(p.price)));
  const jars = Math.round(seasons[1] / cookieJar), growth = seasons[1] / seasons[0] - 1;

  // ── 2. Bake quantities ──
  const byProd = h.daily.reduce((m, r) => ((m[r.product_id] ||= []).push(r), m), {});
  const plans = Object.entries(byProd).map(([id, rows]) => planFor(rows, data.products.find((p) => p.id === id))).sort((a, b) => b.gain - a.gain);
  const totalGain = plans.reduce((s, x) => s + Math.max(0, x.gain), 0);
  const under = plans.filter((x) => x.qWk > x.baked || x.qWe > x.baked).sort((a, b) => b.soldOut - a.soldOut)[0];
  const over = plans.filter((x) => x.qWk < x.baked).sort((a, b) => b.leftover - a.leftover)[0];
  const tbl = `<div class="table-wrap"><table class="table"><thead><tr><th>Produk</th><th class="num">Bakar sekarang</th><th class="num">Habis sebelum tutup</th><th class="num">Baki purata</th><th class="num">Cadangan Isn–Jum</th><th class="num">Cadangan Sab–Ahd</th><th class="num">Untung tambahan / bulan</th></tr></thead><tbody>
    ${plans.map((x) => `<tr><td>${esc(x.p.name_ms)}</td><td class="num">${x.baked}</td><td class="num">${AKI.pc(x.soldOut)}</td><td class="num">${x.leftover.toFixed(1)}</td><td class="num"><b>${x.qWk}</b></td><td class="num"><b>${x.qWe}</b></td><td class="num">${money(Math.max(0, x.gain))}</td></tr>`).join('')}</tbody></table></div>`;

  // ── 3. Sell-out times for the most missed item ──
  const outRows = byProd[under.p.id].filter((r) => r.sold_out_at), outMed = toHHMM(Math.round(quantile(outRows.map((r) => toMin(r.sold_out_at)), 0.5) / 15) * 15);
  const missed = ZI.mean(byProd[under.p.id].map((r) => demandOf(r) - r.sold)) * 30 * Number(under.p.price);

  // ── 4. Cake capacity ──
  const C = h.cakeDays, cap = Number(data.settings.cakes_per_day), full = C.filter((d) => d.orders >= cap);
  const turned = C.reduce((s, d) => s + d.turned_away, 0), avgCake = ZI.mean(data.products.filter((p) => p.cat === 'kek').map((p) => Number(p.price) + 20));
  const byDow = [0, 1, 2, 3, 4, 5, 6].map((d) => { const r = C.filter((x) => dow(x.day) === d); return { d, full: r.filter((x) => x.orders >= cap).length / r.length, lost: r.reduce((s, x) => s + x.turned_away, 0) }; });
  const fullDays = byDow.filter((x) => x.full > 0.3).map((x) => HARI_PENUH[x.d]);

  // ── 5. Where the money is made ──
  const last12 = M.slice(-12), sum = (k) => last12.reduce((s, r) => s + Number(r[k]), 0);
  const marginOf = (cat) => ZI.mean(data.products.filter((p) => p.cat === cat).map((p) => 1 - p.cost / p.price));
  const mix = [['Roti dan pastri', sum('bread'), (marginOf('roti') + marginOf('pastri')) / 2], ['Kek tempahan', sum('cakes'), marginOf('kek')], ['Kuih Raya', sum('cookies'), marginOf('kuih_raya')]];
  const wasteRm = plans.reduce((t, x) => t + x.leftover * Number(x.p.cost), 0) * 30;
  const profitMix = mix.map(([l, rev, m]) => ({ label: l, value: rev, note: `untung ${AKI.pc(m)}` }));

  el.innerHTML = `<div class="kpis">
      ${AKI.kpi('Jualan ' + AKI.monY(last.month), money(tot(last)), `${AKI.sign(yoy)} berbanding tahun lalu`, yoy >= 0 ? 'up' : 'down')}
      ${AKI.kpi('Transaksi', last.orders.toLocaleString('ms-MY'), 'sebulan')}
      ${AKI.kpi('Untung tambahan jika ikut cadangan', money(totalGain), 'sebulan, dari saiz kelompok sahaja', 'up')}
      ${AKI.kpi('Kek ditolak kerana penuh', turned, '12 bulan terakhir', 'down')}</div>
    <div class="ana-grid">
      <div class="card"><h2>Jualan bulanan dan 3 bulan akan datang</h2><p class="sub">Roti, kek dan kuih Raya bersama. Garis putus-putus ialah ramalan.</p>
        ${ZI.chart(M.map((r, i) => ({ label: AKI.monY(r.month), value: total[i] })), f, fut)}${f ? ZI.modelNote(f, 'ms', (v) => money(v)) : ''}</div>
      ${ZI.insight({ tone: 'warn', title: `Raya 2027 jatuh sekitar 10 Mac: buka tempahan kuih Raya pertengahan Januari`,
        what: `Musim kuih Raya lepas membawa ${money(seasons[1])} (kira-kira ${jars.toLocaleString('ms-MY')} balang), ${AKI.sign(growth)} berbanding musim sebelumnya. Hampir semuanya datang dalam 6 minggu sebelum Raya.`,
        why: 'Pelanggan tetap menempah awal untuk kuih yang mereka beli setiap tahun, dan kuota habis sebelum ramai pelanggan baharu sempat menempah.',
        sure: 'Hanya dua musim Raya dalam data, tetapi kedua-duanya menunjukkan corak yang sama.',
        advice: 'Buka tempahan kuih Raya di laman web pada 15 Januari dengan kuota 1,100 balang, dan beri pelanggan tahun lepas 3 hari lebih awal melalui WhatsApp. Matikan produk di tab Produk bila kuota penuh.' }, AKI.L)}
      <div class="card"><h2>Berapa banyak patut dibakar</h2><p class="sub">Berdasarkan ${byProd[plans[0].p.id].length} hari rekod rak. Pada hari dulang habis awal, kami anggarkan berapa lagi yang boleh dijual daripada masa ia habis.</p>${tbl}</div>
      ${ZI.insight({ tone: 'bad', title: `${esc(under.p.name_ms)} habis sebelum tutup pada ${AKI.pc(under.soldOut)} hari`,
        what: `Pada hari biasa ia habis sekitar ${time12(outMed)}. Pelanggan yang datang selepas itu pulang tangan kosong: kira-kira ${money(missed)} jualan terlepas sebulan.`,
        why: `Kelompok yang sama (${under.baked} biji) dibakar setiap hari, walaupun hujung minggu permintaan lebih tinggi.`,
        sure: 'Masa habis direkod setiap hari, jadi coraknya jelas. Anggaran jualan terlepas lebih kasar kerana kita tidak nampak pelanggan yang tidak masuk.',
        advice: `Bakar ${under.qWk} pada hari biasa dan ${under.qWe} pada Sabtu dan Ahad. Kemas kini baki di tab Hari ini supaya pelanggan nampak "${under.p.name_ms}: 5 tinggal" dan datang lebih awal.` }, AKI.L)}
      ${over ? ZI.insight({ tone: 'info', title: `${esc(over.p.name_ms)} berbaki ${over.leftover.toFixed(1)} biji sehari`,
        what: `Ia jarang habis (${AKI.pc(over.soldOut)} hari sahaja). Baki ini dijual separuh harga atau dibuang.`,
        why: 'Kelompok ditetapkan bertahun-tahun lalu dan tidak pernah diubah mengikut jualan sebenar.',
        sure: 'Terus daripada rekod baki harian.',
        advice: `Turunkan kepada ${over.qWk} pada hari biasa. Peraturan yang kami guna: kerana untung setiap biji ${AKI.pc(over.ratio)} daripada harga, lebih baik sekali-sekala habis daripada selalu berbaki.` }, AKI.L) : ''}
      ${ZI.insight({ tone: 'warn', title: `${turned} tempahan kek ditolak kerana hari sudah penuh`,
        what: `${full.length} hari setahun mencapai had ${cap} kek, kebanyakannya ${fullDays.join(', ') || 'hujung minggu'}. Pada harga purata ${money(avgCake)}, itu kira-kira ${money(turned * avgCake)} setahun.`,
        why: 'Majlis hari jadi dan kesyukuran tertumpu pada hujung minggu, tetapi had kek sama setiap hari.',
        sure: 'Kiraan ini daripada tempahan yang ditolak, jadi ia angka minimum: ada pelanggan yang tidak cuba pun bila nampak "Penuh".',
        advice: `Naikkan had kepada 20 kek pada ${fullDays.join(' dan ') || 'Jumaat dan Sabtu'} (bakar sebahagian pada malam sebelumnya), dan turunkan kepada 10 pada Isnin hingga Rabu. Laman web akan ikut had baharu dengan sendirinya.`,
        evidence: ZI.bars(byDow.map((x) => ({ label: HARI_PENUH[x.d], value: x.full * 100, note: `${x.lost} ditolak`, tone: x.full > 0.3 ? 'bad' : '' })), (v) => Math.round(v) + '% hari penuh') }, AKI.L)}
      ${ZI.insight({ tone: 'good', title: `Kek: untung yang sama dengan roti, tanpa satu pun dibuang`,
        what: `Kek tempahan ialah ${AKI.pc(sum('cakes') / (sum('bread') + sum('cakes') + sum('cookies')))} jualan 12 bulan. Untung atas kos bahan hampir sama dengan roti (${AKI.pc(marginOf('kek'))} berbanding ${AKI.pc((marginOf('roti') + marginOf('pastri')) / 2)}), tetapi roti dan pastri yang tidak terjual membazir kira-kira ${money(wasteRm)} kos bahan sebulan.`,
        why: 'Kek dibuat selepas ditempah, jadi setiap kek yang dibakar sudah dibayar. Roti dibakar dahulu dan berharap ia laku.',
        sure: 'Untung dikira daripada kos bahan sahaja (tanpa gaji dan sewa), jadi gunakannya untuk membandingkan produk, bukan sebagai untung bersih.',
        advice: 'Setiap tempahan kek yang tambah adalah untung bersih tanpa risiko. Letakkan butang "Tempah kek" di bio Instagram dan tawarkan tulisan nama percuma untuk tempahan 3 hari awal, supaya pelanggan menempah sebelum hujung minggu penuh.',
        evidence: ZI.bars(profitMix) }, AKI.L)}
    </div>`;
}
