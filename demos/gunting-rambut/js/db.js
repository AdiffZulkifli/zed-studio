// === GUNTING RAMBUT BARBERSHOP — data layer and chair-slot engine (Supabase, tables prefixed gl_) ===
// Used by the public site (js/app.js) and the admin (admin/admin.js), so both agree on what is free.
const GL_URL = 'https://dlzvfbdolcnxxeavuuan.supabase.co';
const GL_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRsenZmYmRvbGNueHhlYXZ1dWFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY5OTIzODksImV4cCI6MjA5MjU2ODM4OX0.OYLIsUxoyADwO13JUh2SSynUmZzfm9rjQFTrXdofpPA';

const GL = {
  headers(extra) { return { apikey: GL_KEY, Authorization: 'Bearer ' + GL_KEY, 'Content-Type': 'application/json', ...extra }; },
  async rpc(name, args = {}) {
    const r = await fetch(`${GL_URL}/rest/v1/rpc/${name}`, { method: 'POST', headers: this.headers(), body: JSON.stringify(args) });
    if (!r.ok) throw new Error(`${name} failed: ${r.status}`);
    return r.json();
  },
  async req(method, path, body) {
    const r = await fetch(`${GL_URL}/rest/v1/${path}`, { method, headers: this.headers({ Prefer: 'return=minimal' }), body: body === undefined ? undefined : JSON.stringify(body) });
    if (!r.ok) throw new Error(`${method} ${path} failed: ${r.status} ${await r.text()}`);
  },
  loadAll() { return this.rpc('gl_get_all'); },
  taken(branch, day) { return this.rpc('gl_taken', { p_branch: branch, p_day: day }); },
  insert(table, row) { return this.req('POST', table, row); },
  update(table, id, patch) { return this.req('PATCH', `${table}?id=eq.${encodeURIComponent(id)}`, patch); },
  newId() { return 'gl_b_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
};

// ── Time helpers. The shop runs on Malaysian time, whatever the visitor's clock says. ──
const SLOT = 30;
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toHHMM = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
function myNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dow = (iso) => new Date(iso + 'T00:00:00Z').getUTCDay(); // 0 Sunday … 5 Friday

/**
 * Free start times for one barber on one day.
 * settings: open/close times and the Friday prayer break; taken: rows from gl_taken; minutes: length of the service.
 */
function freeStarts(settings, day, barberId, taken, minutes, now = myNow()) {
  const open = toMin(settings.open_time), close = toMin(settings.close_time);
  const [bs, be] = (settings.friday_break || '').split('-').map((t) => (t ? toMin(t) : null));
  const busy = taken.filter((t) => t.barber_id === barberId).map((t) => [toMin(t.time), toMin(t.time) + (t.minutes || SLOT)]);
  const out = [];
  for (let s = open; s + minutes <= close; s += SLOT) {
    const e = s + minutes;
    if (day === now.day && s < now.min + 15) continue;                       // at least 15 minutes from now
    if (dow(day) === 5 && bs != null && s < be && e > bs) continue;         // Friday prayers
    if (busy.some(([a, b]) => s < b && e > a)) continue;
    out.push(toHHMM(s));
  }
  return out;
}

/** For "whoever is free": every start time, with the barber who is least booked that day. */
function freeAny(settings, day, barbers, taken, minutes, now) {
  const load = (id) => taken.filter((t) => t.barber_id === id).length;
  const map = new Map();
  [...barbers].sort((a, b) => load(a.id) - load(b.id)).forEach((b) => {
    freeStarts(settings, day, b.id, taken, minutes, now).forEach((t) => { if (!map.has(t)) map.set(t, b.id); });
  });
  return [...map.entries()].sort(([a], [b]) => toMin(a) - toMin(b)).map(([time, barberId]) => ({ time, barberId }));
}

const glEsc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const glTime12 = (t) => { let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}${m ? ':' + String(m).padStart(2, '0') : ''} ${ap}`; };
const glPhoneOk = (p) => /^(\+?60|0)1\d{8,9}$/.test(p.replace(/[\s-]/g, ''));
const glWa = (p) => { const d = p.replace(/\D/g, ''); return d.startsWith('60') ? d : '6' + d; };
