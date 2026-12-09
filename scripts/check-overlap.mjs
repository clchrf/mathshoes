// Dev check: do tappable items overlap, and does the page scroll sideways?
import { chromium } from '@playwright/test';
const [url, w, run] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: 800 } });
await p.goto(url); await p.evaluate((r) => localStorage.setItem('mathshoes:v1:explore-run', r), run); await p.reload(); await p.waitForTimeout(800);
const r = await p.evaluate(() => {
  const boxes = [...document.querySelectorAll('.item-btn')].map((e) => e.getBoundingClientRect());
  let overlaps = 0;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], c = boxes[j];
    if (a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) overlaps++;
  }
  const v = document.querySelector('.explore-task__visual');
  return { items: boxes.length, overlaps, visualW: v.clientWidth, visualScroll: v.scrollWidth > v.clientWidth, pageScroll: document.documentElement.scrollWidth > innerWidth };
});
console.log(w, JSON.stringify(r)); await b.close();
