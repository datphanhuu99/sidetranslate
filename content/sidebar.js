// Sidebar chèn vào trang: Dịch / Phụ đề / Đã lưu, đổi trái/phải
(() => {
  let ui = null, open = false, mode = null, pushStyle = null;
  const els = {};

  const CSS = `
    .panel { position: fixed; top: 0; bottom: 0; display: flex; flex-direction: column; background: var(--bg-soft);
      box-shadow: var(--shadow-l); animation: st-in .18s ease-out; }
    .panel.right { right: 0; border-left: 1px solid var(--border); }
    .panel.left { left: 0; border-right: 1px solid var(--border); }
    @keyframes st-in { from { opacity: 0; transform: translateX(var(--dx)); } }
    .panel.right { --dx: 16px; } .panel.left { --dx: -16px; }
    .grip { position: absolute; top: 0; bottom: 0; width: 8px; cursor: ew-resize; z-index: 2; }
    .grip::after { content: ""; position: absolute; top: 50%; width: 3px; height: 36px; margin-top: -18px; border-radius: 3px;
      background: var(--border-strong); opacity: 0; transition: opacity .15s; }
    .grip:hover::after { opacity: 1; }
    .panel.right .grip { left: -4px; } .panel.right .grip::after { left: 2px; }
    .panel.left .grip { right: -4px; } .panel.left .grip::after { right: 2px; }

    .head { display: flex; align-items: center; gap: 2px; padding: 12px 10px 10px 14px; }
    .brand { display: flex; align-items: center; gap: 8px; margin-right: auto; font-weight: 650; font-size: 15px; letter-spacing: -.01em; }
    .tabs { padding: 0 12px 12px; }
    .body { position: relative; flex: 1; overflow: auto; padding: 0 12px 16px; display: flex; flex-direction: column; gap: 10px; }

    .langbar { display: flex; align-items: center; gap: 6px; }
    .langbar .det { flex: 1; min-width: 0; height: 30px; display: flex; align-items: center; gap: 6px; padding: 0 10px;
      border-radius: var(--radius-s); background: var(--bg); border: 1px solid var(--border); font-size: 13px; color: var(--text-2);
      overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .langbar select { flex: 1; min-width: 0; }

    .input { padding: 4px; }
    .input textarea { border: 0; box-shadow: none !important; resize: none; min-height: 112px; font-size: 15px; background: transparent; }
    .foot { display: flex; align-items: center; gap: 2px; padding: 2px 4px 2px 10px; }
    .foot .muted { margin-right: auto; }

    .result { padding: 12px 14px 6px; border-color: transparent; background: var(--bg);
      box-shadow: inset 3px 0 0 var(--accent); }
    .result .text { font-size: 16px; line-height: 1.6; white-space: pre-wrap; min-height: 26px; color: var(--text); word-break: break-word; }
    .result .meta { font-size: 12px; color: var(--text-3); margin-top: 4px; }
    .result .foot { padding: 6px 0 0; margin-left: -6px; }

    .list { display: flex; flex-direction: column; }
    .row { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: var(--radius-s); cursor: pointer; }
    .row:hover { background: var(--bg-hover); }
    .row .a { flex: 1; min-width: 0; }
    .row .src { font-size: 13px; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .row .dst { font-size: 13px; color: var(--trans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .row .acts { display: flex; opacity: 0; transition: opacity .15s; }
    .row:hover .acts { opacity: 1; }



    .dict { position: relative; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
    .dict .hd { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .dict .w { font-size: 18px; font-weight: 700; color: var(--text); }
    .dict .ph { font: 13px ui-monospace, monospace; color: var(--text-2); }
    .dict .tr { font-size: 15px; color: var(--trans); font-weight: 600; }
    .dict .pos { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: var(--accent-text);
      background: var(--accent-soft); padding: 2px 7px; border-radius: 6px; display: inline-block; margin-bottom: 4px; }
    .dict .terms { display: flex; flex-wrap: wrap; gap: 4px; }
    .dict .term { font-size: 13px; padding: 2px 8px; border-radius: 999px; background: var(--bg-soft); border: 1px solid var(--border); color: var(--text); }
    .dict .def { font-size: 13px; line-height: 1.5; color: var(--text); margin: 2px 0 0 0; }
    .dict .ex { font-size: 13px; line-height: 1.5; color: var(--text-2); font-style: italic; border-left: 2px solid var(--border); padding-left: 8px; margin-top: 2px; }
    .dict .sec { font-size: 12px; font-weight: 600; color: var(--text-3); }
    .srcview { font-size: 15px; line-height: 1.6; white-space: pre-wrap; max-height: 40vh; overflow: auto; cursor: text; padding: 2px 0; }
    .words-src { padding: 10px 12px; font-size: 15px; line-height: 1.8; }
    .wd { border-radius: 4px; cursor: pointer; padding: 0 1px; }
    .wd:hover { background: var(--accent-soft); }
    .wd.on { background: var(--accent-soft); box-shadow: inset 0 -2px 0 var(--accent); }
    .transcript ::selection, .srcview ::selection, .words-src ::selection { background: var(--accent-soft); color: inherit; }
    .dict.phrase .hd .w { font-size: 13px; font-weight: 500; color: var(--text-2); flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dict .more { align-self: flex-start; font-size: 12px; color: var(--accent-text); background: none; border: 0; padding: 2px 0; cursor: pointer; }
    .pop { position: fixed; z-index: 5; width: min(340px, calc(100% - 24px)); max-height: 60vh; overflow: auto; box-shadow: var(--shadow);
      background: var(--bg); }

    .status { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-2); padding: 4px 6px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--text-3); flex: none; }
    .dot.load { background: #f59e0b; } .dot.bad { background: var(--danger); }
    .subhead { position: sticky; top: 0; z-index: 3; display: flex; flex-direction: column; gap: 8px;
      margin: 0 -12px; padding: 0 12px 8px; background: var(--bg-soft); }
    .trackbox { padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
    .trackbox select.track { width: 100%; font-weight: 600; border: 0; background-color: transparent; padding-left: 0; height: 24px; box-shadow: none !important; }
    .toolbar { display: flex; padding: 4px; gap: 2px; }
    .tb { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 2px 6px;
      border: 0; background: transparent; color: var(--text-2); border-radius: 8px; cursor: pointer; font: 500 11px/1 var(--font); }
    .tb svg.i { width: 18px; height: 18px; }
    .tb span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    .tb:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
    .tb.on { color: var(--accent-text); }
    .tb:disabled { opacity: .35; cursor: default; }
    .more { position: relative; flex: 1; display: flex; }
    .menu { position: absolute; right: 0; top: calc(100% + 6px); z-index: 5; display: none; flex-direction: column; align-items: stretch;
      min-width: 210px; padding: 4px; background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: var(--shadow-l); }
    .menu.open { display: flex; }
    .menu .btn { justify-content: flex-start; }

    .transcript { display: flex; flex-direction: column; gap: 4px; padding-top: 4px; }
    .para { padding: 10px 12px; border-radius: var(--radius); cursor: pointer; color: var(--text-3);
      font-size: 14px; line-height: 1.6; transition: background .25s, color .25s, font-size .2s; }
    .para:hover { color: var(--text-2); }
    .para .ts { font: 500 11px/1 ui-monospace, monospace; margin-bottom: 6px; color: var(--text-3); }
    .para .trp { margin-top: 4px; }
    .v-orig .trp, .v-tr .orig { display: none; }
    .v-tr .trp { margin-top: 0; }
    .v-both .trp { font-size: .92em; }
    .para.active { background: var(--bg); box-shadow: var(--shadow); color: var(--text); font-size: 16.5px; font-weight: 600; line-height: 1.55; }
    .para.active .ts { color: var(--accent-text); }
    .c { border-radius: 3px; transition: color .2s; }
    .c:hover { text-decoration: underline; text-decoration-color: var(--border-strong); }
    .para.active .c.future { color: var(--text-3); }
    .para.active .c.now { color: var(--live); }
    .v-both .para.active .trp .c.now { color: var(--live); opacity: .85; }
    .empty { text-align: center; padding: 36px 16px; color: var(--text-3); }
    .empty svg.i { width: 28px; height: 28px; margin-bottom: 8px; color: var(--text-3); }
    .empty b { display: block; color: var(--text-2); font-weight: 600; margin-bottom: 4px; }

    .vocab { padding: 12px 14px; display: flex; gap: 10px; }
    .vocab .a { flex: 1; min-width: 0; }
    .vocab .src { font-weight: 600; } .vocab .dst { color: var(--trans); margin-top: 2px; }
    .vocab .muted { margin-top: 6px; }
    .vocab .acts { display: flex; flex-direction: column; }
    .bar { display: flex; align-items: center; gap: 6px; }
    .bar .label { margin-right: auto; }
  `;

  const isYoutubeWatch = () => /(^|\.)youtube\.com$/.test(location.hostname) && location.pathname === '/watch';
  const empty = (icon, title, text) => ST.el('div', { class: 'empty' }, ST.icon(icon), ST.el('b', { text: title }), text ? ST.el('div', { text }) : null);

  function applyLayout() {
    if (!ui) return;
    const side = ST.s.sidebarSide === 'left' ? 'left' : 'right';
    const w = Math.max(300, Math.min(900, ST.s.sidebarWidth || 400));
    els.panel.className = 'panel ' + side;
    els.panel.style.width = w + 'px';
    els.sideBtn.setLabel(side === 'right' ? 'panel-left' : 'panel-right');
    els.sideBtn.title = 'Chuyển sidebar sang ' + (side === 'right' ? 'trái' : 'phải');
    els.pageBtn.classList.toggle('active', !!ST.pageOn);
    ui.host.style.display = open ? '' : 'none';
    if (!pushStyle) { pushStyle = document.createElement('style'); pushStyle.setAttribute(ST.HOST_ATTR, 'push'); }
    if (open && ST.s.sidebarPush) {
      // thu hẹp trang: html + các thanh cố định phổ biến (YouTube masthead, guide)
      let css = `html { margin-${side}: ${w}px !important; width: auto !important; min-width: 0 !important; position: relative !important; min-height: 100% !important; }`; // relative: khung absolute (ytd-app) co theo; min-height: trang PDF (embed height:100%) không bị cao 0
      if (/(^|\.)youtube\.com$/.test(location.hostname)) {
        css += `#masthead-container.ytd-app, ytd-app #masthead-container { width: auto !important; left: ${side === 'left' ? w : 0}px !important; right: ${side === 'right' ? w : 0}px !important; }`;
        // khung xem video đặt min-width theo chiều cao màn hình → bỏ để cột video co theo trang
        css += `ytd-watch-flexy #columns, ytd-watch-flexy #primary, ytd-watch-flexy #primary-inner, ytd-watch-flexy #player-container-outer, ytd-watch-flexy #player-container-inner { min-width: 0 !important; }`;
        // player do JS tính theo kích thước cửa sổ → ép vừa khung
        css += `ytd-watch-flexy:not([fullscreen]) #movie_player { width: 100% !important; height: 100% !important; } ytd-watch-flexy:not([fullscreen]) #movie_player .html5-video-container { position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important; } ytd-watch-flexy:not([fullscreen]) #movie_player video.html5-main-video { width: 100% !important; height: 100% !important; left: 0 !important; top: 0 !important; object-fit: contain; } ytd-watch-flexy:not([fullscreen]) #movie_player .ytp-chrome-bottom { width: calc(100% - 24px) !important; left: 12px !important; }`;
        if (side === 'left') css += `tp-yt-app-drawer#guide, ytd-mini-guide-renderer { left: ${w}px !important; }`;
      }
      pushStyle.textContent = css;
      if (!pushStyle.isConnected) document.documentElement.append(pushStyle);
    } else pushStyle.remove();
    fixFixed(open && ST.s.sidebarPush ? { side, w } : null);
    ST.fabUpdate && ST.fabUpdate();
    setTimeout(() => dispatchEvent(new Event('resize')), 50);
  }

  // phần tử position:fixed không bị margin của html đẩy → dời từng cái chạm vùng sidebar
  let fixState = null, fixObs = null, fixTimer = 0;
  const moved = new Set();
  function restoreFixed() {
    for (const el of moved) {
      el.style.removeProperty('translate'); el.style.removeProperty('max-width');
      delete el.dataset.stShift;
    }
    moved.clear();
  }
  function scanFixed() {
    if (!fixState) return;
    const { side, w } = fixState, vw = innerWidth;
    for (const el of document.body ? document.body.querySelectorAll('*') : []) {
      if (el.hasAttribute(ST.HOST_ATTR) || moved.has(el)) continue;
      const pos = getComputedStyle(el).position;
      if (pos !== 'fixed') continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const hit = side === 'right' ? r.right > vw - w : r.left < w;
      if (!hit) continue;
      if (r.width > vw - w - 4) el.style.setProperty('max-width', `calc(100vw - ${w}px)`, 'important');
      const nr = el.getBoundingClientRect();
      const dx = side === 'right' ? Math.min(0, vw - w - nr.right) : Math.max(0, w - nr.left);
      if (dx) el.style.setProperty('translate', dx + 'px', 'important');
      el.dataset.stShift = '1'; moved.add(el);
    }
  }
  function fixFixed(st) {
    restoreFixed();
    fixState = st;
    if (!st) { fixObs && fixObs.disconnect(); fixObs = null; return; }
    setTimeout(scanFixed, 80);
    if (!fixObs) {
      fixObs = new MutationObserver(() => { clearTimeout(fixTimer); fixTimer = setTimeout(scanFixed, 400); });
      fixObs.observe(document.documentElement, { childList: true, subtree: true });
    }
  }
  addEventListener('resize', () => { if (fixState) { clearTimeout(fixTimer); fixTimer = setTimeout(() => { restoreFixed(); scanFixed(); }, 300); } });

  function build() {
    ui = ST.makeHost('sidebar', CSS);
    const grip = ST.el('div', { class: 'grip', title: 'Kéo để đổi độ rộng' });
    grip.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const move = (ev) => {
        const w = ST.s.sidebarSide === 'left' ? ev.clientX : innerWidth - ev.clientX;
        ST.s.sidebarWidth = Math.max(300, Math.min(900, w)); applyLayout();
      };
      const up = () => {
        removeEventListener('mousemove', move, true); removeEventListener('mouseup', up, true);
        ST.set({ sidebarWidth: ST.s.sidebarWidth });
      };
      addEventListener('mousemove', move, true); addEventListener('mouseup', up, true);
    });
    els.sideBtn = ST.btn('panel-left', '', { onclick: () => ST.set({ sidebarSide: ST.s.sidebarSide === 'left' ? 'right' : 'left' }) });
    els.pageBtn = ST.btn('globe', '', { title: 'Dịch cả trang song ngữ (Alt+P)', onclick: () => { ST.togglePage && ST.togglePage(); applyLayout(); } });
    // bật/tắt nhanh "Chỉ AI": lưu engine cũ để tắt thì quay về
    els.aiBtn = ST.btn('sparkles', '', { onclick: () => {
      if (ST.s.engine === 'gemini') ST.set({ engine: ST.s.engineNoAI || 'google' });
      else ST.set({ engine: 'gemini', engineNoAI: ST.s.engine || 'google' });
    } });
    markAi();
    els.tabs = {};
    const tab = (id, icon, label) => {
      const b = ST.el('button', { type: 'button', onclick: () => setMode(id) }, ST.icon(icon), ST.el('span', { text: label }));
      return (els.tabs[id] = b);
    };
    els.body = ST.el('div', { class: 'body' });
    els.panel = ST.el('div', { class: 'panel' },
      grip,
      ST.el('div', { class: 'head' },
        ST.el('div', { class: 'brand' }, ST.logo(), ST.el('span', { text: 'SideTranslate' })),
        els.aiBtn, els.pageBtn, els.sideBtn,
        ST.btn('settings', '', { title: 'Cài đặt', onclick: () => chrome.runtime.sendMessage({ type: 'openOptions' }) }),
        ST.btn('x', '', { title: 'Đóng (Alt+S)', onclick: () => toggle(false) })),
      ST.el('div', { class: 'tabs' }, ST.el('div', { class: 'seg' },
        tab('translate', 'languages', 'Dịch'),
        tab('subtitle', 'captions', 'Phụ đề'), tab('vocab', 'bookmark', 'Đã lưu'))),
      els.body);
    ui.root.append(els.panel);
    ['keydown', 'keyup', 'keypress'].forEach((t) => ui.host.addEventListener(t, (e) => e.stopPropagation()));
    els.body.addEventListener('wheel', () => (userScrollAt = Date.now()), { passive: true });
    els.body.addEventListener('touchmove', () => (userScrollAt = Date.now()), { passive: true });
  }

  function toggle(force) {
    open = force === undefined ? !open : force;
    if (open && !ui) build();
    if (!ui) return;
    if (open && !mode) setMode(isYoutubeWatch() && ST.yt && ST.yt.status !== 'nosubs' ? 'subtitle' : 'translate');
    applyLayout();
  }
  ST.sidebarIsOpen = () => open;
  ST.sidebarToggle = toggle;

  function markAi() {
    if (!els.aiBtn) return;
    const on = ST.s.engine === 'gemini';
    els.aiBtn.classList.toggle('active', on);
    els.aiBtn.title = on ? 'Đang dịch bằng AI (Gemini) · bấm để quay về Google' : 'Dịch bằng AI (Gemini) cho mọi lần dịch';
  }
  function setMode(m) {
    closeWordPop(); els.panel.querySelectorAll('.pop').forEach((x) => x.remove());
    mode = m;
    for (const k in els.tabs) els.tabs[k].classList.toggle('on', k === m);
    els.body.replaceChildren();
    ({ translate: renderTranslate, subtitle: renderSubtitle, vocab: renderVocab })[m]();
  }

  function langSelect(value) {
    const s = ST.el('select', { class: 'field sm', title: 'Dịch sang' },
      ST.el('option', { value: 'auto', text: 'Tự động · ' + ST.langName(ST.s.langA) + ' ⇄ ' + ST.langName(ST.s.langB) }),
      Object.keys(ST_LANGS).map((c) => ST.el('option', { value: c, text: ST.langName(c) })));
    s.value = value;
    return s;
  }
  const loading = () => [ST.el('div', { class: 'skeleton', style: 'width:85%' }), ST.el('div', { class: 'skeleton', style: 'width:60%' })];

  // ---------- Từ điển ----------
  const isWord = (t) => t.length <= 40 && !/[.!?。！？\n]/.test(t) && t.trim().split(/\s+/).length <= 3;
  const phraseReq = (text, to) => ST.translate(text, { to }).then((r) => ({ word: text, trans: r.text, from: r.detected, to: r.to, dict: [], defs: [], examples: [] }))
    .catch((e) => ({ error: e.message }));
  const dictReq = (word, to) => ST.bg({ type: 'dict', word, to }).catch((e) => ({ error: e.message }));
  function playWord(d) {
    if (d.audio) { const a = new Audio(d.audio); a.play().catch(() => ST.speak(d.word, d.from)); } else ST.speak(d.word, d.from);
  }
  function renderDict(d, compact, onMore) {
    const box = ST.el('div', { class: 'card dict' + (d.dict && !d.dict.length && /\s/.test(d.word || '') ? ' phrase' : '') });
    if (d.error) { box.append(ST.el('div', { class: 'err', text: d.error })); return box; }
    const star = ST.btn('star', '', { cls: 'sm', title: 'Lưu vào từ vựng', onclick: async () => {
      await ST.saveVocab({ text: d.word, translation: d.trans, from: d.from, to: d.to }); star.classList.add('active');
    } });
    box.append(ST.el('div', { class: 'hd' }, ST.el('span', { class: 'w', text: d.word }),
      d.phonetic ? ST.el('span', { class: 'ph', text: d.phonetic.startsWith('/') ? d.phonetic : '/' + d.phonetic + '/' }) : '',
      ST.btn('volume-2', '', { cls: 'sm', title: 'Phát âm', onclick: () => playWord(d) }), star),
      ST.el('div', { class: 'tr', text: d.trans }));
    const n = compact ? 1 : 99;
    for (const g of d.dict.slice(0, n)) box.append(ST.el('div', {}, ST.el('span', { class: 'pos', text: g.pos }),
      ST.el('div', { class: 'terms' }, ...g.terms.slice(0, compact ? 5 : 8).map((t) => ST.el('span', { class: 'term', text: t.w, title: t.back.join(', ') })))));
    if (d.defs.length) {
      box.append(ST.el('div', { class: 'sec', text: 'Nghĩa' }));
      for (const g of d.defs.slice(0, n)) box.append(ST.el('div', {}, ST.el('span', { class: 'pos', text: g.pos }),
        ...g.list.slice(0, compact ? 2 : 4).flatMap((x, i) => [ST.el('div', { class: 'def', text: (i + 1) + '. ' + x.g }), x.ex ? ST.el('div', { class: 'ex', text: x.ex }) : ''])));
    }
    if (d.examples.length && !compact) {
      box.append(ST.el('div', { class: 'sec', text: 'Câu mẫu' }), ...d.examples.slice(0, 6).map((e) => ST.el('div', { class: 'ex', text: e })));
    }
    // bản gọn: chỉ nghĩa chính, phần còn lại mở khi cần (progressive disclosure)
    if (compact && onMore && (d.dict.length > 1 || d.defs.length > 1 || d.examples.length || d.defs.some((g) => g.list.length > 2)))
      box.append(ST.el('button', { class: 'more', text: 'Xem thêm nghĩa, câu mẫu', onclick: (e) => { e.stopPropagation(); onMore(); } }));
    return box;
  }
  // popup từ điển khi rê chuột vào từ (.wd) trong root; dùng cho tab Dịch và tab Phụ đề
  let closeWordPop = () => {};
  function wordPopup(box, to) {
    let pop = null, hoverT = 0, pinned = false;
    const close = () => {
      if (!pop) return;
      pop.remove(); pop = null; pinned = false; box.querySelectorAll('.wd.on').forEach((x) => x.classList.remove('on'));
      // bỏ vùng bôi đen còn sót trong box để không còn mảng xanh che chữ
      const root = box.getRootNode(), sel = root.getSelection ? root.getSelection() : getSelection();
      if (sel && sel.anchorNode && box.contains(sel.anchorNode)) sel.removeAllRanges();
    };
    // Esc hoặc bấm ra ngoài popup/chữ thì đóng
    if (!box._popKeys) {
      box._popKeys = true;
      els.panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeWordPop(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeWordPop(); });
      els.panel.addEventListener('mousedown', (e) => {
        const p = e.composedPath();
        if (!p.some((x) => x.classList && (x.classList.contains('pop') || x.classList.contains('wd')))) closeWordPop();
      });
    }
    // word/toFn: tra từ không nằm trong span (vd. chữ bôi đen trong ô nhập), span chỉ dùng làm mốc vị trí
    // đặt popup không che chữ đang tra: ưu tiên phía dưới nếu vừa đủ, không thì phía trên, cuối cùng là phía rộng hơn
    const place = (el, r) => {
      const pr = els.panel.getBoundingClientRect();
      el.style.left = (pr.left + 12) + 'px'; el.style.width = (pr.width - 24) + 'px';
      el.style.maxHeight = 'none'; el.style.top = '0px';
      const h = el.offsetHeight, below = innerHeight - r.bottom - 14, above = r.top - 14;
      if (h <= below || (h > above && below >= above)) {
        el.style.top = (r.bottom + 6) + 'px'; el.style.maxHeight = Math.max(120, below) + 'px';
      } else {
        const hh = Math.min(h, above);
        el.style.top = Math.max(8, r.top - 6 - hh) + 'px'; el.style.maxHeight = hh + 'px';
      }
    };
    const show = async (span, pin, word = span.textContent, toFn = span._to, rect = null) => {
      box.querySelectorAll('.wd.on').forEach((x) => x.classList.remove('on')); if (!rect) span.classList.add('on');
      pop && pop.remove();
      const r = rect || span.getBoundingClientRect();
      pop = ST.el('div', { class: 'card pop dict' }, ...loading());
      pop.style.position = 'fixed';
      pinned = pin;
      const me = pop; els.panel.append(me); place(me, r);
      // bôi đen nhiều từ: dịch cả cụm thay vì tra từ điển
      const d = /\s/.test(word.trim()) ? await phraseReq(word.trim(), (toFn || to)()) : await dictReq(word, (toFn || to)());
      if (me !== pop) return;
      const mount = (compact) => {
        const card = renderDict(d, compact, () => mount(false)); card.classList.add('pop');
        card.addEventListener('mouseenter', () => clearTimeout(hoverT));
        card.addEventListener('mouseleave', () => { if (!pinned) hoverT = setTimeout(close, 300); });
        card.addEventListener('click', () => { pinned = true; }); // đã bấm vào popup thì giữ lại
        card.prepend(ST.el('div', { style: 'position:absolute;right:6px;top:6px' }, ST.btn('x', '', { cls: 'sm', title: 'Đóng (Esc)', onclick: close })));
        card.style.position = 'fixed';
        pop.replaceWith(card); pop = card; place(card, r);
      };
      mount(true);
    };
    closeWordPop(); closeWordPop = close;
    // tách text thành các span .wd; pinOnClick=false thì click để phần tử cha xử lý (vd. tua video)
    const add = (parent, text, pinOnClick = true, toFn = null) => {
      for (const p of seg.segment(text)) {
        if (!p.isWordLike) { parent.append(p.segment); continue; }
        const sp = ST.el('span', { class: 'wd', text: p.segment });
        if (toFn) sp._to = toFn;
        // hover intent: chỉ mở khi chuột dừng trên từ ~400ms, lướt qua thì không bật
        const arm = (e) => { if (e.buttons || pinned) return; clearTimeout(hoverT); hoverT = setTimeout(() => show(sp, false), 400); };
        sp.addEventListener('mouseenter', arm); sp.addEventListener('mousemove', arm);
        sp.addEventListener('mouseleave', () => { clearTimeout(hoverT); if (!pinned) hoverT = setTimeout(() => { if (pop && !pop.matches(':hover')) close(); }, 300); });
        if (pinOnClick) sp.addEventListener('click', () => { clearTimeout(hoverT); show(sp, true); });
        parent.append(sp);
      }
    };
    // bôi đen một cụm trong box → dịch cụm; chặn click (vd. tua video) ngay sau khi bôi đen
    if (!box._selHooked) {
      box._selHooked = true; let selClick = false;
      box.addEventListener('mouseup', () => setTimeout(() => {
        const root = box.getRootNode(), sel = (root.getSelection ? root.getSelection() : getSelection());
        const text = sel ? sel.toString().trim() : '';
        if (!text || !/\s/.test(text) || text.length > 500 || !box.contains(sel.anchorNode)) return;
        const el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
        const wd = el.closest('.wd');
        selClick = true; setTimeout(() => (selClick = false), 300);
        let rect = null; try { rect = sel.getRangeAt(0).getBoundingClientRect(); } catch (e) {}
        box._lookup && box._lookup(wd || el, text, wd && wd._to, rect && rect.height ? rect : null);
      }, 0));
      box.addEventListener('click', (e) => { if (selClick) { e.stopPropagation(); e.preventDefault(); selClick = false; } }, true);
    }
    box._lookup = (anchor, word, toFn, rect) => { clearTimeout(hoverT); show(anchor, true, word, toFn, rect); };
    add.lookup = (anchor, word, toFn) => { clearTimeout(hoverT); show(anchor, true, word, toFn); };
    return add;
  }
  const seg = new Intl.Segmenter(undefined, { granularity: 'word' });

  // ---------- Dịch ----------
  let lastText = '', lastTo = 'auto';
  // nhớ ngôn ngữ đích đã chọn ở tab Dịch
  chrome.storage.local.get('trTo').then(({ trTo }) => { if (trTo && trTo !== lastTo) { lastTo = trTo; if (mode === 'translate') setMode('translate'); } });
  function renderTranslate() {
    const ta = ST.el('textarea', { class: 'field', placeholder: 'Nhập hoặc dán văn bản…' });
    ta.value = lastText;
    const toSel = langSelect(lastTo);
    const det = ST.el('div', { class: 'det' }, ST.el('span', { text: 'Tự phát hiện ngôn ngữ' }));
    const count = ST.el('span', { class: 'muted', text: '0 ký tự' });
    const outText = ST.el('div', { class: 'text' });
    // bản đọc của ô nhập: tách từ để rê chuột tra nghĩa; bấm chỗ trống để sửa lại
    const srcView = ST.el('div', { class: 'srcview', title: 'Bấm chỗ trống để sửa' });
    srcView.style.display = 'none';
    srcView.addEventListener('click', (e) => { if (!e.target.classList.contains('wd')) editMode(); });
    const editMode = () => { srcView.style.display = 'none'; ta.style.display = ''; ta.focus(); };
    const readMode = () => { if (!current || ta.value.trim() !== current.src) return; srcView.style.display = ''; ta.style.display = 'none'; };
    let words = null;
    const meta = ST.el('div', { class: 'meta' });
    const hist = ST.el('div', { class: 'list' });
    // bật/tắt mục Gần đây, nhớ trong storage
    const histBtn = ST.btn('eye', '', { cls: 'sm', title: 'Ẩn/hiện Gần đây', onclick: async () => {
      const { hideHist } = await chrome.storage.local.get('hideHist');
      await chrome.storage.local.set({ hideHist: !hideHist }); applyHist(!hideHist);
    } });
    const applyHist = (hide) => { hist.style.display = hide ? 'none' : ''; histBtn.setLabel(hide ? 'eye-off' : 'eye'); };
    chrome.storage.local.get('hideHist').then(({ hideHist }) => applyHist(!!hideHist));
    let current = null, timer = null, seq = 0;

    const saveBtn = ST.btn('star', '', { cls: 'sm', title: 'Lưu vào từ vựng', onclick: async () => {
      if (!current) return;
      const ok = await ST.saveVocab({ text: current.src, translation: current.text, from: current.detected, to: current.to });
      saveBtn.classList.add('active'); saveBtn.title = ok ? 'Đã lưu' : 'Đã có trong danh sách';
    } });
    const copyBtn = ST.btn('copy', '', { cls: 'sm', title: 'Copy', onclick: () => {
      if (!current) return; ST.copy(current.text); copyBtn.setLabel('check'); setTimeout(() => copyBtn.setLabel('copy'), 1200);
    } });
    const result = ST.el('div', { class: 'card result' }, outText, meta,
      ST.el('div', { class: 'foot' },
        ST.btn('volume-2', '', { cls: 'sm', title: 'Nghe', onclick: () => current && ST.speak(current.text, current.to) }),
        copyBtn, saveBtn,
        ST.btn('arrow-left-right', '', { cls: 'sm', title: 'Dịch ngược lại', onclick: () => { if (current) { ta.value = current.text; update(); run(); } } }),
        ST.el('span', { style: 'flex:1' }),
        ST.btn('sparkles', 'Gemini', { cls: 'sm ai', title: 'Dịch lại bằng Gemini', onclick: () => run('gemini') })));
    result.style.display = 'none';
    const extra = ST.el('div', {});

    const update = () => { count.textContent = ta.value.length + ' ký tự'; lastText = ta.value; };
    const run = async (engine) => {
      const text = ta.value.trim();
      if (!text) { result.style.display = 'none'; current = null; extra.replaceChildren(); return; }
      const my = ++seq;
      result.style.display = '';
      outText.replaceChildren(...loading()); meta.textContent = '';
      try {
        const r = await ST.translate(text, { to: toSel.value, engine });
        if (my !== seq) return;
        current = Object.assign({ src: text }, r);
        outText.className = 'text';
        closeWordPop();
        words = wordPopup(els.body, () => r.to);
        outText.replaceChildren(); words(outText, r.text, true, () => r.detected);
        srcView.replaceChildren(); words(srcView, text);
        if (document.activeElement !== ta && !(ta.getRootNode().activeElement === ta)) readMode();
        saveBtn.classList.remove('active');
        meta.textContent = ST.langName(r.detected) + ' → ' + ST.langName(r.to) + ((engine || ST.s.engine) === 'gemini' ? ' · Gemini' : '');
        det.replaceChildren(ST.el('span', { text: 'Phát hiện: ' + ST.langName(r.detected) }));
        pushHistory(current);
        const old = extra.firstChild; old && old._close && old._close();
        if (isWord(text)) {
          extra.replaceChildren(ST.el('div', { class: 'card dict' }, ...loading()));
          const d = await dictReq(text, r.to);
          if (my === seq && !d.error && (d.dict.length || d.defs.length || d.examples.length || d.phonetic)) extra.replaceChildren(renderDict(d, false));
          else if (my === seq) extra.replaceChildren();
        } else extra.replaceChildren();
      } catch (e) { outText.className = 'text err'; outText.textContent = e.message; }
    };
    ta.addEventListener('input', () => { update(); clearTimeout(timer); timer = setTimeout(run, 500); });
    ta.addEventListener('blur', () => setTimeout(readMode, 150));
    // đang gõ: bấm đúp (hoặc bôi đen) một từ trong ô nhập để tra nghĩa
    ta.addEventListener('mouseup', () => setTimeout(() => {
      const w = ta.value.slice(ta.selectionStart, ta.selectionEnd).trim();
      if (!w || w.length > 40 || w.split(/\s+/).length > 3) return;
      if (!words) words = wordPopup(els.body, () => (current && current.to) || toSel.value);
      words.lookup(ta, w, () => (current && current.to) || toSel.value);
    }, 0));
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { clearTimeout(timer); run(); } });
    toSel.onchange = () => { lastTo = toSel.value; chrome.storage.local.set({ trTo: lastTo }); run(); };

    els.body.append(
      ST.el('div', { class: 'langbar' }, det, ST.el('span', { class: 'muted' }, ST.icon('arrow-right', 14)), toSel),
      ST.el('div', { class: 'card input' }, ta, srcView,
        ST.el('div', { class: 'foot' }, count,
          ST.el('span', { class: 'muted', style: 'flex:1;text-align:right;font-size:11px', text: 'Bấm đúp vào từ để tra nghĩa' }),
          ST.btn('x', '', { cls: 'sm', title: 'Xoá', onclick: () => { ta.value = ''; update(); run(); editMode(); } }))),
      result, extra,
      ST.el('div', { class: 'bar', style: 'margin-top:6px' }, ST.el('span', { class: 'label', text: 'Gần đây' }), ST.el('span', { style: 'flex:1' }), histBtn),
      hist);
    const showHist = async () => {
      const { history = [] } = await chrome.storage.local.get('history');
      hist.replaceChildren(...(history.length ? history.map((h) => ST.el('div', { class: 'row', onclick: () => { ta.value = h.src; update(); run(); } },
        ST.icon('history', 14),
        ST.el('div', { class: 'a' }, ST.el('div', { class: 'src', text: h.src }), ST.el('div', { class: 'dst', text: h.text }))))
        : [ST.el('div', { class: 'muted', style: 'padding:4px 10px', text: 'Chưa có lịch sử.' })]));
    };
    els.showHist = showHist;
    showHist(); update();
    if (lastText.trim()) run();
    setTimeout(() => ta.focus(), 0);
  }

  let histTimer = null;
  function pushHistory(r) {
    clearTimeout(histTimer);
    histTimer = setTimeout(async () => {
      const { history = [] } = await chrome.storage.local.get('history');
      const h = [{ src: r.src, text: r.text }].concat(history.filter((x) => x.src !== r.src)).slice(0, 20);
      await chrome.storage.local.set({ history: h });
      if (mode === 'translate' && els.showHist) els.showHist();
    }, 1500);
  }

  // ---------- Phụ đề ----------
  // Gom nhiều câu thành đoạn; đoạn đang phát nổi lên, câu đang nói tô màu, phần sắp tới mờ.
  const PARA_LEVELS = [1, 2, 3, 5, 8];
  let subWords = null;
  const fillTr = (st, tr) => {
    st._tr = tr; st.replaceChildren();
    if (tr && subWords) subWords(st, tr, false, () => (ST.yt && ST.yt.srcLang) || ST.s.langA); else st.textContent = tr || '';
    st.append(' ');
  };
  const sv = { showTr: true, view: 'both', ts: false, para: 2, hover: false }; // hover: rê chuột vào từ để tra // view: both | tr
  let paras = [], cueSpan = [], trSpan = [], cuePara = [], curPara = -1, curCue = -1, userScrollAt = 0, subList = null;
  // tải xong lựa chọn cũ thì vẽ lại nếu tab Phụ đề đã kịp vẽ bằng giá trị mặc định
  chrome.storage.local.get('subView').then(({ subView }) => { Object.assign(sv, subView || {}); if (mode === 'subtitle') setMode('subtitle'); });
  const saveSv = () => chrome.storage.local.set({ subView: sv });

  function groupParas(cues) {
    const n = PARA_LEVELS[sv.para], out = [];
    let cur = null;
    cues.forEach((c, i) => {
      const gap = cur ? c.start - cues[i - 1].end : 0;
      if (!cur || cur.idx.length >= n || gap > 3) { cur = { start: c.start, idx: [] }; out.push(cur); }
      cur.idx.push(i);
    });
    return out;
  }

  function toolBtn(icon, label, on, onclick, disabled) {
    const b = ST.el('button', { type: 'button', class: 'tb' + (on ? ' on' : ''), title: label }, ST.icon(icon), ST.el('span', { text: label }));
    if (disabled) b.disabled = true;
    b.addEventListener('click', onclick);
    return b;
  }

  function renderSubtitle() {
    cueSpan = []; trSpan = []; cuePara = []; paras = []; curPara = curCue = -1; subList = null;
    const yt = ST.yt;
    if (!isYoutubeWatch() || !yt) {
      els.body.append(empty('monitor-play', 'Chưa có video', 'Mở một video YouTube để xem phụ đề song ngữ ở đây.'));
      return;
    }
    // chọn track gốc
    const tracks = yt.tracks || [];
    const trackSel = ST.el('select', { class: 'field sm track' },
      tracks.length ? tracks.map((t, i) => ST.el('option', { value: i, text: t.name + (t.kind === 'asr' && !/auto|tự động/i.test(t.name) ? ' (tự động)' : '') }))
        : ST.el('option', { text: yt.track ? yt.track.name : '—' }));
    const ti = tracks.findIndex((t) => yt.track && t.lang === yt.track.lang && t.kind === yt.track.kind);
    if (ti >= 0) trackSel.value = ti;
    trackSel.onchange = () => yt.selectTrack(tracks[+trackSel.value]);

    const rerender = () => setMode('subtitle');
    const more = ST.el('div', { class: 'menu' },
      ST.btn('sparkles', 'Dịch lại bằng Gemini', { cls: 'sm ai', onclick: () => { more.classList.remove('open'); yt.retranslate('gemini'); } }),
      ST.btn(yt.overlay ? 'eye-off' : 'eye', yt.overlay ? 'Ẩn phụ đề trên video' : 'Hiện phụ đề trên video', { cls: 'sm', onclick: () => { yt.toggleOverlay(); rerender(); } }),
      ST.btn('rotate-cw', 'Tải lại phụ đề', { cls: 'sm', onclick: () => yt.reload() }),
      ST.btn('download', 'Tải transcript (.txt)', { cls: 'sm', onclick: () => {
        const txt = yt.cues.map((c) => '[' + fmt(c.start) + '] ' + c.text + (c.tr ? '\n    ' + c.tr : '')).join('\n');
        ST.el('a', { href: URL.createObjectURL(new Blob([txt], { type: 'text/plain' })), download: 'transcript.txt' }).click();
      } }));
    const moreBtn = toolBtn('ellipsis', 'Thêm', false, (e) => { e.stopPropagation(); more.classList.toggle('open'); });
    els.body.append(ST.el('div', { class: 'subhead' },
      ST.el('div', { class: 'card trackbox' }, ST.el('div', { class: 'label', text: 'Bản gốc' }), trackSel),
      ST.el('div', { class: 'card toolbar' },
        toolBtn('languages', 'Dịch', sv.showTr, () => { sv.showTr = !sv.showTr; saveSv(); rerender(); }),
        toolBtn('rows-2', sv.view === 'tr' ? 'Chỉ dịch' : 'Song ngữ', false, () => { sv.view = sv.view === 'tr' ? 'both' : 'tr'; saveSv(); rerender(); }, !sv.showTr),
        toolBtn('clock', 'Mốc giờ', sv.ts, () => { sv.ts = !sv.ts; saveSv(); rerender(); }),
        toolBtn('fold-vertical', 'Thu gọn', false, () => { if (sv.para > 0) { sv.para--; saveSv(); rerender(); } }, sv.para === 0),
        toolBtn('unfold-vertical', 'Mở rộng', false, () => { if (sv.para < PARA_LEVELS.length - 1) { sv.para++; saveSv(); rerender(); } }, sv.para === PARA_LEVELS.length - 1),
        ST.el('div', { class: 'more' }, moreBtn, more))));
    if (!ui.menuClose) { ui.menuClose = true; ui.root.addEventListener('click', () => ui.root.querySelectorAll('.menu.open').forEach((m) => m.classList.remove('open'))); }

    if (yt.status !== 'ready') {
      const msg = { loading: ['load', yt.message || 'Đang tải phụ đề…'], idle: ['', yt.message || 'Chưa tải phụ đề'],
        nosubs: ['bad', 'Video không có phụ đề'], error: ['bad', yt.message] }[yt.status] || ['', ''];
      els.body.append(ST.el('div', { class: 'status' }, yt.status === 'loading' ? ST.el('span', { class: 'spinner' }) : ST.el('span', { class: 'dot ' + msg[0] }), ST.el('span', { text: msg[1] })));
      if (yt.status === 'nosubs') els.body.append(empty('captions', 'Không có phụ đề', 'Dùng tab Dịch để tự nhập nội dung.'),
        ST.el('div', { style: 'text-align:center' }, ST.btn('languages', 'Mở tab Dịch', { cls: 'outline', onclick: () => setMode('translate') })));
      return;
    }

    closeWordPop();
    subList = ST.el('div', { class: 'transcript ' + (sv.showTr ? 'v-' + sv.view : 'v-orig') });
    paras = groupParas(yt.cues);
    // luôn tách từ để rê chuột tra nghĩa, cả dòng gốc lẫn dòng dịch (dòng dịch tra ngược về ngôn ngữ gốc)
    const words = subWords = wordPopup(subList, () => ST.base(yt.srcLang) === ST.base(ST.s.langA) ? ST.s.langB : ST.s.langA);
    paras.forEach((p, pi) => {
      const orig = ST.el('div', { class: 'orig' }), tr = ST.el('div', { class: 'trp' });
      p.idx.forEach((i) => {
        const c = yt.cues[i];
        const so = ST.el('span', { class: 'c', text: words ? '' : c.text + ' ' }), st = ST.el('span', { class: 'c' });
        fillTr(st, c.tr);
        so.onclick = st.onclick = (e) => { e.stopPropagation(); yt.seek(c.start); };
        if (words) { words(so, c.text, false); so.append(' '); }
        cueSpan[i] = so; trSpan[i] = st; cuePara[i] = pi;
        orig.append(so); tr.append(st);
      });
      p.el = ST.el('div', { class: 'para', onclick: () => yt.seek(p.start) },
        sv.ts ? ST.el('div', { class: 'ts', text: fmt(p.start) }) : null, orig, tr);
      subList.append(p.el);
    });
    els.body.append(subList);
    highlight(yt.active, true);
  }

  const fmt = (t) => {
    t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + s : m + ':' + s;
  };

  function highlight(i, scroll) {
    if (!subList) return;
    const pi = i >= 0 ? cuePara[i] : -1;
    if (pi !== curPara) {
      if (paras[curPara]) { paras[curPara].el.classList.remove('active'); paras[curPara].idx.forEach((k) => setCue(k, '')); }
      curPara = pi;
      if (paras[pi]) paras[pi].el.classList.add('active');
    }
    curCue = i;
    if (paras[pi]) {
      paras[pi].idx.forEach((k) => setCue(k, k < i ? 'past' : k === i ? 'now' : 'future'));
      if (scroll && Date.now() - userScrollAt > 3500) {
        const body = els.body, el = paras[pi].el;
        const head = body.querySelector('.subhead');
        const top = el.offsetTop - (head ? head.offsetHeight : 0) - (body.clientHeight - (head ? head.offsetHeight : 0)) * 0.2;
        body.scrollTo({ top, behavior: 'smooth' });
      }
    }
  }
  function setCue(k, cls) {
    cueSpan[k].className = 'c ' + cls; trSpan[k].className = 'c ' + cls;
  }

  ST.sidebarSubs = (what) => {
    if (!open) return;
    const yt = ST.yt;
    if (what === 'active') { if (mode === 'subtitle') highlight(yt.active, true); return; }
    if (what === 'translations' && mode === 'subtitle' && subList) {
      yt.cues.forEach((c, i) => { if (trSpan[i] && trSpan[i]._tr !== c.tr) fillTr(trSpan[i], c.tr); }); return;
    }
    if (mode === 'subtitle') setMode('subtitle');
    else if (what === 'ready' && isYoutubeWatch() && mode === 'translate' && !lastText) setMode('subtitle');
  };
  ST.sidebarOpen = () => { toggle(true); if (isYoutubeWatch()) setMode('subtitle'); };

  // ---------- Đã lưu ----------
  async function renderVocab() {
    const { vocab = [] } = await chrome.storage.local.get('vocab');
    const exportCsv = () => {
      const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
      const csv = 'text,translation,from,to,date,url\n' + vocab.map((v) =>
        [v.text, v.translation, v.from, v.to, new Date(v.ts).toISOString(), v.url].map(q).join(',')).join('\n');
      ST.el('a', { href: URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })), download: 'sidetranslate-vocab.csv' }).click();
    };
    els.body.append(ST.el('div', { class: 'bar' },
      ST.el('span', { class: 'label', text: vocab.length + ' mục đã lưu' }),
      vocab.length ? ST.btn('download', 'Xuất CSV', { cls: 'sm outline', onclick: exportCsv }) : null));
    if (!vocab.length) { els.body.append(empty('bookmark', 'Chưa lưu mục nào', 'Bấm biểu tượng ngôi sao khi dịch để lưu từ hoặc câu.')); return; }
    vocab.forEach((v, i) => els.body.append(ST.el('div', { class: 'card vocab' },
      ST.el('div', { class: 'a' },
        ST.el('div', { class: 'src', text: v.text }), ST.el('div', { class: 'dst', text: v.translation }),
        ST.el('div', { class: 'muted', text: ST.langName(v.from) + ' → ' + ST.langName(v.to) + ' · ' + new Date(v.ts).toLocaleDateString() })),
      ST.el('div', { class: 'acts' },
        ST.btn('volume-2', '', { cls: 'sm', title: 'Nghe', onclick: () => ST.speak(v.text, v.from) }),
        ST.btn('trash-2', '', { cls: 'sm', title: 'Xoá', onclick: async () => {
          vocab.splice(i, 1); await chrome.storage.local.set({ vocab }); setMode('vocab');
        } })))));
  }

  ST.sidebarText = (text) => {
    toggle(true);
    lastText = text; setMode('translate');
  };

  ST.onSettings((ch) => {
    if (ch.sidebarSide || ch.sidebarWidth || ch.sidebarPush) applyLayout();
    if ((ch.langA || ch.langB) && open && mode) setMode(mode);
    if (ch.engine) markAi();
  });
  ST.sidebarRefresh = applyLayout;
  ST.handlers.toggleSidebar = () => toggle();
  ST.handlers.sidebarText = ({ text }) => ST.sidebarText(text);
  // Bôi đen trong iframe (vd. PDF trên Slack): sidebar đang mở → đưa vào sidebar
  ST.handlers.frameSel = ({ text }) => {
    if (text && ST.s.selectionToSidebar && ST.sidebarIsOpen && ST.sidebarIsOpen()) ST.sidebarText(text);
  };
})();
