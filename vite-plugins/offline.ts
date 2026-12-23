// Builds the offline copy's service worker (sw.js) next to index.html.
//
// It takes src/offline/serviceWorker.js and fills in this build's list of
// files to keep on the device (precache) and a version made from their
// contents, so any change publishes a new worker and an unchanged build keeps
// the same one. Kept ahead: index.html, every JS and CSS file, pictures, the
// web app manifest and icons. Not kept ahead: font files (only those a device
// uses are kept, at runtime), the grown-ups' PDF reader (pdf.js worker, its
// chunk and character maps: kept on first use), source maps.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

const TEMPLATE = new URL('../src/offline/serviceWorker.js', import.meta.url);
const PLACEHOLDER = /^const BUILD = .*; \/\/ __MATHSHOES_BUILD__$/m;

/** Files the site needs ahead of time (paths relative to the site root). */
export function shouldPrecache(path: string): boolean {
  if (/\.map$/.test(path)) return false;
  if (/\.woff2?$/.test(path)) return false; // fonts: kept when used
  if (/^pdfjs\//.test(path) || /(^|\/)pdf\.worker[.-]/.test(path) || /(^|\/)readPdf-/.test(path)) return false; // PDF reader: kept when used
  if (path === 'sw.js' || path === '404.html') return false;
  return /\.(html|js|mjs|css|svg|png|webmanifest|json)$/.test(path);
}

function walk(dir: string, root = dir): string[] {
  let out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out = out.concat(walk(p, root));
    else out.push(relative(root, p).split('\\').join('/'));
  }
  return out;
}

export function offline(): Plugin {
  let publicDir = '';
  return {
    name: 'mathshoes-offline',
    apply: 'build',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const files = new Map<string, Uint8Array | string>();
        for (const f of Object.values(bundle)) files.set(f.fileName, f.type === 'chunk' ? f.code : f.source);
        if (publicDir) for (const p of walk(publicDir)) if (!files.has(p)) files.set(p, readFileSync(join(publicDir, p)));

        const precache = [...files.keys()].filter(shouldPrecache).sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));
        if (!precache.includes('index.html')) this.error('offline: index.html is missing from the build');

        const version = createHash('sha256');
        let bytes = 0;
        let gzipped = 0;
        for (const p of precache) {
          const content = files.get(p)!;
          version.update(p).update(content);
          const size = typeof content === 'string' ? Buffer.byteLength(content) : content.byteLength;
          bytes += size;
          if (!/\.png$/.test(p)) gzipped += gzipSync(content).byteLength;
          else gzipped += size;
        }
        const fonts = createHash('sha256')
          .update([...files.keys()].filter((p) => /\.woff2$/.test(p)).sort().join('\n'))
          .digest('hex')
          .slice(0, 12);
        const build = { version: version.digest('hex').slice(0, 16), fonts, precache };

        const template = readFileSync(TEMPLATE, 'utf8');
        if (!PLACEHOLDER.test(template)) this.error('offline: the BUILD line in serviceWorker.js was not found');
        const source = template.replace(PLACEHOLDER, `const BUILD = ${JSON.stringify(build)};`);
        this.emitFile({ type: 'asset', fileName: 'sw.js', source });
        this.info(`offline copy: ${precache.length} files kept ahead, ${(bytes / 1000).toFixed(0)} kB (${(gzipped / 1000).toFixed(0)} kB to download, gzip)`);
      },
    },
  };
}
