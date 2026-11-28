// === PUSAT TUISYEN CERDIK — Data layer (Supabase, tables prefixed pc_) ===
// One RPC (pc_get_all) loads everything; writes go straight to the REST API.
const PC_URL = 'https://dlzvfbdolcnxxeavuuan.supabase.co';
const PC_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRsenZmYmRvbGNueHhlYXZ1dWFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY5OTIzODksImV4cCI6MjA5MjU2ODM4OX0.OYLIsUxoyADwO13JUh2SSynUmZzfm9rjQFTrXdofpPA';

const PC = {
  headers(extra) {
    return { apikey: PC_KEY, Authorization: 'Bearer ' + PC_KEY, 'Content-Type': 'application/json', ...extra };
  },
  async rpc(name, args = {}) {
    const r = await fetch(`${PC_URL}/rest/v1/rpc/${name}`, { method: 'POST', headers: this.headers(), body: JSON.stringify(args) });
    if (!r.ok) throw new Error(`${name} failed: ${r.status}`);
    return r.json();
  },
  async req(method, path, body) {
    const r = await fetch(`${PC_URL}/rest/v1/${path}`, {
      method, headers: this.headers({ Prefer: 'return=minimal' }),
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    if (!r.ok) throw new Error(`${method} ${path} failed: ${r.status} ${await r.text()}`);
  },
  loadAll() { return this.rpc('pc_get_all'); },
  insert(table, row) { return this.req('POST', table, row); },
  update(table, id, patch) { return this.req('PATCH', `${table}?id=eq.${encodeURIComponent(id)}`, patch); },
  remove(table, id) { return this.req('DELETE', `${table}?id=eq.${encodeURIComponent(id)}`); },
  newId(prefix) { return `pc_${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`; }
};

const pcEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
