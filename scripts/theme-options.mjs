// Dev: draw five game-theme mockups (same controls in every theme) and screenshot them.
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const INK = '#171A16', G = '#91D63B', MID = '#5C9A2C', SOFT = '#EAF5DB', GREY = '#ECEEE9', LINE = '#878C82';
const t = (x, y, s, size = 14, fill = INK, anchor = 'middle', w = 800) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}" font-family="Poppins, 'Microsoft JhengHei', sans-serif">${s}</text>`;
const ball = (x, y, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${G}" stroke="${MID}" stroke-width="2"/>`;
const bone = (x, y, rot = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><rect x="-13" y="-4" width="26" height="8" fill="#fff" stroke="${INK}" stroke-width="2.2"/><circle cx="-14" cy="-4.5" r="5" fill="#fff" stroke="${INK}" stroke-width="2.2"/><circle cx="-14" cy="4.5" r="5" fill="#fff" stroke="${INK}" stroke-width="2.2"/><circle cx="14" cy="-4.5" r="5" fill="#fff" stroke="${INK}" stroke-width="2.2"/><circle cx="14" cy="4.5" r="5" fill="#fff" stroke="${INK}" stroke-width="2.2"/><rect x="-12" y="-2.6" width="24" height="5.2" fill="#fff"/></g>`;

// ── scenes (viewBox 0 0 320 220) ──
const space = (() => {
  let s = `<rect width="320" height="220" rx="14" fill="${INK}"/>`;
  [[80, 30], [100, 18], [140, 50], [280, 26], [250, 70], [300, 120], [20, 110], [120, 150]].forEach(([x, y]) => (s += `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`));
  // altitude line
  s += `<line x1="44" y1="200" x2="44" y2="30" stroke="#fff" stroke-width="2.5"/>`;
  for (let i = 0; i <= 5; i++) { const y = 200 - i * 34; s += `<line x1="38" y1="${y}" x2="50" y2="${y}" stroke="#fff" stroke-width="2.5"/>` + t(26, y + 5, i * 10, 12, '#fff'); }
  // rocket
  s += `<g transform="translate(150 40)"><path d="M20 0C38 18 42 60 38 112H2C-2 60 2 18 20 0Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="20" cy="44" r="10" fill="${G}" stroke="${INK}" stroke-width="2.5"/><path d="M2 84L-14 116H2ZM38 84L54 116H38Z" fill="${G}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 116h20l-4 18h-12Z" fill="${GREY}" stroke="${INK}" stroke-width="2.5"/></g>`;
  // fuel tank = ten frame (2 x 5, filled bottom-up)
  s += `<rect x="226" y="40" width="64" height="150" rx="8" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) {
    const idx = r * 2 + c, x = 236 + c * 24, y = 168 - r * 28;
    s += `<rect x="${x - 2}" y="${y - 12}" width="24" height="24" fill="none" stroke="${LINE}" stroke-width="1.5"/>`;
    if (idx < 7) s += ball(x + 10, y, 8);
  }
  s += t(258, 208, '燃料', 13, '#fff');
  return s;
})();

const spy = (() => {
  let s = `<rect width="320" height="220" rx="14" fill="${INK}"/>`;
  s += `<rect x="18" y="28" width="140" height="164" rx="12" fill="${GREY}" stroke="#fff" stroke-width="2.5"/><rect x="34" y="48" width="108" height="56" rx="8" fill="${INK}"/>`;
  s += t(66, 88, '4', 34, G) + t(110, 88, '?', 34, G);
  s += `<circle cx="88" cy="150" r="24" fill="#fff" stroke="${INK}" stroke-width="2.5"/><line x1="88" y1="150" x2="88" y2="132" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  ['比 47 大', '比 52 小', '是雙數'].forEach((c, i) => { const y = 36 + i * 58; s += `<rect x="176" y="${y}" width="128" height="44" rx="8" fill="#fff" stroke="${G}" stroke-width="2.5"/>` + t(240, y + 29, c, 18); });
  return s;
})();

const robot = (() => {
  let s = `<rect width="320" height="220" rx="14" fill="#fff" stroke="${GREY}" stroke-width="2"/>`;
  ['前進 5', '前進 5'].forEach((c, i) => (s += `<rect x="${18 + i * 82}" y="16" width="74" height="34" rx="8" fill="${SOFT}" stroke="${INK}" stroke-width="2"/>` + t(55 + i * 82, 39, c, 14)));
  s += `<rect x="182" y="16" width="74" height="34" rx="8" fill="#fff" stroke="${LINE}" stroke-width="2" stroke-dasharray="5 4"/>` + t(219, 39, '?', 16, LINE);
  s += `<line x1="16" y1="170" x2="304" y2="170" stroke="${INK}" stroke-width="3"/>`;
  for (let i = 0; i <= 20; i++) { const x = 20 + i * 14; s += `<line x1="${x}" y1="${i % 5 ? 164 : 160}" x2="${x}" y2="${i % 5 ? 176 : 180}" stroke="${INK}" stroke-width="2"/>`; if ([0, 3, 5, 11, 15, 20].includes(i)) s += t(x, 198, i, 12, i === 11 ? MID : INK); }
  // robot at 3 (x=62), target flag at 11 (x=174)
  s += `<g transform="translate(46 98)"><line x1="16" y1="0" x2="16" y2="-10" stroke="${INK}" stroke-width="2.5"/><circle cx="16" cy="-12" r="4" fill="${G}" stroke="${INK}" stroke-width="2"/><rect x="0" y="0" width="32" height="26" rx="7" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="10" cy="13" r="4" fill="${G}"/><circle cx="22" cy="13" r="4" fill="${G}"/><rect x="4" y="30" width="24" height="24" rx="5" fill="${G}" stroke="${INK}" stroke-width="2.5"/></g>`;
  s += `<line x1="174" y1="164" x2="174" y2="112" stroke="${INK}" stroke-width="2.5"/><path d="M174 112h24l-6 8 6 8h-24Z" fill="${G}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
  return s;
})();

const dino = (() => {
  let s = `<rect width="320" height="220" rx="14" fill="#E2DCCB"/>`;
  [[40, 60], [110, 40], [60, 120], [140, 100], [36, 180], [120, 170]].forEach(([x, y], i) => (s += bone(x, y, [-20, 15, 35, -10, 5, -30][i])));
  s += `<path d="M10 82Q60 70 170 90M10 145Q80 135 170 150" stroke="#C9C0A8" stroke-width="3" fill="none"/>`;
  s += `<rect x="192" y="34" width="112" height="152" rx="8" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) {
    const idx = r * 2 + c, x = 202 + c * 48, y = 44 + r * 28;
    s += `<rect x="${x}" y="${y}" width="44" height="26" fill="none" stroke="${LINE}" stroke-width="1.5"/>`;
    if (idx < 4) s += bone(x + 22, y + 13, 0, 0.62);
  }
  s += t(248, 206, '化石箱', 13);
  return s;
})();

const metro = (() => {
  let s = `<rect width="320" height="220" rx="14" fill="#fff" stroke="${GREY}" stroke-width="2"/>`;
  s += `<rect x="186" y="14" width="120" height="40" rx="8" fill="${INK}"/>` + t(246, 40, '上車 3 人', 16, G);
  s += `<line x1="10" y1="186" x2="310" y2="186" stroke="${INK}" stroke-width="3"/><line x1="10" y1="194" x2="310" y2="194" stroke="${LINE}" stroke-width="2" stroke-dasharray="10 6"/>`;
  [0, 1].forEach((car) => {
    const x0 = 16 + car * 150;
    s += `<rect x="${x0}" y="72" width="140" height="106" rx="14" fill="#fff" stroke="${INK}" stroke-width="2.5"/><rect x="${x0}" y="150" width="140" height="10" fill="${G}"/>`;
    for (let i = 0; i < 10; i++) {
      const cx = x0 + 22 + (i % 5) * 24, cy = 96 + Math.floor(i / 5) * 28;
      const filled = car === 0 || i < 4;
      s += filled ? ball(cx, cy, 9) : `<circle cx="${cx}" cy="${cy}" r="9" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="3 3"/>`;
    }
    s += `<circle cx="${x0 + 30}" cy="182" r="7" fill="${INK}"/><circle cx="${x0 + 110}" cy="182" r="7" fill="${INK}"/>`;
  });
  return s;
})();

// ── shared controls (identical structure in every theme) ──
const stepper = (label, v) => `<div class="stp"><span class="stp__l">${label}</span><div class="stp__row"><b class="b sq">－</b><span class="v">${v}</span><b class="b sq">＋</b></div></div>`;
const choices = (nums) => `<div class="chs">${nums.map((n) => `<b class="b ch">${n}</b>`).join('')}</div>`;
const bottom = (go) => `<div class="bot"><b class="b ghost">↶ 重新選</b><b class="b pri">✓ ${go}</b></div>`;

const THEMES = [
  { name: '太空任務', tag: '湊十・直的數線', look: 'dark', scene: space, task: '火箭要剛好 10 格燃料才能發射。還要加幾格？', ctl: stepper('加燃料', 3), go: '發射' },
  { name: '密碼特務', tag: '比大小・位值', look: 'dark', scene: spy, task: '看線索，猜出保險箱的密碼。', ctl: `<div class="pair">${stepper('十位', 4)}${stepper('個位', 8)}</div>`, go: '開鎖' },
  { name: '機器人工廠', tag: '數線加減・指令', look: 'light', scene: robot, task: '再加一個指令，讓機器人剛好走到 11。', ctl: `<div class="chs">${['後退 1', '前進 1', '前進 2', '前進 5'].map((c) => `<b class="b ch sm">${c}</b>`).join('')}</div>`, go: '執行' },
  { name: '恐龍化石挖掘', tag: '數數・十格結構', look: 'light', scene: dino, task: '把骨頭放進化石箱。一共挖到幾根？', ctl: choices([9, 10, 11]), go: '確定' },
  { name: '捷運調度員', tag: '加減・進位', look: 'light', scene: metro, task: '這一站上車 3 人。上車後，車上一共有幾人？', ctl: choices([16, 17, 18]), go: '確定' },
];

const html = `<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8"><style>
body{margin:0;background:#F5F6F3;font-family:Poppins,'Microsoft JhengHei',sans-serif;color:${INK};padding:28px}
h1{margin:0 0 4px;font-size:26px} p.sub{margin:0 0 22px;color:#4a4f47;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(5,350px);gap:20px}
.card{background:#fff;border:1.5px solid #dfe2da;border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:12px}
.hd{display:flex;align-items:center;gap:8px}.num{width:30px;height:30px;border-radius:50%;background:${INK};color:#fff;display:grid;place-items:center;font-weight:800}
.nm{font-size:21px;font-weight:900}.tg{margin-left:auto;background:${GREY};border-radius:99px;padding:3px 10px;font-size:13px;font-weight:700}
svg{width:100%;height:auto;display:block}
.task{background:${SOFT};border-radius:14px;padding:10px 12px;font-weight:800;font-size:16px;line-height:1.45;min-height:48px}
.b{display:inline-grid;place-items:center;min-height:48px;border-radius:99px;font-weight:800;font-size:16px;background:${GREY};padding:0 16px}
.sq{width:48px;padding:0;font-size:22px}.v{min-width:44px;text-align:center;font-size:26px;font-weight:900}
.stp{display:flex;flex-direction:column;align-items:center;gap:4px}.stp__l{font-weight:800;font-size:14px}.stp__row{display:flex;align-items:center;gap:8px}
.pair{display:flex;justify-content:space-around}
.chs{display:flex;gap:8px;justify-content:center}.ch{flex:1;border-radius:14px;background:#fff;border:2px solid #d5d8d0;font-size:24px}.ch.sm{font-size:14px;padding:0 4px}
.bot{display:flex;justify-content:space-between;margin-top:auto}.ghost{background:#fff;border:2px solid #d5d8d0}.pri{background:${G}}
.look{font-size:12px;color:#4a4f47;font-weight:700}
</style><h1>遊戲主題草圖：選你喜歡的</h1><p class="sub">五個主題用同一套操作：看任務 → 按鈕調整（減少在左、增加在右）→ 選好再確定。正式版所有中文都會有注音、可點擊朗讀。</p>
<div class="grid">${THEMES.map((th, i) => `<section class="card"><div class="hd"><span class="num">${i + 1}</span><span class="nm">${th.name}</span><span class="tg">${th.tag}</span></div>
<svg viewBox="0 0 320 220">${th.scene}</svg><div class="task">${th.task}</div>${th.ctl}${bottom(th.go)}</section>`).join('')}</div></html>`;
writeFileSync('docs/theme-options.html', html);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1900, height: 800 }, deviceScaleFactor: 1 });
await p.goto('file://' + process.cwd().replace(/\\/g, '/') + '/docs/theme-options.html');
await p.waitForTimeout(300);
await p.screenshot({ path: 'docs/screenshots/theme-options.png', fullPage: true });
await b.close();
console.log('ok');
