// Sidebar chèn vào trang: Dịch / Từng từ / Phụ đề / Đã lưu, đổi trái/phải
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
    .body { flex: 1; overflow: auto; padding: 0 12px 16px; display: flex; flex-direction: column; gap: 10px; }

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

    .words { padding: 4px; }
    .word { display: grid; grid-template-columns: minmax(80px, 38%) 1fr auto; align-items: center; gap: 10px;
      padding: 7px 8px; border-radius: var(--radius-s); }
    .word:hover { background: var(--bg-hover); }
    .word b { font-weight: 600; } .word span { color: var(--trans); }
    .word .acts { display: flex; }

    .tool { display: flex; align-items: center; gap: 4px; padding: 6px 6px 6px 12px; }
    .status { margin-right: auto; display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-2); min-width: 0; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--text-3); flex: none; }
    .dot.ok { background: var(--success); } .dot.load { background: #f59e0b; } .dot.bad { background: var(--danger); }
    .cues { display: flex; flex-direction: column; gap: 2px; }
    .cue { display: grid; grid-template-columns: 44px 1fr; gap: 8px; padding: 8px 10px; border-radius: var(--radius-s); cursor: pointer; }
    .cue:hover { background: var(--bg-hover); }
    .cue.active { background: var(--accent-soft); }
    .cue .t { font: 500 11px/20px ui-monospace, monospace; color: var(--text-3); }
    .cue.active .t { color: var(--accent-text); }
    .cue .o { font-size: 13px; color: var(--text-2); } .cue .tr { font-size: 14px; color: var(--text); }
    .cue.active .tr { color: var(--accent-text); font-weight: 500; }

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
      pushStyle.textContent = `html { margin-${side}: ${w}px !important; }`;
      if (!pushStyle.isConnected) document.documentElement.append(pushStyle);
    } else pushStyle.remove();
    ST.fabUpdate && ST.fabUpdate();
    setTimeout(() => dispatchEvent(new Event('resize')), 50);
  }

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
        els.pageBtn, els.sideBtn,
        ST.btn('settings', '', { title: 'Cài đặt', onclick: () => chrome.runtime.sendMessage({ type: 'openOptions' }) }),
        ST.btn('x', '', { title: 'Đóng (Alt+S)', onclick: () => toggle(false) })),
      ST.el('div', { class: 'tabs' }, ST.el('div', { class: 'seg' },
        tab('translate', 'languages', 'Dịch'), tab('words', 'whole-word', 'Từng từ'),
        tab('subtitle', 'captions', 'Phụ đề'), tab('vocab', 'bookmark', 'Đã lưu'))),
      els.body);
    ui.root.append(els.panel);
    ['keydown', 'keyup', 'keypress'].forEach((t) => ui.host.addEventListener(t, (e) => e.stopPropagation()));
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

  function setMode(m) {
    mode = m;
    for (const k in els.tabs) els.tabs[k].classList.toggle('on', k === m);
    els.body.replaceChildren();
    ({ translate: renderTranslate, words: renderWords, subtitle: renderSubtitle, vocab: renderVocab })[m]();
  }

  function langSelect(value) {
    const s = ST.el('select', { class: 'field sm', title: 'Dịch sang' },
      ST.el('option', { value: 'auto', text: 'Tự động · ' + ST.langName(ST.s.langA) + ' ⇄ ' + ST.langName(ST.s.langB) }),
      Object.keys(ST_LANGS).map((c) => ST.el('option', { value: c, text: ST.langName(c) })));
    s.value = value;
    return s;
  }
  const loading = () => [ST.el('div', { class: 'skeleton', style: 'width:85%' }), ST.el('div', { class: 'skeleton', style: 'width:60%' })];

  // ---------- Dịch ----------
  let lastText = '', lastTo = 'auto';
  function renderTranslate() {
    const ta = ST.el('textarea', { class: 'field', placeholder: 'Nhập hoặc dán văn bản…' });
    ta.value = lastText;
    const toSel = langSelect(lastTo);
    const det = ST.el('div', { class: 'det' }, ST.el('span', { text: 'Tự phát hiện ngôn ngữ' }));
    const count = ST.el('span', { class: 'muted', text: '0 ký tự' });
    const outText = ST.el('div', { class: 'text' });
    const meta = ST.el('div', { class: 'meta' });
    const hist = ST.el('div', { class: 'list' });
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

    const update = () => { count.textContent = ta.value.length + ' ký tự'; lastText = ta.value; };
    const run = async (engine) => {
      const text = ta.value.trim();
      if (!text) { result.style.display = 'none'; current = null; return; }
      const my = ++seq;
      result.style.display = '';
      outText.replaceChildren(...loading()); meta.textContent = '';
      try {
        const r = await ST.translate(text, { to: toSel.value, engine });
        if (my !== seq) return;
        current = Object.assign({ src: text }, r);
        outText.className = 'text'; outText.textContent = r.text;
        saveBtn.classList.remove('active');
        meta.textContent = ST.langName(r.detected) + ' → ' + ST.langName(r.to) + (engine === 'gemini' ? ' · Gemini' : '');
        det.replaceChildren(ST.el('span', { text: 'Phát hiện: ' + ST.langName(r.detected) }));
        pushHistory(current);
      } catch (e) { outText.className = 'text err'; outText.textContent = e.message; }
    };
    ta.addEventListener('input', () => { update(); clearTimeout(timer); timer = setTimeout(run, 500); });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { clearTimeout(timer); run(); } });
    toSel.onchange = () => { lastTo = toSel.value; run(); };

    els.body.append(
      ST.el('div', { class: 'langbar' }, det, ST.el('span', { class: 'muted' }, ST.icon('arrow-right', 14)), toSel),
      ST.el('div', { class: 'card input' }, ta,
        ST.el('div', { class: 'foot' }, count,
          ST.btn('x', '', { cls: 'sm', title: 'Xoá', onclick: () => { ta.value = ''; update(); run(); ta.focus(); } }))),
      result,
      ST.el('div', { class: 'bar', style: 'margin-top:6px' }, ST.el('span', { class: 'label', text: 'Gần đây' })),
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

  // ---------- Từng từ ----------
  let wordsText = '';
  function renderWords() {
    const ta = ST.el('textarea', { class: 'field', placeholder: 'Nhập câu hoặc đoạn văn để tra từng từ…', style: 'min-height:80px' });
    ta.value = wordsText;
    const toSel = langSelect('auto');
    const list = ST.el('div', { class: 'list' });
    const box = ST.el('div', { class: 'card words' }, list);
    const run = async () => {
      wordsText = ta.value;
      const seg = new Intl.Segmenter(undefined, { granularity: 'word' });
      const words = [...new Set([...seg.segment(ta.value)].filter((s) => s.isWordLike).map((s) => s.segment.toLowerCase()))].slice(0, 200);
      if (!words.length) { box.style.display = 'none'; return; }
      box.style.display = '';
      list.replaceChildren(...loading());
      try {
        let to = toSel.value;
        if (to === 'auto') to = (await ST.translate(ta.value.slice(0, 300))).to;
        const r = await ST.translate(words, { to });
        list.replaceChildren(...words.map((w, i) => {
          const star = ST.btn('star', '', { cls: 'sm', title: 'Lưu', onclick: async () => {
            await ST.saveVocab({ text: w, translation: r.translations[i], from: r.detected[i], to }); star.classList.add('active');
          } });
          return ST.el('div', { class: 'word' }, ST.el('b', { text: w }), ST.el('span', { text: r.translations[i] }),
            ST.el('div', { class: 'acts' }, ST.btn('volume-2', '', { cls: 'sm', title: 'Nghe', onclick: () => ST.speak(w, r.detected[i]) }), star));
        }));
      } catch (e) { list.replaceChildren(ST.el('div', { class: 'err', style: 'padding:8px', text: e.message })); }
    };
    let timer;
    ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 600); });
    toSel.onchange = run;
    els.body.append(ST.el('div', { class: 'langbar' }, ST.el('div', { class: 'det', text: 'Tách từng từ' }), ST.el('span', { class: 'muted' }, ST.icon('arrow-right', 14)), toSel),
      ST.el('div', { class: 'card input' }, ta), box);
    box.style.display = 'none';
    if (wordsText.trim()) run(); else setTimeout(() => ta.focus(), 0);
  }

  // ---------- Phụ đề ----------
  let cueEls = [];
  function renderSubtitle() {
    cueEls = [];
    const yt = ST.yt;
    if (!isYoutubeWatch() || !yt) {
      els.body.append(empty('monitor-play', 'Chưa có video', 'Mở một video YouTube để xem phụ đề song ngữ ở đây.'));
      return;
    }
    const st = { loading: ['load', yt.message || 'Đang tải phụ đề…'], idle: ['', yt.message || 'Chưa tải'], nosubs: ['bad', 'Video không có phụ đề'],
      error: ['bad', yt.message], ready: ['ok', yt.message] }[yt.status] || ['', ''];
    els.body.append(ST.el('div', { class: 'card tool' },
      ST.el('div', { class: 'status' }, yt.status === 'loading' ? ST.el('span', { class: 'spinner' }) : ST.el('span', { class: 'dot ' + st[0] }),
        ST.el('span', { text: st[1], style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' })),
      ST.btn(yt.overlay ? 'eye' : 'eye-off', '', { cls: 'sm', title: yt.overlay ? 'Ẩn phụ đề trên video' : 'Hiện phụ đề trên video', onclick: () => { yt.toggleOverlay(); setMode('subtitle'); } }),
      ST.btn('sparkles', '', { cls: 'sm ai', title: 'Dịch lại bằng Gemini', onclick: () => yt.retranslate('gemini') }),
      ST.btn('rotate-cw', '', { cls: 'sm', title: 'Tải lại phụ đề', onclick: () => yt.reload() })));
    if (yt.status === 'nosubs') {
      els.body.append(empty('captions', 'Không có phụ đề', 'Dùng tab Dịch để tự nhập nội dung.'),
        ST.el('div', { style: 'text-align:center' }, ST.btn('languages', 'Mở tab Dịch', { cls: 'outline', onclick: () => setMode('translate') })));
      return;
    }
    if (yt.status !== 'ready') return;
    const list = ST.el('div', { class: 'cues' });
    yt.cues.forEach((c) => {
      const tr = ST.el('div', { class: 'tr', text: c.tr || '' });
      const e = ST.el('div', { class: 'cue', onclick: () => yt.seek(c.start) },
        ST.el('div', { class: 't', text: fmt(c.start) }),
        ST.el('div', {}, ST.el('div', { class: 'o', text: c.text }), tr));
      e._tr = tr; cueEls.push(e); list.append(e);
    });
    els.body.append(list);
    highlight(yt.active, true);
  }
  const fmt = (t) => { t = Math.floor(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  function highlight(i, scroll) {
    cueEls.forEach((e, k) => e.classList.toggle('active', k === i));
    if (cueEls[i] && scroll) cueEls[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  ST.sidebarSubs = (what) => {
    if (!open) return;
    const yt = ST.yt;
    if (what === 'active') { if (mode === 'subtitle') highlight(yt.active, true); return; }
    if (what === 'translations' && mode === 'subtitle' && cueEls.length === yt.cues.length) {
      yt.cues.forEach((c, i) => (cueEls[i]._tr.textContent = c.tr || '')); return;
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
    if (mode === 'words') { wordsText = text; setMode('words'); return; }
    lastText = text; setMode('translate');
  };

  ST.onSettings((ch) => {
    if (ch.sidebarSide || ch.sidebarWidth || ch.sidebarPush) applyLayout();
    if ((ch.langA || ch.langB) && open && mode) setMode(mode);
  });
  ST.sidebarRefresh = applyLayout;
  ST.handlers.toggleSidebar = () => toggle();
  ST.handlers.sidebarText = ({ text }) => ST.sidebarText(text);
})();
