// Build the shareable design-direction page (docs/design/share/index.html)
// from template.html, filling it with the real rendered SVG assets.
// usage: node scripts/build-share-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const dir = 'docs/design/share';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const load = (p) => server.ssrLoadModule(p);
const svg = (C, props) => renderToStaticMarkup(createElement(C, props));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const { ShoeStairs } = await load('/src/components/shoes/ShoeStairs.tsx');
const castMod = await load('/src/components/characters/cast.ts');
const CAST = castMod.CAST ?? castMod.cast ?? Object.values(castMod).find(Array.isArray);
const { FrogMascot } = await load('/src/components/branding/FrogMascot.tsx');
const { NEUTRAL, FROG, MATH } = await load('/src/design/palette.ts');
const { CHARACTER_MOODS } = await load('/src/components/characters/types.ts');

// one SVG for the whole staircase, so every shoe scales by the same amount
const stair = svg(ShoeStairs, { stepPx: 40, title: '一號鞋到十號鞋排成階梯，數字越大，鞋子越長' });
const frog = svg(FrogMascot, { pose: 'wave', mood: 'happy', shoes: true, size: 300 });
const [, , vbW, vbH] = stair.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
const ar = (vbW / vbH).toFixed(3);

// what each character carries in its body (docs/design/CHARACTERS.md)
const BODY = {
  frog: '穿數鞋走在步道上，一步＝1',
  leopardCat: '身側十個斑點，排成兩排五個，像十格板',
  bear: '胸前的 V 字；布包上十個黃點，十個一包',
  pangolin: '鱗片一排淺、一排深，重複下去',
  magpie: '長尾巴五節黑白羽毛，照順序數第一到第五',
};
const bodyFor = (c) => BODY[c.id] ?? Object.entries(BODY).find(([k]) => c.id.toLowerCase().includes(k.toLowerCase()))?.[1] ?? '';
const cast = CAST.map((c) => {
  const pose = c.id === 'frog' ? 'wave' : 'stand';
  return `<article class="who"><div class="pic">${svg(c.Component, { pose, size: 220 })}</div>
<h3>${esc(c.name)}<span style="font-size:14px;color:var(--ink2);font-family:'Noto Sans TC'"> ${esc(c.species ?? '')}</span></h3>
<p class="mantra">${esc(c.mantra)}</p>
<dl><dt>身上的數學</dt><dd>${esc(bodyFor(c))}</dd><dt>個性</dt><dd>${esc(c.personality)}</dd><dt>成長點</dt><dd>${esc(c.growth)}</dd><dt>主場</dt><dd>${esc(c.home)}</dd></dl></article>`;
}).join('');

const MOOD_ZH = { default: '自然', thinking: '想一想', hint: '看這裡', happy: '發現了', listening: '在聽', stuck: '卡住了', breathe: '深呼吸' };
const moods = CHARACTER_MOODS.map((m) => `<figure>${svg(FrogMascot, { mood: m, size: 78 })}<figcaption>${MOOD_ZH[m]}</figcaption></figure>`).join('');

const SW = [
  [NEUTRAL.canvas, '背景', '低飽和、略偏冷，讓重要的東西跳出來'],
  [NEUTRAL.ink, '墨色', '文字、眼睛、數學物件外框'],
  [FROG.body, '青蛙綠', '青蛙，以及「出發」這個動作'],
  [MATH.one, '黃＝一', '一個單位，永遠是圓的'],
  [MATH.ten, '藍＝十', '一個十，永遠是長條'],
  [MATH.hundred, '珊瑚紅＝百', '一個百，永遠是方塊'],
];
const swatch = SW.map(([c, n, d]) => `<div><i style="background:${c};${c === NEUTRAL.canvas ? 'outline:1px solid #DDE3E0' : ''}"></i><strong>${n}</strong> <span class="num" style="font-size:13px;color:var(--ink2)">${c}</span><small>${d}</small></div>`).join('');

const tag = (s) => `<span class="tag ${s.startsWith('強') ? 't-strong' : s.startsWith('中') ? 't-mid' : 't-weak'}">${s}</span>`;
const RESEARCH = [
  ['線性數字桌遊能快速提升數量理解', 'Siegler & Ramani：4 次 15 分鐘；線性優於圓形；9 週後仍在', '強', '核心玩法第一名「數鞋步道」，鼓勵往上數'],
  ['依學習軌跡設計的課程效果大', 'Building Blocks 大型群集隨機試驗 g＝0.72', '強', '適性引擎照發展順序走，不只看答對率'],
  ['親子數學互動影響大', 'Bedtime Math，Science 隨機試驗 n＝587，每週約一次', '強', '家長角落「今晚的數學故事」與離線共玩'],
  ['數學焦慮 7 歲就出現，會佔用工作記憶', 'Young、Wu & Menon 2012（fMRI）', '中強', '不計時、不排名；角色示範卡住與深呼吸'],
  ['空間訓練能遷移到數學，實體教具更好', 'Hawes 等 2022：數學 g＝0.28，實體教具 g＝0.41', '中強', '規律花園＋可列印教具'],
  ['繁複的環境讓幼兒分心、學得少', 'Fisher 等 2014：離開任務 39% vs 28%，正確率 42% vs 55%', '中強', '一個畫面一個焦點，背景低飽和'],
  ['排序是影片最容易教會的邏輯技能', 'Work It Out Wombats! 隨機試驗 458 人，只有排序有效果 g＝.22', '強（只限排序）', '小劇場第一季從「一步一步來」開始'],
  ['停頓互動加重複觀看提升理解', 'Blue’s Clues 同一集連看 5 天', '中強', '每段 3–6 個「想想看」，第二次看能搶答'],
  ['點陣比大小訓練難以遷移到算術', 'Szűcs & Myers 2017 系統性回顧', '有爭議', '只當橋接，立刻配上數字與語音'],
];
const research = RESEARCH.map(([a, b, c, d]) => `<tr><td data-l="發現">${a}</td><td data-l="證據">${b}</td><td data-l="強度">${tag(c)}</td><td data-l="數鞋怎麼做">${d}</td></tr>`).join('');

const GAMES = [
  ['數鞋步道', '小青蛙', '心理數線、往上數', '擲骰子一步一步走，每步念出落點；1–10 → 1–20 → 1–100', '強'],
  ['鞋子接龍', '黑熊', '部分與整體、合成分解', '用幾雙鞋接出和五號鞋一樣長；接太短會看到缺口', '中強'],
  ['一眼看', '石虎', '速認、五和十', '螢火蟲照十格板亮一下（孩子自己按，不限時）', '中強'],
  ['聽數名裝箱', '黑熊', '中文數名 → 位值', '聽「四十二」裝 4 包十和 2 個一，再反過來', '中'],
  ['跳到荷葉', '小青蛙', '數線估計', '在數線上猜荷葉的位置，動畫顯示差多遠', '中強'],
  ['規律花園', '穿山甲', '規律、排序、空間', '接下去種什麼花？七巧板、照藍圖排，附列印版', '中強'],
  ['今晚的數學故事', '家長', '親子數學對話', '每天一則、三種難度，大人念、孩子答', '強'],
  ['兩隻手', '石虎', '手指作為數量表徵', '「一整隻手和兩根」；當過渡工具', '有爭議'],
  ['比一比', '石虎', '點陣 → 數字比大小', '先比點陣，立刻配上數字；只當橋接', '有爭議'],
  ['你怎麼想？', '藍鵲', '多種策略', '「8＋7 你怎麼想？」看不同角色的想法', '中'],
  ['數鞋小劇場', '全體', '排序、規律、分類……', '1–3 分鐘短片，3–6 個停頓，每集附家庭活動', '中強'],
];
const games = GAMES.map(([a, b, c, d, e]) => `<tr><td data-l="玩法"><strong>${a}</strong></td><td data-l="主持">${b}</td><td data-l="數學目的">${c}</td><td data-l="怎麼玩">${d}</td><td data-l="證據">${tag(e)}</td></tr>`).join('');

const ROAD = [
  ['0 基礎（本次）', '研究整理、美術方向、角色設定、角色庫與素材庫', '兩位創辦人看過並做好決定'],
  ['1 新外殼', '新色彩與字型；孩子首頁與世界地圖；家長角落；換上新素材', '4 歲孩子不靠大人、不需識字，30 秒內進入一個活動'],
  ['2 核心玩法 I', '數鞋步道、鞋子接龍、一眼看；今天的冒險；適性引擎 v2', '每個玩法有測試；5–10 位孩子試玩紀錄'],
  ['3 核心玩法 II', '聽數名裝箱、跳到荷葉、規律花園、小鎮換主持', '同上'],
  ['4 故事與親子', '小劇場第一季 6 集、今晚的數學故事、這週一起玩', '每集有停頓互動、口訣、家庭活動'],
  ['5 實測與校對', '形成性實測、注音人工校對、無障礙人工測試', '前後測；所有效果說法有依據'],
];
const road = ROAD.map(([a, b, c]) => `<tr><td data-l="階段"><strong>${a}</strong></td><td data-l="內容">${b}</td><td data-l="完成標準">${c}</td></tr>`).join('');

let html = readFileSync(`${dir}/template.html`, 'utf8');
for (const [k, v] of Object.entries({ AR: ar, STAIR: stair, FROG: frog, CAST: cast, MOODS: moods, SWATCH: swatch, RESEARCH: research, GAMES: games, ROAD: road })) {
  html = html.replace(`<!--${k}-->`, v);
}
writeFileSync(`${dir}/index.html`, html);
await server.close();
console.log('built', `${dir}/index.html`, `${(html.length / 1024).toFixed(0)} KB`);
