# SideTranslate

Extension Chrome/Edge (MV3, không cần build): dịch bằng sidebar trái/phải, bôi đen → popup, dịch trang song ngữ, dịch ô nhập (Alt+T), phụ đề YouTube song ngữ.

## Cài đặt
1. Tải `sidetranslate-x.y.z.zip` mới nhất ở [Releases](https://github.com/datphanhuu99/sidetranslate/releases/latest) rồi giải nén.
2. Mở `chrome://extensions` (Edge: `edge://extensions`) → bật **Developer mode**.
3. Bấm **Load unpacked** → chọn thư mục vừa giải nén.

Từ mã nguồn: clone repo rồi Load unpacked chính thư mục repo.

## Phím tắt
- Alt+S: bật/tắt sidebar (hoặc bấm icon) · Alt+P: dịch trang song ngữ · Alt+T: dịch ô đang gõ (Ctrl+Z hoàn tác)

## Cấu trúc
- `background.js`: gọi Google Translate free / Gemini, cache, context menu, phím tắt.
- `langs.js`: danh sách ngôn ngữ + setting mặc định.
- `content/core.js`: biến chung `ST` (settings, `ST.translate`, Shadow DOM host, lưu từ vựng). Engine built-in (Translator API) chạy ở đây, lỗi thì dùng Google.
- `content/selection.js`, `sidebar.js` (tab Dịch / Phụ đề / Đã lưu), `page.js`, `input.js`.
- `content/yt-main.js` (MAIN world): hook XHR/fetch `/api/timedtext`, điều khiển player. `content/youtube.js`: parse, dịch, overlay.
- Đóng gói: `./package.sh`.

## Giao diện
- `ui-theme.js`: hệ màu/chữ/component (sáng + tối) dùng chung cho Shadow DOM, popup, options. Người dùng đổi màu chủ đạo/chế độ trong Settings → `stThemeOverride()` sinh CSS ghi đè (màu phụ tạo bằng `color-mix`), áp dụng ngay cho mọi host qua `ST._themeStyles`.
- `icons.js`: icon Lucide (ISC, `vendor/LUCIDE-LICENSE`), tạo bằng `stIcon(name)` / `ST.btn(icon, label)`. Thêm icon: lấy từ gói `lucide-static`.
- `popup.html`: popup khi bấm icon; `content/fab.js`: nút nổi kéo thả.
- Font Inter (OFL, `fonts/INTER-OFL-LICENSE`), khai báo `@font-face` ở document qua `ST.loadFont()` vì Shadow DOM không nhận.
- Tab Phụ đề: gom câu thành đoạn (Thu gọn/Mở rộng), đoạn đang phát nổi lên, câu đang nói màu `--live`; trạng thái xem lưu ở `storage.local.subView`.
- Không dùng asset/code của Paralate hay youtube-subtitles-tool (trích từ extension của người khác, không có license).

## Ghi chú
- Tự động: text ở ngôn ngữ A → B, còn lại → A. Gemini chỉ dùng khi bấm ✦.
- Trình duyệt tự động (Playwright) nhận phụ đề YouTube rỗng (token `pot`), nên phần YouTube phải test bằng tay.
