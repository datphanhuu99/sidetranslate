// Phụ đề YouTube song ngữ: lấy phụ đề player tải, dịch, vẽ 2 dòng trên video, đồng bộ với sidebar.
(() => {
  const yt = ST.yt = {
    status: 'idle', message: '', cues: [], active: -1, overlay: true,
    videoId: null, track: null, engine: undefined
  };
  let waitTimer = null, overlayHost = null, overlayRoot = null, hideNative = null, gen = 0;

  // ghi nhớ lựa chọn của người dùng cho lần sau: bật/tắt phụ đề trên video, track gốc
  const prefs = { overlay: true, track: null, hover: true, show: 'both' }; // show: both | orig | tr // hover: rê chuột vào từ trên video để tra
  const prefsReady = chrome.storage.local.get('ytPrefs').then(({ ytPrefs }) => { Object.assign(prefs, ytPrefs || {}); yt.overlay = prefs.overlay !== false; });
  const savePrefs = () => chrome.storage.local.set({ ytPrefs: prefs });

  const notify = (w) => ST.sidebarSubs && ST.sidebarSubs(w);
  const currentId = () => location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;
  const cmd = (c, extra) => window.postMessage(Object.assign({ source: 'st-yt-cmd', cmd: c }, extra), location.origin);

  function setStatus(s, m) { yt.status = s; yt.message = m || ''; notify(s); }

  // ---------- Chọn & bật track ----------
  let trackReq = 0;
  function start(force) {
    const id = currentId();
    gen++;
    yt.cues = []; yt.active = -1; yt.track = null; yt.tracks = []; yt.videoId = id; yt.engine = undefined;
    renderOverlay();
    clearTimeout(waitTimer);
    if (!id) return setStatus('idle');
    // tắt "Tự bật phụ đề song ngữ" chỉ ẩn phụ đề trên video; vẫn tải phụ đề để sidebar đọc/tra từ
    // đã chọn bằng nút CC/menu thì giữ lựa chọn đó; chưa chọn bao giờ thì theo Settings
    yt.overlay = prefs.chosen ? prefs.overlay !== false : !!ST.s.ytEnabled || !!force;
    setStatus('loading', 'Đang tìm phụ đề…');
    if (ST.s.ytOpenSidebar && ST.sidebarOpen) ST.sidebarOpen();
    let tries = 0;
    const ask = () => { trackReq = Date.now(); cmd('tracks', { req: trackReq }); };
    const g = gen;
    const loop = () => {
      if (g !== gen) return;
      if ((yt.tracks && yt.tracks.length) || yt.cues.length || tries++ > 20) {
        if (!yt.track && !yt.cues.length && yt.status === 'loading') setStatus('nosubs');
        return;
      }
      ask(); waitTimer = setTimeout(loop, 500);
    };
    loop();
  }

  function onTracks(d) {
    if (d.videoId !== yt.videoId) return; // response của video cũ → đợi lần sau
    if (yt.tracks && yt.tracks.length) return;
    if (!d.tracks.length) { if (!yt.cues.length) { clearTimeout(waitTimer); setStatus('nosubs'); } return; }
    yt.tracks = d.tracks;
    if (yt.cues.length) { // phụ đề đã về trước: chỉ cập nhật danh sách/track
      yt.track = d.tracks.find((t) => t.lang === yt.srcLang && (t.kind === 'asr') === yt.srcKey.endsWith('true')) || yt.track;
      return notify('status');
    }
    const A = ST.base(ST.s.langA);
    const T = d.tracks;
    const find = (c) => c && (T.find((t) => t.lang === c.lang && t.kind === c.kind) || T.find((t) => t.lang === c.lang));
    // ưu tiên: track người dùng chọn lần trước > track đang bật > track mặc định theo âm thanh gốc > asr (ngôn ngữ nói) > thủ công khác langA
    const pick = find(prefs.track) || find(d.current) || T[d.defaultIdx] || T.find((t) => t.kind === 'asr') ||
      T.find((t) => ST.base(t.lang) !== A) || T[0];
    yt.userPick = false;
    requestTrack(pick);
  }

  function requestTrack(t) {
    gen++;
    const g = gen;
    clearTimeout(waitTimer);
    yt.track = t; yt.cues = []; yt.srcKey = null; yt.active = -1; renderOverlay();
    setStatus('loading', 'Đang tải phụ đề ' + t.name + '…');
    cmd('enable', { lang: t.lang, kind: t.kind });
    // chưa nhận được (player dùng cache) → nạp lại module phụ đề, rồi báo lỗi nếu vẫn không có
    waitTimer = setTimeout(() => {
      if (g !== gen || yt.cues.length) return;
      cmd('enable', { lang: t.lang, kind: t.kind, reload: true });
      waitTimer = setTimeout(() => {
        if (g === gen && !yt.cues.length) setStatus('error', 'Chưa nhận được phụ đề. Thử bấm nút CC trên video hoặc ↻.');
      }, 8000);
    }, 3500);
  }

  // ---------- Parse ----------
  function parse(text, asr) {
    text = text.trim();
    let cues = [];
    if (text.startsWith('{')) {
      const j = JSON.parse(text);
      const evs = (j.events || []).filter((e) => e.segs);
      if (asr) {
        const words = [];
        for (const e of evs) for (const s of e.segs) {
          const w = s.utf8.replace(/\n/g, ' ');
          if (w.trim()) words.push({ t: (e.tStartMs + (s.tOffsetMs || 0)) / 1000, w });
        }
        let cur = null;
        words.forEach((x, i) => {
          if (cur && (x.t - cur.last > 1.2 || cur.n >= 14 || /[.?!。？！]$/.test(cur.text.trim()))) { cues.push(cur); cur = null; }
          if (!cur) cur = { start: x.t, text: '', n: 0 };
          cur.text += (cur.text && !/^\s/.test(x.w) ? ' ' : '') + x.w; cur.n++; cur.last = x.t;
          if (i === words.length - 1) cues.push(cur);
        });
        cues.forEach((c, i) => { c.end = cues[i + 1] ? Math.min(cues[i + 1].start, c.last + 2.5) : c.last + 2.5; c.text = c.text.replace(/\s+/g, ' ').trim(); delete c.n; delete c.last; });
      } else {
        cues = evs.map((e) => ({
          start: e.tStartMs / 1000, end: (e.tStartMs + (e.dDurationMs || 2000)) / 1000,
          text: e.segs.map((s) => s.utf8).join('').replace(/\s*\n\s*/g, ' ').trim()
        })).filter((c) => c.text);
      }
    } else if (text.startsWith('<')) {
      const doc = new DOMParser().parseFromString(text, 'text/xml');
      for (const p of doc.querySelectorAll('p')) {
        const t = +p.getAttribute('t') / 1000, d = +(p.getAttribute('d') || 2000) / 1000;
        const s = p.textContent.replace(/\s+/g, ' ').trim();
        if (s) cues.push({ start: t, end: t + d, text: s });
      }
      for (const p of doc.querySelectorAll('text')) {
        const t = +p.getAttribute('start'), d = +(p.getAttribute('dur') || 2);
        const s = p.textContent.replace(/\s+/g, ' ').trim();
        if (s) cues.push({ start: t, end: t + d, text: s });
      }
    }
    return cues.sort((a, b) => a.start - b.start);
  }

  function onCaptions(d) {
    let u;
    try { u = new URL(d.url, location.origin); } catch (e) { return; }
    const p = u.searchParams;
    if (p.get('tlang') || p.get('v') !== yt.videoId || !d.text) return; // bỏ track tự dịch của YouTube / video khác
    const lang = p.get('lang') || (yt.track && yt.track.lang) || 'auto';
    // URL thật dùng caps=asr / kind=asr không nhất quán → xác định asr theo danh sách track
    const kindParam = p.get('kind');
    const same = (yt.tracks || []).filter((t) => t.lang === lang);
    let tr = same.find((t) => kindParam != null ? t.kind === kindParam : yt.track && t.kind === yt.track.kind && t.lang === yt.track.lang) || same[0];
    const asr = kindParam === 'asr' || (tr ? tr.kind === 'asr' : false);
    if (yt.userPick && yt.track && yt.track.lang !== lang) return; // người dùng đã chọn track khác, bỏ response cũ
    if (yt.cues.length && yt.srcKey === lang + asr) return;
    if (tr) yt.track = tr; else yt.track = { lang, kind: asr ? 'asr' : '', name: ST.langName(lang) };
    let cues;
    try { cues = parse(d.text, asr); } catch (e) { return setStatus('error', 'Lỗi đọc phụ đề: ' + e.message); }
    if (!cues.length) return;
    clearTimeout(waitTimer);
    yt.cues = cues; yt.srcLang = lang; yt.srcKey = lang + asr; yt.active = -1;
    setStatus('ready', ST.langName(lang) + (asr ? ' (tự động)' : '') + ' · ' + cues.length + ' câu');
    applyNativeHide();
    translateAll();
  }

  async function translateAll(engine) {
    const g = gen;
    yt.engine = engine;
    const to = ST.base(yt.srcLang) === ST.base(ST.s.langA) ? ST.s.langB : ST.s.langA;
    // dịch theo câu (nhóm đoạn) cho bản dịch liền mạch; bản dịch gắn vào đoạn đầu câu, các đoạn sau để ''
    // bắt đầu từ câu đang xem để có bản dịch sớm
    const gs = groups();
    const v = document.querySelector('video');
    const now = v ? v.currentTime : 0;
    const startIdx = Math.max(0, gs.findIndex((x) => x.end >= now));
    const order = [...gs.keys()].slice(startIdx).concat([...gs.keys()].slice(0, startIdx));
    const size = engine === 'gemini' ? 40 : 25;
    for (let i = 0; i < order.length; i += size) {
      const idx = order.slice(i, i + size);
      try {
        const r = await ST.translate(idx.map((k) => gs[k].idx.map((j) => yt.cues[j].text).join(' ')), { to, engine });
        if (g !== gen) return;
        idx.forEach((k, n) => gs[k].idx.forEach((j, m) => (yt.cues[j].tr = m ? '' : r.translations[n])));
        notify('translations'); tick(true);
      } catch (e) {
        if (g !== gen) return;
        yt.message = 'Lỗi dịch: ' + e.message; notify('status');
        return;
      }
    }
  }

  // ---------- Overlay ----------
  const OCSS = `
    .wrap { position: absolute; left: 0; right: 0; bottom: 12%; display: flex; justify-content: center; pointer-events: none; }
    .box { max-width: 86%; text-align: center; pointer-events: auto; }
    .box { font-family: "ST Inter", "Inter", "Segoe UI", system-ui, sans-serif; font-weight: 500; }
    .line { display: inline; background: rgba(12,12,18,.78); color: #fff; padding: 3px 10px; border-radius: 6px;
      line-height: 1.55; box-decoration-break: clone; -webkit-box-decoration-break: clone; }
    .o { opacity: .85; }
    .tr { color: var(--yt-tr, #ffe08a); }
    .box { user-select: text; -webkit-user-select: text; } .line::selection, .w::selection { background: rgba(110,180,255,.5); }
    .w { cursor: pointer; border-radius: 3px; }
    .w:hover, .w.on { background: rgba(255,224,138,.35); }
    .pop { position: absolute; left: 50%; transform: translateX(-50%); width: min(420px, 80%); max-height: 45%; overflow: auto;
      pointer-events: auto; background: rgba(18,18,24,.96); color: #eee; border: 1px solid rgba(255,255,255,.15); border-radius: 10px;
      padding: 10px 14px; font: 14px/1.5 "ST Inter", "Inter", "Segoe UI", system-ui, sans-serif; box-shadow: 0 8px 24px rgba(0,0,0,.5); }
    .pop .hd { display: flex; align-items: baseline; gap: 8px; }
    .pop .hw { font-size: 18px; font-weight: 700; } .pop .ph { color: #aaa; }
    .pop .sp { cursor: pointer; color: #aaa; background: none; border: 0; padding: 2px; display: inline-flex; border-radius: 4px; }
    .pop .sp:first-of-type { margin-left: auto; }
    .pop .sp:hover { color: #fff; background: rgba(255,255,255,.1); } .pop .sp.on { color: #ffe08a; }
    .pop .sp.on svg { fill: currentColor; }
    .pop .tm { color: var(--yt-tr, #ffe08a); font-weight: 600; margin: 2px 0 4px; }
    .pop .pos { font-size: 11px; font-weight: 700; color: #7dd3a8; text-transform: uppercase; margin-right: 6px; }
    .pop .def { color: #ccc; }
    .menu { position: absolute; right: 12px; bottom: 60px; pointer-events: auto; background: rgba(18,18,24,.96); border-radius: 10px;
      padding: 6px 0; min-width: 240px; font: 14px "ST Inter", "Inter", "Segoe UI", system-ui, sans-serif; color: #eee; box-shadow: 0 8px 24px rgba(0,0,0,.5); }
    .menu div { padding: 8px 16px; cursor: pointer; display: flex; justify-content: space-between; gap: 16px; }
    .menu div:hover { background: rgba(255,255,255,.1); }
    .menu b { color: #7dd3a8; font-weight: 600; }
  `;
  function ensureOverlay() {
    const player = document.getElementById('movie_player');
    if (!player) return null;
    ST.loadFont();
    if (!overlayHost || !player.contains(overlayHost)) {
      overlayHost && overlayHost.remove();
      overlayHost = document.createElement('div');
      overlayHost.setAttribute(ST.HOST_ATTR, 'yt');
      overlayHost.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:60;';
      overlayRoot = overlayHost.attachShadow({ mode: 'open' });
      overlayRoot.append(ST.el('style', { text: OCSS }), ST.el('div', { class: 'wrap' }, ST.el('div', { class: 'box' })));
      player.append(overlayHost);
    }
    const box = overlayRoot.querySelector('.box'); hookBox(box);
    return box;
  }
  function renderOverlay() {
    const g = groups()[og];
    const c = g && { text: g.idx.map((k) => yt.cues[k].text).join(' '),
      tr: yt.cues[g.idx[0]].tr || '' };
    if (!popEl) closePop();
    if (!c || !yt.overlay) { if (overlayRoot) overlayRoot.querySelector('.box').replaceChildren(); return; }
    const box = ensureOverlay(); if (!box) return;
    const player = document.getElementById('movie_player');
    const fs = Math.round(ST.s.ytFontSize * (player && player.clientHeight > 700 ? 1.4 : 1));
    box.style.fontSize = fs + 'px';
    box.style.setProperty('--yt-tr', ST.s.ytTransColor || '#ffe08a');
    const kids = [];
    const line = (cls, text, to) => {
      const sp = ST.el('span', { class: 'line ' + cls }); sp._to = to;
      if (!prefs.hover) { sp.textContent = text; return ST.el('div', {}, sp); }
      for (const p of seg.segment(text)) {
        if (!p.isWordLike) { sp.append(p.segment); continue; }
        const w = ST.el('span', { class: 'w', text: p.segment });
        w.addEventListener('mouseenter', (e) => { if (e.buttons) return; clearTimeout(popT); popT = setTimeout(() => showPop(w, to), 250); });
        w.addEventListener('mouseleave', () => clearTimeout(popT));
        sp.append(w);
      }
      return ST.el('div', {}, sp);
    };
    const src = yt.track && yt.track.lang, other = ST.base(src) === ST.base(ST.s.langA) ? ST.s.langB : ST.s.langA;
    // song ngữ luôn có dòng gốc; chỉ bản dịch mà câu chưa dịch xong thì tạm hiện bản gốc
    const show = prefs.show || 'both';
    if (show !== 'tr' || !c.tr) kids.push(line('o', c.text, other));
    if (c.tr && show !== 'orig') kids.push(line('tr', c.tr, src || ST.s.langA));
    box.replaceChildren(...kids);
  }

  // ---------- Tra từ trên video: rê vào phụ đề thì dừng video, rê vào từ thì hiện nghĩa ----------
  const seg = new Intl.Segmenter(undefined, { granularity: 'word' });
  let popT = 0, popEl = null, pausedByUs = false, popSeq = 0;
  const video = () => document.querySelector('#movie_player video');
  function closePop() { popEl && popEl.remove(); popEl = null; overlayRoot && overlayRoot.querySelectorAll('.w.on').forEach((x) => x.classList.remove('on')); }
  function resume() { closePop(); if (pausedByUs) { pausedByUs = false; const v = video(); v && v.play(); } }
  async function showPop(w, to, text = w.textContent) {
    closePop(); w.classList.add('on');
    const wrap = overlayRoot.querySelector('.wrap');
    const pop = popEl = ST.el('div', { class: 'pop' }, ST.el('div', { class: 'def', text: (/\s/.test(text) ? 'Đang dịch “' : 'Đang tra “') + text + '”…' }));
    pop.style.bottom = (overlayHost.clientHeight - wrap.getBoundingClientRect().top + overlayHost.getBoundingClientRect().top + 8) + 'px';
    overlayRoot.append(pop);
    const my = ++popSeq;
    // bôi đen nhiều từ: dịch cả cụm
    const d = /\s/.test(text)
      ? await ST.translate(text, { to }).then((r) => ({ word: text, trans: r.text, from: r.detected, to: r.to, dict: [], defs: [] })).catch((e) => ({ error: e.message }))
      : await ST.bg({ type: 'dict', word: text, to }).catch((e) => ({ error: e.message }));
    if (my !== popSeq || popEl !== pop) return;
    if (d.error) { pop.replaceChildren(ST.el('div', { class: 'def', text: d.error })); return; }
    const say = ST.el('button', { class: 'sp', title: 'Phát âm', onclick: () => ST.speak(d.word, d.from) }, ST.icon('volume-2', 16));
    const save = ST.el('button', { class: 'sp', title: 'Lưu vào từ vựng', onclick: async () => {
      await ST.saveVocab({ text: d.word, translation: d.trans, from: d.from, to: d.to }); save.classList.add('on');
    } }, ST.icon('star', 16));
    const kids = [ST.el('div', { class: 'hd' }, ST.el('span', { class: 'hw', text: d.word }),
      d.phonetic ? ST.el('span', { class: 'ph', text: '/' + d.phonetic.replace(/^\/|\/$/g, '') + '/' }) : '', say, save),
      ST.el('div', { class: 'tm', text: d.trans || '' })];
    for (const g of (d.dict || []).slice(0, 3)) kids.push(ST.el('div', {}, ST.el('span', { class: 'pos', text: g.pos }), g.terms.slice(0, 6).map((t) => t.w).join(', ')));
    for (const g of (d.defs || []).slice(0, 2)) kids.push(ST.el('div', { class: 'def' }, ST.el('span', { class: 'pos', text: g.pos }), (g.list[0] && g.list[0].g) || ''));
    pop.replaceChildren(...kids);
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && popEl) { e.stopPropagation(); resume(); } }, true);
  function hookBox(box) {
    if (box._hooked) return; box._hooked = true;
    box.addEventListener('mouseenter', () => {
      if (!prefs.hover) return;
      const v = video(); if (v && !v.paused) { v.pause(); pausedByUs = true; }
    });
    // rời phụ đề mà không sang popup thì đóng popup và chạy tiếp
    const leave = (e) => { const to = e.relatedTarget; if (to && (box.contains(to) || (popEl && popEl.contains(to)))) return; clearTimeout(popT); resume(); };
    box.addEventListener('mouseleave', leave);
    // bôi đen nhiều từ trên phụ đề → dịch cụm; không cho click lọt xuống player (play/pause)
    ['click', 'mousedown', 'dblclick'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation()));
    box.addEventListener('mouseup', (e) => {
      e.stopPropagation();
      setTimeout(() => {
        const sel = (overlayRoot.getSelection && overlayRoot.getSelection()) || getSelection();
        const text = sel ? sel.toString().replace(/\s+/g, ' ').trim() : '';
        if (!text) return;
        // anchorNode có thể bị đổi thành host của shadow DOM → khi đó lấy dòng phụ đề đầu tiên
        let el = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
        if (!el || !box.contains(el)) {
          if (sel.anchorNode !== overlayHost && !(el && el.contains(overlayHost))) return; // vùng chọn ở chỗ khác
          el = box.querySelector('.line') || box;
        }
        const line = el.closest('.line');
        clearTimeout(popT); showPop(el.closest('.w') || el, line ? line._to : ST.s.langB, text);
      }, 0);
    });
    overlayRoot.addEventListener('mouseout', (e) => { if (popEl && popEl.contains(e.target)) leave(e); });
  }

  // ---------- Nút SideTranslate trên thanh điều khiển player ----------
  // nút CC của YouTube: khi đã có phụ đề của extension thì bấm CC để xoay vòng Song ngữ → Chỉ bản dịch → Tắt
  function hookCC() {
    const cc = document.querySelector('#movie_player .ytp-subtitles-button');
    if (!cc || cc._stHooked) return; cc._stHooked = true;
    cc.addEventListener('click', (e) => {
      if (!yt.cues.length) return;
      e.preventDefault(); e.stopImmediatePropagation();
      yt.cycleMode(); notify('status');
      const label = modeName();
      flash('SideTranslate: ' + label);
    }, true);
  }
  function flash(text) {
    if (!ensureOverlay()) return;
    const t = ST.el('div', { style: 'position:absolute;top:12%;left:50%;transform:translateX(-50%);background:rgba(18,18,24,.9);color:#fff;padding:8px 16px;border-radius:8px;font:15px system-ui,sans-serif;pointer-events:none' , text });
    overlayRoot.append(t); setTimeout(() => t.remove(), 1200);
  }
  function ensureButton() {
    hookCC();
    const bar = document.querySelector('#movie_player .ytp-right-controls');
    if (!bar || bar.querySelector('.st-yt-btn')) return;
    const b = document.createElement('button');
    b.className = 'ytp-button st-yt-btn'; b.title = 'SideTranslate';
    b.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;vertical-align:top;';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>';
    b.addEventListener('click', (e) => { e.stopPropagation(); toggleMenu(); });
    bar.prepend(b);
  }
  let menuEl = null;
  function toggleMenu() {
    if (menuEl) { menuEl.remove(); menuEl = null; return; }
    if (!ensureOverlay()) return;
    const item = (label, val, fn) => ST.el('div', { onclick: (e) => { e.stopPropagation(); fn(); menuEl && menuEl.remove(); menuEl = null; } },
      ST.el('span', { text: label }), val === undefined ? '' : ST.el('b', { text: typeof val === 'string' ? val : val ? 'Bật' : 'Tắt' }));
    menuEl = ST.el('div', { class: 'menu' },
      // bấm để xoay vòng: Song ngữ → Chỉ bản dịch → Tắt
      item('Phụ đề', modeName(), () => { yt.cycleMode(); notify('status'); }),
      item('Tra từ khi rê chuột', prefs.hover, () => { prefs.hover = !prefs.hover; savePrefs(); renderOverlay(); }),
      item('Dịch lại bằng Gemini', undefined, () => yt.retranslate('gemini')),
      item('Tự mở sidebar khi xem video', !!ST.s.ytOpenSidebar, () => {
        const v = !ST.s.ytOpenSidebar; ST.s.ytOpenSidebar = v; ST.set({ ytOpenSidebar: v });
        if (v && ST.sidebarOpen) ST.sidebarOpen();
      }),
      item('Mở SideTranslate', undefined, () => ST.sidebarOpen && ST.sidebarOpen()));
    overlayRoot.append(menuEl);
    setTimeout(() => document.addEventListener('click', () => { menuEl && menuEl.remove(); menuEl = null; }, { once: true }), 0);
  }
  function applyNativeHide() {
    if (!hideNative) { hideNative = ST.el('style', { [ST.HOST_ATTR]: 'yt-hide', text: '.ytp-caption-window-container{display:none!important}' }); }
    if (yt.cues.length) document.documentElement.append(hideNative); else hideNative.remove();
  }

  function tick(force) {
    if (!yt.cues.length) return;
    const v = document.querySelector('#movie_player video') || document.querySelector('video');
    if (!v) return;
    const t = v.currentTime;
    let i = yt.active;
    const cur = yt.cues[i];
    if (!cur || t < cur.start || t >= cur.end) {
      i = -1;
      for (let k = 0; k < yt.cues.length; k++) {
        if (yt.cues[k].start > t) break;
        if (t < yt.cues[k].end) i = k;
      }
    }
    if (i !== yt.active) { yt.active = i; if (i >= 0) notify('active'); }
    // phụ đề trên video: hiện theo câu, giữ câu cũ tới khi câu sau bắt đầu (tối đa 3s sau khi hết)
    if (gFor !== yt.cues) force = true; // phụ đề mới tải: vẽ lại
    const gs = groups();
    let gi = -1;
    for (let k = 0; k < gs.length; k++) { if (gs[k].start > t) break; gi = k; }
    if (gi >= 0 && t > gs[gi].end + 3) gi = -1;
    if (gi !== og || force) { og = gi; renderOverlay(); }
  }
  // gộp các đoạn phụ đề ngắn thành câu: tới dấu kết câu, quá ~110 ký tự, hoặc ngắt > 1.5s
  let og = -1, gCache = null, gFor = null;
  function groups() {
    if (gFor === yt.cues) return gCache;
    gFor = yt.cues; gCache = [];
    let cur = null;
    yt.cues.forEach((c, k) => {
      if (cur && (c.start - cur.end > 1.5 || cur.len + c.text.length > 110)) cur = null;
      if (!cur) { cur = { idx: [], start: c.start, end: c.end, len: 0 }; gCache.push(cur); }
      cur.idx.push(k); cur.end = Math.max(cur.end, c.end); cur.len += c.text.length + 1;
      if (/[.?!。？！…]["')\]]?$/.test(c.text.trim())) cur = null;
    });
    return gCache;
  }
  setInterval(tick, 150);

  // ---------- API cho sidebar ----------
  yt.seek = (t) => cmd('seek', { t });
  yt.toggleOverlay = () => { yt.overlay = !yt.overlay; prefs.overlay = yt.overlay; prefs.chosen = true; savePrefs(); applyNativeHide(); renderOverlay(); };
  const modeName = () => !yt.overlay ? 'Tắt phụ đề' : ({ both: 'Song ngữ', orig: 'Chỉ bản gốc', tr: 'Chỉ bản dịch' })[prefs.show || 'both'];
  yt.cycleMode = () => {
    // Song ngữ → Bản gốc → Bản dịch → Tắt
    const order = ['both', 'orig', 'tr'], i = order.indexOf(prefs.show || 'both');
    if (!yt.overlay) { yt.overlay = true; prefs.show = 'both'; }
    else if (i < order.length - 1) prefs.show = order[i + 1];
    else yt.overlay = false;
    prefs.overlay = yt.overlay; prefs.chosen = true;
    savePrefs(); applyNativeHide(); renderOverlay();
  };
  yt.retranslate = (engine) => { if (yt.cues.length) { gen++; translateAll(engine); } };
  yt.reload = () => start(true);
  // đổi track gốc (vd. English tự động → English thủ công)
  yt.selectTrack = (t) => { yt.userPick = true; prefs.track = { lang: t.lang, kind: t.kind }; savePrefs(); requestTrack(t); };

  window.addEventListener('message', (e) => {
    const d = e.data;
    if (e.source !== window || !d || d.source !== 'st-yt') return;
    if (d.type === 'tracks') onTracks(d);
    if (d.type === 'captions') onCaptions(d);
  });

  let lastId = undefined;
  const check = () => { ensureButton(); const id = currentId(); if (id !== lastId) { lastId = id; start(); } };
  document.addEventListener('yt-navigate-finish', () => setTimeout(check, 300));
  setInterval(check, 1500);
  Promise.all([ST.ready, prefsReady]).then(check);
  ST.onSettings((ch) => {
    if (ch.ytShowOriginal || ch.ytFontSize || ch.ytTransColor) renderOverlay();
    if (ch.ytEnabled) { prefs.chosen = false; savePrefs(); yt.overlay = !!ST.s.ytEnabled; applyNativeHide(); renderOverlay(); notify('status'); }
    if (ch.langA || ch.langB) yt.retranslate(yt.engine);
  });
})();
