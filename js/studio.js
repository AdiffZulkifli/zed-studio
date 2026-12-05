// ============================================================
// ZED STUDIO — Studio links (studio.html and the homepage Studio section)
// Business-type tabs, and the trial / sign-in / WhatsApp links ([data-studio]).
// ============================================================
(function () {
  const WA = 'https://wa.me/601163293004?text=';
  // On your own computer, use the local Studio (node server.js, port 3300) so the whole flow can be tried.
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  const appUrl = (document.body.dataset.appUrl || (isLocal ? 'http://localhost:3300' : '')).replace(/\/$/, '');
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
    if (typeof setLinks === 'function') setLinks();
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

  // Give every button its real address (works with open-in-new-tab and screen readers).
  // Re-run when the tab or the language changes, since both change the address.
  function setLinks() {
    document.querySelectorAll('[data-studio]').forEach((a) => {
      const kind = a.dataset.studio;
      let href;
      if (kind === 'signin') href = appUrl ? `${appUrl}/login` : WA + encodeURIComponent(msg.help[lang()]);
      else if (kind === 'demo') href = appUrl ? `${appUrl}/demo?type=${encodeURIComponent(a.dataset.type || currentType())}` : '';
      else if (kind === 'trial' && appUrl) href = `${appUrl}/signup?type=${encodeURIComponent(a.dataset.type || currentType())}`;
      else href = WA + encodeURIComponent(msg[kind === 'trial' ? 'trial' : 'help'][lang()]);
      a.href = href;
      if (href.startsWith(WA)) { a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); }
    });
  }
  // Links like studio.html#tab-retail (from the homepage) open that business type.
  const fromHash = tabs.find((t) => '#' + t.id === location.hash);
  if (fromHash) select(fromHash);

  setLinks();
  tabs.forEach((t) => t.addEventListener('click', setLinks));
  document.getElementById('langToggle')?.addEventListener('click', () => setTimeout(setLinks));

  // Until Studio is online there is nothing to sign in to, and no live demo to open.
  if (!appUrl) document.querySelectorAll('[data-studio="signin"], [data-studio="demo"]').forEach((el) => { el.hidden = true; });
})();
