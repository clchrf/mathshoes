// 一題一頁: read the text layer of a PDF, in this browser. This module is
// only ever loaded with import() when a grown-up opens a PDF, so pdf.js
// (about 2 MB with its worker) is never part of the site's main download.
//
// Nothing leaves the device: the file is read with File.arrayBuffer() and
// handed to pdf.js as bytes. The only requests pdf.js makes are to this site
// (its worker script, and the character maps under pdfjs/cmaps/ that some
// Chinese PDFs need), which the Content Security Policy allows (script-src
// and connect-src 'self'). The legacy build is used because it also runs on
// older tablets (it brings its own small polyfills).
import { getDocument, GlobalWorkerOptions, VerbosityLevel } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { documentText, pageText, type PdfTextItem } from '../../engine/onepage/pdfLines';

GlobalWorkerOptions.workerSrc = workerUrl;

/** Where the build (and the dev server) serve pdf.js's character maps; see vite.config.ts. */
export const cMapUrl = () => new URL(`${import.meta.env.BASE_URL}pdfjs/cmaps/`, window.location.href).href;

/** Bigger files are refused before reading (a worksheet is far smaller). */
export const MAX_PDF_BYTES = 40 * 1024 * 1024;
/** Only the first pages are read. */
export const MAX_PDF_PAGES = 60;

export interface PdfResult {
  text: string;
  pages: number;
  /** pages read (≤ MAX_PDF_PAGES) */
  read: number;
}

export async function readPdfText(data: ArrayBuffer): Promise<PdfResult> {
  const task = getDocument({
    data: new Uint8Array(data),
    cMapUrl: cMapUrl(),
    cMapPacked: true,
    // Text only: no fonts are installed in the page, no WebAssembly image
    // decoders (the CSP has no 'wasm-unsafe-eval'), no forms or scripts.
    disableFontFace: true,
    useSystemFonts: false,
    useWasm: false,
    enableXfa: false,
    isOffscreenCanvasSupported: false,
    isImageDecoderSupported: false,
    verbosity: VerbosityLevel.ERRORS,
  });
  const doc = await task.promise;
  try {
    const read = Math.min(doc.numPages, MAX_PDF_PAGES);
    const pages: string[] = [];
    for (let n = 1; n <= read; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const items: PdfTextItem[] = [];
      for (const it of content.items) {
        if (!('str' in it)) continue;
        const [, , c, d, x, y] = it.transform as number[];
        items.push({ str: it.str, x, y, width: it.width, height: it.height || Math.hypot(c, d) });
      }
      pages.push(pageText(items, n));
      page.cleanup();
    }
    return { text: documentText(pages), pages: doc.numPages, read };
  } finally {
    await task.destroy();
  }
}
