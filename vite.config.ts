/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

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

// base: set VITE_BASE=/repo-name/ when deploying to a sub-path (e.g. GitHub Pages)
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), securityMeta()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    globals: false,
    // Some tests render many pages (grown-ups corner, games); the 5s default is too tight on CI.
    testTimeout: 30000,
  },
});
