(async () => {
  const s = Object.assign({}, ST_DEFAULTS, await chrome.storage.sync.get(null));
  const saved = document.getElementById('saved');
  let t;
  const flash = () => { saved.style.display = 'block'; clearTimeout(t); t = setTimeout(() => (saved.style.display = 'none'), 1000); };

  for (const sel of document.querySelectorAll('select[data-k=langA], select[data-k=langB]')) {
    for (const c in ST_LANGS) sel.append(new Option(ST_LANGS[c] + ' (' + c + ')', c));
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
      chrome.storage.sync.set({ [k]: v }).then(flash);
    });
  }
})();
