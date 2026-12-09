// Dev: capture the places that use the full-body frog.
import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1.5 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const shot = async (url, sel, name) => { await p.goto('http://localhost:5174' + url); await p.waitForTimeout(700); await p.locator(sel).first().screenshot({ path: `docs/screenshots/frog-${name}.png` }); };
await p.goto('http://localhost:5174/'); await p.evaluate(() => localStorage.clear());
await shot('/', '.home__welcome', 'home');
await shot('/explore', '.explore-intro', 'explore');
await shot('/design', '#ds-brand >> xpath=..', 'design');
await shot('/about', 'main', 'about');
console.log('errors', JSON.stringify(errs));
await b.close();
