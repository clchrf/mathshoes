// Dev: original dinosaur-fossil sketches (flat, no outlines, bones set in a stone slab).
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BONE = '#F3E9D7';
const PAL = {
  brown: { slab: '#8B6A4F', hole: '#6F523B' },
  dark: { slab: '#2B2F28', hole: '#1C1F1A' },
};
const line = (pts, w, c = BONE) => `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const spine = (d, w = 9) => `<path d="${d}" fill="none" stroke="${BONE}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="3 ${w + 4}"/>`;
const curve = (d, w) => `<path d="${d}" fill="none" stroke="${BONE}" stroke-width="${w}" stroke-linecap="round"/>`;

function trex(p) {
  return `
  <path d="M26 118C18 96 30 70 62 66C84 64 104 58 124 44C140 26 168 16 196 20C220 24 232 44 226 64C222 80 206 88 190 90C196 112 192 146 176 160C160 172 132 170 116 160C98 170 56 170 38 156C30 148 30 132 26 118Z" fill="${p.slab}"/>
  <path d="M148 46C148 32 166 24 188 26C208 28 218 38 216 50C214 58 204 61 192 61L170 64C158 65 148 58 148 46Z" fill="${BONE}"/>
  <circle cx="170" cy="42" r="7.5" fill="${p.hole}"/>
  <ellipse cx="205" cy="37" rx="3.5" ry="2.5" fill="${p.hole}"/>
  <path d="M160 68L200 65C207 65 209 71 203 74L170 78C160 79 155 72 160 68Z" fill="${BONE}"/>
  ${line([[150, 62], [140, 70], [132, 76]], 9)}
  ${spine('M128 80C110 88 90 92 70 96C52 100 40 106 30 112', 10)}
  ${[0, 1, 2, 3].map((i) => curve(`M${122 - i * 11} ${84 + i * 2}C${124 - i * 11} ${96 + i * 2} ${118 - i * 11} ${106 + i * 2} ${110 - i * 11} ${112 + i}`, 6)).join('')}
  <ellipse cx="80" cy="98" rx="15" ry="9" fill="${BONE}"/>
  ${line([[72, 104], [64, 126], [72, 146]], 9)}
  ${line([[72, 149], [88, 151]], 7)}
  ${line([[88, 104], [102, 124], [96, 146]], 11)}
  ${line([[96, 149], [116, 151]], 8)}
  ${line([[136, 86], [144, 96], [152, 94]], 5)}`;
}

function longneck(p) {
  return `
  <path d="M14 120C10 104 26 92 52 90C70 76 96 70 120 72C140 58 150 34 170 22C190 12 214 16 222 32C228 46 216 56 202 56C190 74 178 92 172 104C178 124 172 150 156 158C132 166 108 160 92 156C70 164 30 160 20 146C16 138 16 128 14 120Z" fill="${p.slab}"/>
  <path d="M196 26C206 22 218 26 218 36C218 44 208 47 198 44L188 40C184 34 188 28 196 26Z" fill="${BONE}"/>
  <circle cx="204" cy="33" r="4" fill="${p.hole}"/>
  ${spine('M188 42C174 50 164 62 156 76C150 86 144 92 136 96', 9)}
  ${spine('M132 98C112 92 92 92 70 98C50 104 34 112 20 126', 10)}
  ${[0, 1, 2, 3, 4].map((i) => curve(`M${124 - i * 12} ${96 - (i < 3 ? i : 4 - i)}C${126 - i * 12} ${110} ${120 - i * 12} ${120} ${112 - i * 12} ${124}`, 6)).join('')}
  ${line([[124, 112], [128, 136], [124, 154]], 10)}
  ${line([[110, 114], [106, 136], [110, 154]], 9)}
  ${line([[72, 108], [76, 134], [72, 152]], 10)}
  ${line([[60, 110], [56, 134], [60, 152]], 9)}`;
}

function trike(p) {
  const bumps = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (0.55 + i * 0.125);
    return `<circle cx="${88 + Math.cos(a) * 56}" cy="${88 + Math.sin(a) * 56}" r="8" fill="${BONE}"/>`;
  }).join('');
  return `
  <path d="M24 92C20 50 50 18 92 16C128 14 156 30 176 52C200 64 226 92 228 120C230 148 208 166 176 164C150 170 112 166 82 160C46 154 26 126 24 92Z" fill="${p.slab}"/>
  <circle cx="88" cy="88" r="56" fill="${BONE}"/>${bumps}
  <path d="M112 84C134 66 170 72 186 100L204 114C210 120 206 130 196 130L170 128C154 140 128 140 114 128Z" fill="${BONE}"/>
  <path d="M110 40C100 76 102 108 118 136" fill="none" stroke="${p.slab}" stroke-width="5" stroke-linecap="round"/>
  <path d="M200 114L218 124L200 132Z" fill="${BONE}" stroke="${BONE}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M140 82C156 62 176 46 198 38C186 56 168 76 152 92Z" fill="${BONE}"/>
  <path d="M128 84C138 62 152 44 170 32C162 52 150 72 140 90Z" fill="${BONE}"/>
  <path d="M184 102L194 86L194 108Z" fill="${BONE}" stroke="${BONE}" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="156" cy="102" r="7" fill="${p.hole}"/>
  <path d="M176 122L196 124" stroke="${p.hole}" stroke-width="3" stroke-linecap="round"/>`;
}

function stego(p) {
  const plates = [[60, 74], [80, 60], [102, 52], [124, 54], [146, 64]];
  return `
  <path d="M18 116C12 96 30 76 52 64C78 40 120 30 154 44C176 52 196 70 214 86C228 98 224 116 208 120C204 140 190 158 168 162C140 168 104 166 80 160C54 166 26 154 22 138C20 130 20 122 18 116Z" fill="${p.slab}"/>
  ${plates.map(([x, y]) => `<path d="M${x - 12} ${y + 22}L${x} ${y - 6}L${x + 12} ${y + 22}Z" fill="${BONE}" stroke="${BONE}" stroke-width="6" stroke-linejoin="round"/>`).join('')}
  ${spine('M200 100C186 92 168 88 150 88C120 86 90 88 66 94C48 98 34 106 24 116', 10)}
  <path d="M196 94C206 90 216 94 218 102C218 108 210 110 202 108Z" fill="${BONE}"/>
  <circle cx="208" cy="99" r="3" fill="${p.hole}"/>
  ${line([[30, 110], [20, 96]], 6)}${line([[36, 106], [30, 90]], 6)}
  ${[0, 1, 2, 3].map((i) => curve(`M${138 - i * 16} ${92}C${140 - i * 16} ${104} ${134 - i * 16} ${114} ${126 - i * 16} ${118}`, 6)).join('')}
  ${line([[146, 100], [150, 126], [146, 150]], 10)}
  ${line([[90, 104], [86, 128], [92, 150]], 10)}`;
}

function digging() {
  // how a dig could look in the game: some bones still under dirt
  const p = PAL.brown;
  return `${trex(p)}
  <path d="M64 120C66 104 86 100 100 106C116 104 126 118 120 132C122 148 100 156 86 150C68 152 58 136 64 120Z" fill="#5E4633"/>
  <path d="M150 38C152 22 176 16 192 22C210 20 222 34 216 48C218 62 196 68 182 62C162 66 146 54 150 38Z" fill="#5E4633"/>
  ${[[176, 34], [196, 50], [164, 46], [88, 122], [104, 138], [78, 136]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#4A3727"/>`).join('')}`;
}

const OPTIONS = [
  { name: '暴龍', note: '棕色石板、米白骨頭（參考圖的感覺）', svg: trex(PAL.brown) },
  { name: '長頸龍', note: '脖子長長的，四隻腳', svg: longneck(PAL.brown) },
  { name: '三角龍頭骨', note: '大頭盾、三根角', svg: trike(PAL.brown) },
  { name: '劍龍', note: '背上一排骨板、尾巴有刺', svg: stego(PAL.brown) },
  { name: '暴龍・深色石板', note: '跟太空任務一樣的深色，比較酷', svg: trex(PAL.dark) },
  { name: '遊戲裡挖掘中', note: '深色的土蓋住骨頭，按「刷一刷」把土清掉，再數骨頭', svg: digging() },
];

const html = `<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8"><style>
body{margin:0;background:#F5F6F3;font-family:Poppins,'Microsoft JhengHei',sans-serif;color:#171A16;padding:28px}
h1{margin:0 0 4px;font-size:26px}p.sub{margin:0 0 20px;color:#4a4f47;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(3,380px);gap:20px}
.card{background:#fff;border:1.5px solid #dfe2da;border-radius:22px;padding:16px}
.hd{display:flex;align-items:center;gap:8px;margin-bottom:6px}.num{width:30px;height:30px;border-radius:50%;background:#171A16;color:#fff;display:grid;place-items:center;font-weight:800}
.nm{font-size:20px;font-weight:900}.note{color:#4a4f47;font-weight:700;font-size:14px;margin:6px 0 0}
svg{width:100%;height:auto;display:block}
</style><h1>恐龍化石草圖</h1><p class="sub">原創造型：平塗、沒有黑框，骨頭嵌在石板裡。骨頭和石板的對比約 4:1，石板和白色背景約 5:1。</p>
<div class="grid">${OPTIONS.map((o, i) => `<section class="card"><div class="hd"><span class="num">${i + 1}</span><span class="nm">${o.name}</span></div><svg viewBox="0 0 240 180">${o.svg}</svg><p class="note">${o.note}</p></section>`).join('')}</div></html>`;
writeFileSync('docs/fossil-options.html', html);
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: 1 });
await pg.goto('file://' + process.cwd().replace(/\\/g, '/') + '/docs/fossil-options.html');
await pg.screenshot({ path: 'docs/screenshots/fossil-options.png', fullPage: true });
await b.close();
console.log('ok');
