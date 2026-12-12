// Phụ đề YouTube song ngữ: lấy phụ đề player tải, dịch, vẽ 2 dòng trên video, đồng bộ với sidebar.
(() => {
  const yt = ST.yt = {
    status: 'idle', message: '', cues: [], active: -1, overlay: true,
    videoId: null, track: null, engine: undefined
  };
  let waitTimer = null, overlayHost = null, overlayRoot = null, hideNative = null, gen = 0;

  // ghi nhớ lựa chọn của người dùng cho lần sau: bật/tắt phụ đề trên video, track gốc
  const prefs = { overlay: true, track: null };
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
    if (!ST.s.ytEnabled && !force) return setStatus('idle', 'Phụ đề song ngữ đang tắt trong Settings. Bấm ↻ để tải.');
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
    // Bắt đầu từ đoạn đang xem để có bản dịch sớm
    const v = document.querySelector('video');
    const now = v ? v.currentTime : 0;
    const startIdx = Math.max(0, yt.cues.findIndex((c) => c.end >= now));
    const order = [...yt.cues.keys()].slice(startIdx).concat([...yt.cues.keys()].slice(0, startIdx));
    const size = engine === 'gemini' ? 80 : 50;
    for (let i = 0; i < order.length; i += size) {
      const idx = order.slice(i, i + size);
      try {
        const r = await ST.translate(idx.map((k) => yt.cues[k].text), { to, engine });
        if (g !== gen) return;
        idx.forEach((k, n) => (yt.cues[k].tr = r.translations[n]));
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
    return overlayRoot.querySelector('.box');
  }
  function renderOverlay() {
    const c = yt.cues[yt.active];
    if (!c || !yt.overlay) { if (overlayRoot) overlayRoot.querySelector('.box').replaceChildren(); return; }
    const box = ensureOverlay(); if (!box) return;
    const player = document.getElementById('movie_player');
    const fs = Math.round(ST.s.ytFontSize * (player && player.clientHeight > 700 ? 1.4 : 1));
    box.style.fontSize = fs + 'px';
    box.style.setProperty('--yt-tr', ST.s.ytTransColor || '#ffe08a');
    const kids = [];
    if (ST.s.ytShowOriginal) kids.push(ST.el('div', {}, ST.el('span', { class: 'line o', text: c.text })));
    if (c.tr) kids.push(ST.el('div', {}, ST.el('span', { class: 'line tr', text: c.tr })));
    box.replaceChildren(...kids);
  }
  function applyNativeHide() {
    if (!hideNative) { hideNative = ST.el('style', { [ST.HOST_ATTR]: 'yt-hide', text: '.ytp-caption-window-container{display:none!important}' }); }
    if (yt.overlay && yt.cues.length) document.documentElement.append(hideNative); else hideNative.remove();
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
    if (i !== yt.active || force) {
      const changed = i !== yt.active;
      yt.active = i; renderOverlay();
      if (changed && i >= 0) notify('active');
    }
  }
  setInterval(tick, 150);

  // ---------- API cho sidebar ----------
  yt.seek = (t) => cmd('seek', { t });
  yt.toggleOverlay = () => { yt.overlay = !yt.overlay; prefs.overlay = yt.overlay; savePrefs(); applyNativeHide(); renderOverlay(); };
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
  const check = () => { const id = currentId(); if (id !== lastId) { lastId = id; start(); } };
  document.addEventListener('yt-navigate-finish', () => setTimeout(check, 300));
  setInterval(check, 1500);
  Promise.all([ST.ready, prefsReady]).then(check);
  ST.onSettings((ch) => {
    if (ch.ytShowOriginal || ch.ytFontSize || ch.ytTransColor) renderOverlay();
    if (ch.langA || ch.langB) yt.retranslate(yt.engine);
  });
})();
