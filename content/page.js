// Dịch cả trang song ngữ: chèn bản dịch dưới từng đoạn, dịch dần theo viewport
(() => {
  const SEL = 'p, li, h1, h2, h3, h4, h5, h6, blockquote, dd, dt, td, th, figcaption, summary, caption, [role="heading"]';
  const SKIP = 'script, style, noscript, code, pre, textarea, input, select, svg, math, [contenteditable="true"], .st-trans, [' + ST.HOST_ATTR + ']';
  let on = false, io = null, mo = null, queue = new Set(), timer = null, styleEl = null;

  function candidates(root) {
    const list = [];
    const all = root.matches && root.matches(SEL) ? [root] : [];
    all.push(...root.querySelectorAll(SEL));
    for (const el of all) {
      if (el.dataset.stDone || el.closest(SKIP)) continue;
      if (el.querySelector(SEL)) continue; // chỉ lấy khối lá
      const t = el.innerText ? el.innerText.trim() : '';
      if (t.length < 2 || !/\p{L}/u.test(t)) continue;
      list.push(el);
    }
    return list;
  }

  function observe(root) {
    for (const el of candidates(root)) { el.dataset.stDone = '1'; io.observe(el); }
  }

  function flush() {
    timer = null;
    const batch = [...queue].slice(0, 40);
    batch.forEach((e) => queue.delete(e));
    if (!batch.length) return;
    const texts = batch.map((e) => e.innerText.trim().slice(0, 3000));
    ST.translate(texts, { to: ST.s.langA }).then((r) => {
      if (!on) return;
      batch.forEach((el, i) => {
        const t = r.translations[i];
        if (!t || t.trim().toLowerCase() === texts[i].toLowerCase() || ST.base(r.detected[i]) === ST.base(ST.s.langA)) return;
        el.append(ST.el('font', { class: 'st-trans', text: t }));
      });
    }).catch((e) => console.warn('[SideTranslate]', e.message));
    if (queue.size) timer = setTimeout(flush, 500);
  }

  function start() {
    on = true; ST.pageOn = true;
    styleEl = ST.el('style', { [ST.HOST_ATTR]: 'page', text:
      '.st-trans{display:block!important;margin-top:.25em;opacity:.9;border-left:2px solid ' + (ST.s.accentColor || '#6366f1') + '88;padding-left:.6em;font-size:.95em}' +
      'li>.st-trans,td>.st-trans,th>.st-trans{border-left:none;padding-left:0}' });
    document.documentElement.append(styleEl);
    io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { io.unobserve(en.target); queue.add(en.target); }
      if (queue.size && !timer) timer = setTimeout(flush, 300);
    }, { rootMargin: '600px 0px' });
    mo = new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.addedNodes) {
        if (n.nodeType !== 1 || ST.isOurs(n) || (n.classList && n.classList.contains('st-trans'))) continue;
        observe(n);
      }
    });
    observe(document.body);
    mo.observe(document.body, { childList: true, subtree: true });
  }

  function stop() {
    on = false; ST.pageOn = false;
    io && io.disconnect(); mo && mo.disconnect(); queue.clear();
    document.querySelectorAll('.st-trans').forEach((e) => e.remove());
    document.querySelectorAll('[data-st-done]').forEach((e) => delete e.dataset.stDone);
    styleEl && styleEl.remove();
  }

  ST.togglePage = () => { on ? stop() : start(); ST.sidebarRefresh && ST.sidebarRefresh(); ST.fabUpdate && ST.fabUpdate(); };
  ST.handlers.togglePage = ST.togglePage;

  ST.ready.then(() => {
    if ((ST.s.pageAlwaysSites || []).includes(location.hostname)) start();
  });
})();
