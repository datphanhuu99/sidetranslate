// Nút nổi trên trang: bấm mở sidebar, kéo dọc mép phải/trái, menu nhanh khi rê chuột
(() => {
  if (window.top !== window) return; // không hiện trong iframe
  let ui = null, wrap = null;

  const CSS = `
    .wrap { position: fixed; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 6px; }
    .wrap.right { right: 6px; } .wrap.left { left: 6px; }
    .main { width: 42px; height: 42px; border-radius: 14px; border: 0; cursor: grab; color: #fff;
      display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #6366f1, #a855f7); box-shadow: var(--shadow);
      opacity: .55; transition: opacity .2s, transform .15s, border-radius .2s; }
    .wrap:hover .main, .main.drag { opacity: 1; }
    .main:hover { transform: scale(1.05); }
    .main.drag { cursor: grabbing; transform: scale(1.08); }
    .main svg.i { width: 20px; height: 20px; stroke-width: 2.2; }
    .mini { display: flex; flex-direction: column; gap: 4px; padding: 4px; border-radius: 12px; background: var(--bg);
      border: 1px solid var(--border); box-shadow: var(--shadow); opacity: 0; pointer-events: none; transform: translateY(6px);
      transition: opacity .15s, transform .15s; }
    .wrap:hover .mini { opacity: 1; pointer-events: auto; transform: none; }
    .mini .btn.active { color: var(--accent-text); background: var(--accent-soft); }
  `;

  async function build() {
    await ST.ready;
    if (!ST.s.fabEnabled || (ST.s.fabHiddenSites || []).includes(location.hostname)) return;
    ui = ST.makeHost('fab', CSS);
    const main = ST.el('button', { class: 'main', title: 'SideTranslate: mở sidebar (Alt+S)' }, ST.icon('languages'));
    const pageBtn = ST.btn('globe', '', { cls: 'sm', title: 'Dịch cả trang (Alt+P)', onclick: () => { ST.togglePage(); update(); } });
    const mini = ST.el('div', { class: 'mini' },
      pageBtn,
      ST.btn('settings', '', { cls: 'sm', title: 'Cài đặt', onclick: () => chrome.runtime.sendMessage({ type: 'openOptions' }) }),
      ST.btn('eye-off', '', { cls: 'sm', title: 'Ẩn nút trên trang này', onclick: () => {
        ST.set({ fabHiddenSites: [...new Set([...(ST.s.fabHiddenSites || []), location.hostname])] });
      } }));
    wrap = ST.el('div', { class: 'wrap' }, mini, main);
    wrap._page = pageBtn;
    ui.root.append(wrap);

    // kéo thả: dọc theo mép, thả gần mép nào thì bám mép đó
    let drag = null;
    main.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, top: wrap.getBoundingClientRect().top, moved: false };
      main.setPointerCapture(e.pointerId);
    });
    main.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (Math.abs(e.clientY - drag.y) + Math.abs(e.clientX - drag.x) > 4) { drag.moved = true; main.classList.add('drag'); }
      if (drag.moved) {
        wrap.style.top = Math.max(8, Math.min(innerHeight - wrap.offsetHeight - 8, drag.top + e.clientY - drag.y)) + 'px';
        wrap.className = 'wrap ' + (e.clientX < innerWidth / 2 ? 'left' : 'right');
      }
    });
    main.addEventListener('pointerup', (e) => {
      const d = drag; drag = null; main.classList.remove('drag');
      if (!d) return;
      if (!d.moved) { ST.sidebarToggle(); return; }
      const top = parseFloat(wrap.style.top);
      ST.set({ fabY: top / innerHeight, fabSide: e.clientX < innerWidth / 2 ? 'left' : 'right' });
    });
    update();
  }

  function update() {
    if (!wrap) return;
    const sideOpen = ST.sidebarIsOpen && ST.sidebarIsOpen();
    let side = ST.s.fabSide || 'right';
    // sidebar đang mở cùng phía → ẩn nút để khỏi đè
    wrap.style.display = sideOpen && side === (ST.s.sidebarSide || 'right') ? 'none' : '';
    wrap.className = 'wrap ' + side;
    wrap.style.top = Math.round((ST.s.fabY == null ? 0.62 : ST.s.fabY) * innerHeight) + 'px';
    wrap._page.classList.toggle('active', !!ST.pageOn);
  }
  ST.fabUpdate = update;

  ST.onSettings((ch) => {
    if (ch.fabEnabled || ch.fabHiddenSites) {
      const hide = !ST.s.fabEnabled || (ST.s.fabHiddenSites || []).includes(location.hostname);
      if (hide && ui) { ui.host.remove(); ui = wrap = null; } else if (!hide && !ui) build();
    }
    if (ch.fabSide || ch.fabY || ch.sidebarSide) update();
  });
  build();
})();
