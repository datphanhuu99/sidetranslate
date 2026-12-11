(async () => {
  document.getElementById('theme').textContent = stFontCSS('') + ST_THEME_CSS;
  const themeOv = document.createElement('style'); document.head.append(themeOv);
  const applyTheme = async () => { themeOv.textContent = stThemeOverride(Object.assign({}, ST_DEFAULTS, await chrome.storage.sync.get(null))); };
  applyTheme(); chrome.storage.onChanged.addListener(applyTheme);
  for (const el of document.querySelectorAll('[data-icon]')) el.append(stIcon(el.dataset.icon));

  const s = Object.assign({}, ST_DEFAULTS, await chrome.storage.sync.get(null));
  const saved = document.getElementById('saved');
  let t;
  const save = (obj) => chrome.storage.sync.set(obj).then(() => {
    saved.classList.add('show'); clearTimeout(t); t = setTimeout(() => saved.classList.remove('show'), 1200);
  });

  for (const sel of document.querySelectorAll('select[data-k=langA], select[data-k=langB]')) {
    for (const c in ST_LANGS) sel.append(new Option(ST_LANGS[c], c));
  }

  for (const el of document.querySelectorAll('[data-k]')) {
    const k = el.dataset.k;
    if (el.type === 'checkbox') el.checked = !!s[k];
    else if (Array.isArray(ST_DEFAULTS[k])) el.value = (s[k] || []).join('\n');
    else el.value = s[k];
    el.addEventListener('change', () => {
      let v;
      if (el.type === 'checkbox') v = el.checked;
      else if (el.type === 'number') v = Number(el.value);
      else if (Array.isArray(ST_DEFAULTS[k])) v = el.value.split(/\s+/).map((x) => x.trim()).filter(Boolean);
      else v = el.value.trim();
      save({ [k]: v });
    });
  }

  // bảng màu: chấm màu có sẵn + chọn màu tự do + mặc định
  const colorRows = [];
  for (const box of document.querySelectorAll('[data-color]')) {
    const k = box.dataset.color;
    const presets = box.dataset.presets ? box.dataset.presets.split(',') : Object.values(ST_THEME_PRESETS);
    const hex = document.createElement('span'); hex.className = 'hex';
    const mark = (v) => {
      box.querySelectorAll('.sw').forEach((b) => b.classList.toggle('on', b.classList.contains('custom') ? !!v && !presets.includes(v) : (b.dataset.v || '') === (v || '')));
      hex.textContent = v || 'mặc định';
    };
    const sw = (v, cls) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sw ' + (cls || ''); b.dataset.v = v;
      if (v) b.style.background = v; b.title = v || 'Mặc định';
      b.onclick = () => { mark(v); save({ [k]: v }); };
      return b;
    };
    if (ST_DEFAULTS[k] === '') box.append(sw('', 'def'));
    presets.forEach((v) => box.append(sw(v)));
    const custom = document.createElement('label'); custom.className = 'sw custom'; custom.title = 'Chọn màu khác';
    const pick = document.createElement('input'); pick.type = 'color'; pick.value = s[k] || presets[0];
    pick.oninput = () => { mark(pick.value); };
    pick.onchange = () => save({ [k]: pick.value });
    custom.append(pick); box.append(custom, hex);
    mark(s[k]);
    colorRows.push([k, mark]);
  }
  document.getElementById('resetTheme').onclick = () => {
    const d = { themeMode: ST_DEFAULTS.themeMode, accentColor: ST_DEFAULTS.accentColor, liveColor: ST_DEFAULTS.liveColor, ytTransColor: ST_DEFAULTS.ytTransColor };
    save(d); colorRows.forEach(([k, mark]) => mark(d[k]));
    document.querySelectorAll('[data-seg=themeMode] button').forEach((b) => b.classList.toggle('on', b.value === d.themeMode));
  };

  for (const seg of document.querySelectorAll('[data-seg]')) {
    seg.classList.add('seg');
    const k = seg.dataset.seg;
    const mark = (v) => seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.value === v));
    mark(s[k]);
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      mark(b.value); save({ [k]: b.value });
    });
  }
})();
