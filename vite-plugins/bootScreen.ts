// The first screen (index.html's boot block, public/boot.css) must show while
// the site's own stylesheet is still downloading. A normal stylesheet link
// blocks the whole page from being drawn (on a slow phone network the screen
// stayed blank for about 5 seconds), so in the build the site's stylesheets
// are fetched without blocking (rel="preload") and marked; the site turns them
// on and waits for them before it replaces the first screen
// (src/app/mainStyles.ts), so nothing is ever shown unstyled.
import type { Plugin } from 'vite';

const STYLESHEET = /<link rel="stylesheet" crossorigin href="([^"]+\.css)">/g;

/** `<link rel="stylesheet" crossorigin href="/assets/x.css">` → a non-blocking preload the site turns on itself */
export function deferStylesheets(html: string): string {
  return html.replace(STYLESHEET, (_, href: string) => `<link rel="preload" as="style" crossorigin href="${href}" data-main-css>`);
}

export function bootScreen(): Plugin {
  return {
    name: 'mathshoes-boot-screen',
    apply: 'build',
    transformIndexHtml: { order: 'post', handler: deferStylesheets },
  };
}
