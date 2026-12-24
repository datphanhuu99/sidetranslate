importScripts('langs.js');

const cache = new Map(); // key: engine|to|text → {t, d}
const CACHE_MAX = 3000;

// Cache lưu vào storage.session để không mất khi service worker bị tắt.
const cacheLoaded = chrome.storage.session.get('stCache').then((o) => {
  for (const [k, v] of (o.stCache || [])) cache.set(k, v);
}).catch(() => {});
let cacheSaveT = null;
function cacheSave() {
  if (cacheSaveT) return;
  cacheSaveT = setTimeout(() => {
    cacheSaveT = null;
    chrome.storage.session.set({ stCache: [...cache].slice(-1500) }).catch(() => {});
  }, 2000);
}

async function getSettings() {
  return Object.assign({}, ST_DEFAULTS, await chrome.storage.sync.get(null));
}

function cacheGet(k) { return cache.get(k); }
function cacheSet(k, v) {
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(k, v);
  cacheSave();
}

// ---- Hàng đợi chung cho request Google: giới hạn đồng thời, giãn cách, backoff khi 429 ----
const GQ = { max: 2, gap: 150, active: 0, last: 0, pauseUntil: 0, waiting: [] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function gSlot() {
  while (GQ.active >= GQ.max) await new Promise((r) => GQ.waiting.push(r));
  GQ.active++;
  const wait = Math.max(GQ.pauseUntil, GQ.last + GQ.gap) - Date.now();
  if (wait > 0) await sleep(wait);
  GQ.last = Date.now();
}
function gRelease() { GQ.active--; const n = GQ.waiting.shift(); if (n) n(); }

async function gFetch(url, opts) {
  for (let attempt = 0; ; attempt++) {
    await gSlot();
    let r;
    try { r = await fetch(url, Object.assign({ signal: AbortSignal.timeout(20000) }, opts)); }
    catch (e) { throw new Error(e.name === 'TimeoutError' ? 'Google không phản hồi (quá 20s)' : 'Lỗi mạng: ' + e.message); }
    finally { gRelease(); }
    if ((r.status !== 429 && r.status !== 503) || attempt >= 3) {
      if (!r.ok) throw new Error('Google HTTP ' + r.status + (r.status === 429 ? ' (Google đang giới hạn, thử lại sau ít phút)' : ''));
      return r;
    }
    const ra = parseInt(r.headers.get('Retry-After'), 10);
    const delay = ra > 0 ? ra * 1000 : 1000 * 2 ** attempt;
    GQ.pauseUntil = Math.max(GQ.pauseUntil, Date.now() + delay); // tạm dừng mọi request khác
  }
}

const base = (l) => (l || '').toLowerCase().split('-')[0];

// ---- Google Translate (free endpoint) ----
async function googleOne(text, to, from = 'auto') {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' +
    encodeURIComponent(from) + '&tl=' + encodeURIComponent(to);
  const r = await gFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'q=' + encodeURIComponent(text)
  });
  const j = await r.json();
  return { t: (j[0] || []).map((x) => x[0] || '').join(''), d: j[2] || from };
}

// Nhiều đoạn một lần: endpoint translate_a/t nhận nhiều q.
async function googleMany(texts, to, from = 'auto') {
  const out = new Array(texts.length);
  let i = 0;
  while (i < texts.length) {
    let size = 0; const idx = [];
    while (i < texts.length && (idx.length === 0 || (size + texts[i].length < 4500 && idx.length < 100))) {
      size += texts[i].length; idx.push(i); i++;
    }
    const body = idx.map((k) => 'q=' + encodeURIComponent(texts[k])).join('&');
    const url = 'https://translate.googleapis.com/translate_a/t?client=gtx&sl=' +
      encodeURIComponent(from) + '&tl=' + encodeURIComponent(to);
    const r = await gFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    let j = await r.json();
    if (!Array.isArray(j)) j = [j];
    if (idx.length === 1 && typeof j[0] === 'string' && j.length === 2 && from === 'auto') j = [j];
    idx.forEach((k, n) => {
      const v = j[n];
      if (Array.isArray(v)) out[k] = { t: v[0], d: v[1] };
      else out[k] = { t: v, d: from };
    });
  }
  return out;
}

// ---- Gemini ----
const geminiVariant = new Map(); // model → chỉ số cấu hình chạy được
async function gemini(texts, to, s) {
  if (!s.geminiKey) throw new Error('Chưa nhập Gemini API key trong Settings');
  const lang = ST_LANGS[to] || to;
  const prompt = 'Translate each string in the JSON array below into ' + lang +
    '. Keep meaning and tone natural, keep the array length and order. ' +
    'Return ONLY a JSON array of translated strings.\n\n' + JSON.stringify(texts);
  // chuẩn hoá tên model người dùng nhập: bỏ "models/", khoảng trắng; trống thì dùng mặc định
  const model = String(s.geminiModel || '').trim().replace(/^models\//, '').replace(/\s+/g, '-').toLowerCase() || ST_DEFAULTS.geminiModel;
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model) + ':generateContent';
  // Dịch không cần "suy nghĩ": tắt/giảm thinking cho nhanh. Mỗi model nhận cấu hình khác nhau (có model báo
  // "invalid argument" chung chung) → gặp 400 thì thử cấu hình tiếp theo, nhớ cấu hình chạy được cho từng model.
  const variants = [
    { mime: true, think: { thinkingBudget: 0 } },
    { mime: true, think: { thinkingLevel: 'low' } },
    { mime: true, think: { thinkingBudget: 128 } },
    { mime: true, think: null },
    { mime: false, think: null } // vd. Gemma không nhận responseMimeType
  ];
  const known = geminiVariant.get(model);
  const order = known !== undefined ? [known, ...variants.keys()].filter((v, i, a) => a.indexOf(v) === i) : [...variants.keys()];
  let r, j;
  for (const vi of order) {
    const v = variants[vi];
    const generationConfig = { temperature: 0.2 };
    if (v.mime) generationConfig.responseMimeType = 'application/json';
    if (v.think) generationConfig.thinkingConfig = v.think;
    r = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(90000),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': s.geminiKey },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig })
    });
    j = await r.json().catch(() => ({}));
    if (r.ok) { geminiVariant.set(model, vi); break; }
    if (r.status !== 400) break;
  }
  if (!r.ok) throw new Error('Gemini: ' + (j.error && j.error.message || r.status));
  const txt = j.candidates[0].content.parts.filter((p) => !p.thought).map((p) => p.text).join('');
  const m = txt.match(/\[[\s\S]*\]/);
  const arr = JSON.parse(m ? m[0] : txt);
  if (!Array.isArray(arr) || arr.length !== texts.length) throw new Error('Gemini trả kết quả sai định dạng');
  return arr.map((t) => ({ t: String(t), d: 'auto' }));
}

// to: mã ngôn ngữ, hoặc 'auto' = tự đảo giữa langA và langB
async function translate({ texts, to = 'auto', from = 'auto', engine }) {
  const s = await getSettings();
  await cacheLoaded;
  engine = (engine || s.engine) === 'gemini' ? 'gemini' : 'google';
  const single = texts.length === 1;
  let target = to === 'auto' ? s.langA : to;

  const run = async (tgt) => {
    const res = new Array(texts.length); const miss = []; let fellBack = false;
    texts.forEach((t, i) => {
      const c = cacheGet(engine + '|' + tgt + '|' + t);
      if (c) res[i] = c; else miss.push(i);
    });
    if (miss.length) {
      const src = miss.map((i) => texts[i]);
      let got;
      if (engine === 'gemini') {
        // Gemini lỗi (mạng/quota/key) → tạm dùng Google để không mất bản dịch
        try { got = await gemini(src, tgt, s); }
        catch (e) { if (!s.geminiKey) throw e; got = single ? [await googleOne(src[0], tgt, from)] : await googleMany(src, tgt, from); fellBack = true; }
      } else got = single ? [await googleOne(src[0], tgt, from)] : await googleMany(src, tgt, from);
      miss.forEach((i, n) => { res[i] = got[n]; if (!fellBack) cacheSet(engine + '|' + tgt + '|' + texts[i], got[n]); });
    }
    return res;
  };

  let res;
  if (engine === 'gemini' && to === 'auto') {
    // Gemini không trả ngôn ngữ nguồn → hỏi Google để biết chiều dịch
    const d = (await googleOne(texts.join('\n').slice(0, 500), s.langA)).d;
    if (base(d) === base(s.langA)) target = s.langB;
    res = await run(target);
    res.forEach((r) => (r.d = d));
  } else {
    res = await run(target);
    if (to === 'auto' && single && base(res[0].d) === base(s.langA)) {
      target = s.langB;
      res = await run(target);
    }
  }
  return { translations: res.map((r) => r.t), detected: res.map((r) => r.d), to: target };
}

// ---- Từ điển: Google (nghĩa theo loại từ, định nghĩa, câu mẫu) + dictionaryapi.dev (IPA, audio cho tiếng Anh) ----
const dictCache = new Map();
async function dictLookup(word, to) {
  const s = await getSettings();
  const key = word.toLowerCase() + '|' + (to || 'auto');
  if (dictCache.has(key)) return dictCache.get(key);
  const g = async (tl) => {
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dj=1&sl=auto&hl=' + encodeURIComponent(tl) +
      '&tl=' + encodeURIComponent(tl) + '&dt=t&dt=bd&dt=md&dt=ex&dt=rm&q=' + encodeURIComponent(word);
    const r = await gFetch(url);
    return r.json();
  };
  let tl = to && to !== 'auto' ? to : s.langA;
  let j = await g(tl);
  if ((!to || to === 'auto') && base(j.src) === base(s.langA)) { tl = s.langB; j = await g(tl); }
  const sent = j.sentences || [];
  const out = {
    word, from: j.src, to: tl,
    trans: sent.map((x) => x.trans || '').join(''),
    phonetic: (sent.find((x) => x.src_translit) || {}).src_translit || '',
    dict: (j.dict || []).map((d) => ({ pos: d.pos, terms: (d.entry || []).slice(0, 8).map((e) => ({ w: e.word, back: (e.reverse_translation || []).slice(0, 4) })) })),
    defs: (j.definitions || []).map((d) => ({ pos: d.pos, list: (d.entry || []).slice(0, 4).map((e) => ({ g: e.gloss, ex: e.example || '' })) })),
    examples: ((j.examples || {}).example || []).slice(0, 6).map((e) => (e.text || '').replace(/<[^>]+>/g, '')),
    audio: ''
  };
  if (base(j.src) === 'en' && /^[a-z][a-z' -]*$/i.test(word)) {
    try {
      const r = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word.toLowerCase()));
      if (r.ok) {
        const d = (await r.json())[0] || {};
        const ph = (d.phonetics || []);
        out.phonetic = d.phonetic || (ph.find((p) => p.text) || {}).text || out.phonetic;
        out.audio = (ph.find((p) => /-us\.mp3$/.test(p.audio || '')) || ph.find((p) => p.audio) || {}).audio || '';
        if (!out.defs.length) out.defs = (d.meanings || []).map((m) => ({ pos: m.partOfSpeech, list: m.definitions.slice(0, 4).map((x) => ({ g: x.definition, ex: x.example || '' })) }));
        if (!out.examples.length) out.examples = (d.meanings || []).flatMap((m) => m.definitions.map((x) => x.example).filter(Boolean)).slice(0, 6);
      }
    } catch {}
  }
  if (dictCache.size > 500) dictCache.delete(dictCache.keys().next().value);
  dictCache.set(key, out);
  return out;
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === 'dict') {
    dictLookup(msg.word, msg.to).then(reply, (e) => reply({ error: String(e.message || e) }));
    return true;
  }
  if (msg.type === 'translate') {
    translate(msg).then(reply, (e) => reply({ error: String(e.message || e) }));
    return true;
  }
  if (msg.type === 'openOptions') chrome.runtime.openOptionsPage();
  if (msg.type === 'frameSel') { // bôi đen trong iframe → frame chính (sidebar)
    if (sender.tab && sender.frameId) sendTab(sender.tab.id, { type: 'frameSel', text: msg.text });
    return;
  }
  if (msg.type === 'tabCmd') {
    chrome.tabs.query({ active: true, currentWindow: true }).then(([t]) => (t ? sendTab(t.id, msg.msg) : { error: 'no tab' })).then(reply);
    return true;
  }
});

// Tab mở trước khi cài/reload extension chưa có content script → nạp rồi gửi lại
async function sendTab(tabId, msg) {
  try { return await chrome.tabs.sendMessage(tabId, msg); } catch (e) {}
  // Trình xem PDF của extension: không nhận tabs.sendMessage/executeScript → gửi qua runtime
  try {
    const r = await chrome.runtime.sendMessage(Object.assign({ _tab: tabId }, msg));
    if (r) return r;
  } catch (e) {}
  try {
    const files = chrome.runtime.getManifest().content_scripts[0].js;
    await chrome.scripting.executeScript({ target: { tabId }, files });
    return await chrome.tabs.sendMessage(tabId, msg);
  } catch (e) {
    console.warn('SideTranslate: không chạy được trên tab này', e.message);
    return { error: 'Không chạy được trên trang này' };
  }
}

chrome.commands.onCommand.addListener((cmd, tab) => {
  if (!tab) return;
  if (cmd === 'toggle-sidebar') sendTab(tab.id, { type: 'toggleSidebar' });
  if (cmd === 'toggle-page') sendTab(tab.id, { type: 'togglePage' });
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'st-sel', title: 'Dịch "%s"', contexts: ['selection'] });
    chrome.contextMenus.create({ id: 'st-sel-side', title: 'Dịch trong sidebar', contexts: ['selection'] });
    chrome.contextMenus.create({ id: 'st-page', title: 'Dịch trang song ngữ (bật/tắt)', contexts: ['page'] });
    chrome.contextMenus.create({ id: 'st-side', title: 'Bật/tắt sidebar', contexts: ['page'] });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab) return;
  if (info.menuItemId === 'st-sel') sendTab(tab.id, { type: 'translateSelection', text: info.selectionText });
  if (info.menuItemId === 'st-sel-side') sendTab(tab.id, { type: 'sidebarText', text: info.selectionText });
  if (info.menuItemId === 'st-page') sendTab(tab.id, { type: 'togglePage' });
  if (info.menuItemId === 'st-side') sendTab(tab.id, { type: 'toggleSidebar' });
});

// ---- PDF: mở bằng pdf.js kèm theo (trình xem PDF của Chrome chặn content script) ----
const PDF_VIEWER = chrome.runtime.getURL('vendor/pdfjs/web/viewer.html');
const pdfOpened = new Map(); // tabId → url vừa chuyển, tránh lặp khi bấm Back

async function openInViewer(tabId, url) {
  if (!/^(https?|file|ftp):/i.test(url) || /#stnative$/.test(url)) return;
  if (!(await getSettings()).pdfViewer) return;
  if (pdfOpened.get(tabId) === url) { pdfOpened.delete(tabId); return; } // Back về PDF gốc → để Chrome mở
  pdfOpened.set(tabId, url);
  chrome.tabs.update(tabId, { url: PDF_VIEWER + '?file=' + encodeURIComponent(url) });
}

// http(s): nhận biết theo Content-Type (kể cả URL không có đuôi .pdf)
chrome.webRequest.onHeadersReceived.addListener((d) => {
  if (d.tabId < 0 || d.statusCode >= 300) return;
  const h = (n) => ((d.responseHeaders || []).find((x) => x.name.toLowerCase() === n) || {}).value || '';
  const ct = h('content-type').toLowerCase();
  const isPdf = ct.startsWith('application/pdf') ||
    (ct.startsWith('application/octet-stream') && /\.pdf($|[?#])/i.test(d.url));
  if (!isPdf || /^\s*attachment/i.test(h('content-disposition'))) return;
  openInViewer(d.tabId, d.url);
}, { urls: ['<all_urls>'], types: ['main_frame'] }, ['responseHeaders']);

// file://: không có header → theo đuôi .pdf
chrome.webNavigation.onCommitted.addListener((d) => {
  if (d.frameId === 0 && /^file:.*\.pdf$/i.test(d.url.split(/[?#]/)[0])) openInViewer(d.tabId, d.url);
});
chrome.tabs.onRemoved.addListener((id) => pdfOpened.delete(id));
