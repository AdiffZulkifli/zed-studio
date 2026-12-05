// ============================================================
// ZED STUDIO — Studio product page (studio.html)
// Business-type tabs, and the trial / sign-in / WhatsApp links.
// ============================================================
(function () {
  const WA = 'https://wa.me/601163293004?text=';
  const appUrl = (document.body.dataset.appUrl || '').replace(/\/$/, '');
  const tabs = [...document.querySelectorAll('.biz-tabs [role="tab"]')];

  // ── Tabs (WAI-ARIA pattern: arrows move between tabs) ──
  function select(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(tabs[(next + tabs.length) % tabs.length], true);
    });
  });

  // ── Links ──
  // Trial buttons use the open tab's business type unless they carry their own.
  const currentType = () => (tabs.find((t) => t.getAttribute('aria-selected') === 'true')?.id || 'tab-general').slice(4);
  const lang = () => (localStorage.getItem('zed_lang') === 'ms' ? 'ms' : 'en');
  const msg = {
    trial: { en: "Hi Zed Studio, I'd like to start a free trial of Studio.", ms: 'Hai Zed Studio, saya ingin mencuba Studio secara percuma.' },
    help: { en: "Hi Zed Studio, I'd like help setting up Studio for my business.", ms: 'Hai Zed Studio, saya perlukan bantuan untuk menyediakan Studio bagi perniagaan saya.' },
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-studio]');
    if (!a) return;
    const kind = a.dataset.studio;
    let href;
    if (kind === 'signin') href = appUrl ? `${appUrl}/login` : WA + encodeURIComponent(msg.help[lang()]);
    else if (kind === 'trial' && appUrl) href = `${appUrl}/signup?type=${encodeURIComponent(a.dataset.type || currentType())}`;
    else href = WA + encodeURIComponent(msg[kind === 'trial' ? 'trial' : 'help'][lang()]);
    e.preventDefault();
    if (href.startsWith(WA)) window.open(href, '_blank', 'noopener');
    else location.href = href;
  });

  // Until Studio is online there is nothing to sign in to.
  if (!appUrl) document.querySelectorAll('[data-studio="signin"]').forEach((el) => { el.hidden = true; });
})();
