# AGENTS.md — sidetranslate

## Mục đích
Extension Chrome/Edge MV3: dịch bằng sidebar, bôi đen → popup, dịch trang song ngữ, dịch ô nhập (Alt+T), phụ đề YouTube song ngữ, PDF.

## Stack
JS thuần, không build, không package.json. Vendor: pdf.js legacy v6.5.438, Lucide (ISC), font Inter (OFL).

## Build/test
Không build/test tự động; chưa có target `_docker/build.sh`. Đóng gói: `./package.sh` (zip `sidetranslate-<ver>.zip`).

## Test UI/UX
Nạp unpacked bằng Playwright: `chromium.launchPersistentContext(tmp, {headless:false, args:["--headless=new","--disable-extensions-except=<dir>","--load-extension=<dir>"]})`, mở `chrome-extension://<id>/popup.html` hoặc `options.html` rồi chụp. Phụ đề YouTube bị chặn (token `pot`) trong trình duyệt tự động: test tay.

## Bản đồ
- `manifest.json`; `background.js`: Google free/Gemini, cache, menu, phím tắt, chuyển PDF sang viewer.
- `langs.js`: ngôn ngữ + setting mặc định. `ui-theme.js`: màu/component sáng-tối. `icons.js`: icon Lucide.
- `content/core.js`: biến `ST` (settings, `ST.translate`, Shadow DOM). `selection.js`, `sidebar.js`, `page.js`, `input.js`, `fab.js`.
- `content/yt-main.js` (MAIN world, hook timedtext) + `youtube.js`: phụ đề.
- `pdf/`, `vendor/pdfjs/`: viewer PDF đã vá (CSP, bỏ check origin); nâng pdf.js thì vá lại.
- `popup.html/js`, `options.html/js`, `_locales/`, `store/`.

## Bỏ qua khi đọc
`vendor/`, `fonts/`, `*.zip`, `icons/`, `store/`.

## Lệch chuẩn
Không dùng asset/code Paralate hay youtube-subtitles-tool (không license). Font `@font-face` khai ở document qua `ST.loadFont()` vì Shadow DOM không nhận.
