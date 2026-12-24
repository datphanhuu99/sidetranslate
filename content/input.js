// Dịch ô nhập đang gõ: Alt+T dịch text (hoặc phần bôi đen) rồi thay thế; Ctrl+Z để hoàn tác
(() => {
  const editable = (el) => el && (el.isContentEditable ||
    el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|email|url|)$/i.test(el.type)));

  function deepActive() {
    let a = document.activeElement;
    while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    return a;
  }

  async function run(el) {
    let text, selectAll = false;
    if (el.isContentEditable) {
      text = getSelection().toString();
      if (!text.trim()) { text = el.innerText; selectAll = true; }
    } else {
      text = el.value.slice(el.selectionStart, el.selectionEnd);
      if (!text.trim()) { text = el.value; selectAll = true; }
    }
    if (!text.trim()) return;
    const old = el.style.outline;
    el.style.outline = '2px solid ' + (ST.s.accentColor || '#6366f1');
    try {
      const r = await ST.translate(text.trim());
      el.focus();
      if (selectAll) {
        if (el.isContentEditable) {
          const range = document.createRange(); range.selectNodeContents(el);
          const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
        } else el.select();
      }
      // execCommand giữ được lịch sử undo của trình duyệt
      if (!document.execCommand('insertText', false, r.text)) {
        if (!el.isContentEditable) {
          el.setRangeText(r.text, selectAll ? 0 : el.selectionStart, selectAll ? el.value.length : el.selectionEnd, 'end');
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      ST.toast('Đã dịch sang ' + ST.langName(r.to) + ' · Ctrl+Z để hoàn tác');
    } catch (e) {
      ST.toast('Không dịch được: ' + e.message, { error: true, ms: 5000 });
    } finally {
      el.style.outline = old;
    }
  }

  addEventListener('keydown', (e) => {
    if (!ST.s.inputHotkey || !e.altKey || e.ctrlKey || e.metaKey || e.code !== 'KeyT') return;
    const el = deepActive();
    if (!editable(el) || ST.isOurs(el)) return;
    e.preventDefault(); e.stopPropagation();
    run(el);
  }, true);
})();
