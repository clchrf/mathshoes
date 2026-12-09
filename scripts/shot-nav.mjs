// Dev: header with the hamburger menu, closed and open, desktop and phone.
import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 760 } });
await p.goto('http://localhost:5174/'); await p.waitForTimeout(500);
await p.screenshot({ path: 'docs/screenshots/nav-desktop-closed.png' });
await p.locator('.menu-toggle').click(); await p.waitForTimeout(400);
await p.screenshot({ path: 'docs/screenshots/nav-desktop-open.png' });
await p.keyboard.press('Escape'); await p.waitForTimeout(100);
console.log('esc closes:', !(await p.locator('.site-nav.is-open').count()), 'focus on toggle:', await p.evaluate(() => document.activeElement?.classList.contains('menu-toggle')));
await p.locator('.menu-toggle').click(); await p.mouse.click(700, 600); await p.waitForTimeout(100);
console.log('outside click closes:', !(await p.locator('.site-nav.is-open').count()));
await p.setViewportSize({ width: 390, height: 760 });
await p.locator('.menu-toggle').click(); await p.waitForTimeout(400);
await p.screenshot({ path: 'docs/screenshots/nav-phone-open.png' });
await b.close();
