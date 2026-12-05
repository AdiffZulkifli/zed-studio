// === PUSAT TUISYEN CERDIK — Analisis tab ===
// Monthly history (pc_monthly) + live class data → KPIs, trend + forecast, fees, fill rates, plain-language insights.
const MONTHS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const rm = n => 'RM ' + Math.round(n).toLocaleString('ms-MY');
const mLabel = d => MONTHS[new Date(d).getMonth()];
const BR_COLORS = ['var(--ink)', '#7c8fd0'];

async function renderAnalytics() {
  const el = $('anaBody');
  let rows;
  try { rows = await (await fetch(`${PC_URL}/rest/v1/pc_monthly?select=*&order=month`, { headers: PC.headers() })).json(); }
  catch (e) { el.innerHTML = '<p class="empty">Data tidak dapat dimuatkan.</p>'; return; }

  const months = [...new Set(rows.map(r => r.month))];
  const branches = data.branches.map(b => b.id);
  const sum = (m, k) => rows.filter(r => r.month === m).reduce((a, r) => a + Number(r[k]), 0);
  const total = months.map(m => sum(m, 'students'));
  const last = months.length - 1;

  // Forecast: models fitted to these months and tested on them (shared ZI toolkit, same method as Studio).
  const pupils = (v) => Math.round(v) + ' pelajar';
  const f = ZI.forecast(total), fc = f ? f.points.map(p => Math.round(p.value)) : [];
  const jan = months.findIndex(m => new Date(m).getMonth() === 0);
  const janBoost = jan > 0 ? total[jan] / total[jan - 1] : 1;

  const trials = months.map(m => sum(m, 'trials')), enrolled = months.map(m => sum(m, 'enrolled'));
  const conv = Math.round(enrolled.slice(-3).reduce((a, b) => a + b) / Math.max(1, trials.slice(-3).reduce((a, b) => a + b)) * 100);
  const coll = months.map(m => sum(m, 'collected')), over = months.map(m => sum(m, 'overdue'));
  const delta = total[last] - total[last - 1];

  // Live: fill rate by subject + busiest day
  const bySubj = data.subjects.map(s => {
    const cs = data.classes.filter(c => c.subject_id === s.id);
    const t = cs.reduce((a, c) => a + c.seats_total, 0), k = cs.reduce((a, c) => a + c.seats_taken, 0);
    return { name: s.name_ms, pct: t ? Math.round(k / t * 100) : 0, left: t - k };
  }).filter(s => s.left >= 0 && s.pct).sort((a, b) => b.pct - a.pct);
  const byDay = DAYS.slice(1).map((d, i) => ({ d, k: data.classes.filter(c => c.day === i + 1).reduce((a, c) => a + c.seats_taken, 0) }));
  const busiest = byDay.reduce((a, b) => (b.k > a.k ? b : a));
  const lowest = bySubj[bySubj.length - 1];

  const brLast = branches.map(id => (rows.find(r => r.month === months[last] && r.branch_id === id) || {}).students || 0);
  const brFirst = branches.map(id => (rows.find(r => r.month === months[0] && r.branch_id === id) || {}).students || 1);
  const growth = branches.map((_, i) => Math.round((brLast[i] / brFirst[i] - 1) * 100));
  const fastest = growth[0] >= growth[1] ? 0 : 1;

  el.innerHTML = `
    <div class="kpis">
      ${kpi('Pelajar aktif', total[last], `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)} berbanding ${mLabel(months[last - 1])}`, delta >= 0)}
      ${kpi('Yuran dikutip', rm(coll[last]), `bulan ${mLabel(months[last])}`)}
      ${kpi('Tunggakan', rm(over[last]), `${Math.round(over[last] / (coll[last] + over[last]) * 100)}% daripada jumlah yuran`, false)}
      ${kpi('Percubaan → daftar', conv + '%', '3 bulan terakhir', true)}
    </div>

    <div class="insights">
      <h3>Apa yang data beritahu</h3>
      <ul>
        <li><b>Jangkaan ${mLabel(addM(months[last], 1))}–${mLabel(addM(months[last], 3))}:</b> ${f ? `sekitar ${fc[0]} → ${fc[2]} pelajar (julat bulan depan ${Math.round(f.points[0].low)}–${Math.round(f.points[0].high)}). Bila diuji pada bulan-bulan lepas, ramalan ini tersasar purata ${Math.round(f.accuracy.mae)} pelajar.` : 'belum cukup data untuk ramalan yang diuji.'}
          Januari lalu pelajar naik ${Math.round((janBoost - 1) * 100)}%, jadi sediakan guru dan kelas tambahan sebelum sesi baharu.</li>
        <li><b>${data.branches[fastest].area}</b> berkembang paling pantas (+${growth[fastest]}% dalam 12 bulan).</li>
        <li><b>${busiest.d}</b> ialah hari paling sibuk (${busiest.k} tempat diambil). Kelas baharu lebih mudah diisi pada hari lain.</li>
        ${lowest ? `<li><b>${pcEsc(lowest.name)}</b> paling banyak tempat kosong (${lowest.pct}% penuh). Pertimbangkan promosi atau gabung kelas.</li>` : ''}
        <li>Tunggakan turun daripada ${rm(over[0])} kepada ${rm(over[last])}. Peringatan WhatsApp automatik boleh kurangkan lagi.</li>
      </ul>
    </div>

    <div class="charts">
      <figure class="chart chart--wide">
        <figcaption><h3>Pelajar aktif setiap bulan</h3>
          <span class="legend">${data.branches.map((b, i) => `<i style="--c:${BR_COLORS[i]}"></i>${pcEsc(b.area)}`).join('')}<i style="--c:var(--hl)"></i>Jumlah<i class="dash"></i>Jangkaan</span></figcaption>
        ${lineChart(months, branches.map(id => months.map(m => (rows.find(r => r.month === m && r.branch_id === id) || {}).students || 0)), total, fc)}
        ${ZI.modelNote(f, 'ms', pupils)}
      </figure>
      <figure class="chart">
        <figcaption><h3>Yuran: dikutip vs tunggakan</h3><span class="legend"><i style="--c:var(--ink)"></i>Dikutip<i style="--c:var(--red)"></i>Tunggakan</span></figcaption>
        ${feeBars(months, coll, over)}
      </figure>
      <figure class="chart">
        <figcaption><h3>Kelas penuh mengikut subjek</h3><span class="legend">Data langsung daripada jadual</span></figcaption>
        <div class="hbars">${bySubj.map(s => `<div class="hbar"><span>${pcEsc(s.name)}</span><div><i style="width:${s.pct}%"></i></div><b>${s.pct}%</b></div>`).join('')}</div>
      </figure>
    </div>`;
}

function kpi(label, value, note, good) {
  const cls = good === undefined ? '' : good ? ' up' : ' down';
  return `<div class="stat kpi"><span>${label}</span><strong>${value}</strong><em class="${cls}">${note}</em></div>`;
}
function addM(d, k) { const x = new Date(d); x.setMonth(x.getMonth() + k); return x; }

function lineChart(months, series, total, fc) {
  const W = 640, H = 220, P = { l: 34, r: 12, t: 12, b: 26 };
  const nAll = months.length + fc.length, max = Math.ceil(Math.max(...total, ...fc) / 100) * 100;
  const x = i => P.l + i * (W - P.l - P.r) / (nAll - 1), y = v => H - P.b - v / max * (H - P.t - P.b);
  const grid = [0, .25, .5, .75, 1].map(f => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(max * f)}" y2="${y(max * f)}"/><text x="${P.l - 6}" y="${y(max * f) + 4}" text-anchor="end">${max * f}</text>`).join('');
  const labels = [...months, ...fc.map((_, k) => addM(months[months.length - 1], k + 1))].map((m, i) => `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${mLabel(m)}</text>`).join('');
  const pts = arr => arr.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const L = months.length - 1;
  const tot = `<polyline class="total" points="${pts(total)}"/><polyline class="fc" points="${x(L)},${y(total[L])} ${fc.map((v, k) => `${x(L + k + 1)},${y(v)}`).join(' ')}"/>
    <text class="tl" x="${x(L)}" y="${y(total[L]) + 18}" text-anchor="middle">Jumlah ${total[L]}</text>
    ${fc.map((v, k) => `<circle class="fcd" cx="${x(L + k + 1)}" cy="${y(v)}" r="3.5"><title>Jangkaan: ${v}</title></circle>`).join('')}`;
  const lines = series.map((s, i) => `<polyline style="stroke:${BR_COLORS[i]}" points="${pts(s)}"/>${s.map((v, k) => `<circle style="fill:${BR_COLORS[i]}" cx="${x(k)}" cy="${y(v)}" r="2.5"><title>${mLabel(months[k])}: ${v}</title></circle>`).join('')}`).join('');
  return `<svg class="svgc line" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pelajar aktif setiap bulan dengan jangkaan 3 bulan">
    <g class="grid">${grid}</g><g class="ax">${labels}</g>${tot}${lines}</svg>`;
}

function feeBars(months, coll, over) {
  const W = 480, H = 260, P = { l: 34, r: 4, t: 8, b: 22 }, n = months.length;
  const max = Math.max(...coll.map((c, i) => c + over[i])), bw = (W - P.l - P.r) / n;
  const y = v => (H - P.t - P.b) * v / max;
  const ticks = [0, .5, 1].map(f => `<line x1="${P.l}" x2="${W - P.r}" y1="${H - P.b - y(max * f)}" y2="${H - P.b - y(max * f)}"/><text x="${P.l - 4}" y="${H - P.b - y(max * f) + 4}" text-anchor="end">${Math.round(max * f / 1000)}k</text>`).join('');
  const bars = months.map((m, i) => {
    const bx = P.l + i * bw + 2, hc = y(coll[i]), ho = y(over[i]), base = H - P.b;
    return `<g><title>${mLabel(m)}: dikutip ${rm(coll[i])}, tunggakan ${rm(over[i])}</title>
      <rect x="${bx}" y="${base - hc}" width="${bw - 4}" height="${hc}" fill="var(--ink)" rx="2"/>
      <rect x="${bx}" y="${base - hc - ho - 1}" width="${bw - 4}" height="${ho}" fill="var(--red)" rx="2"/>
      ${i % 2 ? '' : `<text x="${bx + (bw - 4) / 2}" y="${H - 6}" text-anchor="middle">${mLabel(m)}</text>`}</g>`;
  }).join('');
  return `<svg class="svgc" viewBox="0 0 ${W} ${H}" role="img" aria-label="Yuran dikutip dan tunggakan setiap bulan"><g class="grid">${ticks}</g><g class="ax">${bars}</g></svg>`;
}
