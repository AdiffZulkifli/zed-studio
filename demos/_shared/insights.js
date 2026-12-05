// === ZED STUDIO DEMOS — shared Insights toolkit (window.ZI) ===
// Used by every demo admin's Insights page (Serambi Coffee, Garing Express, Pusat Tuisyen Cerdik).
// - ZI.forecast(y): the same fitted, backtested forecast as Studio (copied from tuition-saas/lib/forecast.js,
//   keep the two in step). Models are fitted to the data and tested on its own recent months.
// - ZI.get(table, query): read a demo table from Supabase.
// - ZI.chart / ZI.bars / ZI.insight / ZI.modelNote: small, theme-able renderers (inline SVG, no libraries).
// Each page brings its own colours through CSS variables: --zi-ink, --zi-muted, --zi-accent, --zi-line, --zi-card, --zi-good, --zi-bad.
(function () {
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  const grid = (from, to, step) => { const out = []; for (let v = from; v <= to + 1e-9; v += step) out.push(Math.round(v * 100) / 100); return out; };
  const A = grid(0.05, 0.95, 0.05), B = grid(0.05, 0.5, 0.05), PHI = [0.8, 0.85, 0.9, 0.95, 0.98], G = grid(0.05, 0.6, 0.05);
  
  // ---- the models. run(y, p) returns { sse, state }; ahead(state, k) is the forecast k months on.
  function ses(y, { a }) {
    let l = y[0], sse = 0;
    for (let t = 1; t < y.length; t++) { const e = y[t] - l; sse += e * e; l += a * e; }
    return { sse, ahead: () => l };
  }
  function holt(y, { a, b, phi = 1 }) {
    let l = y[0], tr = y.length > 1 ? y[1] - y[0] : 0, sse = 0;
    for (let t = 1; t < y.length; t++) {
      const fit = l + phi * tr, e = y[t] - fit; sse += e * e;
      const prev = l; l = fit + a * e; tr = phi * tr + b * (l - prev - phi * tr);
    }
    return { sse, ahead: (k) => { let s = 0, p = 1; for (let i = 1; i <= k; i++) { p *= phi; s += p; } return l + s * tr; } };
  }
  // Additive Holt-Winters with a 12-month season. Starts from the first year's average and pattern.
  function hw(y, { a, b, g }) {
    const m = 12, first = y.slice(0, m), l0 = mean(first);
    let l = l0, tr = (mean(y.slice(m, 2 * m)) - l0) / m, sse = 0;
    const s = first.map((v) => v - l0);
    for (let t = m; t < y.length; t++) {
      const fit = l + tr + s[t % m], e = y[t] - fit; sse += e * e;
      const prev = l; l = a * (y[t] - s[t % m]) + (1 - a) * (l + tr);
      tr = b * (l - prev) + (1 - b) * tr; s[t % m] = g * (y[t] - l) + (1 - g) * s[t % m];
    }
    const n = y.length;
    return { sse, ahead: (k) => l + k * tr + s[(n + k - 1) % m] };
  }
  const naive = (y) => ({ sse: 0, ahead: () => y.at(-1) });
  const snaive = (y) => ({ sse: 0, ahead: (k) => y[y.length - 12 + ((k - 1) % 12)] });
  
  /** Every model: how much history it needs, the parameter grid, and plain words for the owner. */
  const MODELS = [
    { id: "snaive", min: 12, label: "Same month last year", plain: "next month will look like the same month last year", params: [{}], run: snaive, baseline: true },
    { id: "naive", min: 2, label: "Same as last month", plain: "next month will look like this month", params: [{}], run: naive, baseline: true },
    { id: "ses", min: 4, label: "Exponential smoothing", plain: "a weighted average where recent months count more", params: A.map((a) => ({ a })), run: ses },
    { id: "holt", min: 5, label: "Trend smoothing (Holt)", plain: "your recent level plus the direction it is moving", params: A.flatMap((a) => B.map((b) => ({ a, b }))), run: holt },
    { id: "damped", min: 6, label: "Damped trend", plain: "your recent direction, assumed to level off over time", params: A.filter((_, i) => i % 2 === 0).flatMap((a) => B.flatMap((b) => PHI.map((phi) => ({ a, b, phi })))), run: holt },
    { id: "hw", min: 24, label: "Seasonal smoothing (Holt-Winters)", plain: "your level, trend and the usual pattern of each month of the year", params: A.filter((_, i) => i % 2 === 0).flatMap((a) => [0.05, 0.1, 0.2].flatMap((b) => G.filter((_, i) => i % 2 === 0).map((g) => ({ a, b, g })))), run: hw },
  ];
  
  /** Fit one model: the parameters with the smallest one-step-ahead squared error on y. */
  function fit(model, y) {
    let best = null;
    for (const p of model.params) {
      const r = model.run(y, p);
      if (!best || r.sse < best.sse) best = { ...r, p };
    }
    return best;
  }
  
  /**
   * Rolling-origin backtest: refit at each of the last `origins` months, forecast up to `h` ahead,
   * and collect the errors (actual − forecast) with their horizon.
   */
  function backtest(model, y, h = 3, origins = 6) {
    const errors = [];
    const firstOrigin = Math.max(model.min, y.length - origins);
    for (let o = firstOrigin; o < y.length; o++) {
      const f = fit(model, y.slice(0, o));
      for (let k = 1; k <= h && o + k - 1 < y.length; k++) errors.push({ k, e: y[o + k - 1] - f.ahead(k), actual: y[o + k - 1] });
    }
    return errors;
  }
  
  const quantile = (a, q) => { if (!a.length) return 0; const s = [...a].sort((x, z) => x - z), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
  
  /**
   * Forecast the next h months of y (oldest first). Returns null under 6 months: too little to test honestly.
   * { model, label, plain, params, points:[{value,low,high}], accuracy:{ mae, mape, tests, beatBaseline }, history, candidates }
   */
  function forecast(y, h = 3) {
    const n = y.length;
    if (n < 6) return null;
    const scored = [];
    for (const m of MODELS) {
      if (n < m.min + 2) continue; // needs history to fit, plus at least two months to test on
      const errs = backtest(m, y, h);
      if (errs.length < 3) continue;
      scored.push({ m, errs, mae: mean(errs.map((x) => Math.abs(x.e))) });
    }
    if (!scored.length) return null;
    const baseline = scored.find((s) => s.m.id === (n >= 14 ? "snaive" : "naive")) ?? scored.find((s) => s.m.baseline);
    const best = scored.reduce((x, z) => (z.mae < x.mae ? z : x));
    const chosen = best.mae < baseline.mae * 0.98 ? best : baseline; // a fancier model has to earn its place
    const final = fit(chosen.m, y);
    // 80% range from the backtest errors, widened by horizon (errors grow roughly with the square root of the horizon).
    const scaled = chosen.errs.map((x) => Math.abs(x.e) / Math.sqrt(x.k));
    const q = quantile(scaled, 0.8);
    const points = Array.from({ length: h }, (_, i) => {
      const k = i + 1, v = Math.max(0, final.ahead(k)), w = q * Math.sqrt(k);
      return { value: v, low: Math.max(0, v - w), high: v + w };
    });
    const pct = chosen.errs.filter((x) => x.actual > 0).map((x) => Math.abs(x.e) / x.actual);
    return {
      model: chosen.m.id, label: chosen.m.label, plain: chosen.m.plain, params: final.p,
      method: ["snaive", "hw"].includes(chosen.m.id) ? "seasonal" : "trend",
      points,
      accuracy: { mae: chosen.mae, mape: pct.length ? mean(pct) : null, tests: chosen.errs.length, beatBaseline: chosen !== baseline, baseline: baseline.m.label, baselineMae: baseline.mae },
      history: n,
      candidates: scored.map((s) => ({ id: s.m.id, label: s.m.label, mae: Math.round(s.mae) })).sort((x, z) => x.mae - z.mae),
    };
  }
  

  // ---------------------------------------------------------------- data
  const URL_ = 'https://dlzvfbdolcnxxeavuuan.supabase.co';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRsenZmYmRvbGNueHhlYXZ1dWFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY5OTIzODksImV4cCI6MjA5MjU2ODM4OX0.OYLIsUxoyADwO13JUh2SSynUmZzfm9rjQFTrXdofpPA';
  /** Read every row of a demo table (pages through Supabase's 1000-row limit). */
  async function get(table, query = 'select=*') {
    const out = [];
    for (let from = 0; ; from += 1000) {
      const r = await fetch(`${URL_}/rest/v1/${table}?${query}`, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, Range: `${from}-${from + 999}` } });
      if (!r.ok) throw new Error(`${table}: ${r.status}`);
      const rows = await r.json(); out.push(...rows);
      if (rows.length < 1000) return out;
    }
  }
  const by = (rows, key) => rows.reduce((m, r) => { const k = typeof key === 'function' ? key(r) : r[key]; (m[k] ||= []).push(r); return m; }, {});
  const sumOf = (rows, k) => rows.reduce((s, r) => s + Number(r[k] || 0), 0);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rm = (n, dp = 0) => 'RM ' + Number(n).toLocaleString('en-MY', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  const pct = (x) => (x >= 0 ? '+' : '−') + Math.abs(Math.round(x * 100)) + '%';

  // ---------------------------------------------------------------- renderers
  /**
   * Line chart of a monthly series with the forecast and its 80% range.
   * series: [{ label, value }], f: result of forecast() or null, futureLabels: ['Dec', 'Jan', 'Feb']
   */
  function chart(series, f, futureLabels = [], { height = 220, fmt = rm } = {}) {
    const W = 720, H = height, P = { l: 56, r: 12, t: 12, b: 28 };
    const vals = series.map((s) => s.value), fut = f ? f.points : [];
    const all = [...vals, ...fut.map((p) => p.high)], max = Math.max(...all) * 1.08 || 1;
    const n = vals.length + fut.length, x = (i) => P.l + (i * (W - P.l - P.r)) / Math.max(1, n - 1), y = (v) => H - P.b - (v / max) * (H - P.t - P.b);
    const line = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const last = vals.length - 1;
    const fLine = fut.length ? `M${x(last)},${y(vals[last])}` + fut.map((p, k) => `L${x(last + k + 1)},${y(p.value)}`).join('') : '';
    // The range: along the highs, back along the lows, closed at the last real month.
    const band = fut.length ? `M${x(last)},${y(vals[last])}` + fut.map((p, k) => `L${x(last + k + 1)},${y(p.high)}`).join('')
      + [...fut].reverse().map((p, k) => `L${x(last + fut.length - k)},${y(p.low)}`).join('') + 'Z' : '';
    const short = (v) => (max > 20000 && fmt === rm ? 'RM ' + Math.round(v / 1000) + 'k' : fmt(v)); // axis labels stay narrow
    const ticks = [0, 0.5, 1].map((t) => `<text x="${P.l - 8}" y="${y(max * t) + 4}" text-anchor="end">${esc(short(max * t / 1.08))}</text><line x1="${P.l}" x2="${W - P.r}" y1="${y(max * t / 1.08)}" y2="${y(max * t / 1.08)}" class="zi-grid"/>`).join('');
    const labels = [...series.map((s) => s.label), ...futureLabels].map((l, i) => (i % Math.ceil(n / 9) === 0 || i >= vals.length ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle"${i >= vals.length ? ' class="zi-fut"' : ''}>${esc(l)}</text>` : '')).join('');
    return `<svg class="zi-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly trend with a 3-month forecast">${ticks}
      ${band ? `<path d="${band}" class="zi-band"/>` : ''}<path d="${line}" class="zi-line"/>${fLine ? `<path d="${fLine}" class="zi-fline"/>` : ''}
      ${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="2.5" class="zi-dot"><title>${esc(series[i].label)}: ${esc(fmt(v))}</title></circle>`).join('')}
      ${fut.map((p, k) => `<circle cx="${x(last + k + 1)}" cy="${y(p.value)}" r="3.5" class="zi-fdot"><title>${esc(futureLabels[k] || '')}: ${esc(fmt(p.value))} (${esc(fmt(p.low))}–${esc(fmt(p.high))})</title></circle>`).join('')}${labels}</svg>`;
  }
  /** Horizontal bars: [{ label, value, note, tone }] */
  function bars(items, fmt = rm) {
    const max = Math.max(...items.map((i) => Math.abs(i.value))) || 1;
    return `<div class="zi-bars">${items.map((i) => `<div class="zi-bar"><span class="zi-bar__label">${esc(i.label)}</span>
      <span class="zi-bar__track"><span class="zi-bar__fill ${i.tone ? 'zi-' + i.tone : ''}" style="width:${(Math.abs(i.value) / max) * 100}%"></span></span>
      <span class="zi-bar__val">${esc(fmt(i.value))}${i.note ? ` <small>${esc(i.note)}</small>` : ''}</span></div>`).join('')}</div>`;
  }
  /** One insight: what happened, why, how sure, what to do, with its evidence. All strings may contain simple HTML from the page. */
  function insight({ tone = 'info', title, what, why, sure, advice, evidence = '' }, L) {
    return `<article class="zi-insight zi-${tone}"><h3>${title}</h3>
      <dl><dt>${L.what}</dt><dd>${what}</dd><dt>${L.why}</dt><dd>${why}</dd>${sure ? `<dt>${L.sure}</dt><dd>${sure}</dd>` : ''}<dt>${L.advice}</dt><dd>${advice}</dd></dl>
      ${evidence ? `<div class="zi-evidence">${evidence}</div>` : ''}</article>`;
  }
  /** "How this forecast works", in English or Malay. */
  function modelNote(f, lang = 'en', fmt = rm) {
    if (!f) return '';
    const a = f.accuracy, p = a.mape != null ? Math.round(a.mape * 100) : null;
    const ms = lang === 'ms';
    const names = ms ? { snaive: 'Sama seperti bulan yang sama tahun lalu', naive: 'Sama seperti bulan lepas', ses: 'Pelicinan eksponen', holt: 'Pelicinan trend (Holt)', damped: 'Trend teredam', hw: 'Pelicinan bermusim (Holt-Winters)' } : null;
    const label = names ? names[f.model] : f.label;
    const params = Object.entries(f.params || {}).map(([k, v]) => `${{ a: 'α', b: 'β', g: 'γ', phi: 'φ' }[k]} = ${v}`).join(', ');
    const rows = f.candidates.map((c) => `<tr${c.id === f.model ? ' class="on"' : ''}><td>${esc(names ? names[c.id] : c.label)}${c.id === f.model ? ' ✓' : ''}</td><td>${esc(fmt(c.mae))}</td></tr>`).join('');
    return ms
      ? `<details class="zi-model"><summary>Bagaimana ramalan ini berfungsi</summary>
        <p><b>Model: ${esc(label)}.</b>${params ? ` Tetapannya dipadankan dengan ${f.history} bulan data anda: ${esc(params)}.` : ` Ia belajar daripada ${f.history} bulan data anda.`}</p>
        <p><b>Diuji dengan data anda sendiri.</b> Kami berpura-pura berada pada bulan yang lebih awal, meramal 1 hingga 3 bulan ke depan, dan membandingkan dengan apa yang benar-benar berlaku, sebanyak ${a.tests} kali. Purata tersasar: ${esc(fmt(a.mae))}${p != null ? ` (kira-kira ${p}%)` : ''}. ${a.beatBaseline ? `Ia lebih tepat daripada peraturan mudah “${esc((names[(MODELS.find((m) => m.label === a.baseline) || {}).id] || a.baseline).toLowerCase())}”.` : 'Tiada model lain yang lebih tepat daripada peraturan mudah ini, jadi kami gunakannya dengan jujur.'}</p>
        ${f.method !== 'seasonal' && f.history < 24 ? '<p><b>Had model ini:</b> dengan kurang daripada 2 tahun data, ia belum boleh belajar corak musim (contohnya lonjakan setiap Januari). Gunakan pengalaman anda untuk bulan-bulan seperti itu.</p>' : ''}
        <p><b>Julat berlorek</b> datang daripada kesilapan ujian itu: kira-kira 8 daripada 10 kali, nombor sebenar jatuh dalam julat ini.</p>
        <table><thead><tr><th>Model yang dicuba</th><th>Purata tersasar</th></tr></thead><tbody>${rows}</tbody></table></details>`
      : `<details class="zi-model"><summary>How this forecast works</summary>
        <p><b>Model: ${esc(label)}.</b> It assumes ${esc(f.plain)}.${params ? ` Its settings were fitted to your ${f.history} months: ${esc(params)}.` : ` It learned from your ${f.history} months.`}</p>
        <p><b>Tested on your own numbers.</b> We pretended it was an earlier month, forecast 1 to 3 months ahead, and compared with what really happened, ${a.tests} times. Average miss: ${esc(fmt(a.mae))}${p != null ? ` (about ${p}%)` : ''}. ${a.beatBaseline ? `That beat the simple rule “${esc(a.baseline.toLowerCase())}”, so we use it.` : 'No smarter model beat this simple rule on your data, so we use it rather than pretend.'}</p>
        ${f.method !== 'seasonal' && f.history < 24 ? '<p><b>Its limit:</b> with under 2 years of data it cannot learn seasonal patterns yet (like a yearly December peak). Use your own experience for those months.</p>' : ''}
        <p><b>The shaded range</b> comes from those test errors: about 8 times in 10 the real number landed inside it.</p>
        <table><thead><tr><th>Models tried</th><th>Average miss</th></tr></thead><tbody>${rows}</tbody></table></details>`;
  }
  /** Welch's t-test p-value (two-sided, normal approximation): is the difference between two groups more than noise? */
  function differs(a, b) {
    const ma = mean(a), mb = mean(b), va = a.reduce((s, x) => s + (x - ma) ** 2, 0) / (a.length - 1), vb = b.reduce((s, x) => s + (x - mb) ** 2, 0) / (b.length - 1);
    const z = (ma - mb) / Math.sqrt(va / a.length + vb / b.length);
    const phi = (t) => 0.5 * (1 + Math.sign(t) * Math.sqrt(1 - Math.exp(-2 * t * t / Math.PI))); // close approximation of the normal CDF
    return { diff: ma - mb, rel: mb ? ma / mb - 1 : 0, p: 2 * (1 - phi(Math.abs(z))) };
  }

  window.ZI = { forecast, get, by, sumOf, mean, esc, rm, pct, chart, bars, insight, modelNote, differs };
})();
