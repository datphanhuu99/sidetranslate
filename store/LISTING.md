# Nội dung đăng Chrome Web Store

- Category: Productivity (hoặc Tools)  ·  Language: Vietnamese (+ English)
- Privacy policy URL: https://github.com/datphanhuu99/sidetranslate/blob/master/PRIVACY.md
- Homepage / Support: https://github.com/datphanhuu99/sidetranslate

## Mô tả (vi)
Dịch nhanh ngay trên trang, không cần chuyển tab.

• Bôi đen là dịch: bản dịch hiện tại chỗ, nghe phát âm, copy, lưu từ vựng
• Sidebar trái/phải luôn sẵn sàng, có lịch sử và từ điển khi tra từ đơn
• Dịch cả trang song ngữ: bản dịch chèn dưới từng đoạn
• Phụ đề YouTube song ngữ trên video, kèm lời thoại đồng bộ trong sidebar
• Dịch PDF: bôi đen trong PDF để dịch
• Dịch ô đang gõ (Alt+T), phím tắt Alt+S / Alt+P
• Google Translate miễn phí, hoặc Gemini với API key của bạn
• Giao diện sáng/tối, nhiều bộ màu

Không thu thập dữ liệu, không tài khoản.

## Description (en)
Translate right on the page without switching tabs.

• Select to translate: instant popup with pronunciation, copy and save-to-vocabulary
• Left/right sidebar always at hand, with history and dictionary for single words
• Bilingual page translation: translations appear under each paragraph
• Bilingual YouTube subtitles on the video plus a synced transcript in the sidebar
• PDF translation: select text inside PDFs
• Translate the box you're typing in (Alt+T), shortcuts Alt+S / Alt+P
• Free Google Translate, or Gemini with your own API key
• Light/dark themes and color sets

No data collection, no account. Interface is currently in Vietnamese.

## Single purpose
Translate text the user reads or selects on web pages (selections, whole pages, YouTube subtitles, PDFs) and show results in a popup or side panel.

## Permission justifications
- storage: save settings, translation history and saved vocabulary.
- contextMenus: right-click "Translate selection" / "Toggle sidebar" / "Translate page".
- scripting: inject the sidebar and translation UI into the current tab when the user opens it via the toolbar icon or shortcut.
- activeTab: act on the current tab when the user clicks the icon or uses a shortcut.
- webNavigation: detect local PDF files (file://*.pdf) so they can open in the built-in PDF viewer that supports translation.
- webRequest: detect PDF documents by Content-Type so they can be opened in the extension's PDF viewer for translation. Read-only, no request blocking or modification.
- Host permission <all_urls>: the selection popup, sidebar and page translation must work on any site the user reads; also needed to call translate.googleapis.com.
- Remote code: No. All code is bundled (pdf.js included in the package).

## Data usage (Privacy tab)
- Collected: "Website content" (text the user chooses to translate) – sent only to the translation service to fulfil the request.
- Certify: not sold, not used for unrelated purposes, not used for creditworthiness.
