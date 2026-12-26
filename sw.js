// Offline support: keeps every app file on this device so the app opens without internet.
// Built by tools/build_sw.py for version 20261226b. Questions, the handbook and uploaded packs live in IndexedDB, not here.
const CACHE = 'fepe-20261226b';
const FILES = [
"./",
"index.html",
"LICENSE",
"manifest.webmanifest",
"icon-180.png",
"icon-192.png",
"icon-512.png",
"style.css?v=20261226b",
"texts.js?v=20261226b",
"calc.js?v=20261226b",
"app.js?v=20261226b",
"handbook.js?v=20261226b",
"exams/registry.js?v=20261226b",
"exams/fe-civil/figs1.js?v=20261226b",
"exams/fe-civil/figs3.js?v=20261226b",
"exams/fe-civil/mock1.js?v=20261226b",
"exams/fe-civil/mock3.js?v=20261226b",
"vendor/katex/LICENSE",
"vendor/katex/katex.min.css",
"vendor/katex/fonts/KaTeX_AMS-Regular.woff2",
"vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2",
"vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2",
"vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2",
"vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2",
"vendor/katex/fonts/KaTeX_Main-Bold.woff2",
"vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2",
"vendor/katex/fonts/KaTeX_Main-Italic.woff2",
"vendor/katex/fonts/KaTeX_Main-Regular.woff2",
"vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2",
"vendor/katex/fonts/KaTeX_Math-Italic.woff2",
"vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2",
"vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2",
"vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2",
"vendor/katex/fonts/KaTeX_Script-Regular.woff2",
"vendor/katex/fonts/KaTeX_Size1-Regular.woff2",
"vendor/katex/fonts/KaTeX_Size2-Regular.woff2",
"vendor/katex/fonts/KaTeX_Size3-Regular.woff2",
"vendor/katex/fonts/KaTeX_Size4-Regular.woff2",
"vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2",
"vendor/pdfjs/LICENSE",
"vendor/pdfjs/pdf.min.mjs",
"vendor/pdfjs/pdf.worker.min.mjs",
"vendor/pdfjs/wasm/LICENSE_JBIG2",
"vendor/pdfjs/wasm/LICENSE_OPENJPEG",
"vendor/pdfjs/wasm/LICENSE_PDFJS_JBIG2",
"vendor/pdfjs/wasm/LICENSE_PDFJS_OPENJPEG",
"vendor/pdfjs/wasm/LICENSE_PDFJS_QCMS",
"vendor/pdfjs/wasm/LICENSE_PDFJS_QUICKJS",
"vendor/pdfjs/wasm/LICENSE_QCMS",
"vendor/pdfjs/wasm/LICENSE_QUICKJS",
"vendor/pdfjs/wasm/jbig2.wasm",
"vendor/pdfjs/wasm/jbig2_nowasm_fallback.js",
"vendor/pdfjs/wasm/openjpeg.wasm",
"vendor/pdfjs/wasm/openjpeg_nowasm_fallback.js",
"vendor/pdfjs/wasm/qcms_bg.wasm",
"vendor/pdfjs/wasm/quickjs-eval.js",
"vendor/pdfjs/wasm/quickjs-eval.wasm",
"vendor/pdfjs/standard_fonts/FoxitDingbats.pfb",
"vendor/pdfjs/standard_fonts/FoxitFixed.pfb",
"vendor/pdfjs/standard_fonts/FoxitFixedBold.pfb",
"vendor/pdfjs/standard_fonts/FoxitFixedBoldItalic.pfb",
"vendor/pdfjs/standard_fonts/FoxitFixedItalic.pfb",
"vendor/pdfjs/standard_fonts/FoxitSerif.pfb",
"vendor/pdfjs/standard_fonts/FoxitSerifBold.pfb",
"vendor/pdfjs/standard_fonts/FoxitSerifBoldItalic.pfb",
"vendor/pdfjs/standard_fonts/FoxitSerifItalic.pfb",
"vendor/pdfjs/standard_fonts/FoxitSymbol.pfb",
"vendor/pdfjs/standard_fonts/LICENSE_FOXIT",
"vendor/pdfjs/standard_fonts/LICENSE_LIBERATION",
"vendor/pdfjs/standard_fonts/LiberationSans-Bold.ttf",
"vendor/pdfjs/standard_fonts/LiberationSans-BoldItalic.ttf",
"vendor/pdfjs/standard_fonts/LiberationSans-Italic.ttf",
"vendor/pdfjs/standard_fonts/LiberationSans-Regular.ttf"
];
const PAGES = ['./', 'index.html'].map(f => new URL(f, self.location).pathname);   // only these may replace the saved start page
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fepe-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate' && PAGES.includes(u.pathname)) {   // start page: newest when online, saved copy when offline
    e.respondWith(fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); } return res; })
      .catch(() => caches.match('index.html').then(m => m || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  })));
});
