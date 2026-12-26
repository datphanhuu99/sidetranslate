# SideTranslate

A Chrome / Edge extension (Manifest V3, no build step) for reading in another language.
It offers selection pop-ups, an always-ready sidebar, bilingual pages, bilingual YouTube subtitles and PDF support.
[Tiếng Việt: README.vi.md](README.vi.md)

![SideTranslate](store/en/promo-marquee-1400x560.jpg)

| | |
|---|---|
| ![](store/en/screenshot-1.jpg) | ![](store/en/screenshot-2.jpg) |
| ![](store/en/screenshot-3.jpg) | ![](store/en/screenshot-4.jpg) |

## Features
- **Sidebar** (left or right) with Translate, Subtitles and Saved tabs.
- **Select to translate**: highlight text to get a pop-up, or use the draggable floating button.
- **Bilingual page translation** (Alt+P), and **in-place input translation** (Alt+T, undo with Ctrl+Z).
- **YouTube bilingual subtitles**: hooks `/api/timedtext`, groups lines into paragraphs and highlights the line being spoken.
- **Engines**: the browser's built-in Translator API, Google Translate (free endpoint) as a fallback, and Gemini on demand (✦).
- Light and dark themes with a custom accent color, plus English and Vietnamese UI.

## Install
1. Download the latest `sidetranslate-x.y.z.zip` from [Releases](https://github.com/datphanhuu99/sidetranslate/releases/latest) and unzip it.
2. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.

## Structure
`background.js` (translation engines, cache, context menu, shortcuts) · `content/` (selection, sidebar, page, input, YouTube) ·
`ui-theme.js` (shared design tokens for Shadow DOM, popup and options) · `package.sh` (builds the release zip).

Privacy: see [PRIVACY.md](PRIVACY.md).
