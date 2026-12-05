// ============================================================
// ZED STUDIO — Help button (every page)
// Quick answers (reusing the FAQ text), WhatsApp, and a feedback / problem report.
// The site has no server, so feedback is sent as a pre-written WhatsApp message.
// Load BEFORE main.js: main.js translates the [data-i18n] text injected here.
// ============================================================
(function () {
  const WA = 'https://wa.me/601163293004?text=';
  const t = (key) => {
    const lang = localStorage.getItem('zed_lang') === 'ms' ? 'ms' : 'en';
    return window.ZED_I18N?.[lang]?.[key] ?? window.ZED_I18N?.en?.[key] ?? '';
  };
  const qa = [['faq.q1', 'faq.a1'], ['faq.q3', 'faq.a3'], ['faq.q4', 'faq.a4'], ['help.studioQ', 'help.studioA']];

  document.body.insertAdjacentHTML('beforeend', `
    <button class="help-fab" id="zh-fab" type="button" aria-expanded="false" aria-controls="zh-panel">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.3-2.5 3.8M12 17.2v.1"/></svg>
      <span data-i18n="help.button">Help</span>
    </button>
    <section class="help-panel" id="zh-panel" role="dialog" aria-labelledby="zh-title" hidden>
      <header class="help-panel__head">
        <h2 id="zh-title" data-i18n="help.title">How can we help?</h2>
        <button type="button" class="help-panel__x" id="zh-close" aria-label="Close help">×</button>
      </header>
      <div class="help-panel__body" id="zh-main">
        ${qa.map(([q, a]) => `<details class="help-qa"><summary data-i18n="${q}"></summary><p data-i18n="${a}"></p></details>`).join('')}
        <a class="btn btn--primary btn--full" id="zh-wa" target="_blank" rel="noopener" data-i18n="help.whatsapp">Ask Adiff on WhatsApp</a>
        <button type="button" class="btn btn--outline btn--full" id="zh-report" data-i18n="help.report">Report a problem or send feedback</button>
      </div>
      <form class="help-panel__body help-fb" id="zh-form" hidden>
        <fieldset>
          <legend data-i18n="help.fbKind">What is it about?</legend>
          <label><input type="radio" name="zh-kind" value="problem" checked> <span data-i18n="help.fbProblem">Something on the website isn't working</span></label>
          <label><input type="radio" name="zh-kind" value="feedback"> <span data-i18n="help.fbIdea">Feedback or an idea</span></label>
        </fieldset>
        <label class="help-fb__msg"><span data-i18n="help.fbMsg">Your message</span>
          <textarea id="zh-msg" rows="4" maxlength="1500" required data-i18n-ph="help.fbPh"></textarea></label>
        <p class="help-fb__note" data-i18n="help.fbNote">It opens WhatsApp with your message ready. Press send there.</p>
        <div class="help-fb__actions">
          <button type="button" class="btn btn--outline" id="zh-back" data-i18n="help.back">Back</button>
          <button type="submit" class="btn btn--primary" data-i18n="help.fbSend">Send on WhatsApp</button>
        </div>
      </form>
    </section>`);

  const fab = document.getElementById('zh-fab'), panel = document.getElementById('zh-panel');
  const main = document.getElementById('zh-main'), form = document.getElementById('zh-form');
  const open = (on) => {
    panel.hidden = !on;
    fab.setAttribute('aria-expanded', String(on));
    if (on) { showForm(false); document.getElementById('zh-wa').href = WA + encodeURIComponent(t('help.waMsg')); panel.querySelector('summary').focus(); }
    else fab.focus();
  };
  const showForm = (on) => { main.hidden = on; form.hidden = !on; if (on) document.getElementById('zh-msg').focus(); };

  fab.addEventListener('click', () => open(panel.hidden));
  document.getElementById('zh-close').addEventListener('click', () => open(false));
  document.getElementById('zh-report').addEventListener('click', () => showForm(true));
  document.getElementById('zh-back').addEventListener('click', () => showForm(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) open(false); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = document.getElementById('zh-msg').value.trim();
    if (!msg) return;
    const kind = form.querySelector('[name="zh-kind"]:checked').value === 'problem' ? t('help.fbProblem') : t('help.fbIdea');
    const text = `[${t('help.fbTag')}] ${kind}\n${t('help.fbPage')}: ${location.pathname}\n\n${msg}`;
    window.open(WA + encodeURIComponent(text), '_blank', 'noopener');
    document.getElementById('zh-msg').value = '';
    open(false);
  });
})();
