// === Shared demo gallery ===
// Renders a photo gallery with a lightbox from data, so every demo reuses one component and only its
// photos, captions and theme differ. Usage in a demo page:
//   <section class="zg" id="galeri"> … <div class="zg__grid" data-gallery></div> … </section>
//   <script>window.DEMO_GALLERY = [{ src: 'images/gallery/01.webp', by: 'Photographer', ms: 'Kapsyen', en: 'Caption' }, …]</script>
//   <script src="../_shared/gallery.js"></script>   (after demo-kit.js)
// Theme it per demo with CSS variables on .zg: --zg-gap, --zg-radius, --zg-cap-bg, --zg-cap-ink, --zg-display.
// Captions follow the page language (DemoKit), and any language added to DEMO_GALLERY items works without code changes.
(function () {
  const items = window.DEMO_GALLERY || [];
  const grid = document.querySelector('[data-gallery]');
  if (!grid || !items.length) return;
  const lang = () => (window.DemoKit && DemoKit.lang) || document.documentElement.lang || 'en';
  const cap = (it) => it[lang()] || it.en || it.ms || '';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const box = document.createElement('dialog');
  box.className = 'zg-box';
  box.innerHTML = '<figure><img alt=""/><figcaption></figcaption></figure><button type="button" class="zg-box__x" aria-label="Close">×</button>'
    + '<button type="button" class="zg-box__nav zg-box__prev" aria-label="Previous">‹</button><button type="button" class="zg-box__nav zg-box__next" aria-label="Next">›</button>';
  document.body.appendChild(box);
  let at = 0;
  const show = (i) => {
    at = (i + items.length) % items.length; const it = items[at];
    box.querySelector('img').src = it.src; box.querySelector('img').alt = cap(it);
    box.querySelector('figcaption').innerHTML = `${esc(cap(it))}<small>${esc(it.by ? 'Photo: ' + it.by + ' / Unsplash' : '')}</small>`;
  };
  box.addEventListener('click', (e) => {
    if (e.target === box || e.target.closest('.zg-box__x')) box.close();
    else if (e.target.closest('.zg-box__prev')) show(at - 1);
    else if (e.target.closest('.zg-box__next')) show(at + 1);
  });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });

  function render() {
    grid.innerHTML = items.map((it, i) => `<button type="button" class="zg__item" data-i="${i}" aria-label="${esc(cap(it))}">
      <img src="${esc(it.src)}" alt="${esc(cap(it))}" loading="lazy" decoding="async" width="1200" height="900"/><span class="zg__cap">${esc(cap(it))}</span></button>`).join('');
  }
  grid.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { show(Number(b.dataset.i)); box.showModal(); } });
  document.addEventListener('demo:lang', render);
  render();
})();
