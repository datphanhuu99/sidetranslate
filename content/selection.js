// Bôi đen → nút / bubble dịch
(() => {
  let ui = null, bubble = null, btn = null, lastRect = null;

  const CSS = `
    .btn { position: fixed; width: 26px; height: 26px; border-radius: 50%; border: none; padding: 0;
      background: #0969da; color: #fff; font-weight: 700; box-shadow: 0 2px 8px rgba(0,0,0,.25); }
    .bubble { position: fixed; max-width: 420px; min-width: 220px; max-height: 360px; overflow: auto;
      background: #fff; border: 1px solid #d0d7de; border-radius: 10px; padding: 10px 12px;
      box-shadow: 0 8px 24px rgba(0,0,0,.2); }
    .res { white-space: pre-wrap; margin: 4px 0 8px; font-size: 15px; }
    .bar { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; }
    .bar select { padding: 2px; font-size: 12px; }
    @media (prefers-color-scheme: dark) { .bubble { background: #161b22; border-color: #30363d; } }
  `;

  function ensure() {
    if (!ui) ui = ST.makeHost('selection', CSS);
    return ui.root;
  }
  function hide() {
    if (btn) btn.remove(); if (bubble) bubble.remove();
    btn = bubble = null;
  }

  function place(el, rect) {
    const w = el.offsetWidth, h = el.offsetHeight;
    let x = Math.min(rect.left, innerWidth - w - 8);
    let y = rect.bottom + 8;
    if (y + h > innerHeight - 8) y = Math.max(8, rect.top - h - 8);
    el.style.left = Math.max(8, x) + 'px';
    el.style.top = y + 'px';
  }

  async function showBubble(text, rect, opts = {}) {
    const root = ensure();
    if (btn) { btn.remove(); btn = null; }
    if (bubble) bubble.remove();
    const res = ST.el('div', { class: 'res muted', text: 'Đang dịch…' });
    const det = ST.el('span', { class: 'muted' });
    const toSel = ST.el('select', { title: 'Dịch sang' },
      ST.el('option', { value: 'auto', text: 'Tự động' }),
      Object.keys(ST_LANGS).map((c) => ST.el('option', { value: c, text: ST.langName(c) })));
    toSel.value = opts.to || 'auto';
    let current = null;
    const run = async (engine) => {
      res.className = 'res muted'; res.textContent = engine === 'gemini' ? 'Gemini đang dịch…' : 'Đang dịch…';
      try {
        current = await ST.translate(text, { to: toSel.value, engine });
        res.className = 'res'; res.textContent = current.text;
        det.textContent = ST.langName(current.detected) + ' → ' + ST.langName(current.to) + (engine === 'gemini' ? ' · Gemini' : '');
      } catch (e) { res.className = 'res err'; res.textContent = e.message; }
      place(bubble, rect);
    };
    toSel.onchange = () => run();
    const saveBtn = ST.el('button', { text: '☆ Save', title: 'Lưu vào từ vựng', onclick: async () => {
      if (!current) return;
      const ok = await ST.saveVocab({ text, translation: current.text, from: current.detected, to: current.to });
      saveBtn.textContent = ok ? '★ Đã lưu' : '★ Đã có';
    } });
    bubble = ST.el('div', { class: 'bubble' },
      res,
      ST.el('div', { class: 'bar' },
        toSel,
        ST.el('button', { text: '✦ Gemini', title: 'Dịch lại bằng Gemini', onclick: () => run('gemini') }),
        ST.el('button', { text: '🔊', title: 'Nghe bản dịch', onclick: () => current && ST.speak(current.text, current.to) }),
        ST.el('button', { text: '⧉', title: 'Copy', onclick: () => current && ST.copy(current.text) }),
        saveBtn,
        ST.el('button', { text: '⇥', title: 'Mở trong sidebar', onclick: () => { hide(); ST.sidebarText && ST.sidebarText(text); } })),
      det);
    root.append(bubble);
    place(bubble, rect);
    run();
  }

  function selectionInfo() {
    const sel = getSelection();
    const text = sel.toString().trim();
    if (!text || sel.rangeCount === 0) return null;
    if (ST.isOurs(sel.anchorNode)) return null;
    let rect = sel.getRangeAt(0).getBoundingClientRect();
    const a = document.activeElement;
    if ((!rect.width && !rect.height) && a) rect = a.getBoundingClientRect(); // selection trong textarea
    return { text: text.slice(0, 5000), rect };
  }

  document.addEventListener('mousedown', (e) => {
    if (e.composedPath().some((n) => n.getAttribute && n.getAttribute(ST.HOST_ATTR) === 'selection')) return;
    hide();
  }, true);

  document.addEventListener('mouseup', (e) => {
    if (ST.isOurs(e.target)) return;
    setTimeout(async () => {
      await ST.ready;
      const mode = ST.s.selectionMode;
      if (mode === 'off') return;
      const info = selectionInfo();
      if (!info) return;
      lastRect = info.rect;
      if (mode === 'auto') return showBubble(info.text, info.rect);
      const root = ensure();
      if (btn) btn.remove();
      btn = ST.el('button', { class: 'btn', text: 'T', title: 'Dịch (SideTranslate)' });
      btn.addEventListener('mousedown', (ev) => { ev.preventDefault(); ev.stopPropagation(); });
      btn.addEventListener('click', () => showBubble(info.text, info.rect));
      root.append(btn);
      btn.style.left = Math.min(e.clientX + 6, innerWidth - 34) + 'px';
      btn.style.top = Math.min(e.clientY + 10, innerHeight - 34) + 'px';
    }, 10);
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  addEventListener('scroll', () => { if (btn) { btn.remove(); btn = null; } }, true);

  ST.handlers.translateSelection = ({ text }) => {
    const info = selectionInfo();
    const rect = info ? info.rect : lastRect || { left: innerWidth / 2 - 150, top: 80, bottom: 80 };
    showBubble((info && info.text) || text, rect);
  };
})();
