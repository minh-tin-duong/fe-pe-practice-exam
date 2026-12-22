// Reference handbook pane: shows the examinee's own copy of the handbook PDF with PDF.js.
// The PDF never leaves the browser: it is picked once from the user's computer and kept in IndexedDB.
// Search works like the CBT handbook: an in-app search box with a results list (not the browser's Ctrl+F).
import * as pdfjs from './vendor/pdfjs/pdf.min.mjs';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
const ASSETS = {
  standardFontDataUrl: new URL('./vendor/pdfjs/standard_fonts/', import.meta.url).href,
  wasmUrl: new URL('./vendor/pdfjs/wasm/', import.meta.url).href
};
const t = (k, v) => window.APP_T(k, v);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// snippets in the results list: drop the stray glyphs that equation fonts leave in the PDF text
const clean = s => s.replace(/[^\p{L}\p{N}\p{P}\p{Zs}=+<>×°%$±≤≥µ]/gu, '').replace(/\s{2,}/g, ' ');
const viewers = new Map();   // handbook key -> Viewer (one per handbook, reused across screens)

export async function status(key) {
  const rec = await window.NDB.get('files', key);
  return rec ? { name: rec.name, size: rec.size, date: rec.date, info: rec.info || null } : null;
}
// Stores the user's own PDF after checking that it really is the expected handbook:
// it must open, have its title in the first pages, have a text layer (so search works) and a sensible page count.
// The text of every page is indexed here, so search is ready as soon as the check passes.
export async function storeFile(cfg, file, onProgress) {
  const key = cfg.key;
  const buf = await file.arrayBuffer();
  const head = new Uint8Array(buf.slice(0, 5));
  if (String.fromCharCode(...head) !== '%PDF-') throw new Error(t('hb.notpdf'));
  let doc, task;
  try { task = pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)), ...ASSETS }); doc = await task.promise; }
  catch (e) { throw new Error(t('hb.bad')); }
  const close = () => { try { task.destroy(); } catch (e) {} };
  const n = doc.numPages, pages = []; let front = '', chars = 0;
  try {
    for (let i = 0; i < n; i++) {
      const tc = await (await doc.getPage(i + 1)).getTextContent();
      const strs = tc.items.map(it => it.str);
      pages.push([strs, tc.items.map(it => it.hasEOL ? 1 : 0)]);
      chars += strs.join('').length;
      if (i < 4) front += ' ' + strs.join(' ');
      if (i === Math.min(5, n - 1) && !new RegExp(cfg.expect.replace(/\s+/g, '\\s+'), 'i').test(front))
        throw new Error(t('hb.wrong', { want: cfg.title }));
      if (i % 10 === 0) { if (onProgress) onProgress(i + 1, n); await new Promise(r => setTimeout(r)); }
    }
  } catch (e) { close(); throw e.message ? e : new Error(t('hb.bad')); }
  close();
  if (chars < 20000) throw new Error(t('hb.notext'));
  if (n < 100) throw new Error(t('hb.short', { n }));
  const m = front.match(/reference\s+handbook\s*(?:version\s*)?(\d+\.\d+)/i);
  const info = { version: m ? m[1] : '', pages: n, title: cfg.expect, checked: Date.now() };
  await window.NDB.put('files', { key, name: file.name, size: file.size, date: Date.now(), data: buf, info });
  await window.NDB.put('hbtext', { key, size: file.size, pages });
  const v = viewers.get(key);
  if (v) { v.destroy(); viewers.delete(key); }
  return info;
}
export async function clearFile(key) {
  await window.NDB.del('files', key); await window.NDB.del('hbtext', key);
  const v = viewers.get(key);
  if (v) { v.destroy(); viewers.delete(key); }
}
// Returns the pane element for this handbook (created once, then reused so the page, zoom and search survive).
export function pane(cfg) {
  let v = viewers.get(cfg.key);
  if (!v) { v = new Viewer(cfg); viewers.set(cfg.key, v); }
  v.relabel();
  return v;
}

class Viewer {
  constructor(cfg) {
    this.cfg = cfg;
    this.el = document.createElement('div');
    this.el.className = 'hb';
    this.doc = null; this.pages = []; this.zoom = 1; this.hits = []; this.hitIdx = -1; this.query = '';
    this.side = null; // 'results' | 'outline' | null
    this.start();
  }
  destroy() { try { this.io && this.io.disconnect(); this.task && this.task.destroy(); } catch (e) {} this.el.remove(); }
  relabel() { // language changed: rebuild the static words
    if (!this.built) return;
    const q = this.el.querySelector('.hb-q');
    q.placeholder = t('hb.searchph');
    this.el.querySelector('[data-hb=outline]').title = t('hb.bookmarks');
    this.el.querySelector('[data-hb=outline] .lbl').textContent = t('hb.bookmarks');
    this.el.querySelector('[data-hb=change]').textContent = t('hb.change');
    this.el.querySelector('[data-hb=fit]').textContent = t('hb.fit');
    this.el.querySelector('[data-hb=go]').textContent = t('hb.search');
    this.updateCount(); this.updateIndexing();
  }
  async start() {
    const rec = await window.NDB.get('files', this.cfg.key);
    if (!rec) return this.showPicker();
    this.showViewer(rec);
  }
  showPicker(err) {
    this.built = false;
    this.el.innerHTML = `<div class="hb-pick"><div class="hb-pick-card">
      <h3>${esc(this.cfg.title)}</h3>
      <p>${t('hb.pick1', { file: '<code>' + esc(this.cfg.file) + '</code>' })}</p>
      <p class="muted">${t('hb.pick2')}</p>
      <p><a href="https://account.ncees.org/" target="_blank" rel="noopener">${t('hb.get')} &#8599;</a></p>
      <label class="btn primary">${t('hb.choose')}<input type="file" accept="application/pdf,.pdf" hidden></label>
      <p class="hb-prog muted small"></p>
      ${err ? `<p class="err">${esc(err)}</p>` : ''}
    </div></div>`;
    this.el.querySelector('input').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      this.el.querySelector('.hb-pick-card').classList.add('busy');
      try {
        await storeFile(this.cfg, f, (a, b) => { const c = this.el.querySelector('.hb-pick-card .hb-prog'); if (c) c.textContent = t('hb.checking', { a, b }); });
        // storeFile replaced this viewer; ask the app to mount the new one
        window.dispatchEvent(new CustomEvent('handbook-changed', { detail: this.cfg.key }));
      } catch (er) { this.showPicker(er.message); }
    });
  }
  async showViewer(rec) {
    this.built = true;
    this.el.innerHTML = `
      <div class="hb-bar">
        <form class="hb-search" autocomplete="off">
          <input class="hb-q" type="search" spellcheck="false">
          <button class="btn sm primary" data-hb="go" type="submit"></button>
          <button class="btn sm icon" data-hb="prev" type="button" title="Previous">&#9650;</button>
          <button class="btn sm icon" data-hb="next" type="button" title="Next">&#9660;</button>
          <span class="hb-count"></span>
        </form>
      </div>
      <div class="hb-bar hb-bar2">
        <button class="btn sm" data-hb="outline" type="button"><span class="ico">&#9776;</span> <span class="lbl"></span></button>
        <span class="hb-pageinfo"><input class="hb-page" inputmode="numeric" size="4"> <span class="hb-of"></span></span>
        <span class="grow"></span>
        <button class="btn sm icon" data-hb="zout" type="button" title="Zoom out">&minus;</button>
        <span class="hb-zoom">100%</span>
        <button class="btn sm icon" data-hb="zin" type="button" title="Zoom in">+</button>
        <button class="btn sm" data-hb="fit" type="button"></button>
        <button class="btn sm ghost" data-hb="change" type="button"></button>
      </div>
      <div class="hb-index"></div>
      <div class="hb-main">
        <aside class="hb-side" hidden></aside>
        <div class="hb-scroll"><div class="hb-pages"></div><div class="hb-loading">${t('hb.loading')}</div></div>
      </div>`;
    this.relabel();
    this.scroller = this.el.querySelector('.hb-scroll');
    this.pagesEl = this.el.querySelector('.hb-pages');
    this.bind();
    try {
      this.task = pdfjs.getDocument({ data: new Uint8Array(rec.data.slice(0)), ...ASSETS }); this.doc = await this.task.promise;
    } catch (e) { return this.showPicker(t('hb.bad') + ' ' + e.message); }
    this.el.querySelector('.hb-loading').remove();
    this.labels = (await this.doc.getPageLabels().catch(() => null)) || null;
    this.el.querySelector('.hb-of').textContent = '/ ' + (this.labels ? this.labels[this.doc.numPages - 1] : this.doc.numPages);
    const p1 = await this.doc.getPage(1);
    this.base = p1.getViewport({ scale: 1 });
    this.layout();
    this.indexText(rec);
  }
  label(i) { return this.labels ? this.labels[i] : String(i + 1); }
  bind() {
    const $ = s => this.el.querySelector(s);
    $('.hb-search').addEventListener('submit', e => { e.preventDefault(); this.search($('.hb-q').value); });
    $('.hb-q').addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); this.step(-1); }
      e.stopPropagation(); // exam keyboard shortcuts must not fire while typing
    });
    $('.hb-q').addEventListener('search', e => { if (!e.target.value) this.search(''); });
    this.el.addEventListener('click', e => {
      const b = e.target.closest('[data-hb]'); if (!b) return;
      const a = b.dataset.hb;
      if (a === 'prev') this.step(-1);
      else if (a === 'next') this.step(1);
      else if (a === 'zin') this.setZoom(this.zoom * 1.15);
      else if (a === 'zout') this.setZoom(this.zoom / 1.15);
      else if (a === 'fit') this.setZoom(1);
      else if (a === 'outline') this.toggleSide(this.side === 'outline' ? null : 'outline');
      else if (a === 'change') this.showPicker();
      else if (a === 'closeside') this.toggleSide(null);
      else if (a === 'hit') this.goHit(+b.dataset.i);
      else if (a === 'ol') this.goDest(b.dataset.i);
    });
    const pg = $('.hb-page');
    pg.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key !== 'Enter') return;
      const v = pg.value.trim();
      let i = this.labels ? this.labels.indexOf(v) : -1;
      if (i < 0 && /^\d+$/.test(v)) i = Math.min(this.doc.numPages, Math.max(1, +v)) - 1;
      if (i >= 0) this.goPage(i);
    });
    this.scroller.addEventListener('scroll', () => this.onScroll(), { passive: true });
    this.ro = new ResizeObserver(() => { if (this.doc && this.base && this.el.isConnected && this.scroller.clientWidth > 0 && Math.abs(this.scroller.clientWidth - (this.lastW || 0)) > 24) this.layout(true); });
    this.ro.observe(this.scroller);
  }
  // ---------------------------------------------------------------- layout and rendering
  layout(keepPos) {
    if (!this.base) return;
    const cur = keepPos ? (this.lastPage != null ? this.lastPage : this.currentPage()) : 0;
    this.lastW = this.scroller.clientWidth;
    const fit = Math.max(200, this.scroller.clientWidth - 24) / this.base.width;
    this.scale = fit * this.zoom;
    this.el.querySelector('.hb-zoom').textContent = Math.round(this.scale * 100 / 1.3333) + '%';
    if (this.io) this.io.disconnect();
    this.pagesEl.innerHTML = '';
    this.pages = [];
    const w = Math.floor(this.base.width * this.scale), h = Math.floor(this.base.height * this.scale);
    for (let i = 0; i < this.doc.numPages; i++) {
      const d = document.createElement('div');
      d.className = 'hb-page-box'; d.style.width = w + 'px'; d.style.height = h + 'px'; d.dataset.i = i;
      this.pagesEl.appendChild(d);
      this.pages.push({ el: d, state: 0 });
    }
    this.io = new IntersectionObserver(ents => {
      for (const en of ents) if (en.isIntersecting) this.renderPage(+en.target.dataset.i);
    }, { root: this.scroller, rootMargin: '800px 0px' });
    this.pages.forEach(p => this.io.observe(p.el));
    if (keepPos) this.goPage(cur, true);
    else {   // first open on this device or after a refresh: back to the page you were reading
      const saved = +(localStorage.getItem('ncees.hbpage.' + this.cfg.key) || 0);
      if (saved > 0 && saved < this.pages.length) this.goPage(saved); else this.el.querySelector('.hb-page').value = this.label(0);
    }
    if (this.pendingLabel != null) this.applyPending();
  }
  setZoom(z) { this.zoom = Math.min(4, Math.max(0.4, z)); this.layout(true); }
  async renderPage(i) {
    const P = this.pages[i]; if (!P || P.state) return;
    P.state = 1;
    const scale = this.scale;
    const page = await this.doc.getPage(i + 1);
    if (scale !== this.scale || this.pages[i] !== P) return;
    const vp = page.getViewport({ scale });
    P.el.style.width = Math.floor(vp.width) + 'px'; P.el.style.height = Math.floor(vp.height) + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(vp.width * dpr); canvas.height = Math.floor(vp.height * dpr);
    canvas.style.width = Math.floor(vp.width) + 'px'; canvas.style.height = Math.floor(vp.height) + 'px';
    const tl = document.createElement('div'); tl.className = 'textLayer';
    P.el.style.setProperty('--total-scale-factor', scale);
    P.el.style.setProperty('--scale-round-x', '1px'); P.el.style.setProperty('--scale-round-y', '1px');
    P.el.replaceChildren(canvas, tl);
    try {
      P.task = page.render({ canvasContext: canvas.getContext('2d'), viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null });
      await P.task.promise;
      const tc = await page.getTextContent();
      P.tl = new pdfjs.TextLayer({ textContentSource: tc, container: tl, viewport: vp });
      await P.tl.render();
      P.state = 2;
      this.paintHits(i);
      this.trim(i);
    } catch (e) { if (!(e instanceof pdfjs.RenderingCancelledException)) console.warn(e); }
  }
  trim(center) { // keep memory low: free pages far from the one just drawn
    const live = this.pages.map((p, i) => [p, i]).filter(([p]) => p.state === 2);
    if (live.length <= 14) return;
    live.sort((a, b) => Math.abs(b[1] - center) - Math.abs(a[1] - center));
    for (const [p] of live.slice(0, live.length - 14)) { p.el.replaceChildren(); p.state = 0; p.tl = null; this.io.unobserve(p.el); this.io.observe(p.el); }
  }
  currentPage() {
    const top = this.scroller.scrollTop + 40;
    for (let i = 0; i < this.pages.length; i++) { const e = this.pages[i].el; if (e.offsetTop + e.offsetHeight > top) return i; }
    return 0;
  }
  onScroll() {
    if (this.scrollRaf) return;
    this.scrollRaf = requestAnimationFrame(() => {
      this.scrollRaf = 0;
      const pg = this.el.querySelector('.hb-page');
      this.lastPage = this.currentPage(); this.savePage();
      if (document.activeElement !== pg) pg.value = this.label(this.lastPage);
    });
  }
  goPage(i, instant) {
    const e = this.pages[i] && this.pages[i].el; if (!e) return;
    this.scroller.scrollTop = e.offsetTop - 8;
    this.lastPage = i; this.savePage();
    this.el.querySelector('.hb-page').value = this.label(i);
  }
  // ---------------------------------------------------------------- text index for search
  async indexText(rec) {
    const n = this.doc.numPages;
    let cached = await window.NDB.get('hbtext', this.cfg.key);
    if (!cached || cached.size !== rec.size || cached.pages.length !== n) {
      const pages = [];
      for (let i = 0; i < n; i++) {
        const tc = await (await this.doc.getPage(i + 1)).getTextContent();
        pages.push([tc.items.map(it => it.str), tc.items.map(it => it.hasEOL ? 1 : 0)]);
        if (i % 10 === 0) { this.indexing = [i, n]; this.updateIndexing(); await new Promise(r => setTimeout(r)); }
      }
      cached = { key: this.cfg.key, size: rec.size, pages };
      window.NDB.put('hbtext', cached).catch(() => {});
    }
    this.text = cached.pages.map(([strs, eols]) => {
      // normalized page text (lower case, single spaces) with a map back to (item, offset) for highlighting
      let s = ''; const mi = [], mo = []; let prevSpace = true;
      strs.forEach((str, k) => {
        for (let c = 0; c < str.length; c++) {
          let ch = str[c].toLowerCase();
          if (/\s/.test(ch)) { if (prevSpace) continue; ch = ' '; prevSpace = true; } else prevSpace = false;
          s += ch; mi.push(k); mo.push(c);
        }
        if (eols[k] && !prevSpace) { s += ' '; mi.push(k); mo.push(str.length); prevSpace = true; }
      });
      return { s, mi, mo };
    });
    this.indexing = null; this.updateIndexing();
    if (this.pendingQuery) { const q = this.pendingQuery; this.pendingQuery = null; this.el.querySelector('.hb-q').value = q; this.search(q); }
  }
  updateIndexing() {
    const el = this.el.querySelector('.hb-index'); if (!el) return;
    el.textContent = this.indexing ? t('hb.indexing', { a: this.indexing[0], b: this.indexing[1] }) : '';
    el.hidden = !this.indexing;
  }
  search(q) {
    q = q.toLowerCase().replace(/\s+/g, ' ').trim();
    this.query = q;
    if (!this.text) { this.pendingQuery = q; this.updateCount(); return; }
    this.hits = [];
    if (q) this.text.forEach((pg, p) => { let i = pg.s.indexOf(q); while (i >= 0) { this.hits.push({ p, a: i, b: i + q.length }); i = pg.s.indexOf(q, i + q.length); } });
    this.hitIdx = this.hits.length ? 0 : -1;
    this.repaintAll();
    this.updateCount();
    if (q) this.toggleSide('results'); else this.toggleSide(null);
    if (this.hits.length) this.goHit(0);
  }
  updateCount() {
    const c = this.el.querySelector('.hb-count'); if (!c) return;
    if (!this.query) c.textContent = '';
    else if (!this.text) c.textContent = t('hb.wait');
    else c.textContent = this.hits.length ? t('hb.count', { a: this.hitIdx + 1, b: this.hits.length }) : t('hb.none');
  }
  step(d) { if (!this.hits.length) return; this.goHit((this.hitIdx + d + this.hits.length) % this.hits.length); }
  async goHit(k) {
    const prev = this.hits[this.hitIdx];
    this.hitIdx = k; this.updateCount();
    const h = this.hits[k];
    if (prev && prev.p !== h.p) this.paintHits(prev.p);
    this.el.querySelectorAll('.hb-res.cur').forEach(e => e.classList.remove('cur'));
    const r = this.el.querySelector(`.hb-res[data-i="${k}"]`);
    if (r) { r.classList.add('cur'); r.scrollIntoView({ block: 'nearest' }); }
    const P = this.pages[h.p];
    if (P.state !== 2) { this.goPage(h.p); await this.renderPage(h.p); }
    this.paintHits(h.p);
    const m = P.el.querySelector('.hl.cur');
    if (m) {
      const box = m.getBoundingClientRect(), sb = this.scroller.getBoundingClientRect();
      this.scroller.scrollTop += box.top - sb.top - sb.height / 3;
    } else this.goPage(h.p);
  }
  repaintAll() { this.pages.forEach((p, i) => { if (p.state === 2) this.paintHits(i); }); }
  paintHits(i) {
    const P = this.pages[i]; if (!P || P.state !== 2 || !P.tl || !this.text) return;
    const divs = P.tl.textDivs, strs = P.tl.textContentItemsStr, pg = this.text[i];
    const ranges = new Map(); // item -> [[from, to, isCurrent]]
    this.hits.forEach((h, k) => {
      if (h.p !== i) return;
      for (let c = h.a; c < h.b; c++) {
        const it = pg.mi[c], off = pg.mo[c];
        if (off >= (strs[it] || '').length) continue;
        const list = ranges.get(it) || []; ranges.set(it, list);
        const last = list[list.length - 1];
        if (last && last[1] === off && last[2] === (k === this.hitIdx)) last[1] = off + 1;
        else list.push([off, off + 1, k === this.hitIdx]);
      }
    });
    divs.forEach((d, it) => {
      const str = strs[it] || '';
      const list = ranges.get(it);
      if (!list) { if (d.dataset.hl) { d.textContent = str; delete d.dataset.hl; } return; }
      d.dataset.hl = 1; d.textContent = '';
      let pos = 0;
      for (const [a, b, cur] of list) {
        if (a > pos) d.append(str.slice(pos, a));
        const m = document.createElement('span'); m.className = 'hl' + (cur ? ' cur' : ''); m.textContent = str.slice(a, b);
        d.append(m); pos = b;
      }
      if (pos < str.length) d.append(str.slice(pos));
    });
  }
  // ---------------------------------------------------------------- side panel: results or bookmarks
  async toggleSide(kind) {
    this.side = kind;
    const side = this.el.querySelector('.hb-side');
    this.el.querySelector('[data-hb=outline]').classList.toggle('on', kind === 'outline');
    if (!kind) { side.hidden = true; return; }
    side.hidden = false;
    if (kind === 'results') {
      const items = this.hits.slice(0, 400).map((h, k) => {
        const s = this.text[h.p].s;
        const a = Math.max(0, h.a - 40), b = Math.min(s.length, h.b + 60);
        return `<button class="hb-res${k === this.hitIdx ? ' cur' : ''}" data-hb="hit" data-i="${k}"><span class="pg">${t('hb.page')} ${esc(this.label(h.p))}</span>
          <span class="snip">${a > 0 ? '…' : ''}${esc(clean(s.slice(a, h.a)))}<mark>${esc(s.slice(h.a, h.b))}</mark>${esc(clean(s.slice(h.b, b)))}${b < s.length ? '…' : ''}</span></button>`;
      }).join('');
      side.innerHTML = `<div class="hb-side-h"><b>${t('hb.results')}</b> <span class="muted">${this.hits.length}</span><button class="btn sm icon ghost" data-hb="closeside" title="Close">&times;</button></div>
        <div class="hb-side-list">${items || `<p class="muted pad">${t('hb.none')}</p>`}${this.hits.length > 400 ? `<p class="muted pad">${t('hb.more')}</p>` : ''}</div>`;
    } else {
      if (!this.outline) this.outline = (await this.doc.getOutline().catch(() => null)) || [];
      this.olFlat = [];
      const walk = (items, depth) => items.map(o => {
        const k = this.olFlat.push(o) - 1;
        return `<button class="hb-ol" style="padding-left:${8 + depth * 14}px" data-hb="ol" data-i="${k}">${esc(o.title)}</button>` + (o.items && o.items.length ? walk(o.items, depth + 1) : '');
      }).join('');
      side.innerHTML = `<div class="hb-side-h"><b>${t('hb.bookmarks')}</b><button class="btn sm icon ghost" data-hb="closeside" title="Close">&times;</button></div>
        <div class="hb-side-list">${walk(this.outline, 0) || `<p class="muted pad">${t('hb.nobm')}</p>`}</div>`;
    }
  }
  async goDest(k) {
    const o = this.olFlat[k]; if (!o) return;
    let dest = o.dest;
    if (typeof dest === 'string') dest = await this.doc.getDestination(dest);
    if (!Array.isArray(dest)) return;
    const i = typeof dest[0] === 'number' ? dest[0] : await this.doc.getPageIndex(dest[0]);
    this.goPage(i);
  }
  searchFor(term) { // from a hint: put the term in the box and run it (waits for the text index if needed)
    if (!this.built) { this.pendingQuery = term; return; }
    const q = this.el.querySelector('.hb-q'); if (q) q.value = term;
    this.search(term);
  }
  goLabel(lbl) { // from a hint or a solution: open the printed page number (kept until the PDF is open and laid out)
    this.pendingLabel = String(lbl);
    this.applyPending();
  }
  applyPending() {
    if (this.pendingLabel == null || !this.doc || !this.pages.length) return;
    const lbl = this.pendingLabel;
    let i = this.labels ? this.labels.indexOf(lbl) : -1;
    if (i < 0 && /^\d+$/.test(lbl)) i = +lbl - 1;
    this.pendingLabel = null;
    if (i >= 0) { this.goPage(i); requestAnimationFrame(() => this.goPage(i)); }   // again after the pane has its final size
  }
  savePage() { try { localStorage.setItem('ncees.hbpage.' + this.cfg.key, String(this.lastPage || 0)); } catch (e) {} }
  attached() { // the pane was put back on screen: a detached element loses its scroll position
    requestAnimationFrame(() => {
      if (this.pendingLabel != null) this.applyPending();
      else if (this.lastPage && this.pages.length) this.goPage(this.lastPage);
    });
  }
  focusSearch() { const q = this.el.querySelector('.hb-q'); if (q) q.focus(); }
}
