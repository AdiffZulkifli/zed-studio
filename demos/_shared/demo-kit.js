// ============================================================
// ZED STUDIO — demo kit, shared by every public demo page.
//   <script src="../_shared/demo-kit.js" data-industry="coffee" data-lang="en"
//           data-lang-key="lc_lang" data-wa="601163293004"></script>
// 1. The Zed Studio demo ribbon (short on phones so it never covers content).
// 2. A floating WhatsApp button (data-wa). Demos message Zed Studio: a client site uses its own number.
// 3. English / Bahasa Malaysia: elements with data-i18n="key" (text) or data-i18n-html="key" (markup)
//    take their words from window.DEMO_I18N = { en: {...}, ms: {...} }. Buttons with
//    [data-lang-toggle] switch language. Other scripts can listen for the 'demo:lang' event.
//    Any language can be added to DEMO_I18N without changing pages; dir="rtl" is set for Arabic.
// ============================================================
(function () {
  const me = document.currentScript;
  const cfg = me ? me.dataset : {};
  const KEY = cfg.langKey || 'demo_lang';
  const dict = () => window.DEMO_I18N || {};
  let lang = cfg.lang || 'en';
  try { lang = localStorage.getItem(KEY) || lang; } catch (e) {}

  const words = {
    en: { ribbon: 'demo — customise this website for your business', short: 'demo', wa: 'Chat on WhatsApp' },
    ms: { ribbon: 'demo — sesuaikan laman ini untuk perniagaan anda', short: 'demo', wa: 'Hubungi di WhatsApp' },
  };
  const w = () => words[lang] || words.en;

  // ── styles ──
  const css = document.createElement('style');
  css.textContent = `
.zed-demo-ribbon{position:fixed;bottom:16px;left:16px;z-index:99998;background:#14140f;color:#faf9f6;font:600 12.5px/1.2 'Segoe UI',system-ui,sans-serif;letter-spacing:.02em;padding:9px 14px;border-radius:99px;box-shadow:0 8px 24px rgba(0,0,0,.35);display:flex;align-items:center;gap:6px;text-decoration:none;opacity:.94;min-height:40px;box-sizing:border-box}
.zed-demo-ribbon:hover{opacity:1}.zed-demo-ribbon b{color:#7ed6ae;font-weight:700}
.zed-demo-ribbon .zr-short{display:none}
.zed-wa{position:fixed;bottom:16px;right:16px;z-index:99998;width:56px;height:56px;border-radius:50%;background:#25d366;color:#fff;display:grid;place-items:center;box-shadow:0 8px 24px rgba(0,0,0,.3);text-decoration:none}
.zed-wa svg{width:30px;height:30px}
.zed-wa:focus-visible,.zed-demo-ribbon:focus-visible{outline:3px solid #7ed6ae;outline-offset:3px}
@media (max-width:640px){.zed-demo-ribbon .zr-long{display:none}.zed-demo-ribbon .zr-short{display:inline}body{padding-bottom:80px}}
@media print{.zed-demo-ribbon,.zed-wa{display:none}}`;
  document.head.appendChild(css);

  // ── ribbon ──
  const ribbon = document.createElement('a');
  ribbon.className = 'zed-demo-ribbon';
  ribbon.href = '/start.html?industry=' + encodeURIComponent(cfg.industry || '');
  ribbon.target = '_blank'; ribbon.rel = 'noopener';

  // ── WhatsApp ──
  let wa = null;
  if (cfg.wa) {
    wa = document.createElement('a');
    wa.className = 'zed-wa'; wa.target = '_blank'; wa.rel = 'noopener';
    wa.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4C2.7 15.6 2.2 13.8 2.2 12 2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8zm8.4-18.2C18.1 1.3 15.2 0 12 0 5.4 0 0 5.4 0 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6c1.8 1 3.8 1.5 5.8 1.5 6.6 0 12-5.4 12-12 0-3.2-1.2-6.2-3.6-8.4z"/></svg>';
  }

  function apply() {
    const d = dict()[lang] || {};
    if (window.DEMO_I18N) { // pages with their own language code (Pusat Cerdik) keep it
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    } else lang = document.documentElement.lang || lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => { const v = d[el.dataset.i18n]; if (v != null) el.textContent = v; });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => { const v = d[el.dataset.i18nHtml]; if (v != null) el.innerHTML = v; });
    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      el.dataset.i18nAttr.split(';').forEach((pair) => { const [attr, k] = pair.split(':'); if (d[k] != null) el.setAttribute(attr, d[k]); });
    });
    const langs = Object.keys(dict());
    const next = langs[(langs.indexOf(lang) + 1) % langs.length] || lang;
    document.querySelectorAll('[data-lang-toggle]').forEach((b) => {
      b.textContent = next === 'ms' ? 'BM' : next.toUpperCase();
      b.setAttribute('aria-label', lang === 'ms' ? 'Tukar ke ' + (next === 'en' ? 'English' : next) : 'Switch to ' + (next === 'ms' ? 'Bahasa Malaysia' : next));
    });
    ribbon.innerHTML = '⚡ <b>ZED STUDIO</b> <span class="zr-long">' + w().ribbon + '</span><span class="zr-short">' + w().short + '</span>';
    if (wa) {
      wa.href = 'https://wa.me/' + cfg.wa + '?text=' + encodeURIComponent(d['wa.text'] || '');
      wa.setAttribute('aria-label', w().wa);
    }
    document.dispatchEvent(new CustomEvent('demo:lang', { detail: { lang } }));
  }

  function setLang(l) { lang = l; try { localStorage.setItem(KEY, l); } catch (e) {} apply(); }
  window.DemoKit = { get lang() { return lang; }, setLang, t: (k) => (dict()[lang] || {})[k] ?? (dict().en || {})[k] ?? k };

  function start() {
    document.body.appendChild(ribbon);
    if (wa) document.body.appendChild(wa);
    document.addEventListener('click', (e) => {
      if (!e.target.closest('[data-lang-toggle]')) return;
      const langs = Object.keys(dict());
      setLang(langs[(langs.indexOf(lang) + 1) % langs.length] || lang);
    });
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
