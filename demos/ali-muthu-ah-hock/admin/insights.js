// === ALI, MUTHU & AH HOCK — Analisis ===
// Two years of monthly sales (am_monthly), 12 weeks of hour-by-hour counter records (am_hour_hist) and monthly
// sales per dish (am_item_month), explained: what happened, why, how sure we are, what to do.
// Every figure, title and recommendation below is computed from those rows when the page opens: change the data
// and the conclusions change with it. Nothing here is written in advance.
const HARI_PENUH = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const QUEUE_LIMIT = 15;            // minutes: past this, people start leaving the takeaway queue
const RAMADAN_2027 = '2027-02-08'; // expected start of Ramadan 1448 (moon sighting may move it a day)
let hist = null;
async function loadHistory() {
  if (hist) return hist;
  const [monthly, hours, items] = await Promise.all([ZI.get('am_monthly', 'select=*&order=month'), ZI.get('am_hour_hist', 'select=*&order=dow,hour'), ZI.get('am_item_month', 'select=*&order=month')]);
  return (hist = { monthly, hours, items });
}
const N = (x) => Number(x);
const sumRows = (rows, f) => rows.reduce((s, r) => s + f(r), 0);
const fmtN = (n) => Math.round(n).toLocaleString('ms-MY');
const hr = (h) => time12(toHHMM(h * 60));
/** Join consecutive hours into windows: [8, 12, 13] → "8 am – 9 am, 12 pm – 2 pm". */
function windows(hours) {
  const s = [...new Set(hours)].sort((a, b) => a - b), out = [];
  s.forEach((h) => { const w = out.at(-1); if (w && w[1] === h) w[1] = h + 1; else out.push([h, h + 1]); });
  return out.map(([a, b]) => `${hr(a)} – ${hr(b)}`).join(', ');
}

async function renderAnalytics() {
  const el = $('anaBody');
  let h; try { h = await loadHistory(); } catch (e) { console.error(e); el.innerHTML = '<p class="empty">Data tidak dapat dimuatkan. Cuba muat semula.</p>'; return; }
  const M = h.monthly, H = h.hours, rate = N(data.settings.delivery_commission), cap15 = N(data.settings.slot_cap);
  if (M.length < 13 || !H.length) { el.innerHTML = '<p class="empty">Belum cukup data untuk analisis (perlu sekurang-kurangnya 13 bulan).</p>'; return; }
  const tot = (r) => N(r.dine_in) + N(r.tapau) + N(r.delivery), last = M.at(-1), ly = M.at(-13);
  const L12 = M.slice(-12), P12 = M.slice(-24, -12), yoy = tot(last) / tot(ly) - 1;
  const avgBill = sumRows(L12, tot) / sumRows(L12, (r) => N(r.bills));

  // ── 1. Forecast ──
  const f = ZI.forecast(M.map(tot), 3), fut = AKI.nextMonths(last.month, 3);

  // ── 2. The counter queue ──
  const busy = H.filter((r) => N(r.wait_min) >= QUEUE_LIMIT), calm = H.filter((r) => N(r.wait_min) < QUEUE_LIMIT - 5);
  const kitchenCap = calm.length ? Math.max(...calm.map((r) => N(r.orders))) : null;          // most orders an hour still served without a queue
  const walkWeek = sumRows(busy, (r) => N(r.walkouts)), lostMonth = walkWeek * avgBill * 52 / 12;
  const wkBusy = busy.filter((r) => ![0, 6].includes(r.dow)), weBusy = busy.filter((r) => [0, 6].includes(r.dow));
  const worst = busy.length ? busy.reduce((a, b) => (N(b.wait_min) > N(a.wait_min) ? b : a)) : null;
  const excess = busy.length && kitchenCap ? Math.ceil(ZI.mean(busy.map((r) => N(r.orders))) - kitchenCap) : 0;
  const color = (w) => (w < 8 ? 'var(--soft)' : w < QUEUE_LIMIT ? '#cfe3d6' : w < 25 ? 'var(--accent)' : 'var(--bad)');
  const hrs = [...new Set(H.map((r) => r.hour))];
  const heat = `<div class="heat-wrap"><div class="heat" role="img" aria-label="Purata minit menunggu tapau di kaunter mengikut hari dan jam" style="grid-template-columns:70px repeat(${hrs.length},1fr)"><b></b>${hrs.map((x) => `<b style="justify-content:center">${x}</b>`).join('')}
    ${[1, 2, 3, 4, 5, 6, 0].map((d) => `<b>${HARI_PENUH[d]}</b>${hrs.map((x) => { const r = H.find((y) => y.dow === d && y.hour === x); const w = r ? N(r.wait_min) : 0;
      return `<span style="background:${color(w)};color:${w >= 25 ? '#fff' : 'inherit'}" title="${HARI_PENUH[d]} ${x}:00 · ${r ? N(r.orders).toFixed(0) : 0} pesanan/jam · tunggu ${w.toFixed(0)} min">${w >= QUEUE_LIMIT ? Math.round(w) : ''}</span>`; }).join('')}`).join('')}
    </div></div><p class="heat__legend"><span><i style="background:var(--soft)"></i>bawah 8 min</span><span><i style="background:#cfe3d6"></i>8–${QUEUE_LIMIT - 1} min</span><span><i style="background:var(--accent)"></i>${QUEUE_LIMIT}–24 min</span><span><i style="background:var(--bad)"></i>25 min ke atas</span></p>`;
  const queueCard = busy.length ? ZI.insight({ tone: lostMonth > 3000 ? 'bad' : 'warn',
    title: `Barisan tapau melebihi ${QUEUE_LIMIT} minit pada ${busy.length} jam seminggu`,
    what: `Paling teruk ${HARI_PENUH[worst.dow]} ${hr(worst.hour)}: purata ${N(worst.wait_min).toFixed(0)} minit. ${wkBusy.length ? `Hari bekerja: ${windows(wkBusy.map((r) => r.hour))}.` : ''} ${weBusy.length ? `Hujung minggu: ${windows(weBusy.map((r) => r.hour))}.` : ''} Kira-kira ${fmtN(walkWeek)} orang seminggu keluar dari barisan sebelum sempat pesan, lebih kurang ${money(lostMonth)} sebulan.`,
    why: kitchenCap ? `Pada jam yang tenang, dapur menyiapkan sehingga ${fmtN(kitchenCap)} pesanan sejam tanpa barisan. Pada jam sibuk ini purata ${fmtN(ZI.mean(busy.map((r) => N(r.orders))))} pesanan sejam datang serentak, jadi setiap pesanan tambahan menambah masa tunggu untuk semua orang di belakang.` : 'Pesanan datang serentak lebih cepat daripada dapur boleh siapkan.',
    sure: `Purata ${H.length} jam rekod seminggu, sepanjang 12 minggu. Corak jam sibuk sangat jelas. Nilai jualan terlepas lebih kasar: ia menganggap setiap orang yang keluar akan berbelanja purata bil (${money(avgBill, 2)}).`,
    advice: `Tolak pesanan awal untuk jam-jam ini: letak kod QR "Tapau tanpa beratur" di kaunter, meja dan profil Google. Pesanan awal masuk dapur sebelum pelanggan sampai, jadi rush tersebar ke slot sebelum dan selepas jam puncak. ${excess > 0 ? `Sasaran: kira-kira ${fmtN(excess)} pesanan sejam lagi melalui laman web; tetapan sekarang menerima ${cap15} pesanan bagi setiap slot 15 minit (${cap15 * 4} sejam).` : ''}`,
    evidence: heat }, AKI.L)
    : ZI.insight({ tone: 'good', title: `Tiada jam dengan barisan melebihi ${QUEUE_LIMIT} minit`, what: 'Masa tunggu tapau kekal rendah sepanjang minggu.', why: 'Pesanan setiap jam kekal dalam kemampuan dapur.', sure: `Berdasarkan ${H.length} jam rekod seminggu.`, advice: 'Teruskan. Semak semula selepas cuti sekolah atau Ramadan.', evidence: heat }, AKI.L);

  // ── 3. Delivery apps ──
  const dl12 = sumRows(L12, (r) => N(r.delivery)), dlP = sumRows(P12, (r) => N(r.delivery)), tp12 = sumRows(L12, (r) => N(r.tapau)), tpP = sumRows(P12, (r) => N(r.tapau));
  const dlG = P12.length === 12 ? dl12 / dlP - 1 : null, tpG = P12.length === 12 ? tp12 / tpP - 1 : null, commission = dl12 * rate;
  const share12 = dl12 / sumRows(L12, tot), shareP = P12.length === 12 ? dlP / sumRows(P12, tot) : null;
  const deliveryCard = ZI.insight({ tone: dlG != null && dlG > 0.1 ? 'warn' : 'info',
    title: `Aplikasi penghantaran menyimpan ${money(commission)} daripada jualan anda dalam 12 bulan`,
    what: `Pesanan penghantaran berjumlah ${money(dl12)} (${AKI.pc(share12)} daripada semua jualan${shareP != null ? `, berbanding ${AKI.pc(shareP)} tahun sebelumnya` : ''}). Pada komisen ${AKI.pc(rate)}, ${money(commission)} pergi kepada platform.`,
    why: dlG != null ? (dlG > tpG ? `Penghantaran tumbuh ${AKI.sign(dlG)}, lebih cepat daripada tapau di kaunter (${AKI.sign(tpG)}). Pelanggan yang mahu pesan awal dari rumah atau pejabat tiada cara lain selain aplikasi.` : `Penghantaran tumbuh ${AKI.sign(dlG)}, tidak lebih cepat daripada tapau di kaunter (${AKI.sign(tpG)}), jadi ia belum mengambil alih pelanggan tapau.`) : 'Belum cukup dua tahun data untuk membandingkan.',
    sure: 'Jumlah dan komisen terus daripada penyata bulanan. Berapa ramai pelanggan penghantaran sanggup datang ambil sendiri tidak diketahui, jadi angka di bawah ialah senario, bukan janji.',
    advice: `Setiap 10% pesanan penghantaran yang bertukar kepada pesan awal dan ambil sendiri menyimpan kira-kira ${money(dl12 * 0.1 * rate)} setahun. Masukkan kad kecil dengan pautan laman web dalam setiap bungkusan penghantaran, dan beri pelanggan yang ambil sendiri sesuatu yang aplikasi tidak beri, contohnya teh tarik percuma.` }, AKI.L);

  // ── 4. Which dishes make the money ──
  const months = [...new Set(h.items.map((r) => r.month))].sort(), m12 = months.slice(-12);
  const qtyOf = (id, ms) => sumRows(h.items.filter((r) => r.item_id === id && ms.includes(r.month)), (r) => N(r.qty));
  const dishes = data.items.map((x) => { const q = qtyOf(x.id, m12); return { x, q, rev: q * N(x.price), profit: q * (N(x.price) - N(x.cost)) }; }).sort((a, b) => b.profit - a.profit);
  const profitAll = sumRows(dishes, (d) => d.profit);
  const byKitchen = ['ali', 'muthu', 'ahhock', 'minum'].map((u) => ({ label: UNCLE[u], value: sumRows(dishes.filter((d) => d.x.uncle === u), (d) => d.profit), note: AKI.pc(sumRows(dishes.filter((d) => d.x.uncle === u), (d) => d.profit) / profitAll) + ' untung' }));
  const top = dishes[0], margin = (d) => 1 - N(d.x.cost) / N(d.x.price);
  // Trend: the last 6 months against the same 6 months a year earlier, so seasons do not distort it.
  const recent = months.slice(-6), before = months.slice(-18, -12);
  const trends = before.length === 6 ? dishes.map((d) => { const a = recent.map((m) => qtyOf(d.x.id, [m])), b = before.map((m) => qtyOf(d.x.id, [m])); return { ...d, change: ZI.mean(a) / ZI.mean(b) - 1, test: ZI.differs(a, b) }; }) : [];
  const falling = trends.filter((d) => d.change < -0.15 && d.test.p < 0.05).sort((a, b) => a.change - b.change)[0];
  const dishTable = `<div class="table-wrap"><table class="table"><thead><tr><th>Menu</th><th>Dapur</th><th class="num">Dijual (12 bln)</th><th class="num">Jualan</th><th class="num">Untung kasar</th><th class="num">Margin</th></tr></thead><tbody>
    ${dishes.map((d) => `<tr><td>${esc(d.x.name_ms)}</td><td><span class="k-${d.x.uncle}">${UNCLE[d.x.uncle]}</span></td><td class="num">${fmtN(d.q)}</td><td class="num">${money(d.rev)}</td><td class="num"><b>${money(d.profit)}</b></td><td class="num">${AKI.pc(margin(d))}</td></tr>`).join('')}</tbody></table></div>`;
  const topCard = ZI.insight({ tone: 'info', title: `${esc(top.x.name_ms)} membawa ${AKI.pc(top.profit / profitAll)} daripada untung kasar menu`,
    what: `${fmtN(top.q)} dijual dalam 12 bulan, untung kasar ${money(top.profit)}. ${dishes.slice(1, 3).map((d) => `${esc(d.x.name_ms)} (${AKI.pc(d.profit / profitAll)})`).join(' dan ')} di tempat kedua dan ketiga.`,
    why: `Ia gabungan jualan yang tinggi dan margin ${AKI.pc(margin(top))}. Menu dengan margin tinggi tetapi jualan rendah tidak banyak menambah untung.`,
    sure: 'Kuantiti dari rekod jualan bulanan. Kos ialah anggaran bahan yang anda masukkan di tab Menu, jadi kemas kini kos supaya margin tepat.',
    advice: `Letakkan ${esc(top.x.name_ms)} di bahagian paling atas laman web dan gambar utama Google. Jika harga bahan naik, lindungi margin menu ini dahulu.` }, AKI.L);
  const fallCard = falling ? ZI.insight({ tone: 'warn', title: `Jualan ${esc(falling.x.name_ms)} ${AKI.sign(falling.change)} berbanding tahun lalu`,
    what: `Purata ${fmtN(ZI.mean(recent.map((m) => qtyOf(falling.x.id, [m]))))} sebulan dalam 6 bulan terakhir, berbanding ${fmtN(ZI.mean(before.map((m) => qtyOf(falling.x.id, [m]))))} pada bulan yang sama tahun lalu. Ia kini ${AKI.pc(falling.profit / profitAll)} daripada untung kasar.`,
    why: 'Data jualan menunjukkan berapa, bukan kenapa. Semak dengan dapur: rasa, saiz hidangan, atau pesaing berdekatan.',
    sure: `Perbezaan ini lebih besar daripada turun naik biasa (${AKI.pText(falling.test.p)}), dan dibandingkan dengan bulan yang sama supaya musim tidak mengelirukan.`,
    advice: falling.profit / profitAll < 0.02 ? `Ia menyumbang sedikit untung. Pertimbangkan untuk mengeluarkannya atau menjualnya pada hari tertentu sahaja, supaya dapur ${UNCLE[falling.x.uncle]} lebih laju untuk menu yang laris.` : `Ia masih penting kepada untung. Cuba satu perubahan sebulan (resipi, harga atau gambar) dan lihat semula di sini.` }, AKI.L) : '';

  // ── 5. Ramadan ──
  const medDine = [...M].map((r) => N(r.dine_in)).sort((a, b) => a - b)[Math.floor(M.length / 2)];
  const ramM = M.filter((r) => N(r.dine_in) < medDine * 0.8);
  const around = (r, k) => { const i = M.indexOf(r); return ZI.mean([M[i - 1], M[i + 1]].filter(Boolean).map((x) => N(x[k]))); };
  const lift = (k) => ZI.mean(ramM.map((r) => N(r[k]) / around(r, k) - 1));
  const daysTo = Math.round((new Date(RAMADAN_2027 + 'T00:00:00Z') - new Date(myNow().day + 'T00:00:00Z')) / 864e5);
  const ramCard = ramM.length && daysTo > 0 ? ZI.insight({ tone: lift('tapau') > 0 ? 'warn' : 'info',
    title: `Ramadan dijangka mula ${dayLabel(RAMADAN_2027)} 2027, ${daysTo} hari lagi`,
    what: `Pada ${ramM.map((r) => AKI.monY(r.month)).join(' dan ')}, jualan makan di kedai ${AKI.sign(lift('dine_in'))} berbanding purata bulan sebelum dan selepasnya. Tapau ${AKI.sign(lift('tapau'))}, penghantaran ${AKI.sign(lift('delivery'))}.`,
    why: lift('tapau') > 0 ? 'Pelanggan beralih daripada makan di kedai kepada bungkus untuk berbuka di rumah.' : 'Jualan di kedai turun tanpa diganti oleh tapau.',
    sure: `${ramM.length} bulan Ramadan dalam data, dikenal pasti secara automatik sebagai bulan dengan jualan di kedai jauh di bawah biasa.`,
    advice: lift('tapau') > 0 ? `Buka pesanan awal untuk tapau berbuka seminggu sebelum Ramadan, dengan slot ambil dari 5:30 petang, supaya pelanggan tapau tidak lari ke aplikasi penghantaran (${AKI.pc(rate)} komisen).` : 'Rancang menu atau promosi berbuka untuk menarik pelanggan makan di kedai.' }, AKI.L) : '';

  el.innerHTML = `<div class="kpis">
      ${AKI.kpi('Jualan ' + AKI.monY(last.month), money(tot(last)), `${AKI.sign(yoy)} berbanding tahun lalu`, yoy >= 0 ? 'up' : 'down')}
      ${AKI.kpi('Purata bil', money(avgBill, 2), `${fmtN(N(last.bills))} bil bulan lepas`)}
      ${AKI.kpi('Komisen aplikasi penghantaran', money(commission), '12 bulan terakhir', 'down')}
      ${AKI.kpi('Keluar dari barisan', fmtN(walkWeek), 'orang seminggu', walkWeek ? 'down' : '')}</div>
    <div class="ana-grid">
      <div class="card"><h2>Jualan bulanan dan 3 bulan akan datang</h2><p class="sub">Makan di kedai, tapau dan penghantaran bersama. Garis putus-putus ialah ramalan.</p>
        ${ZI.chart(M.map((r) => ({ label: AKI.monY(r.month), value: tot(r) })), f, fut)}${f ? ZI.modelNote(f, 'ms', (v) => money(v)) : ''}</div>
      ${queueCard}
      ${ramCard}
      ${deliveryCard}
      <div class="card"><h2>Untung kasar mengikut dapur</h2><p class="sub">12 bulan terakhir: harga tolak kos bahan, darab kuantiti dijual.</p>${ZI.bars(byKitchen)}</div>
      ${topCard}
      ${fallCard}
      <div class="card"><h2>Setiap menu, 12 bulan terakhir</h2><p class="sub">Disusun ikut untung kasar.</p>${dishTable}</div>
    </div>`;
}
