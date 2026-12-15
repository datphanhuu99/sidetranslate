// Nạp trước content script trong trình xem PDF (vendor/pdfjs/web/viewer.html).
// Trang extension không nhận content script, nên background gửi lệnh qua runtime.sendMessage kèm _tab; core.js lọc theo ST.tabId.
var ST = window.ST || (window.ST = {});
ST.isPdf = true;
chrome.tabs.getCurrent((t) => { if (t) ST.tabId = t.id; });
