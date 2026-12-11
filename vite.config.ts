/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base: set VITE_BASE=/repo-name/ when deploying to a sub-path (e.g. GitHub Pages)
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    globals: false,
    // Some tests render many pages (grown-ups corner, games); the 5s default is too tight on CI.
    testTimeout: 30000,
  },
});
