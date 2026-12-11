// Sidebar chèn vào trang: chế độ Translate / Từng từ / Subtitle / Đã lưu, đổi trái/phải
(() => {
  let ui = null, open = false, mode = null, pushStyle = null;
  let els = {};

  const CSS = `
    .panel { position: fixed; top: 0; bottom: 0; display: flex; flex-direction: column;
      background: #fff; border: 0 solid #d0d7de; box-shadow: 0 0 18px rgba(0,0,0,.15); }
    .panel.right { right: 0; border-left-width: 1px; }
    .panel.left { left: 0; border-right-width: 1px; }
    .grip { position: absolute; top: 0; bottom: 0; width: 6px; cursor: ew-resize; }
    .panel.right .grip { left: -3px; } .panel.left .grip { right: -3px; }
    .head { display: flex; gap: 4px; align-items: center; padding: 8px; border-bottom: 1px solid #d0d7de; flex-wrap: wrap; }
    .head .title { font-weight: 700; margin-right: auto; }
    .tabs { display: flex; gap: 4px; padding: 6px 8px; border-bottom: 1px solid #d0d7de; }
    .tabs button { flex: 1; }
    .body { flex: 1; overflow: auto; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
    textarea { width: 100%; min-height: 110px; resize: vertical; }
    .out { white-space: pre-wrap; min-height: 60px; padding: 8px; border-radius: 6px; background: #f6f8fa; font-size: 15px; }
    .row { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; }
    .row select { flex: 1; }
    .item { padding: 6px 8px; border-radius: 6px; border: 1px solid #d0d7de; }
    .item .tr { color: #0969da; }
    .cue { padding: 6px 8px; border-radius: 6px; cursor: pointer; }
    .cue:hover { background: #f6f8fa; }
    .cue.active { background: #ddf4ff; }
    .cue .t { font-size: 11px; color: #656d76; }
    .cue .tr { color: #0969da; }
    .words { display: flex; flex-direction: column; gap: 4px; }
    .w { display: flex; gap: 6px; align-items: center; padding: 4px 6px; border-bottom: 1px solid #eaeef2; }
    .w b { min-width: 30%; } .w span { flex: 1; color: #0969da; }
    .w button { padding: 0 6px; }
    @media (prefers-color-scheme: dark) {
      .panel { background: #0d1117; border-color: #30363d; }
      .head, .tabs { border-color: #30363d; }
      .out, .cue:hover { background: #161b22; }
      .cue.active { background: #0c2d6b; }
      .item { border-color: #30363d; } .w { border-color: #21262d; }
      .item .tr, .cue .tr, .w span { color: #58a6ff; }
    }
  `;

  const isYoutubeWatch = () => /(^|\.)youtube\.com$/.test(location.hostname) && location.pathname === '/watch';

  function applyLayout() {
    if (!ui) return;
    const side = ST.s.sidebarSide === 'left' ? 'left' : 'right';
    const w = Math.max(260, Math.min(900, ST.s.sidebarWidth || 380));
    els.panel.className = 'panel ' + side;
    els.panel.style.width = w + 'px';
    els.sideBtn.textContent = side === 'right' ? '⇤' : '⇥';
    els.sideBtn.title = 'Chuyển sidebar sang ' + (side === 'right' ? 'trái' : 'phải');
    ui.host.style.display = open ? '' : 'none';
    if (!pushStyle) { pushStyle = document.createElement('style'); pushStyle.setAttribute(ST.HOST_ATTR, 'push'); }
    if (open && ST.s.sidebarPush) {
      pushStyle.textContent = `html { margin-${side}: ${w}px !important; }`;
      if (!pushStyle.isConnected) document.documentElement.append(pushStyle);
    } else pushStyle.remove();
    setTimeout(() => dispatchEvent(new Event('resize')), 50);
  }

  function build() {
    ui = ST.makeHost('sidebar', CSS);
    const grip = ST.el('div', { class: 'grip' });
    grip.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const move = (ev) => {
        const w = ST.s.sidebarSide === 'left' ? ev.clientX : innerWidth - ev.clientX;
        ST.s.sidebarWidth = Math.max(260, Math.min(900, w));
        applyLayout();
      };
      const up = () => {
        removeEventListener('mousemove', move, true); removeEventListener('mouseup', up, true);
        ST.set({ sidebarWidth: ST.s.sidebarWidth });
      };
      addEventListener('mousemove', move, true); addEventListener('mouseup', up, true);
    });
    els.sideBtn = ST.el('button', { onclick: () => ST.set({ sidebarSide: ST.s.sidebarSide === 'left' ? 'right' : 'left' }) });
    els.tabs = {};
    const tab = (id, label) => (els.tabs[id] = ST.el('button', { text: label, onclick: () => setMode(id) }));
    els.body = ST.el('div', { class: 'body' });
    els.panel = ST.el('div', { class: 'panel' },
      grip,
      ST.el('div', { class: 'head' },
        ST.el('span', { class: 'title', text: 'SideTranslate' }),
        ST.el('button', { text: '🌐', title: 'Dịch trang song ngữ (Alt+P)', onclick: () => ST.togglePage && ST.togglePage() }),
        els.sideBtn,
        ST.el('button', { text: '⚙', title: 'Cài đặt', onclick: () => chrome.runtime.sendMessage({ type: 'openOptions' }) }),
        ST.el('button', { text: '✕', title: 'Đóng (Alt+S)', onclick: () => toggle(false) })),
      ST.el('div', { class: 'tabs' },
        tab('translate', 'Dịch'), tab('words', 'Từng từ'), tab('subtitle', 'Phụ đề'), tab('vocab', 'Đã lưu')),
      els.body);
    ui.root.append(els.panel);
    // chặn phím tắt của trang (vd. YouTube) khi gõ trong sidebar
    ['keydown', 'keyup', 'keypress'].forEach((t) => ui.host.addEventListener(t, (e) => e.stopPropagation()));
  }

  function toggle(force) {
    open = force === undefined ? !open : force;
    if (open && !ui) build();
    if (!ui) return;
    if (open && !mode) setMode(isYoutubeWatch() && ST.yt && ST.yt.status !== 'nosubs' ? 'subtitle' : 'translate');
    applyLayout();
  }

  function setMode(m) {
    mode = m;
    for (const k in els.tabs) els.tabs[k].classList.toggle('on', k === m);
    els.body.replaceChildren();
    ({ translate: renderTranslate, words: renderWords, subtitle: renderSubtitle, vocab: renderVocab })[m]();
  }

  function langSelect(withAuto, value) {
    const s = ST.el('select', {},
      withAuto ? ST.el('option', { value: 'auto', text: 'Tự động (' + ST.langName(ST.s.langA) + ' ⇄ ' + ST.langName(ST.s.langB) + ')' }) : null,
      Object.keys(ST_LANGS).map((c) => ST.el('option', { value: c, text: ST.langName(c) })));
    s.value = value;
    return s;
  }

  // ---------- Dịch ----------
  let lastText = '';
  function renderTranslate() {
    const ta = ST.el('textarea', { placeholder: 'Gõ hoặc dán text, dịch tự động…' });
    ta.value = lastText;
    const toSel = langSelect(true, 'auto');
    const out = ST.el('div', { class: 'out' });
    const info = ST.el('div', { class: 'muted' });
    const hist = ST.el('div', { class: 'words' });
    let current = null, timer = null, seq = 0;
    const run = async (engine) => {
      const text = ta.value.trim(); lastText = ta.value;
      if (!text) { out.textContent = ''; info.textContent = ''; current = null; return; }
      const my = ++seq;
      info.textContent = engine === 'gemini' ? 'Gemini đang dịch…' : 'Đang dịch…';
      try {
        const r = await ST.translate(text, { to: toSel.value, engine });
        if (my !== seq) return;
        current = Object.assign({ src: text }, r);
        out.classList.remove('err'); out.textContent = r.text;
        info.textContent = ST.langName(r.detected) + ' → ' + ST.langName(r.to) + (engine === 'gemini' ? ' · Gemini' : '');
        pushHistory(current);
      } catch (e) { out.classList.add('err'); out.textContent = e.message; info.textContent = ''; }
    };
    ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 600); });
    toSel.onchange = () => run();
    const saveBtn = ST.el('button', { text: '☆ Save', onclick: async () => {
      if (!current) return;
      const ok = await ST.saveVocab({ text: current.src, translation: current.text, from: current.detected, to: current.to });
      saveBtn.textContent = ok ? '★ Đã lưu' : '★ Đã có';
      setTimeout(() => (saveBtn.textContent = '☆ Save'), 1500);
    } });
    els.body.append(
      ta,
      ST.el('div', { class: 'row' }, toSel,
        ST.el('button', { text: '✦ Gemini', title: 'Dịch bằng Gemini', onclick: () => run('gemini') })),
      out, info,
      ST.el('div', { class: 'row' },
        ST.el('button', { text: '🔊', title: 'Nghe bản dịch', onclick: () => current && ST.speak(current.text, current.to) }),
        ST.el('button', { text: '⧉ Copy', onclick: () => current && ST.copy(current.text) }),
        saveBtn,
        ST.el('button', { text: '⇄', title: 'Đưa bản dịch lên ô nhập', onclick: () => { if (current) { ta.value = current.text; run(); } } })),
      ST.el('div', { class: 'muted', text: 'Lịch sử gần đây' }), hist);
    const showHist = async () => {
      const { history = [] } = await chrome.storage.local.get('history');
      hist.replaceChildren(...history.map((h) => ST.el('div', { class: 'w', style: 'cursor:pointer', onclick: () => { ta.value = h.src; run(); } },
        ST.el('b', { text: h.src.slice(0, 80) }), ST.el('span', { text: h.text.slice(0, 120) }))));
    };
    els.showHist = showHist;
    showHist();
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
    }, 2000);
  }

  // ---------- Từng từ ----------
  let wordsText = '';
  function renderWords() {
    const ta = ST.el('textarea', { placeholder: 'Nhập câu/đoạn, hoặc bôi đen rồi chọn "Dịch trong sidebar"…', style: 'min-height:70px' });
    ta.value = wordsText;
    const toSel = langSelect(true, 'auto');
    const list = ST.el('div', { class: 'words' });
    const run = async () => {
      wordsText = ta.value;
      const seg = new Intl.Segmenter(undefined, { granularity: 'word' });
      const words = [...new Set([...seg.segment(ta.value)].filter((s) => s.isWordLike).map((s) => s.segment.toLowerCase()))].slice(0, 200);
      if (!words.length) { list.replaceChildren(); return; }
      list.replaceChildren(ST.el('div', { class: 'muted', text: 'Đang dịch ' + words.length + ' từ…' }));
      try {
        let to = toSel.value;
        if (to === 'auto') to = (await ST.translate(ta.value.slice(0, 300))).to;
        const r = await ST.translate(words, { to });
        list.replaceChildren(...words.map((w, i) => {
          const b = ST.el('button', { text: '☆', title: 'Lưu', onclick: async () => {
            await ST.saveVocab({ text: w, translation: r.translations[i], from: r.detected[i], to }); b.textContent = '★';
          } });
          return ST.el('div', { class: 'w' }, ST.el('b', { text: w }), ST.el('span', { text: r.translations[i] }),
            ST.el('button', { text: '🔊', onclick: () => ST.speak(w, r.detected[i]) }), b);
        }));
      } catch (e) { list.replaceChildren(ST.el('div', { class: 'err', text: e.message })); }
    };
    let timer;
    ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 700); });
    toSel.onchange = run;
    els.body.append(ta, ST.el('div', { class: 'row' }, toSel), list);
    if (wordsText.trim()) run();
  }

  // ---------- Phụ đề ----------
  let cueEls = [];
  function renderSubtitle() {
    cueEls = [];
    const yt = ST.yt;
    if (!isYoutubeWatch() || !yt) {
      els.body.append(ST.el('div', { class: 'muted', text: 'Chế độ phụ đề dùng trên trang xem video YouTube.' }));
      return;
    }
    const tools = ST.el('div', { class: 'row' },
      ST.el('button', { text: yt.overlay ? 'Ẩn phụ đề trên video' : 'Hiện phụ đề trên video', onclick: () => { yt.toggleOverlay(); setMode('subtitle'); } }),
      ST.el('button', { text: '✦ Dịch lại bằng Gemini', onclick: () => yt.retranslate('gemini') }),
      ST.el('button', { text: '↻', title: 'Tải lại phụ đề', onclick: () => yt.reload() }));
    els.body.append(tools);
    if (yt.status === 'loading' || yt.status === 'idle') { els.body.append(ST.el('div', { class: 'muted', text: yt.message || 'Đang tải phụ đề…' })); return; }
    if (yt.status === 'nosubs') { els.body.append(ST.el('div', { class: 'muted', text: 'Video này không có phụ đề. Dùng tab Dịch để tự nhập.' })); return; }
    if (yt.status === 'error') { els.body.append(ST.el('div', { class: 'err', text: yt.message })); return; }
    els.body.append(ST.el('div', { class: 'muted', text: yt.message || '' }));
    yt.cues.forEach((c, i) => {
      const tr = ST.el('div', { class: 'tr', text: c.tr || '' });
      const e = ST.el('div', { class: 'cue', onclick: () => yt.seek(c.start) },
        ST.el('div', { class: 't', text: fmt(c.start) }), ST.el('div', { text: c.text }), tr);
      e._tr = tr;
      cueEls.push(e); els.body.append(e);
    });
    highlight(yt.active, true);
  }
  const fmt = (t) => { t = Math.floor(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  function highlight(i, scroll) {
    cueEls.forEach((e, k) => e.classList.toggle('active', k === i));
    if (cueEls[i] && scroll) cueEls[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  // youtube.js gọi khi trạng thái/phụ đề thay đổi
  ST.sidebarSubs = (what) => {
    if (!open) return;
    const yt = ST.yt;
    if (what === 'active') { if (mode === 'subtitle') highlight(yt.active, true); return; }
    if (what === 'translations' && mode === 'subtitle' && cueEls.length === yt.cues.length) {
      yt.cues.forEach((c, i) => (cueEls[i]._tr.textContent = c.tr || '')); return;
    }
    if (what === 'nosubs' && mode === 'subtitle') return setMode('translate');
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
      const a = ST.el('a', { href: URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })), download: 'sidetranslate-vocab.csv' });
      a.click();
    };
    els.body.append(ST.el('div', { class: 'row' },
      ST.el('span', { class: 'muted', text: vocab.length + ' mục' }),
      ST.el('button', { text: 'Xuất CSV', onclick: exportCsv })));
    vocab.forEach((v, i) => els.body.append(ST.el('div', { class: 'item' },
      ST.el('div', { text: v.text }), ST.el('div', { class: 'tr', text: v.translation }),
      ST.el('div', { class: 'row' },
        ST.el('span', { class: 'muted', text: ST.langName(v.from) + ' → ' + ST.langName(v.to) }),
        ST.el('button', { text: '🔊', onclick: () => ST.speak(v.text, v.from) }),
        ST.el('button', { text: 'Xoá', onclick: async () => {
          vocab.splice(i, 1); await chrome.storage.local.set({ vocab }); setMode('vocab');
        } })))));
  }

  ST.sidebarText = (text) => {
    toggle(true);
    if (text.trim().split(/\s+/).length <= 3 && mode === 'words') { wordsText = text; setMode('words'); return; }
    lastText = text; setMode('translate');
  };

  ST.onSettings((ch) => { if (ch.sidebarSide || ch.sidebarWidth || ch.sidebarPush) applyLayout(); });
  ST.handlers.toggleSidebar = () => toggle();
  ST.handlers.sidebarText = ({ text }) => ST.sidebarText(text);
})();
