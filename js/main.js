// ============================================================
// ZED STUDIO — Site behaviour
// ============================================================

// ── i18n ─────────────────────────────────────────────────────
const ZED_LANG_KEY = 'zed_lang';

// ── Promo countdown: fills {n} in [data-promo-days]; after the promo ends the
//    hero chip switches to an evergreen line and the pricing tag hides itself.
const PROMO_END = new Date('2027-02-01T00:00:00+08:00'); // end of 31 Jan 2027, Malaysia time
(function promoDays() {
  const days = Math.ceil((PROMO_END - Date.now()) / 864e5);
  document.querySelectorAll('[data-promo-days]').forEach(el => {
    if (days > 0) { el.dataset.n = days; return; }
    if (el.dataset.i18n === 'hero.status') el.dataset.i18n = 'hero.statusEnded';
    else el.closest('.promo-tag')?.setAttribute('hidden', '');
  });
})();

function applyLanguage(lang) {
  const dict = window.ZED_I18N[lang] || window.ZED_I18N.en;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key] !== undefined) el.innerHTML = el.dataset.n ? dict[key].replace('{n}', el.dataset.n) : dict[key];
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    const key = el.getAttribute('data-i18n-ph');
    if (dict[key] !== undefined) el.setAttribute('placeholder', dict[key]);
  });
  // WhatsApp links open with a ready message in the visitor's language.
  document.querySelectorAll('[data-wa-msg]').forEach(el => {
    const key = el.getAttribute('data-wa-msg');
    if (dict[key] !== undefined) el.href = 'https://wa.me/601163293004?text=' + encodeURIComponent(dict[key]);
  });
  document.documentElement.lang = lang === 'ms' ? 'ms' : 'en';
  document.querySelectorAll('[data-lang-opt]').forEach(el => {
    el.classList.toggle('active', el.getAttribute('data-lang-opt') === lang);
  });
  localStorage.setItem(ZED_LANG_KEY, lang);
  document.dispatchEvent(new CustomEvent('zed:lang', { detail: lang }));
}

const savedLang = localStorage.getItem(ZED_LANG_KEY) || 'en';
applyLanguage(savedLang);

document.getElementById('langToggle').addEventListener('click', () => {
  const current = localStorage.getItem(ZED_LANG_KEY) || 'en';
  applyLanguage(current === 'en' ? 'ms' : 'en');
});

// ── Theme (dark default; toggle persists) ────────────────────
const ZED_THEME_KEY = 'zed_theme';

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(ZED_THEME_KEY, theme);
  const btn = document.getElementById('themeToggle');
  btn.textContent = theme === 'dark' ? '☀' : '☾';
  document.querySelector('meta[name="theme-color"]').setAttribute('content', theme === 'dark' ? '#0c0e0d' : '#faf9f6');
}

applyTheme(localStorage.getItem(ZED_THEME_KEY) || 'dark');

document.getElementById('themeToggle').addEventListener('click', () => {
  const current = localStorage.getItem(ZED_THEME_KEY) || 'dark';
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// ── Nav ──────────────────────────────────────────────────────
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 40));

const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');
burger.addEventListener('click', () => navLinks.classList.toggle('open'));
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));

// ── Scroll reveal ────────────────────────────────────────────
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.1 });

document.querySelectorAll(
  '.system, .work-card, .price-card, .redesign-banner, .addon, .step, .faq-item, .section__head, .careplan, .founder__inner'
).forEach(el => { el.classList.add('reveal'); io.observe(el); });
