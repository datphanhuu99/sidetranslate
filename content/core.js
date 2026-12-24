// Lõi chung cho các content script (cùng isolated world nên dùng chung biến ST).
// Extension vừa reload: script cũ trên trang đã mất kết nối nhưng UI vẫn còn → dọn trước khi dựng lại
if (!window.ST) {
  document.querySelectorAll('[data-sidetranslate]').forEach((e) => e.remove());
  document.querySelectorAll('.st-trans').forEach((e) => e.remove());
}
var ST = window.ST || {};
window.ST = ST;

ST.s = Object.assign({}, ST_DEFAULTS);
ST.ready = chrome.storage.sync.get(null).then((v) => Object.assign(ST.s, v));
ST.listeners = [];
chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'sync') return;
  for (const k in ch) ST.s[k] = ch[k].newValue === undefined ? ST_DEFAULTS[k] : ch[k].newValue;
  ST.listeners.forEach((f) => f(ch));
});
ST.onSettings = (f) => ST.listeners.push(f);
ST.set = (obj) => chrome.storage.sync.set(obj);

ST.base = (l) => (l || '').toLowerCase().split('-')[0];
ST.langName = stLangName;

// ---- Dịch ----
// Extension vừa reload/cập nhật → script cũ trên tab mất kết nối, phải tải lại trang
const ST_STALE = 'SideTranslate vừa được cập nhật. Tải lại trang (F5) để dùng tiếp.';
const stErr = (m) => new Error(/context invalidated|Receiving end does not exist/i.test(m) || !chrome.runtime?.id ? ST_STALE : m);
ST.bg = (msg) => new Promise((res, rej) => {
  try {
    chrome.runtime.sendMessage(msg, (r) => {
      if (chrome.runtime.lastError) return rej(stErr(chrome.runtime.lastError.message));
      if (!r || r.error) return rej(new Error(r ? r.error : 'Không có phản hồi'));
      res(r);
    });
  } catch (e) { rej(stErr(e.message)); }
});

ST._builtin = {};
const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);
async function builtinTranslate(texts, to) {
  if (!('Translator' in self)) throw new Error('no builtin');
  let src = 'en';
  if ('LanguageDetector' in self) {
    if (!ST._det) {
      // model chưa tải xong thì tải ngầm, lần này dùng Google (create có thể treo khi đang tải)
      if (await LanguageDetector.availability() !== 'available') { LanguageDetector.create().catch(() => {}); throw new Error('detector not ready'); }
      ST._det = await LanguageDetector.create();
    }
    const r = await ST._det.detect(texts.join(' ').slice(0, 1000));
    if (r[0] && r[0].detectedLanguage !== 'und') src = r[0].detectedLanguage;
  } else throw new Error('no detector');
  let tgt = to;
  if (to === 'auto') tgt = ST.base(src) === ST.base(ST.s.langA) ? ST.s.langB : ST.s.langA;
  if (ST.base(src) === ST.base(tgt)) return { translations: texts.slice(), detected: texts.map(() => src), to: tgt };
  const key = src + '>' + tgt;
  if (!ST._builtin[key]) {
    const avail = await Translator.availability({ sourceLanguage: src, targetLanguage: tgt });
    if (avail === 'unavailable') throw new Error('builtin unavailable');
    if (avail !== 'available') { Translator.create({ sourceLanguage: src, targetLanguage: tgt }).catch(() => {}); throw new Error('builtin downloading'); }
    ST._builtin[key] = await Translator.create({ sourceLanguage: src, targetLanguage: tgt });
  }
  const tr = ST._builtin[key];
  const out = [];
  for (const t of texts) out.push(await tr.translate(t));
  return { translations: out, detected: texts.map(() => src), to: tgt };
}

// texts: string | string[]; opts.to: 'auto' | mã ngôn ngữ; opts.engine: 'gemini' để ép dùng Gemini
ST.translate = async (texts, opts = {}) => {
  await ST.ready;
  const arr = Array.isArray(texts) ? texts : [texts];
  const to = opts.to || 'auto';
  let r;
  // Settings "Chỉ AI": mọi lần dịch đều dùng Gemini
  opts = Object.assign({}, opts, { engine: opts.engine || (ST.s.engine === 'gemini' ? 'gemini' : undefined) });
  if (opts.engine !== 'gemini' && ST.s.engine === 'builtin') {
    try { r = await withTimeout(builtinTranslate(arr, to), 8000, 'builtin timeout'); } catch (e) { r = null; }
  }
  if (!r) r = await ST.bg({ type: 'translate', texts: arr, to, engine: opts.engine });
  return Array.isArray(texts) ? r : { text: r.translations[0], detected: r.detected[0], to: r.to };
};

// ---- Tiện ích ----
ST.speak = (text, lang) => {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (lang && lang !== 'auto') u.lang = lang;
  speechSynthesis.speak(u);
};
ST.copy = (t) => navigator.clipboard.writeText(t).catch(() => {});

ST.saveVocab = async (entry) => {
  const { vocab = [] } = await chrome.storage.local.get('vocab');
  if (vocab.some((v) => v.text === entry.text && v.to === entry.to)) return false;
  vocab.unshift(Object.assign({ ts: Date.now(), url: location.href }, entry));
  await chrome.storage.local.set({ vocab });
  return true;
};

ST.el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in attrs) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'text') e.textContent = attrs[k];
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  kids.flat().forEach((c) => c != null && e.append(c));
  return e;
};

ST.HOST_ATTR = 'data-sidetranslate';
ST.isOurs = (node) => {
  const e = node && (node.nodeType === 1 ? node : node.parentElement);
  return !!(e && e.closest && e.closest('[' + ST.HOST_ATTR + ']'));
};

// Tạo host Shadow DOM để UI không bị CSS của trang ảnh hưởng
ST.makeHost = (name, css) => {
  ST.loadFont();
  const host = document.createElement('div');
  host.setAttribute(ST.HOST_ATTR, name);
  host.style.cssText = 'position: fixed; z-index: 2147483646;';
  const root = host.attachShadow({ mode: 'open' });
  root.append(ST.el('style', { text: ':host { all: initial; }\n' + ST.BASE_CSS + (css || '') }));
  const ov = ST.el('style', { text: stThemeOverride(ST.s) });
  root.append(ov); ST._themeStyles.push(ov);
  document.documentElement.append(host);
  return { host, root };
};

ST.BASE_CSS = ST_THEME_CSS;

// Thông báo ngắn (snackbar) ở cuối màn hình: phản hồi cho thao tác không có UI riêng (Alt+T, dịch trang, lỗi)
let toastUi = null, toastT = 0;
ST.toast = (text, { error = false, ms = 3000 } = {}) => {
  if (window.top !== window && !ST.isPdf) return;
  if (!toastUi) {
    toastUi = ST.makeHost('toast', `.t { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); max-width: min(520px, calc(100vw - 32px));
      padding: 10px 16px; border-radius: 10px; background: var(--text); color: var(--bg); font: 500 13.5px/1.45 var(--font);
      box-shadow: var(--shadow-l); animation: tin .16s ease-out; }
      .t.err { background: var(--danger); color: #fff; }
      @keyframes tin { from { opacity: 0; transform: translate(-50%, 6px); } }`);
    toastUi.el = ST.el('div', { class: 't', role: 'status', 'aria-live': 'polite' });
  }
  clearTimeout(toastT);
  toastUi.el.className = 't' + (error ? ' err' : ''); toastUi.el.textContent = text;
  toastUi.root.append(toastUi.el);
  toastT = setTimeout(() => toastUi.el.remove(), ms);
};
ST._themeStyles = [];
ST.ready.then(() => ST._themeStyles.forEach((e) => (e.textContent = stThemeOverride(ST.s))));
ST.onSettings((ch) => {
  if (ch.themeMode || ch.themePreset || ch.accentColor || ch.liveColor) ST._themeStyles.forEach((e) => (e.textContent = stThemeOverride(ST.s)));
});
ST.loadFont = () => {
  if (ST._font) return; ST._font = true;
  const st = document.createElement('style');
  st.setAttribute(ST.HOST_ATTR, 'font');
  st.textContent = stFontCSS(chrome.runtime.getURL(''));
  document.documentElement.append(st);
};
ST.icon = stIcon;
// Nút chuẩn: ST.btn('copy', 'Copy', { onclick, title, cls: 'outline sm' }); label rỗng → nút chỉ có icon
ST.btn = (icon, label, o = {}) => {
  const b = ST.el('button', { class: 'btn ' + (label ? '' : 'icon ') + (o.cls || ''), title: o.title || label || '', type: 'button' },
    icon ? ST.icon(icon) : null, label ? ST.el('span', { text: label }) : null);
  if (o.onclick) b.addEventListener('click', o.onclick);
  b.setLabel = (ic, lb) => { b.replaceChildren(ic ? ST.icon(ic) : '', lb ? ST.el('span', { text: lb }) : ''); };
  return b;
};
ST.logo = () => ST.el('span', { class: 'logo' }, ST.icon('languages'));

// ---- Điều phối message từ background ----
ST.handlers = {};
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (window.top !== window) return; // chỉ frame chính xử lý
  if (msg._tab != null && msg._tab !== ST.tabId) return; // tin gửi qua runtime cho trang xem PDF của tab khác
  const h = ST.handlers[msg.type];
  if (h) { const r = h(msg); reply(r === undefined ? { ok: true } : r); }
});
ST.handlers.getState = () => ({ sidebar: !!(ST.sidebarIsOpen && ST.sidebarIsOpen()), page: !!ST.pageOn, host: location.hostname });
