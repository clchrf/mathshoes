/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { leanFonts } from './vite-plugins/fonts.ts';
import { offline } from './vite-plugins/offline.ts';
import { shellChunk } from './vite-plugins/chunks.ts';
import { BROWSER_TARGET, containerFallback } from './vite-plugins/oldBrowsers.ts';
import { bootScreen } from './vite-plugins/bootScreen.ts';

// Content Security Policy for the published site. GitHub Pages cannot send
// headers, so it goes in a <meta> tag, and only in the production build (the
// dev server injects inline scripts/styles for hot reload). The site loads
// nothing from other origins: no fonts CDN, no analytics, no ads.
// Inline style attributes set by React through the DOM are not blocked by
// style-src; fonts and small images may be data: URLs inside the CSS bundle.
export const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self' data:",
  "img-src 'self' data:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ');

function securityMeta(): Plugin {
  return {
    name: 'mathshoes-security-meta',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
  };
}

// 一題一頁 reads PDFs in the browser with pdf.js. Chinese PDFs whose fonts use
// Adobe's predefined character maps need those maps to extract text. They
// are served from the site itself (pdfjs/cmaps/), never from another host:
// copied into the build, and served from node_modules by the dev server.
const CMAPS_DIR = fileURLToPath(new URL('./node_modules/pdfjs-dist/cmaps/', import.meta.url));
const CMAPS_PATH = 'pdfjs/cmaps/';

function pdfjsCmaps(): Plugin {
  const files = () => readdirSync(CMAPS_DIR).filter((f) => /^[\w.-]+$/.test(f));
  return {
    name: 'mathshoes-pdfjs-cmaps',
    configureServer(server) {
      server.middlewares.use(`${server.config.base}${CMAPS_PATH}`, (req, res, next) => {
        const name = (req.url ?? '').split('?')[0].replace(/^\//, '');
        if (!files().includes(name)) return next();
        res.setHeader('Content-Type', name.endsWith('.bcmap') ? 'application/octet-stream' : 'text/plain');
        res.end(readFileSync(CMAPS_DIR + name));
      });
    },
    generateBundle() {
      for (const name of files()) this.emitFile({ type: 'asset', fileName: CMAPS_PATH + name, source: readFileSync(CMAPS_DIR + name) });
    },
  };
}

// The site version a grown-up's 意見回饋 letter names: the build date (Taiwan
// time) and the short git commit when there is one (GitHub Actions gives
// GITHUB_SHA; a local build asks git). Without git it is the date alone.
export function buildId(now = new Date()): string {
  let date: string;
  try {
    date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    date = now.toISOString().slice(0, 10);
  }
  let commit = (process.env.GITHUB_SHA ?? '').slice(0, 7);
  if (!commit) {
    try {
      commit = execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'], cwd: fileURLToPath(new URL('.', import.meta.url)) })
        .toString()
        .trim();
    } catch {
      commit = '';
    }
  }
  return /^[0-9a-f]{7,40}$/.test(commit) ? `${date} ${commit}` : date;
}

// base: set VITE_BASE=/repo-name/ when deploying to a sub-path (e.g. GitHub Pages)
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), securityMeta(), pdfjsCmaps(), leanFonts(), offline(), bootScreen()],
  // read only by src/features/feedback/buildInfo.ts
  define: { __MATHSHOES_BUILD__: JSON.stringify(buildId()) },
  build: {
    // old phones (iOS 15, older Chrome): see vite-plugins/oldBrowsers.ts
    target: BROWSER_TARGET,
    // Never inline font files into the CSS: a page downloads only the font
    // slices it shows (see vite-plugins/fonts.ts). Other small assets as usual.
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    // stable file names across deploys: an update downloads only what changed (vite-plugins/chunks.ts)
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: shellChunk() }] } } },
  },
  // phone layouts for browsers without container queries (vite-plugins/oldBrowsers.ts)
  css: { postcss: { plugins: [containerFallback()] } },
  // pdf.js is imported only when a PDF is opened; prebundle it at start so the
  // dev server does not reload the page the first time that happens.
  optimizeDeps: { include: ['pdfjs-dist/legacy/build/pdf.mjs'] },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    globals: false,
    // Some tests render many pages (grown-ups corner, games; the answer-leak
    // checks render every rung with every hint): about 15s on an idle machine,
    // 35s+ on a busy one, so the 5s default is far too tight.
    testTimeout: 90000,
  },
});
