// Nút trên thanh công cụ pdf.js: chọn cách dịch khi bôi đen (tại chỗ / sidebar / tắt)
(() => {
  const OPTS = [['popup', 'Tại chỗ'], ['sidebar', 'Sidebar'], ['off', 'Tắt']];
  const css = document.createElement('style');
  css.textContent = `#stPdfSel { display: inline-flex; align-items: center; gap: 2px; margin: 0 6px; padding: 2px;
      border-radius: 6px; background: var(--field-bg-color, #fff); border: 1px solid var(--field-border-color, #bbb); font: 12px system-ui, sans-serif; }
    #stPdfSel span { padding: 0 4px 0 2px; color: var(--main-color, #333); opacity: .75; }
    #stPdfSel button { border: 0; background: none; color: var(--main-color, #333); padding: 3px 8px; border-radius: 4px; cursor: pointer; font: inherit; }
    #stPdfSel button.on { background: #6d5ae6; color: #fff; }`;
  document.head.append(css);
  const box = document.createElement('div');
  box.id = 'stPdfSel'; box.title = 'SideTranslate: bôi đen để dịch';
  box.append(Object.assign(document.createElement('span'), { textContent: 'Dịch:' }));
  const btns = OPTS.map(([v, label]) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
    b.onclick = () => ST.set({ pdfSelect: v });
    b.dataset.v = v; box.append(b); return b;
  });
  const mark = () => btns.forEach((b) => b.classList.toggle('on', b.dataset.v === ST.s.pdfSelect));
  const place = () => {
    const bar = document.getElementById('toolbarViewerRight') || document.getElementById('toolbarContainer');
    if (bar) bar.prepend(box); else document.body.prepend(box);
  };
  ST.ready.then(() => { place(); mark(); });
  ST.onSettings((ch) => { if (ch.pdfSelect) mark(); });
})();
