// Danh sách ngôn ngữ + setting mặc định, dùng chung cho content script và options.
var ST_LANGS = {
  vi: 'Tiếng Việt', en: 'English', ja: '日本語', ko: '한국어', 'zh-CN': '中文 (简体)', 'zh-TW': '中文 (繁體)',
  fr: 'Français', de: 'Deutsch', es: 'Español', pt: 'Português', it: 'Italiano', ru: 'Русский',
  th: 'ไทย', id: 'Bahasa Indonesia', ms: 'Bahasa Melayu', hi: 'हिन्दी', ar: 'العربية', tr: 'Türkçe',
  nl: 'Nederlands', pl: 'Polski', uk: 'Українська', sv: 'Svenska'
};

var ST_DEFAULTS = {
  langA: 'vi',            // ngôn ngữ chính
  langB: 'en',            // ngôn ngữ thứ hai: text ở langA sẽ dịch sang langB, còn lại sang langA
  engine: 'google',       // google | builtin (Gemini chỉ dùng khi bấm nút)
  geminiKey: '',
  geminiModel: 'gemini-2.5-flash',
  sidebarSide: 'right',
  sidebarWidth: 380,
  sidebarPush: true,      // đẩy trang sang thay vì che
  selectionMode: 'button', // button | auto | off
  selectionToSidebar: true, // sidebar đang mở → bôi đen dịch trong sidebar
  inputHotkey: true,      // Alt+T dịch ô nhập
  ytEnabled: true,
  ytFontSize: 20,
  ytShowOriginal: true,
  ytOpenSidebar: false,
  pageAlwaysSites: [],
  fabEnabled: true,       // nút nổi trên trang
  pdfViewer: true,        // mở PDF bằng trình xem pdf.js kèm theo để dịch được
  pdfSelect: 'sidebar',   // bôi đen trong PDF: popup (tại chỗ) | sidebar | off
  fabHiddenSites: [],
  fabSide: 'right',
  fabY: null,
  themeMode: 'auto',     // auto | light | dark
  themePreset: 'default', // bộ màu trong ST_THEME_SETS
  accentColor: '',       // '' = mặc định (chàm)
  liveColor: '',         // màu câu đang nói trong tab Phụ đề
  ytTransColor: '#ffe08a' // màu dòng dịch trên video
};

// Tên ngôn ngữ: ưu tiên danh sách trên, còn lại hỏi Intl (vd. 'la' → 'Tiếng La-tinh')
var stLangNames = null;
function stLangName(c) {
  if (!c || c === 'auto') return 'Tự động';
  if (ST_LANGS[c]) return ST_LANGS[c];
  try {
    stLangNames = stLangNames || new Intl.DisplayNames(['vi'], { type: 'language' });
    const n = stLangNames.of(c);
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : c;
  } catch (e) { return c; }
}
