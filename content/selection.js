// Bôi đen → nút / bubble dịch
(() => {
  let ui = null, bubble = null, btn = null, lastRect = null;

  const CSS = `
    .trigger { position: fixed; width: 30px; height: 30px; border-radius: 9px; border: 0; padding: 0; cursor: pointer;
      display: flex; align-items: center; justify-content: center; color: #fff;
      background: var(--grad); box-shadow: var(--shadow);
      animation: pop .14s ease-out; transition: transform .12s; }
    .trigger:hover { transform: scale(1.08); }
    .trigger svg.i { width: 17px; height: 17px; stroke-width: 2.3; }
    .bubble { position: fixed; width: 380px; max-width: calc(100vw - 16px); background: var(--bg); border: 1px solid var(--border);
      border-radius: var(--radius-l); box-shadow: var(--shadow-l); overflow: hidden; animation: pop .14s ease-out; }
    @keyframes pop { from { opacity: 0; transform: translateY(4px) scale(.98); } }
    .top { display: flex; align-items: center; gap: 6px; padding: 8px 8px 8px 12px; border-bottom: 1px solid var(--border); background: var(--bg-soft); }
    .top .from { font-size: 12px; color: var(--text-2); white-space: nowrap; }
    .top select { max-width: 180px; }
    .top .sp { flex: 1; }
    .content { padding: 12px 14px 4px; max-height: 280px; overflow: auto; }
    .src { font-size: 12.5px; color: var(--text-3); margin-bottom: 6px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .res { font-size: 15.5px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; color: var(--text); }
    .actions { display: flex; align-items: center; gap: 2px; padding: 4px 8px 8px; }
    .actions .sp { flex: 1; }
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
    const x = Math.min(Math.max(8, rect.left), innerWidth - w - 8);
    let y = rect.bottom + 10;
    if (y + h > innerHeight - 8) y = Math.max(8, rect.top - h - 10);
    el.style.left = x + 'px'; el.style.top = y + 'px';
  }

  async function showBubble(text, rect) {
    const root = ensure();
    if (btn) { btn.remove(); btn = null; }
    if (bubble) bubble.remove();
    const res = ST.el('div', { class: 'res' });
    const from = ST.el('span', { class: 'from', text: 'Đang phát hiện…' });
    const toSel = ST.el('select', { class: 'field sm', title: 'Dịch sang' },
      ST.el('option', { value: 'auto', text: 'Tự động' }),
      Object.keys(ST_LANGS).map((c) => ST.el('option', { value: c, text: ST.langName(c) })));
    let current = null;
    const run = async (engine) => {
      res.className = 'res';
      res.replaceChildren(ST.el('div', { class: 'skeleton', style: 'width:90%' }), ST.el('div', { class: 'skeleton', style: 'width:55%' }));
      try {
        current = await ST.translate(text, { to: toSel.value, engine });
        res.textContent = current.text;
        from.textContent = ST.langName(current.detected) + ((engine || ST.s.engine) === 'gemini' ? ' · Gemini' : '');
        if (toSel.value === 'auto') toSel.options[0].text = 'Tự động · ' + ST.langName(current.to);
        saveBtn.classList.remove('active');
      } catch (e) { res.className = 'res err'; res.textContent = e.message; }
      place(bubble, rect);
    };
    toSel.onchange = () => run();
    const saveBtn = ST.btn('star', '', { cls: 'sm', title: 'Lưu vào từ vựng', onclick: async () => {
      if (!current) return;
      await ST.saveVocab({ text, translation: current.text, from: current.detected, to: current.to });
      saveBtn.classList.add('active');
    } });
    const copyBtn = ST.btn('copy', '', { cls: 'sm', title: 'Copy', onclick: () => {
      if (!current) return; ST.copy(current.text); copyBtn.setLabel('check'); setTimeout(() => copyBtn.setLabel('copy'), 1200);
    } });
    bubble = ST.el('div', { class: 'bubble' },
      ST.el('div', { class: 'top' }, ST.logo(), from, ST.icon('arrow-right', 14), toSel, ST.el('span', { class: 'sp' }),
        ST.btn('panel-right', '', { cls: 'sm', title: 'Mở trong sidebar', onclick: () => { hide(); ST.sidebarText && ST.sidebarText(text); } }),
        ST.btn('x', '', { cls: 'sm', title: 'Đóng (Esc)', onclick: hide })),
      ST.el('div', { class: 'content' }, ST.el('div', { class: 'src', text }), res),
      ST.el('div', { class: 'actions' },
        ST.btn('volume-2', '', { cls: 'sm', title: 'Nghe bản dịch', onclick: () => current && ST.speak(current.text, current.to) }),
        copyBtn, saveBtn, ST.el('span', { class: 'sp' }),
        ST.btn('sparkles', 'Gemini', { cls: 'sm ai', title: 'Dịch lại bằng Gemini', onclick: () => run('gemini') })));
    root.append(bubble);
    place(bubble, rect);
    run();
  }

  // Bôi lệch giữa từ → nới vùng chọn ra trọn từ (cả vùng chọn thật, để copy cũng đúng)
  const WORD = /[\p{L}\p{N}\p{M}'’_-]/u;
  function snapToWords(sel) {
    if (sel.rangeCount !== 1) return;
    const r = sel.getRangeAt(0);
    const sc = r.startContainer, ec = r.endContainer;
    let so = r.startOffset, eo = r.endOffset;
    if (sc.nodeType === 3) { const t = sc.data; if (so > 0 && so < t.length && WORD.test(t[so]) && WORD.test(t[so - 1])) while (so > 0 && WORD.test(t[so - 1])) so--; }
    if (ec.nodeType === 3) { const t = ec.data; if (eo > 0 && eo < t.length && WORD.test(t[eo - 1]) && WORD.test(t[eo])) while (eo < t.length && WORD.test(t[eo])) eo++; }
    if (so === r.startOffset && eo === r.endOffset) return;
    const backward = sel.anchorNode === ec && sel.anchorOffset === r.endOffset && !r.collapsed && sel.focusNode === sc;
    const nr = document.createRange(); nr.setStart(sc, so); nr.setEnd(ec, eo);
    if (backward) sel.setBaseAndExtent(ec, eo, sc, so); else { sel.removeAllRanges(); sel.addRange(nr); }
  }

  function selectionInfo() {
    const sel = getSelection();
    const a0 = document.activeElement;
    if (!sel.isCollapsed && !(a0 && (a0.matches('input, textarea') || a0.isContentEditable))) snapToWords(sel);
    const text = sel.toString().trim();
    if (!text || sel.rangeCount === 0) return null;
    if (ST.isOurs(sel.anchorNode)) return null;
    let rect = sel.getRangeAt(0).getBoundingClientRect();
    const a = document.activeElement;
    if ((!rect.width && !rect.height) && a) rect = a.getBoundingClientRect();
    const n = sel.anchorNode, el = n && (n.nodeType === 1 ? n : n.parentElement);
    const editable = !!(a && (a.matches('input, textarea') || a.isContentEditable)) || !!(el && el.isContentEditable);
    return { text: text.slice(0, 5000), rect, editable };
  }

  let inside = false; // đang thao tác trong popup → không ẩn khi vùng chọn của trang mất
  document.addEventListener('mousedown', (e) => {
    inside = e.composedPath().some((n) => n.getAttribute && n.getAttribute(ST.HOST_ATTR) === 'selection');
    if (!inside) hide();
  }, true);
  document.addEventListener('selectionchange', () => {
    if (inside || (!btn && !bubble)) return;
    if (!getSelection().toString().trim()) hide();
  });

  let lastSideText = '', selAtDown = '', downAt = null;
  document.addEventListener('mousedown', (e) => { lastSideText = ''; selAtDown = getSelection().toString().trim(); downAt = [e.clientX, e.clientY]; }, true);
  document.addEventListener('mouseup', (e) => {
    if (ST.isOurs(e.target)) return;
    setTimeout(async () => {
      await ST.ready;
      // vùng chọn cũ còn sót (vd. bôi đen trong sidebar rồi bấm vào video) → không coi là bôi đen mới
      const raw = getSelection().toString().trim();
      // chỉ bỏ qua khi là cú bấm (không kéo chuột); kéo bôi đen lại đúng đoạn cũ vẫn dịch
      const moved = downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4;
      if (raw && raw === selAtDown && !moved && e.detail < 2) return;
      // Trình xem PDF: dịch ngay, tại chỗ (popup) hoặc trong sidebar theo pdfSelect
      let mode = ST.isPdf ? ({ popup: 'auto', sidebar: 'sidebar' }[ST.s.pdfSelect] || 'off') : ST.s.selectionMode;
      if (mode === 'off') return;
      const info = selectionInfo();
      if (!info) return;
      // Đang nhập liệu (input/textarea/contenteditable): không tự dịch, chỉ hiện nút để người dùng bấm
      if (info.editable && mode !== 'button') mode = 'button';
      else if (!info.editable && ST.s.selectionToSidebar && ST.sidebarIsOpen && ST.sidebarIsOpen()) mode = 'sidebar';
      if (mode === 'sidebar') {
        if (info.text !== lastSideText && ST.sidebarText) { lastSideText = info.text; ST.sidebarText(info.text); }
        return;
      }
      lastRect = info.rect;
      if (mode === 'auto') return showBubble(info.text, info.rect);
      const root = ensure();
      if (btn) btn.remove();
      btn = ST.el('button', { class: 'trigger', title: 'Dịch (SideTranslate)' }, ST.icon('languages'));
      btn.addEventListener('mousedown', (ev) => { ev.preventDefault(); ev.stopPropagation(); });
      btn.addEventListener('click', () => showBubble(info.text, info.rect));
      root.append(btn);
      btn.style.left = Math.min(e.clientX + 8, innerWidth - 38) + 'px';
      btn.style.top = Math.min(e.clientY + 12, innerHeight - 38) + 'px';
    }, 10);
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  // cuộn trang: popup bám theo đoạn bôi đen; cuộn trong popup thì bỏ qua
  addEventListener('scroll', (e) => {
    if (btn) { btn.remove(); btn = null; }
    if (!bubble || (ui && e.composedPath().includes(ui.host))) return;
    const sel = getSelection();
    if (!sel.rangeCount || !sel.toString().trim()) return;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) hide(); else place(bubble, r);
  }, true);

  ST.handlers.translateSelection = ({ text }) => {
    const info = selectionInfo();
    // Vùng chọn nằm trong iframe (không đọc được từ đây) và sidebar đang mở → dịch trong sidebar
    if (!info && text && ST.sidebarIsOpen && ST.sidebarIsOpen() && ST.sidebarText) return ST.sidebarText(text);
    const rect = info ? info.rect : lastRect || { left: innerWidth / 2 - 190, top: 80, bottom: 80 };
    showBubble((info && info.text) || text, rect);
  };
})();
