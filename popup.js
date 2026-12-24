(async () => {
  document.getElementById('theme').textContent = stFontCSS('') + ST_THEME_CSS;
  const themeOv = document.createElement('style'); document.head.append(themeOv);
  const applyTheme = async () => { themeOv.textContent = stThemeOverride(Object.assign({}, ST_DEFAULTS, await chrome.storage.sync.get(null))); };
  applyTheme(); chrome.storage.onChanged.addListener(applyTheme);
  const $ = (id) => document.getElementById(id);
  $('logo').append(stIcon('languages'));
  [['i1', 'panel-right'], ['i2', 'globe'], ['i3', 'book-open'], ['i4', 'mouse-pointer-click']].forEach(([id, ic]) => $(id).append(stIcon(ic)));

  const btn = (icon, title, onclick) => {
    const b = document.createElement('button'); b.className = 'btn icon'; b.title = title; b.append(stIcon(icon)); b.onclick = onclick; return b;
  };
  $('hbtns').append(btn('settings', 'Cài đặt', () => chrome.runtime.openOptionsPage()));

  const s = Object.assign({}, ST_DEFAULTS, await chrome.storage.sync.get(null));
  const tab = (msg) => chrome.runtime.sendMessage({ type: 'tabCmd', msg });

  // cặp ngôn ngữ
  for (const id of ['langA', 'langB']) {
    for (const c in ST_LANGS) $(id).append(new Option(ST_LANGS[c], c));
    $(id).value = s[id];
    $(id).onchange = () => chrome.storage.sync.set({ [id]: $(id).value });
  }
  $('swap').append(btn('arrow-left-right', 'Đảo A ⇄ B', () => {
    const a = $('langA').value; $('langA').value = $('langB').value; $('langB').value = a;
    chrome.storage.sync.set({ langA: $('langA').value, langB: $('langB').value });
  }));

  // dịch nhanh
  $('q').addEventListener('keydown', async (e) => {
    if (e.key !== 'Enter' || e.shiftKey) return;
    e.preventDefault();
    const text = $('q').value.trim(); if (!text) return;
    $('out').className = 'out muted'; $('out').textContent = 'Đang dịch…';
    const r = await chrome.runtime.sendMessage({ type: 'translate', texts: [text], to: 'auto' }).catch((e) => ({ error: e.message })) || { error: 'Không có phản hồi' };
    $('out').className = r.error ? 'out err' : 'out trans';
    $('out').textContent = r.error || r.translations[0];
  });
  setTimeout(() => $('q').focus(), 50);

  // trạng thái tab
  const st = await tab({ type: 'getState' });
  if (!st || st.error) {
    $('note').textContent = 'Không chạy được trên trang này (trang hệ thống, Web Store…).';
    ['sidebar', 'page', 'always'].forEach((id) => ($(id).disabled = true));
  } else {
    $('sidebar').checked = st.sidebar; $('page').checked = st.page;
    $('host').textContent = st.host;
    $('always').checked = (s.pageAlwaysSites || []).includes(st.host);
  }
  $('sidebar').onchange = () => { tab({ type: 'toggleSidebar' }); window.close(); };
  $('page').onchange = () => tab({ type: 'togglePage' });
  $('always').onchange = () => {
    const set = new Set(s.pageAlwaysSites || []);
    $('always').checked ? set.add(st.host) : set.delete(st.host);
    chrome.storage.sync.set({ pageAlwaysSites: [...set] });
    if ($('always').checked && !$('page').checked) { $('page').checked = true; tab({ type: 'togglePage' }); }
  };
  // Nút nổi: bật = bật chung + bỏ site khỏi danh sách ẩn; tắt = ẩn trên site này (giống nút ẩn trên trang)
  const hidden = new Set(s.fabHiddenSites || []);
  $('fab').checked = s.fabEnabled && !(st && hidden.has(st.host));
  $('fab').onchange = () => {
    if (!st || st.error) return chrome.storage.sync.set({ fabEnabled: $('fab').checked });
    $('fab').checked ? hidden.delete(st.host) : hidden.add(st.host);
    chrome.storage.sync.set({ fabHiddenSites: [...hidden], ...($('fab').checked ? { fabEnabled: true } : {}) });
  };
})();
