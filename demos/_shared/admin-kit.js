// ============================================================
// ZED STUDIO — admin kit: login, tabs, branch/segment switch, toast and save, shared by the newer demo admins.
//   const AK = AdminKit({ db: DB, onLogin: async () => {...}, onTab: (tab) => {...} });
// Expects the markup in every demo admin: #login #loginForm #pw #loginErr #app #tabs #logout #toast, [data-panel].
// Demo password 123123 is checked server-side by <prefix>_admin_login; only the session keeps it.
// ============================================================
function AdminKit({ db, onLogin, onTab }) {
  const $ = (id) => document.getElementById(id);
  const KEY = db.prefix + '_admin_pw';
  const store = { get() { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } }, set(v) { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch (e) {} } };
  const ak = {
    pw: null,
    toast(msg, bad) { const el = $('toast'); el.textContent = msg; el.className = 'toast show' + (bad ? ' bad' : ''); clearTimeout(ak.toast.t); ak.toast.t = setTimeout(() => (el.className = 'toast'), 2400); },
    async save(fn, ok) { try { await fn(); ak.toast(ok || 'Disimpan ✓'); return true; } catch (e) { console.error(e); ak.toast('Gagal menyimpan. Cuba lagi.', true); return false; } },
    tab() { return document.querySelector('#tabs [aria-selected="true"]').dataset.tab; },
    seg(el, items, current, onPick) {
      const draw = (cur) => { el.innerHTML = items.map(([id, label]) => `<button type="button" role="radio" aria-checked="${id === cur}" data-id="${esc(id)}">${esc(label)}</button>`).join(''); };
      draw(current);
      el.onclick = (e) => { const b = e.target.closest('[data-id]'); if (!b) return; draw(b.dataset.id); onPick(b.dataset.id); };
    },
  };
  async function login(candidate) {
    if (!(await db.rpc('admin_login', { pw: candidate }).catch(() => false))) return false;
    ak.pw = candidate; store.set(candidate); $('login').hidden = true; $('app').hidden = false;
    await onLogin(); return true;
  }
  $('loginForm').addEventListener('submit', async (e) => { e.preventDefault(); $('loginErr').textContent = ''; if (!(await login($('pw').value))) $('loginErr').textContent = 'Kata laluan salah.'; });
  $('logout').addEventListener('click', () => { store.set(null); location.reload(); });
  $('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    document.querySelectorAll('#tabs button').forEach((x) => x.setAttribute('aria-selected', x === b));
    document.querySelectorAll('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== b.dataset.tab));
    onTab && onTab(b.dataset.tab);
  });
  const saved = store.get(); if (saved) login(saved);
  return ak;
}

// Insight helpers shared by the analysis tabs.
const AKI = {
  L: { what: 'Apa berlaku', why: 'Kenapa', sure: 'Sejauh mana pasti', advice: 'Apa patut dibuat' },
  kpi: (label, value, note = '', tone = '') => `<div class="kpi"><span>${label}</span><b class="${tone}">${value}</b><small>${note}</small></div>`,
  monY: (iso) => { const d = new Date(iso + 'T00:00:00Z'); return `${BULAN[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`; },
  pc: (x) => Math.round(x * 100) + '%',
  sign: (x) => (x >= 0 ? '+' : '−') + Math.abs(Math.round(x * 100)) + '%',
  nextMonths(lastIso, n) { const out = []; const d = new Date(lastIso + 'T00:00:00Z'); for (let i = 1; i <= n; i++) { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1)); out.push(`${BULAN[x.getUTCMonth()]} ${String(x.getUTCFullYear()).slice(2)}`); } return out; },
  pText: (p) => (p < 0.001 ? 'p < 0.001' : 'p = ' + p.toFixed(3)),
};
