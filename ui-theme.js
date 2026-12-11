// Hệ thiết kế dùng chung: màu, chữ, component. Dùng trong Shadow DOM (content) và trang popup/options.
// Biến màu sáng/tối tách riêng để ép chế độ và đổi màu chủ đạo (stThemeOverride)
var ST_LIGHT_VARS = `
  --bg: #ffffff; --bg-soft: #f7f7fb; --bg-muted: #eef0f6; --bg-hover: #f0f1f8;
  --border: #e4e6ef; --border-strong: #d3d6e3;
  --text: #1b1d2a; --text-2: #5d6275; --text-3: #8b90a4;
  --accent: #5b5bd6; --accent-hover: #4b4bc6; --accent-soft: #ededfc; --accent-text: #4343b8;
  --grad: linear-gradient(135deg, #6366f1, #a855f7);
  --live: #4d8a00; --trans: #3f3fb0; --danger: #d93d42; --success: #1f9d55;
  --shadow: 0 1px 2px rgba(20,22,40,.06), 0 8px 24px rgba(20,22,40,.10);
  --shadow-l: 0 2px 6px rgba(20,22,40,.08), 0 20px 48px rgba(20,22,40,.18);
  color-scheme: light;`;
var ST_DARK_VARS = `
  --bg: #17181f; --bg-soft: #1d1e28; --bg-muted: #262836; --bg-hover: #23242f;
  --border: #2e3041; --border-strong: #3b3e52;
  --text: #ececf3; --text-2: #a7aabd; --text-3: #767a90;
  --accent: #7c7cf0; --accent-hover: #8f8ff5; --accent-soft: #2a2a52; --accent-text: #aeaeff;
  --grad: linear-gradient(135deg, #6366f1, #a855f7);
  --live: #d4f53c; --trans: #b4b4ff; --danger: #f16b6f; --success: #4cc38a;
  --shadow: 0 1px 2px rgba(0,0,0,.4), 0 8px 24px rgba(0,0,0,.45);
  --shadow-l: 0 2px 6px rgba(0,0,0,.4), 0 20px 48px rgba(0,0,0,.55);
  color-scheme: dark;`;

var ST_THEME_CSS = `
:host, :root {
  --font: "ST Inter", "Inter", "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", sans-serif;
  --radius-s: 8px; --radius: 12px; --radius-l: 16px;
  ${ST_LIGHT_VARS}
  font: 400 14px/1.5 var(--font); color: var(--text);
  -webkit-font-smoothing: antialiased;
}
@media (prefers-color-scheme: dark) { :host, :root { ${ST_DARK_VARS} } }
* { box-sizing: border-box; }
svg.i { width: 16px; height: 16px; flex: none; stroke-width: 2; }

.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 10px;
  font: 500 13px/1 var(--font); color: var(--text-2); background: transparent; border: 1px solid transparent;
  border-radius: var(--radius-s); cursor: pointer; transition: background .15s, color .15s, border-color .15s; white-space: nowrap; }
.btn:hover { background: var(--bg-hover); color: var(--text); }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.btn.icon { width: 32px; padding: 0; }
.btn.sm { height: 28px; font-size: 12px; } .btn.sm.icon { width: 28px; }
.btn.outline { border-color: var(--border); background: var(--bg); color: var(--text); }
.btn.outline:hover { border-color: var(--border-strong); background: var(--bg-soft); }
.btn.primary { background: var(--accent); color: #fff; }
.btn.primary:hover { background: var(--accent-hover); color: #fff; }
.btn.active { color: var(--accent-text); background: var(--accent-soft); }
.btn.ai { color: var(--accent-text); }
.btn.ai svg { color: #c084fc; }

.seg { display: flex; gap: 2px; padding: 3px; background: var(--bg-muted); border-radius: 10px; }
.seg button { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px;
  border: 0; border-radius: 8px; background: transparent; color: var(--text-2); font: 500 13px/1 var(--font); cursor: pointer; }
.seg button:hover { color: var(--text); }
.seg button.on { background: var(--bg); color: var(--text); box-shadow: 0 1px 3px rgba(20,22,40,.12); }

.field, select.field, textarea.field { width: 100%; font: 400 14px/1.5 var(--font); color: var(--text);
  background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius-s); padding: 7px 10px; outline: none;
  transition: border-color .15s, box-shadow .15s; }
.field:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
select.field { appearance: none; padding-right: 28px; cursor: pointer;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238b90a4' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 9px center; }
select.field.sm { height: 30px; padding: 0 26px 0 9px; font-size: 13px; width: auto; }

.card { background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); }
.label { font: 600 11px/1 var(--font); letter-spacing: .06em; text-transform: uppercase; color: var(--text-3); }
.muted { color: var(--text-3); font-size: 12px; }
.err { color: var(--danger); }
.trans { color: var(--trans); }
.kbd { font: 500 11px/1 ui-monospace, monospace; padding: 3px 6px; border-radius: 5px; border: 1px solid var(--border);
  border-bottom-width: 2px; color: var(--text-2); background: var(--bg-soft); }

.switch { position: relative; width: 36px; height: 20px; flex: none; appearance: none; margin: 0; cursor: pointer;
  background: var(--border-strong); border-radius: 999px; transition: background .2s; }
.switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
  background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.25); transition: transform .2s; }
.switch:checked { background: var(--accent); }
.switch:checked::after { transform: translateX(16px); }

.logo { width: 24px; height: 24px; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center;
  background: var(--grad); color: #fff; flex: none; }
.logo svg.i { width: 15px; height: 15px; stroke-width: 2.4; }

.spinner { width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--accent-soft); border-top-color: var(--accent);
  animation: st-spin .7s linear infinite; display: inline-block; vertical-align: -2px; }
@keyframes st-spin { to { transform: rotate(360deg); } }
.skeleton { height: 12px; border-radius: 6px; margin: 6px 0;
  background: linear-gradient(90deg, var(--bg-muted), var(--bg-hover), var(--bg-muted)); background-size: 200% 100%;
  animation: st-sk 1.2s ease infinite; }
@keyframes st-sk { from { background-position: 200% 0; } to { background-position: -200% 0; } }

::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 10px; border: 3px solid transparent; background-clip: content-box; }
`;

// Tạo icon SVG bằng DOM API (an toàn với Trusted Types)
function stIcon(name, size) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', 'i'); svg.setAttribute('aria-hidden', 'true');
  if (size) { svg.style.width = size + 'px'; svg.style.height = size + 'px'; }
  for (const [tag, attrs] of (ST_ICONS[name] || [])) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    svg.append(e);
  }
  return svg;
}

// Font Inter (OFL, fonts/INTER-OFL-LICENSE). @font-face phải khai báo ở document, Shadow DOM không nhận.
function stFontCSS(base) {
  const R = {"latin": "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD", "latin-ext": "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF", "vietnamese": "U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB"};
  let css = '';
  for (const sub in R) for (const w of [400, 500, 600, 700])
    css += "@font-face{font-family:'ST Inter';font-style:normal;font-display:swap;font-weight:" + w +
      ";src:url(" + base + "fonts/inter-" + sub + "-" + w + "-normal.woff2) format('woff2');unicode-range:" + R[sub] + "}";
  return css;
}

// Màu chủ đạo, chế độ sáng/tối người dùng chọn → CSS ghi đè đặt SAU ST_THEME_CSS.
// Màu phụ sinh bằng color-mix để mọi chỗ (nút, nền nhấn, chữ bản dịch, logo) đồng bộ tone.
var ST_THEME_PRESETS = {
  indigo: '#5b5bd6', blue: '#2563eb', sky: '#0284c7', teal: '#0d9488', green: '#16a34a',
  amber: '#d97706', orange: '#ea580c', rose: '#e11d48', pink: '#db2777', violet: '#7c3aed', slate: '#475569'
};
// Bộ màu: nền tối riêng (dark) + màu chủ đạo/câu đang nói/dòng dịch video. Nền sáng tự pha nhẹ màu chủ đạo.
var ST_THEME_SETS = {
  default:  { name: 'Mặc định', accent: '', live: '', ytTr: '#ffe08a', dark: null },
  ocean:    { name: 'Đại dương', accent: '#0ea5e9', live: '#67e8f9', ytTr: '#a5f3fc',
    dark: ['#0e1622', '#121c2b', '#1a2638', '#162131', '#22314a', '#2c3e5c'] },
  forest:   { name: 'Rừng xanh', accent: '#10b981', live: '#bef264', ytTr: '#bbf7d0',
    dark: ['#0e1613', '#121d18', '#1a2a22', '#16241d', '#22382c', '#2c4838'] },
  sunset:   { name: 'Hoàng hôn', accent: '#f97316', live: '#fde047', ytTr: '#fed7aa',
    dark: ['#18120e', '#1f1712', '#2c2119', '#261c15', '#3a2b1f', '#4a3727'] },
  sakura:   { name: 'Hoa anh đào', accent: '#ec4899', live: '#f9a8d4', ytTr: '#fbcfe8',
    dark: ['#181117', '#1f151d', '#2c1f29', '#261a23', '#3a2734', '#4a3242'] },
  lavender: { name: 'Oải hương', accent: '#8b5cf6', live: '#c4b5fd', ytTr: '#ddd6fe',
    dark: ['#13111c', '#181524', '#221e33', '#1d192c', '#2d2742', '#3a3354'] },
  graphite: { name: 'Than chì', accent: '#71717a', live: '#ffffff', ytTr: '#ffffff',
    dark: ['#121212', '#181818', '#242424', '#1e1e1e', '#2c2c2c', '#3a3a3a'] }
};
function stThemeOverride(s) {
  let css = '';
  if (s.themeMode === 'light') css += ':host, :root { ' + ST_LIGHT_VARS + ' }';
  if (s.themeMode === 'dark') css += ':host, :root { ' + ST_DARK_VARS + ' }';
  // nền theo bộ màu
  const set = ST_THEME_SETS[s.themePreset];
  if (set && set.dark) {
    const [bg, soft, muted, hover, border, strong] = set.dark;
    const darkBg = '--bg: ' + bg + '; --bg-soft: ' + soft + '; --bg-muted: ' + muted + '; --bg-hover: ' + hover + '; --border: ' + border + '; --border-strong: ' + strong;
    const a = set.accent;
    const lightBg = '--bg-soft: color-mix(in srgb, ' + a + ' 5%, #f7f7fb); --bg-muted: color-mix(in srgb, ' + a + ' 9%, #eef0f6); --bg-hover: color-mix(in srgb, ' + a + ' 7%, #f0f1f8); --border: color-mix(in srgb, ' + a + ' 12%, #e4e6ef)';
    if (s.themeMode === 'dark') css += ':host, :root { ' + darkBg + ' }';
    else if (s.themeMode === 'light') css += ':host, :root { ' + lightBg + ' }';
    else css += ':host, :root { ' + lightBg + ' } @media (prefers-color-scheme: dark) { :host, :root { ' + darkBg + ' } }';
  }
  const vars = [];
  const c = s.accentColor;
  if (c && /^#[0-9a-f]{6}$/i.test(c)) {
    vars.push('--accent: ' + c, '--accent-hover: color-mix(in srgb, ' + c + ' 85%, black)',
      '--accent-soft: color-mix(in srgb, ' + c + ' 15%, var(--bg))',
      '--accent-text: color-mix(in srgb, ' + c + ' 78%, var(--text))',
      '--trans: color-mix(in srgb, ' + c + ' 70%, var(--text))',
      '--grad: linear-gradient(135deg, ' + c + ', color-mix(in srgb, ' + c + ' 55%, #ec4899))');
  }
  if (s.liveColor && /^#[0-9a-f]{6}$/i.test(s.liveColor)) vars.push('--live: ' + s.liveColor);
  if (vars.length) {
    // đặt trong cả 2 nhánh để thắng media query dark
    const v = vars.join('; ');
    css += ':host, :root { ' + v + ' } @media (prefers-color-scheme: dark) { :host, :root { ' + v + ' } }';
  }
  return css;
}
