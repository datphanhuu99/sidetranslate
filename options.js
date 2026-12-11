(async () => {
  document.getElementById('theme').textContent = stFontCSS('') + ST_THEME_CSS;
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
