// Dev check: lesson bottom nav fits on one line per button at phone widths.
import { chromium } from '@playwright/test';
const b = await chromium.launch();
for (const w of [320, 360, 390, 430]) {
  const p = await b.newPage({ viewport: { width: w, height: 800 } });
  await p.goto('http://localhost:5174/learn/column-add'); await p.waitForTimeout(600);
  const r = await p.evaluate(() => [...document.querySelectorAll('.lesson__nav .btn')].map((e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.left)}-${Math.round(b.right)} h${Math.round(b.height)}`; }).join(' | ') + ' sw=' + document.documentElement.scrollWidth);
  console.log(w, r);
  
  await p.close();
}
await b.close();
