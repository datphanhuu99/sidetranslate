importScripts('langs.js');

const cache = new Map(); // key: engine|to|text → {t, d}
const CACHE_MAX = 3000;

async function getSettings() {
  return Object.assign({}, ST_DEFAULTS, await chrome.storage.sync.get(null));
}

function cacheGet(k) { return cache.get(k); }
function cacheSet(k, v) {
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(k, v);
}

const base = (l) => (l || '').toLowerCase().split('-')[0];

// ---- Google Translate (free endpoint) ----
async function googleOne(text, to, from = 'auto') {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' +
    encodeURIComponent(from) + '&tl=' + encodeURIComponent(to);
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'q=' + encodeURIComponent(text)
  });
  if (!r.ok) throw new Error('Google HTTP ' + r.status);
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
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    if (!r.ok) throw new Error('Google HTTP ' + r.status);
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
async function gemini(texts, to, s) {
  if (!s.geminiKey) throw new Error('Chưa nhập Gemini API key trong Settings');
  const lang = ST_LANGS[to] || to;
  const prompt = 'Translate each string in the JSON array below into ' + lang +
    '. Keep meaning and tone natural, keep the array length and order. ' +
    'Return ONLY a JSON array of translated strings.\n\n' + JSON.stringify(texts);
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(s.geminiModel) + ':generateContent?key=' + encodeURIComponent(s.geminiKey);
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
    })
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Gemini: ' + (j.error && j.error.message || r.status));
  const txt = j.candidates[0].content.parts.map((p) => p.text).join('');
  const arr = JSON.parse(txt);
  if (!Array.isArray(arr) || arr.length !== texts.length) throw new Error('Gemini trả kết quả sai định dạng');
  return arr.map((t) => ({ t: String(t), d: 'auto' }));
}

// to: mã ngôn ngữ, hoặc 'auto' = tự đảo giữa langA và langB
async function translate({ texts, to = 'auto', from = 'auto', engine }) {
  const s = await getSettings();
  engine = engine === 'gemini' ? 'gemini' : 'google';
  const single = texts.length === 1;
  let target = to === 'auto' ? s.langA : to;

  const run = async (tgt) => {
    const res = new Array(texts.length); const miss = [];
    texts.forEach((t, i) => {
      const c = cacheGet(engine + '|' + tgt + '|' + t);
      if (c) res[i] = c; else miss.push(i);
    });
    if (miss.length) {
      const src = miss.map((i) => texts[i]);
      let got;
      if (engine === 'gemini') got = await gemini(src, tgt, s);
      else got = single ? [await googleOne(src[0], tgt, from)] : await googleMany(src, tgt, from);
      miss.forEach((i, n) => { res[i] = got[n]; cacheSet(engine + '|' + tgt + '|' + texts[i], got[n]); });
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

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === 'translate') {
    translate(msg).then(reply, (e) => reply({ error: String(e.message || e) }));
    return true;
  }
  if (msg.type === 'openOptions') chrome.runtime.openOptionsPage();
  if (msg.type === 'tabCmd') {
    chrome.tabs.query({ active: true, currentWindow: true }).then(([t]) => (t ? sendTab(t.id, msg.msg) : { error: 'no tab' })).then(reply);
    return true;
  }
});

// Tab mở trước khi cài/reload extension chưa có content script → nạp rồi gửi lại
async function sendTab(tabId, msg) {
  try { return await chrome.tabs.sendMessage(tabId, msg); } catch (e) {}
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
