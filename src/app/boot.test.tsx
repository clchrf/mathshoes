// The first screen (index.html, between boot:start and boot:end) is plain
// HTML, because it shows before the site's code arrives. Its text still comes
// from <Zh>, so the zhuyin is the site's own: this test makes the markup and
// checks that index.html has exactly it.
//   UPDATE_BOOT=1 npx vitest run src/app/boot.test.tsx   (writes it into index.html)
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Zh } from '../components/zhuyin/ZhuyinText';
import { missingReadings } from '../components/zhuyin/annotate';
import { SettingsProvider } from '../features/settings/SettingsContext';

export const BOOT_TEXT = {
  wait: '準備中……',
  slow: '網路比較慢，請再等一下。',
  old: '這個瀏覽器太舊了，打不開數鞋。請大人幫忙更新，或換一個瀏覽器。',
  noScript: '要打開 JavaScript 才能玩數鞋。',
};

const zh = (text: string) => renderToStaticMarkup(<SettingsProvider><Zh>{text}</Zh></SettingsProvider>);

/** The first screen: the frog, 準備中……, and two notes that public/boot.js may show. */
export function bootMarkup(): string {
  const lines = [
    '<div id="boot" class="boot">',
    '  <img class="boot__frog" src="/favicon.svg?v=2" alt="" width="96" height="96" />',
    '  <div class="boot__card" role="status">',
    `    <p id="boot-wait">${zh(BOOT_TEXT.wait)}</p>`,
    `    <p id="boot-slow" class="boot__small" hidden>${zh(BOOT_TEXT.slow)}</p>`,
    `    <p id="boot-old" hidden>${zh(BOOT_TEXT.old)}</p>`,
    `    <noscript><p>${zh(BOOT_TEXT.noScript)}</p></noscript>`,
    '  </div>',
    '</div>',
  ];
  return lines.map((l) => `      ${l}`).join('\n');
}

const raw = (path: string) =>
  (import.meta.glob(['/index.html', '/public/boot.css'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>)[path];
// \r?\n: a Windows checkout may turn the line ends into CRLF
const BLOCK = /(<!-- boot:start[^\r\n]*-->\r?\n)([\s\S]*?)(?:\r?\n)?[ \t]*(<!-- boot:end -->)/;

describe('the first screen', () => {
  it('every character has a reading', () => {
    expect(Object.values(BOOT_TEXT).flatMap((t) => missingReadings(t))).toEqual([]);
  });

  it('index.html has the markup made from <Zh>', async () => {
    const html = raw('/index.html').replace(/\r\n/g, '\n');
    expect(html).toMatch(BLOCK);
    let now = html;
    if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.UPDATE_BOOT) {
      // node only (the test runner): write the block into index.html
      const fs = await import(/* @vite-ignore */ ['node', 'fs'].join(':'));
      const cwd = (globalThis as unknown as { process: { cwd(): string } }).process.cwd();
      now = html.replace(BLOCK, (_: string, a: string, __: string, c: string) => `${a}${bootMarkup()}\n      ${c}`);
      fs.writeFileSync(`${cwd}/index.html`, now);
    }
    expect(now.match(BLOCK)![2].replace(/\r\n/g, '\n')).toBe(bootMarkup());
  });

  it('nothing on it moves, and its script and style come from this site', () => {
    const css = raw('/public/boot.css');
    expect(css).not.toMatch(/animation|transition|@keyframes/);
    const html = raw('/index.html').replace(/\r\n/g, '\n');
    expect(html).toContain('<link rel="stylesheet" href="/boot.css" />');
    expect(html).toContain('<script src="/boot.js" defer></script>');
  });
});
