import { writeFileSync } from 'node:fs';
const FROG = '#91D63B', DARK = '#41682B';
const solid = (edge) => `<svg width="40" height="40" viewBox="0 0 40 40">${edge ? `<circle cx="20" cy="20" r="16" fill="${FROG}" stroke="${edge}" stroke-width="2"/>` : `<circle cx="20" cy="20" r="17" fill="${FROG}"/>`}</svg>`;
const ring = () => `<svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="15.5" fill="#fff" stroke="${DARK}" stroke-width="3"/><circle cx="20" cy="20" r="4" fill="${DARK}"/></svg>`;
const frame = (edge, grid) => `<div class="tf" style="--g:${grid}">${Array.from({ length: 10 }, (_, i) => `<span>${i < 8 ? solid(edge) : ''}</span>`).join('')}</div>`;
const row = (edge) => `<div class="row">${[0, 1, 2, 3, 4].map(() => solid(edge)).join('')}${[0, 1, 2].map(ring).join('')}</div>`;
const col = (title, sub, edge, grid, cls = '') => `<section class="${cls}"><h2>${title}</h2><p>${sub}</p>
<div class="card">${frame(edge, grid)}${row(edge)}</div>
<div class="bgcard">${row(edge)}</div>
<div class="zoom">${solid(edge).replace('width="40" height="40"', 'width="120" height="120"')}${ring().replace('width="40" height="40"', 'width="120" height="120"')}</div></section>`;
writeFileSync('docs/ball-contrast-options.html', `<!DOCTYPE html><html lang="zh-Hant-TW"><head><meta charset="utf-8"/><title>圓球對比：對照</title><style>
body{margin:0;padding:28px;background:#F5F6F3;font-family:'Noto Sans TC',system-ui,sans-serif;color:#171A16}
h1{margin:0 0 4px;font-size:24px}.lead{margin:0 0 18px;color:#5B6157}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
section{background:#fff;border:1.5px solid #E3E6DF;border-radius:20px;padding:16px}
section.now{background:#FAFAF8}
h2{margin:0;font-size:20px}section p{margin:2px 0 12px;color:#5B6157;font-size:14px;min-height:40px}
.card{background:#fff;border:1.5px solid #E1E3DE;border-radius:16px;padding:14px;display:flex;flex-direction:column;align-items:center;gap:12px}
.bgcard{background:#F5F6F3;border-radius:16px;padding:10px;margin-top:10px;display:flex;justify-content:center}
.tf{display:grid;grid-template-columns:repeat(5,52px);grid-template-rows:repeat(2,52px);border:3px solid #171A16;border-radius:10px;overflow:hidden}
.tf span{display:flex;align-items:center;justify-content:center;border-right:2px solid var(--g);border-bottom:2px solid var(--g)}
.tf span:nth-child(5n){border-right:0}.tf span:nth-child(n+6){border-bottom:0}
.row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.zoom{display:flex;gap:16px;justify-content:center;margin-top:12px}
</style></head><body>
<h1>圓球與十格板的對比：三種對照</h1>
<p class="lead">每一欄：上面是白色卡片裡的十格板（8 顆＋2 個空格）和「5 顆實心＋3 顆空心」，中間是淺灰背景上的同一排，下面是放大看邊的樣子。WCAG 要求「理解內容必需的圖形」對比至少 3:1。</p>
<div class="grid">
${col('現在', '圓球沒有邊（白底對比 1.77:1）；格線淺灰（2.3:1）', null, '#A8ACA4', 'now')}
${col('A　深綠邊', '圓球外圈 2px 深綠 #41682B（6.5:1）；格線加深（3.4:1）', DARK, '#878C82')}
${col('A2　中綠邊', '圓球外圈 2px 中綠 #5C9A2C（3.4:1，剛好通過）；格線加深（3.4:1）', '#5C9A2C', '#878C82')}
</div></body></html>`);
