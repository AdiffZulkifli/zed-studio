// ============================================================
// ZED STUDIO — demo data layer and helpers, shared by the newer demos (Dapur Mak Long, Hana Bakehouse,
// Senyum Dental, Seri Ayu). Each demo makes one client:  const DB = DemoDB('dm');
// Tables and RPCs carry the demo's prefix (dm_bookings, dm_get_all …). Everything runs on Malaysian time.
// ============================================================
const DEMO_URL = 'https://dlzvfbdolcnxxeavuuan.supabase.co';
const DEMO_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRsenZmYmRvbGNueHhlYXZ1dWFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY5OTIzODksImV4cCI6MjA5MjU2ODM4OX0.OYLIsUxoyADwO13JUh2SSynUmZzfm9rjQFTrXdofpPA';

function DemoDB(prefix) {
  const headers = (extra) => ({ apikey: DEMO_KEY, Authorization: 'Bearer ' + DEMO_KEY, 'Content-Type': 'application/json', ...extra });
  const db = {
    prefix,
    async rpc(name, args = {}) {
      const r = await fetch(`${DEMO_URL}/rest/v1/rpc/${prefix}_${name}`, { method: 'POST', headers: headers(), body: JSON.stringify(args) });
      if (!r.ok) throw new Error(`${prefix}_${name} failed: ${r.status}`);
      return r.json();
    },
    async req(method, path, body) {
      const r = await fetch(`${DEMO_URL}/rest/v1/${path}`, { method, headers: headers({ Prefer: 'return=minimal' }), body: body === undefined ? undefined : JSON.stringify(body) });
      if (!r.ok) throw new Error(`${method} ${path} failed: ${r.status} ${await r.text()}`);
    },
    loadAll() { return this.rpc('get_all'); },
    insert(table, row) { return this.req('POST', `${prefix}_${table}`, row); },
    update(table, id, patch) { return this.req('PATCH', `${prefix}_${table}?id=eq.${encodeURIComponent(id)}`, patch); },
    newId() { return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },
    ref() { return Math.random().toString(36).slice(2, 8).toUpperCase(); },
  };
  return db;
}

// ── time ──
const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const toHHMM = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
function myNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dow = (iso) => new Date(iso + 'T00:00:00Z').getUTCDay(); // 0 Sunday … 5 Friday … 6 Saturday
const time12 = (t) => { let [h, m] = String(t).split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}${m ? ':' + String(m).padStart(2, '0') : ''} ${ap}`; };

/**
 * Free start times for one person (stylist, dentist…) on one day.
 * hours: { open:'10:00', close:'19:00', breaks:['13:00-14:00'], fridayBreak:'12:45-14:30' }
 * busy: [{ time:'11:00', minutes:60 }] for that person; minutes: length of the treatment; step: grid in minutes.
 */
function freeStarts(hours, day, busy, minutes, step = 30, now = myNow()) {
  const open = toMin(hours.open), close = toMin(hours.close);
  const blocks = [...(hours.breaks || []), ...(dow(day) === 5 && hours.fridayBreak ? [hours.fridayBreak] : [])]
    .map((b) => b.split('-').map(toMin));
  const taken = busy.map((b) => [toMin(b.time), toMin(b.time) + (b.minutes || step)]);
  const out = [];
  for (let s = open; s + minutes <= close; s += step) {
    const e = s + minutes;
    if (day === now.day && s < now.min + 30) continue;
    if (blocks.some(([a, b]) => s < b && e > a)) continue;
    if (taken.some(([a, b]) => s < b && e > a)) continue;
    out.push(toHHMM(s));
  }
  return out;
}

// ── text ──
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const phoneOk = (p) => /^(\+?60|0)1\d{8,9}$/.test(String(p).replace(/[\s-]/g, ''));
const waNum = (p) => { const d = String(p).replace(/\D/g, ''); return d.startsWith('60') ? d : '6' + d; };
const waLink = (phone, text) => `https://wa.me/${waNum(phone)}?text=${encodeURIComponent(text)}`;
const money = (n, dp = 0) => 'RM ' + Number(n).toLocaleString('en-MY', { minimumFractionDigits: dp, maximumFractionDigits: dp });
const HARI = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayLabel = (iso, lang = 'ms') => { const d = new Date(iso + 'T00:00:00Z'); return `${(lang === 'en' ? DAYS_EN : HARI)[d.getUTCDay()]} ${d.getUTCDate()} ${(lang === 'en' ? MONTHS_EN : BULAN)[d.getUTCMonth()]}`; };
