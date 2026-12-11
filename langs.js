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
  inputHotkey: true,      // Alt+T dịch ô nhập
  ytEnabled: true,
  ytFontSize: 20,
  ytShowOriginal: true,
  ytOpenSidebar: false,
  pageAlwaysSites: []
};
