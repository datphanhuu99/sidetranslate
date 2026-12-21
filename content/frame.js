// Iframe (vd. Slack xem PDF trong iframe): content script chính chỉ chạy ở frame trên cùng,
// nên vùng bôi đen trong iframe không tới được sidebar → chuyển văn bản lên frame chính.
(() => {
  if (window.top === window) return;
  let last = '';
  document.addEventListener('mouseup', () => setTimeout(() => {
    const text = String(getSelection() || '').trim();
    if (!text || text === last || text.length > 5000) return;
    last = text;
    try { chrome.runtime.sendMessage({ type: 'frameSel', text }); } catch (e) {}
  }, 10), true);
  document.addEventListener('mousedown', () => { last = String(getSelection() || '').trim(); }, true);
})();
