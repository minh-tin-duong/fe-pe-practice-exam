/* FE PE Practice Exam (unofficial) engine. Generic: every exam's rules come from exams/registry.js and its questions from a data pack.
   Test mode follows the NCEES CBT: sections that lock once submitted, a review screen with flags, an optional
   scheduled break and one exam clock. Practice mode has no time limit, records the time on every question and
   can explain each one. */
(function () {
  'use strict';
  var R = window.NCEES, TX = window.APP_TEXTS;
  // Anonymous visit counter (GoatCounter: no cookies, no personal data). Empty = off. Set to 'https://CODE.goatcounter.com/count'.
  var COUNTER = '';
  if (COUNTER) { var gc = document.createElement('script'); gc.async = true; gc.src = 'https://gc.zgo.at/count.js'; gc.dataset.goatcounter = COUNTER; document.head.appendChild(gc); }
  function countEvent(name) { try { if (COUNTER && window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: name, event: true }); } catch (e) {} }
  var ICONS = {"calc": "<rect x=\"5\" y=\"2.5\" width=\"14\" height=\"19\" rx=\"2\"/><path d=\"M8 6.5h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/>", "check": "<path d=\"M5 12.5l4.5 4.5L19 7.5\"/>", "help": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/>", "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M2 12h20\"/><path d=\"M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z\"/>", "moon": "<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z\"/>", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4\"/>", "book": "<path d=\"M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z\"/><path d=\"M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z\"/>", "compass": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M16.2 7.8l-2.1 6.3-6.3 2.1 2.1-6.3z\"/>", "bulb": "<path d=\"M9 18h6M10 22h4\"/><path d=\"M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z\"/>", "search": "<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M21 21l-4.3-4.3\"/>", "star": "<path d=\"M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z\"/>", "flag": "<path d=\"M4 22V4\"/><path d=\"M4 4h13l-2 4 2 4H4\"/>", "flagf": "<path d=\"M4 22V4\"/><path d=\"M4 4h13l-2 4 2 4H4z\" fill=\"currentColor\"/>", "pause": "<path d=\"M9 5v14M15 5v14\"/>", "alert": "<path d=\"M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z\"/><path d=\"M12 9v4M12 17h.01\"/>", "list": "<path d=\"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01\"/>", "grid": "<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\"/>", "cloud": "<path d=\"M17.5 19H7a5 5 0 1 1 1-9.9A6 6 0 0 1 19.4 11 4 4 0 0 1 17.5 19z\"/>", "minus": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M8 12h8\"/>"};
  function I(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[n] + '</svg>'; }
  var ASSET_V = ((document.currentScript && document.currentScript.src.match(/[?&]v=([^&]+)/)) || [0, '1'])[1];
  var app = document.getElementById('app'), modalRoot = document.getElementById('modal-root');

  // ------------------------------------------------------------------ settings, language, theme
  var settings = load('ncees.settings', {});
  if (!settings.lang) settings.lang = 'en';
  if (!settings.theme) settings.theme = 'light';
  function t(k, v) {
    var e = TX[k], s = e ? (e[settings.lang] || e.en) : k;
    if (v) for (var x in v) s = s.split('{' + x + '}').join(v[x]);
    return s;
  }
  window.APP_T = t;
  function applySettings() {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.lang = settings.lang;
    save('ncees.settings', settings);
  }
  applySettings();

  // ------------------------------------------------------------------ storage helpers
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('save failed', k, e); } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // IndexedDB: handbook files, their text index, and packs imported from the user's computer
  window.NDB = (function () {
    var dbp;
    function db() {
      if (!dbp) dbp = new Promise(function (res, rej) {
        var r = indexedDB.open('ncees-mock', 1);
        r.onupgradeneeded = function () { ['files', 'hbtext', 'packs'].forEach(function (s) { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'key' }); }); };
        r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
      });
      return dbp;
    }
    function tx(store, mode, fn) {
      return db().then(function (d) { return new Promise(function (res, rej) {
        var q = fn(d.transaction(store, mode).objectStore(store));
        q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); };
      }); });
    }
    return {
      get: function (s, k) { return tx(s, 'readonly', function (o) { return o.get(k); }); },
      put: function (s, v) { return tx(s, 'readwrite', function (o) { return o.put(v); }); },
      del: function (s, k) { return tx(s, 'readwrite', function (o) { return o.delete(k); }); }
    };
  })();
  var hbModule = null;
  // offline: keep the app files on this device after the first visit (see sw.js)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
    // a newer release on the site: reload into it, but never while a question is being worked on (a paused practice comes back paused at the same place)
    var asked = 0, look = function () {
      if (!navigator.onLine || document.hidden || Date.now() - asked < 6e4) return;
      asked = Date.now();
      fetch('./?u=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (h) {
        var m = h.match(/app\.js\?v=([^"'&]+)/);
        if (m && m[1] !== ASSET_V && sessionStorage.getItem('ncees.reloaded') !== m[1]) { window.__newVersion = m[1]; maybeUpdate(); }
      }).catch(function () {});
    };
    window.addEventListener('load', look); document.addEventListener('visibilitychange', look); setInterval(look, 6e5);
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});   // ask the browser not to clear the stored handbook
  function handbookModule() { return hbModule || (hbModule = import('./handbook.js?v=' + ASSET_V)); }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});

  // ------------------------------------------------------------------ catalogue and packs
  function findExam(id) {
    for (var i = 0; i < R.families.length; i++) for (var j = 0; j < R.families[i].exams.length; j++)
      if (R.families[i].exams[j].id === id) return { fam: R.families[i], exam: R.families[i].exams[j] };
    return null;
  }
  function findForm(id) {
    for (var i = 0; i < R.families.length; i++) for (var j = 0; j < R.families[i].exams.length; j++) {
      var ex = R.families[i].exams[j];
      (ex.forms || []).forEach(function (f) { if (f.id === id) found = { exam: ex, form: f }; });
    }
    var found; // hoisted
    for (i = 0; i < R.families.length; i++) for (j = 0; j < R.families[i].exams.length; j++) {
      ex = R.families[i].exams[j];
      for (var k = 0; ex.forms && k < ex.forms.length; k++) if (ex.forms[k].id === id) {
        // a pack may carry its own rules (e.g. a 100-question practice exam); they override the exam defaults
        var pk = R.packs[id], fr = ex.forms[k].rules || (pk && pk.rules);
        if (fr) ex = Object.assign({}, ex, { rules: Object.assign({}, ex.rules, fr) });
        return { exam: ex, form: ex.forms[k], fam: R.families[i] };
      }
    }
    return null;
  }
  var loading = {};
  // Diagrams are an extra: if their file is missing, the exam still opens without them.
  function loadFigs(form) {
    if (!form.figs || R.figs[form.id]) return Promise.resolve();
    return new Promise(function (res) {
      var s = document.createElement('script'); s.src = form.figs + '?v=' + ASSET_V;
      s.onload = s.onerror = function () { res(); };
      document.head.appendChild(s);
    });
  }
  // Diagrams inside an imported pack come from a file, so only plain drawing tags and attributes are kept.
  function packFig(f) {
    function clean(html) {
      var d = document.createElement('template'); d.innerHTML = String(html || '');
      d.content.querySelectorAll('*').forEach(function (e) {
        if (!/^(svg|g|line|path|rect|circle|text|tspan|sub|sup|b|i)$/i.test(e.tagName)) { e.remove(); return; }
        Array.prototype.slice.call(e.attributes).forEach(function (a) {
          if (!/^(class|d|x|y|x1|y1|x2|y2|cx|cy|r|dy|width|height|viewBox|role|aria-label)$/.test(a.name)) e.removeAttribute(a.name);
        });
      });
      return d.innerHTML;
    }
    return { svg: clean(f.svg), cap: clean(f.cap), lg: (f.lg || []).filter(function (k) { return /^(load|react|fric|res)$/.test(k); }) };
  }
  function figHtml(q, key) {   // key: a second diagram of the question (its harder case)
    var k = key || q.n, own = P.figs && P.figs[k], f = own ? packFig(own) : (R.figs[P.id] || {})[k];
    if (!f || !f.svg) return '';
    return '<h4>' + t('exp.diagram') + '</h4><figure class="fig">' + f.svg +
      (f.lg.length ? '<div class="lg">' + f.lg.map(function (k) { return '<span class="' + k + '"><i></i>' + t('fig.' + k) + '</span>'; }).join('') + '</div>' : '') +
      '<figcaption>' + f.cap + '</figcaption></figure>';
  }
  function loadPack(form) {
    if (R.packs[form.id]) return Promise.resolve(R.packs[form.id]);
    if (loading[form.id]) return loading[form.id];
    var p;
    if (form.local) {
      p = window.NDB.get('packs', form.id).then(function (rec) { if (!rec) throw new Error('missing'); R.packs[form.id] = rec.pack; return rec.pack; });
    } else {
      p = new Promise(function (res, rej) {
        var s = document.createElement('script'); s.src = form.src + '?v=' + ASSET_V;
        s.onload = function () {
          var pack = R.packs[form.id];
          if (!pack) return rej(new Error('pack did not register'));
          loadFigs(form).then(function () { res(pack); });
        };
        s.onerror = function () { rej(new Error('missing')); };
        document.head.appendChild(s);
      });
    }
    loading[form.id] = p;
    p.catch(function () { delete loading[form.id]; });
    return p;
  }
  // checks an imported pack question by question: numbering, content, options and a usable answer key
  function checkPack(pack) {
    var bad = [], auto = 0, self = 0, qs = pack.questions || [];
    qs.forEach(function (q, i) {
      var ty = q.type || 'single', ok = q && q.n === i + 1 && (q.img || q.q);
      if (ok && ty === 'single') ok = Array.isArray(q.ch) && q.ans >= 0 && q.ans < q.ch.length;
      if (ok && ty === 'multi') ok = Array.isArray(q.ch) && Array.isArray(q.ans) && q.ans.length > 0 && q.ans.every(function (a) { return a >= 0 && a < q.ch.length; });
      if (ok && ty === 'num') ok = q.ans != null;
      if (ok && ty === 'spot') ok = !!q.spots && Array.isArray(q.spots.items) && q.ans >= 0 && q.ans < q.spots.items.length;
      if (ok && ty === 'match') ok = !!q.match && Array.isArray(q.ans) && q.ans.length === q.match.items.length && q.ans.every(function (a) { return a == null || (a >= 0 && a < q.match.slots.length); });
      if (!ok) bad.push('#' + (i + 1)); else if (ty === 'self') self++; else auto++;
    });
    var secs = pack.rules && pack.rules.sections;
    if (!qs.length) bad.push('0');
    if (secs && secs.reduce(function (a, b) { return a + b; }, 0) !== qs.length) bad.push('sections');
    return { n: qs.length, auto: auto, self: self, secs: secs ? secs.join(' / ') : '', bad: bad };
  }
  function importPack(form, file) {
    return file.text().then(function (txt) {
      var pack; try { pack = JSON.parse(txt); } catch (e) { throw new Error(t('imp.bad')); }
      if (!pack || pack.format !== 'ncees-mock-pack' || !Array.isArray(pack.questions)) throw new Error(t('imp.bad'));
      if (pack.id !== form.id) throw new Error(t('imp.wrong', { name: form.label }));
      var check = checkPack(pack);
      if (check.bad.length) throw new Error(t('imp.broken', { list: check.bad.slice(0, 8).join(', ') + (check.bad.length > 8 ? '…' : '') }));
      return window.NDB.put('packs', { key: form.id, pack: pack, name: file.name, date: Date.now(), check: check }).then(function () {
        R.packs[form.id] = pack; delete loading[form.id]; return pack;
      });
    });
  }

  // ------------------------------------------------------------------ answers and scoring
  function qType(q) { return q.type || 'single'; }
  function isAnswered(q, v) {
    var ty = qType(q);
    if (v == null) return false;
    if (ty === 'multi') return v.length > 0;
    if (ty === 'match') return Array.isArray(v) && v.some(function (x) { return x != null; });
    if (ty === 'num' || ty === 'self') return String(v).trim() !== '';
    return typeof v === 'number';
  }
  function isCorrect(q, v, selfMark) {
    var ty = qType(q);
    if (ty === 'self') return selfMark === true;
    if (!isAnswered(q, v)) return false;
    if (ty === 'multi') { var a = q.ans.slice().sort().join(','), b = v.slice().sort().join(','); return a === b; }
    if (ty === 'match') return q.ans.every(function (a, i) { return (a == null ? null : a) === (v[i] == null ? null : v[i]); });
    if (ty === 'num') { var x = parseFloat(String(v).replace(/,/g, '')); return isFinite(x) && Math.abs(x - q.ans) <= (q.tol != null ? q.tol : Math.abs(q.ans) * 0.01); }
    return v === q.ans;
  }
  function letters(v) { return Array.isArray(v) ? v.map(function (i) { return 'ABCDEFGH'[i]; }).join(', ') : (typeof v === 'number' ? 'ABCDEFGH'[v] : esc(v || '')); }
  // an answer as words: letters for choices, the place that was marked (spot), or every pair (match; short = "3 / 4" for tables)
  function ansLabel(q, v, short) {
    var ty = qType(q);
    if (ty === 'spot' && typeof v === 'number') return (q.spots.items[v] || {}).label || '';
    if (ty === 'match' && Array.isArray(v)) {
      if (short) return matchCount(q, v.map(function (x, i) { return x != null && x === q.ans[i] ? x : null; })) + ' / ' + matchTotal(q);
      return q.match.slots.map(function (sl, k) { return sl + ': ' + (q.match.items.filter(function (it, i) { return v[i] === k; }).join(', ') || '\u2013'); }).join('; ');
    }
    return letters(v);
  }
  function matchCount(q, v) { return (v || []).filter(function (x) { return x != null; }).length; }
  function matchTotal(q) { return q.match.one ? q.match.slots.length : q.match.items.length; }
  function fmt(sec, withH) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    var mm = (h || withH ? String(m).padStart(2, '0') : String(m)), ss = String(s).padStart(2, '0');
    return (h || withH ? h + ':' : '') + mm + ':' + ss;
  }

  // ------------------------------------------------------------------ state
  var view = { name: 'home' };   // current screen
  var A = null;                  // running attempt (test or practice)
  var P = null;                  // its pack
  var EX = null;                 // its exam (rules)
  function attemptKey(formId) { return 'ncees.attempt.' + formId; }
  function saveAttempt() {
    if (!A) return;
    var n = Object.keys(A.ans).length;
    if (A.atE !== A.elapsed || A.atN !== n) { A.at = Date.now(); A.atE = A.elapsed; A.atN = n; }
    var real = noteAction(), other = load(attemptKey(A.form), null);
    if (other && other.id !== A.id && !other.done && window.__sync && !Sync.blank(other)) {   // another tab of this browser works on another session: never overwrite it
      if (Sync.blank(A)) return;
      Sync.keep(A.form);
    }
    save(attemptKey(A.form), A); if (window.__sync) window.__sync.changed(real);
  }
  // Sync follows the last real action (an answer, a flag, Hint, Explain, moving to another question), never a running clock or an opened page.
  // A.act = time of the last action in the session, A.qt[question] = time of the last change to that question.
  var QF = ['ans', 'exp', 'hint', 'flag', 'pre', 'redo'], seenAct = 0, snap = { a: null };
  function qSig(qi) { return JSON.stringify(QF.map(function (f) { return A[f] && qi in A[f] ? A[f][qi] : 0; })); }
  function actNow() { return seenAct = Math.max(Date.now(), seenAct + 1); }   // always later than every action seen so far, even when a device's clock is wrong
  function noteAction() {
    var qi = A.order[A.cur], nav = [A.cur, A.sec, A.phase].join(), real = false, now;
    if (snap.a !== A) { snap = { a: A, nav: nav, q: {} }; A.order.forEach(function (i) { snap.q[i] = qSig(i); }); if (!A.act) { A.act = A.started; real = true; } return real; }
    var g = qSig(qi);
    if (g !== snap.q[qi]) { now = actNow(); snap.q[qi] = g; (A.qt = A.qt || {})[qi] = now; real = true; }
    if (nav !== snap.nav) { snap.nav = nav; now = now || actNow(); real = true; }
    if (real) A.act = now;
    return real;
  }
  function history() { return load('ncees.history', []); }
  function qstats(formId) { return load('ncees.qstats.' + formId, {}); }
  function lastOk(qs, n) { var l = qs[n]; return l && l.length ? l[l.length - 1].ok : null; }

  // ------------------------------------------------------------------ top-level rendering
  function go(v) { mSel = null; view = v; stopTimer(); render(); window.scrollTo(0, 0); }
  function render() {
    if (!paused) closeModal();
    var fn = { progress: vProgress, home: vHome, exam: vExam, setup: vSetup, intro: vIntro, cbt: vCbt, results: vResults, review: vReview, history: vHistory }[view.name] || vHome;
    fn();
    calcSync();
    glueMath(app);
  }
  // the on-screen calculator stays as it is from question to question; it is only there next to a question, and starts empty in every session
  var calcOpen = false, calcFor = null;
  function calcSync() {
    if (!window.CALC) return;
    var at = view.name === 'cbt' && A ? A.id : view.name === 'review' ? 'review' + view.id : null;
    if (at !== calcFor) { if (at !== null) { window.CALC.clear(); calcOpen = false; } calcFor = at; }
    if (at === null) calcOpen = false;
    window.CALC.show(calcOpen && (view.name === 'review' || A.phase === 'q'));
  }
  // a short name for the tool bar on phones, where the six tools share one row
  function lbl(k, short) { return '<span class="lg">' + t(k) + '</span><span class="sh">' + t(short) + '</span>'; }
  function calcBtn() { return '<button class="btn tool' + (calcOpen ? ' on' : '') + '" data-act="calc" aria-pressed="' + calcOpen + '"><span class="ico">' + I('calc') + '</span> ' + t('cbt.calc') + '</button>'; }
  function calcMark() { var b = document.querySelector('[data-act=calc]'); if (b) { b.classList.toggle('on', calcOpen); b.setAttribute('aria-pressed', calcOpen); } }
  window.APP_T = t;
  if (window.CALC) window.CALC.onclose = function () { calcOpen = false; calcMark(); };
  // keep punctuation that follows a formula on the formula's line ("… ½." never leaves "." alone on the next line)
  function glueMath(root) {
    root.querySelectorAll('.katex').forEach(function (k) {
      var n = k.nextSibling;
      var b = k.previousSibling, end = n && n.nodeType === 3 && n.nodeValue.match(/^[.,;:!?)\]\u201D]+/), start = b && b.nodeType === 3 && b.nodeValue.match(/[(\[\u201C]+$/);
      if ((!end && !start) || k.parentNode.classList.contains('kglue') || k.getBoundingClientRect().width > 160) return;
      var w = document.createElement('span');
      w.className = 'kglue'; k.parentNode.insertBefore(w, k);
      if (start) { b.nodeValue = b.nodeValue.slice(0, -start[0].length); w.appendChild(document.createTextNode(start[0])); }
      w.appendChild(k);
      if (end) { w.appendChild(document.createTextNode(end[0])); n.nodeValue = n.nodeValue.slice(end[0].length); }
    });
  }
  function topbar(extra) {
    return '<header class="appbar"><button class="brand" data-act="home"><span class="logo" aria-hidden="true">FE<br>PE</span><span>' + t('app.name') + '</span></button>' +
      '<span class="grow"></span>' + (extra || '') + syncBtn() + '<button class="btn sm ghost guide-btn" data-act="guide" title="' + t('guide.title') + '" aria-label="' + t('guide.title') + '">' + I('help') + '<span class="bt"> ' + t('guide.btn') + '</span></button>' + prefsHtml() + '</header>';
  }
  function prefsHtml() {
    var langs = [['en', 'English'], ['vi', 'Tiếng Việt'], ['es', 'Español'], ['zh', '中文']];
    return '<span class="prefs"><label class="prefs-lang" title="' + t('ui.language') + '"><span class="ico">' + I('globe') + '</span><select data-pref="lang">' +
      langs.map(function (l) { return '<option value="' + l[0] + '"' + (settings.lang === l[0] ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') +
      '</select></label><button class="btn sm ghost theme-btn" data-act="theme" title="' + t('ui.theme') + '">' +
      (settings.theme === 'dark' ? I('sun') + '<span class="bt"> ' + t('ui.light') + '</span>' : I('moon') + '<span class="bt"> ' + t('ui.dark') + '</span>') + '</button></span>';
  }

  // minutes as "5 h 20 min"
  function dur(m) { var h = Math.floor(m / 60), r = Math.round(m % 60); return (h ? t('dur.h', { n: h }) : '') + (h && r ? ' ' : '') + (r || !h ? t('dur.m', { n: r }) : ''); }
  function rulesLine(r) { return t('exam.rules', { n: r.sections.reduce(function (a, b) { return a + b; }, 0), s: r.sections.length, per: r.sections[0], time: dur(r.examMinutes), brk: r.breakMinutes }); }

  // ------------------------------------------------------------------ home: exam families
  function vHome() {
    var fams = R.families.map(function (f) {
      var ready = f.exams.filter(function (e) { return e.ready; }).map(function (e) {
        return '<div class="card exam-main"><div class="em-text"><h3>' + f.name + ' ' + esc(e.name) + ' <span class="tag ok">' + t('home.available') + '</span></h3>' +
          '<p>' + rulesLine(e.rules) + '</p><p class="muted small">' + progLine(e) + '</p></div>' +
          '<button class="btn primary lg" data-act="exam" data-id="' + e.id + '">' + t('home.open', { exam: f.name + ' ' + esc(e.name) }) + '</button>' +
          e.forms.map(function (fm) {
            var a = load(attemptKey(fm.id), null); if (!a || a.done) return '';
            return '<div class="resume"><span><b>' + esc(fm.label) + '</b> ' + t(a.mode === 'test' ? 'mode.test' : 'mode.practice') + ' ' + t('exam.inprogD', { a: Object.keys(a.ans).length, b: a.order.length, t: fmt(a.elapsed, true) }) + '</span>' +
              '<button class="btn sm primary" data-act="resume" data-id="' + fm.id + '">' + t('exam.resume') + '</button></div>';
          }).join('') + '</div>';
      }).join('');
      var soon = f.exams.filter(function (e) { return !e.ready; });
      return '<section class="family"><div class="family-h"><h2>' + f.name + '</h2><span class="muted">' + (TX['fam.' + f.id] ? t('fam.' + f.id) : esc(f.full)) + '</span></div>' + ready +
        (soon.length ? '<div class="soon"><b>' + t(ready ? 'home.soon' : 'home.nopack', { fam: f.name }) + '</b><ul>' + soon.map(function (e) { return '<li>' + esc(e.name) + '</li>'; }).join(' ') + '</ul></div>' : '') + '</section>';
    }).join('');
    var onb = settings.onb ? '' : '<div class="card onb"><div class="row between"><h3>' + t('onb.title') + '</h3><button class="btn sm ghost" data-act="onbclose">' + t('onb.close') + '</button></div><ol>' +
      '<li>' + t('onb.1') + '</li><li>' + t('onb.2') + '</li><li>' + t('onb.3') + '</li><li>' + t('onb.4') + '</li></ol><button class="btn" data-act="guide">' + I('help') + ' ' + t('guide.open') + '</button></div>';
    app.innerHTML = topbar() + '<main class="wrap">' +
      '<div class="hero"><h1>' + t('home.title') + '</h1><p class="muted">' + t('home.sub') + '</p></div>' + onb + fams +
      '<div class="notice small"><b>' + t('notice.title') + '</b> ' + t('notice.purpose') + ' ' + t('notice.disc') + '</div>' + starBanner() + footer() + '</main>';
    if (!settings.guide) setTimeout(guideModal, 50);
  }

  // unfinished sessions of the same exam from other devices
  function otherSessions(formId, canDrop) {
    return Sync.others(formId).map(function (o) {
      var ids = ' data-id="' + formId + '" data-o="' + esc(o.id) + '">';
      return '<div class="resume other"><span><b>' + t('sync.other') + '</b> ' + t(o.mode === 'test' ? 'mode.test' : 'mode.practice') + ' ' +
        t('exam.inprogD', { a: Object.keys(o.ans).length, b: o.order.length, t: fmt(o.elapsed, true) }) + '<br><span class="muted">' + t('sync.lastused', { t: when(Sync.acted(o)) }) + '</span></span>' +
        '<button class="btn sm primary" data-act="useother"' + ids + t('exam.resume') + '</button>' +
        (canDrop ? '<button class="btn sm ghost" data-act="dropother"' + ids + t('exam.discard') + '</button>' : '') + '</div>';
    }).join('');
  }

  // ------------------------------------------------------------------ one exam: forms, modes, handbook, history
  function vExam() {
    var fx = findExam(view.id), ex = fx.exam, r = ex.rules;
    var hist = history().filter(function (h) { return h.exam === ex.id; });
    var forms = ex.forms.map(function (f) {
      var a = load(attemptKey(f.id), null);
      var resume = a && !a.done ? '<div class="resume"><span>' + t(a.mode === 'test' ? 'exam.inprogT' : 'exam.inprogP') + ' ' +
        t('exam.inprogD', { a: Object.keys(a.ans).length, b: a.order.length, t: fmt(a.elapsed, true) }) + '</span>' +
        '<button class="btn sm primary" data-act="resume" data-id="' + f.id + '">' + t('exam.resume') + '</button>' +
        '<button class="btn sm ghost" data-act="discard" data-id="' + f.id + '">' + t('exam.discard') + '</button></div>' : '';
      resume += otherSessions(f.id, true);
      var local = '';
      if (f.local) local = '<div class="localpack" data-local="' + f.id + '"><span class="muted">' + t('exam.checking') + '</span></div>';
      var btns = f.ready
        ? lastLine(hist, f.id) + '<div class="row two"><button class="btn mode-p" data-act="setup" data-id="' + f.id + '">' + I('bulb') + ' ' + t('exam.practice') + '</button>' +
          '<button class="btn primary" data-act="intro" data-id="' + f.id + '">' + I('clock') + ' ' + t('exam.test') + '</button></div>'
        : '<div class="row"><span class="tag">' + t('home.soon') + '</span></div>';
      return '<div class="card form-card"><div class="form-h"><h3>' + esc(f.label) + '</h3></div><p>' + t('form.' + f.desc) + '</p>' + local + resume + btns + '</div>';
    }).join('');
    var rows = hist.slice(0, 12).map(histRow).join('');
    app.innerHTML = topbar() + '<main class="wrap">' +
      '<button class="link back" data-act="home">&larr; ' + t('ui.allexams') + '</button>' +
      '<div class="hero"><h1>' + fx.fam.name + ' ' + esc(ex.name) + '</h1><p class="muted">' +
      rulesLine(r) + '</p></div>' + modesHtml(r) + '<div class="forms">' + forms + '</div>' +
      '<div class="card prog-teaser"><div class="row between"><div><h3>' + t('prog.title') + '</h3><p class="muted" id="progline">' + progLine(ex) + '</p></div><button class="btn primary" data-act="progress" data-id="' + ex.id + '">' + t('prog.open') + '</button></div></div>' +
      '<div class="card"><div class="row between"><h3>' + t('hb.title') + '</h3><button class="btn sm ghost" data-act="guide">' + I('help') + ' ' + t('guide.btn') + '</button></div><div id="hbstatus" class="muted">' + t('exam.checking') + '</div></div>' +
      '<div class="card"><div class="row between"><h3>' + t('hist.title') + '</h3>' + (hist.length ? '<button class="btn sm ghost" data-act="history" data-id="' + ex.id + '">' + t('hist.all') + '</button>' : '') + '</div>' +
      (rows ? '<div class="tbl-wrap"><table class="tbl hist"><thead><tr><th>' + t('hist.date') + '</th><th>' + t('hist.form') + '</th><th>' + t('hist.mode') + '</th><th>' + t('hist.score') + '</th><th>' + t('hist.time') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">' + t('hist.none') + '</p>') +
      '</div>' + starBanner() + footer() + '</main>';
    // handbook status
    handbookModule().then(function (m) { return m.status(ex.handbook.key); }).then(function (s) {
      var el = document.getElementById('hbstatus'); if (!el) return;
      el.innerHTML = s
        ? (s.info ? '<span class="ok-ink">&#10003; ' + t('hb.verified', { title: esc(s.info.title), v: esc(s.info.version || '?'), n: s.info.pages }) + '</span>' +
            (s.info.version && ex.handbook.version && s.info.version !== ex.handbook.version ? '<br><span class="warn-ink">' + t('hb.otherver', { v: esc(s.info.version), want: esc(ex.handbook.version) }) + '</span>' : '') +
            '<br><span class="muted small">' + esc(s.name) + ' (' + (s.size / 1048576).toFixed(1) + ' MB)</span>'
          : '<span class="ok-ink">&#10003; ' + t('hb.ready', { name: esc(s.name), mb: (s.size / 1048576).toFixed(1) }) + '</span>') + ' <label class="btn sm ghost">' + t('hb.change') + '<input type="file" accept="application/pdf,.pdf" hidden data-hbfile></label>'
        : t('hb.missing', { file: '<code>' + esc(ex.handbook.file) + '</code>' }) + ' <label class="btn sm primary">' + t('hb.choose') + '<input type="file" accept="application/pdf,.pdf" hidden data-hbfile></label> <a class="small" href="https://account.ncees.org/" target="_blank" rel="noopener">' + t('hb.get') + ' &#8599;</a>';
    }).catch(function (e) { var el = document.getElementById('hbstatus'); if (el) el.textContent = String(e); });
    // local packs
    ex.forms.forEach(function (f) {
      if (!f.local) return;
      window.NDB.get('packs', f.id).then(function (rec) {
        if (rec) R.packs[f.id] = rec.pack;
        var el = document.querySelector('[data-local="' + f.id + '"]'); if (!el) return;
        var card = el.closest('.form-card');
        card.querySelectorAll('[data-act=intro],[data-act=setup]').forEach(function (b) { b.disabled = !rec; });
        el.innerHTML = rec
          ? '<span class="ok-ink">&#10003; ' + (rec.check ? t(rec.check.self ? 'imp.verified' : 'imp.verifiedall', { n: rec.check.n, a: rec.check.auto, s: rec.check.self }) : t('imp.ready', { name: esc(rec.name), n: rec.pack.questions.length })) + '</span> <label class="btn sm ghost">' + t('imp.replace') + '<input type="file" accept=".json,application/json" hidden data-packfile="' + f.id + '"></label>'
          : '<span>' + t('imp.need', { file: '<code>' + esc(f.file) + '</code>' }) + '</span> <label class="btn sm primary">' + t('imp.choose') + '<input type="file" accept=".json,application/json" hidden data-packfile="' + f.id + '"></label>';
      });
    });
  }
  // what the two modes are for, side by side
  function modesHtml(r) {
    var v = { s: r.sections.length, per: r.sections[0], time: dur(r.examMinutes), brk: r.breakMinutes };
    var col = function (k, ico, name) {
      return '<section class="mode ' + k + '"><h3>' + I(ico) + ' ' + t(name) + '</h3><p class="mode-sub">' + t('modes.' + k) + '</p><ul>' +
        [1, 2, 3, 4].map(function (i) { return '<li>' + I('check') + '<span>' + t('modes.' + k + i, v) + '</span></li>'; }).join('') + '</ul></section>';
    };
    return '<div class="card modes">' + col('p', 'bulb', 'exam.practice') + col('t', 'clock', 'exam.test') + '</div>';
  }
  // last finished result of one mock, by mode
  function lastLine(hist, formId) {
    var parts = ['test', 'practice'].map(function (m) {
      var h = hist.filter(function (x) { return x.form === formId && x.mode === m && x.total; })[0];
      return h ? t(m === 'test' ? 'mode.test' : 'mode.practice') + ' <b>' + Math.round(100 * h.correct / h.total) + '%</b> (' + h.correct + '/' + h.total + ')' : '';
    }).filter(Boolean);
    return '<p class="last-res muted small">' + (parts.length ? t('form.last') + ' ' + parts.join(' &middot; ') : t('form.none')) + '</p>';
  }
  // Optional, dismissible request to star the public repo. Never blocks anything.
  // Shown until the user clicks "Star on GitHub" (a static site cannot see real stars); the footer can bring it back.
  function starBanner() {
    if (settings.starred) return '';
    return '<div class="star-ask" role="note"><span class="star-ico" aria-hidden="true">' + I('star') + '</span><span class="grow">' + t('star.ask') + '</span>' +
      '<a class="btn sm primary" data-act="starred" href="https://github.com/minh-tin-duong/fe-pe-practice-exam" target="_blank" rel="noopener">' + t('star.btn') + ' &#8599;</a></div>';
  }
  function footer() { return '<footer class="foot muted small"><p>' + t('foot.disc') + '</p><p>' + t('foot.priv') + (COUNTER ? ' ' + t('foot.count') : '') + '</p><p>' + t('foot.lic') + (settings.starred ? ' <button class="link" data-act="starshow">' + t('star.show') + '</button>' : '') + '</p></footer>'; }
  function histRow(h) {
    var f = findForm(h.form), pct = h.total ? Math.round(100 * h.correct / h.total) : 0;
    return '<tr><td>' + new Date(h.date).toLocaleString(settings.lang === 'en' ? 'en-US' : settings.lang, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '</td><td>' + esc(f ? f.form.label : h.form) + '</td><td>' + t(h.mode === 'test' ? 'mode.test' : 'mode.practice') + '</td>' +
      '<td><b>' + pct + '%</b> <span class="muted">(' + h.correct + '/' + h.total + ')</span></td><td>' + fmt(h.used, true) + '</td>' +
      '<td><button class="btn sm ghost" data-act="openres" data-id="' + h.id + '">' + t('hist.open') + '</button></td></tr>';
  }
  function vHistory() {
    var fx = findExam(view.id);
    var hist = history().filter(function (h) { return h.exam === view.id; });
    app.innerHTML = topbar() + '<main class="wrap"><button class="link back" data-act="exam" data-id="' + view.id + '">&larr; ' + fx.fam.name + ' ' + esc(fx.exam.name) + '</button>' +
      '<div class="card"><h2>' + t('hist.title') + '</h2><div class="tbl-wrap"><table class="tbl hist"><thead><tr><th>' + t('hist.date') + '</th><th>' + t('hist.form') + '</th><th>' + t('hist.mode') + '</th><th>' + t('hist.score') + '</th><th>' + t('hist.time') + '</th><th></th></tr></thead><tbody>' +
      hist.map(histRow).join('') + '</tbody></table></div></div></main>';
  }

  // ------------------------------------------------------------------ practice setup
  function vSetup() {
    var ff = findForm(view.id);
    app.innerHTML = topbar() + '<main class="wrap"><p class="muted">' + t('ui.loading') + '</p></main>';
    loadPack(ff.form).then(function (pack) {
      if (view.name !== 'setup') return;
      var qs = qstats(ff.form.id);
      var missed = pack.questions.filter(function (q) { return lastOk(qs, q.n) === 0; }).length;
      var areas = pack.areas.map(function (a) {
        var n = pack.questions.filter(function (q) { return q.area === a.code; }).length;
        return '<label class="chk"><input type="checkbox" data-area="' + a.code + '" data-n="' + n + '" checked> <span>' + esc(a.title) + '</span> <span class="muted">' + n + '</span></label>';
      }).join('');
      app.innerHTML = topbar() + '<main class="wrap narrow"><button class="link back" data-act="exam" data-id="' + ff.exam.id + '">&larr; ' + esc(ff.fam.name + ' ' + ff.exam.name) + '</button>' +
        '<div class="card"><h2>' + t('setup.title', { form: esc(ff.form.label) }) + '</h2><ul class="points">' +
        [['compass', 'cbt.hint', 'setup.p1'], ['bulb', 'cbt.explain', 'setup.p2'], ['clock', 'setup.clocks', 'setup.p3'], ['pause', 'cbt.pause', 'setup.p4']].map(function (x) {
          return '<li>' + I(x[0]) + '<span><b>' + t(x[1]) + '</b> ' + t(x[2], { pace: (ff.exam.rules.paceSeconds / 60).toFixed(1).replace('.', settings.lang === 'vi' || settings.lang === 'es' ? ',' : '.') }) + '</span></li>';
        }).join('') + '</ul>' +
        '<h4>' + t('setup.which') + '</h4><div class="seg" data-seg="scope">' +
        '<button class="on" data-v="all">' + t('setup.all', { n: pack.questions.length }) + '</button>' +
        '<button data-v="areas">' + t('setup.byarea') + '</button>' +
        '<button data-v="missed"' + (missed ? '' : ' disabled') + '>' + t('setup.missed', { n: missed }) + '</button></div>' +
        '<div class="areas" hidden><div class="row"><button class="btn sm ghost" data-act="areasall">' + t('setup.selall') + '</button><button class="btn sm ghost" data-act="areasnone">' + t('setup.selnone') + '</button></div>' + areas + '</div>' +
        '<h4>' + t('setup.order') + '</h4><div class="seg" data-seg="order"><button class="on" data-v="seq">' + t('setup.seq') + '</button><button data-v="rand">' + t('setup.rand') + '</button></div><p class="muted small" id="order-help">' + t('setup.seqhelp') + '</p>' +
        '<div class="row between setup-go"><span id="setup-sum" data-missed="' + missed + '" data-total="' + pack.questions.length + '" data-min="' + ff.exam.rules.examMinutes + '" aria-live="polite"></span><button class="btn primary lg" data-act="startpractice" data-id="' + ff.form.id + '">' + t('setup.start') + '</button></div></div></main>';
      setupSum();
    }).catch(function () { app.innerHTML = topbar() + '<main class="wrap"><div class="card"><p>' + t('ui.packmissing') + '</p><button class="btn" data-act="exam" data-id="' + ff.exam.id + '">&larr;</button></div></main>'; });
  }

  // how many questions are chosen, and the exam time that goes with them
  function setupSum() {
    var el = document.getElementById('setup-sum'); if (!el) return;
    var scope = document.querySelector('[data-seg=scope] .on').dataset.v, n = +el.dataset.total;
    if (scope === 'missed') n = +el.dataset.missed;
    if (scope === 'areas') n = [].reduce.call(document.querySelectorAll('[data-area]:checked'), function (s, x) { return s + +x.dataset.n; }, 0);
    el.innerHTML = t('setup.sum', { n: '<b>' + n + '</b>', t: dur(Math.round(el.dataset.min * n / el.dataset.total)) });
  }

  // ------------------------------------------------------------------ test instructions (like the CBT tutorial)
  function vIntro() {
    var ff = findForm(view.id), r = ff.exam.rules;
    var total = r.sections.reduce(function (a, b) { return a + b; }, 0);
    app.innerHTML = topbar() + '<main class="wrap narrow"><button class="link back" data-act="exam" data-id="' + ff.exam.id + '">&larr; ' + esc(ff.fam.name + ' ' + ff.exam.name) + '</button>' +
      '<div class="card intro"><h2>' + t('intro.title', { exam: esc(ff.fam.name + ' ' + ff.exam.name), form: esc(ff.form.label) }) + '</h2>' + dayHtml(r, total) +
      '<h4>' + t('intro.rules') + '</h4><ul>' +
      ['l2', 'l3', 'l4', 'l8', 'l9', 'l6', 'l7'].map(function (k) { return '<li>' + t('intro.' + k, { time: dur(r.examMinutes), brk: r.breakMinutes }) + '</li>'; }).join('') +
      '<li>' + t('onb.6') + '</li><li>' + t('intro.l10') + '</li></ul>' +
      '<p class="muted small">' + t('intro.keys') + '</p>' +
      '<div class="row end"><button class="btn primary lg" data-act="starttest" data-id="' + ff.form.id + '">' + t('intro.start') + '</button></div></div></main>';
  }

  // the real appointment, part by part, and what this app does for each part
  function dayHtml(r, total) {
    var d = r.day; if (!d) return '<p>' + t('intro.l1', { n: total, s: r.sections.length, per: r.sections.join(' / ') }) + '</p>';
    var row = function (a, m, here) { return '<tr><td>' + a + '</td><td class="num">' + dur(m) + '</td><td>' + here + '</td></tr>'; };
    return '<h4>' + t('day.title') + '</h4><table class="tbl day"><thead><tr><th>' + t('day.part') + '</th><th class="num">' + t('day.real') + '</th><th>' + t('day.here') + '</th></tr></thead><tbody>' +
      row(t('day.nda'), d.nda, t('day.no')) + row(t('day.tut'), d.tutorial, t('day.thispage')) +
      row('<b>' + t('day.exam', { n: total, s: r.sections.length, per: r.sections.join(' / ') }) + '</b>', r.examMinutes, t('day.same')) +
      row(t('day.brk'), r.breakMinutes, t('day.same')) +
      '</tbody><tfoot>' + row(t('day.total'), d.total, '') + '</tfoot></table>';
  }

  // ------------------------------------------------------------------ attempts
  function newAttempt(form, exam, pack, mode, order) {
    var r = exam.rules;
    var a = { v: 1, id: 'a' + Date.now().toString(36), form: form.id, exam: exam.id, mode: mode, started: Date.now(), order: order,
      cur: 0, sec: 0, ans: {}, flag: {}, tq: {}, exp: {}, hint: {}, visited: {}, phase: 'q', filter: null, elapsed: 0, done: false };
    if (mode === 'test') {
      var b = [], s = 0;
      r.sections.forEach(function (n) { b.push([s, Math.min(order.length, s + n)]); s += n; });
      a.bounds = b; a.examLeft = r.examMinutes * 60; a.breakLeft = r.breakMinutes * 60; a.breakOver = 0;
    } else {
      a.bounds = [[0, order.length]];
      // practice clock: the exam time scaled to the questions chosen (5:20 for all 110); it never stops the session
      a.budget = Math.round(r.examMinutes * 60 * order.length / pack.questions.length);
    }
    return a;
  }
  function begin(formId, mode, opts) {
    var ff = findForm(formId);
    loadPack(ff.form).then(function (pack) {
      var idx = pack.questions.map(function (_, i) { return i; });
      if (mode === 'practice') {
        if (opts.scope === 'areas') idx = idx.filter(function (i) { return opts.areas.indexOf(pack.questions[i].area) >= 0; });
        if (opts.scope === 'missed') { var qs = qstats(formId); idx = idx.filter(function (i) { return lastOk(qs, pack.questions[i].n) === 0; }); }
        if (opts.scope === 'list') idx = opts.list.map(function (n) { return pack.questions.findIndex(function (q) { return q.n === n; }); }).filter(function (i) { return i >= 0; });
        if (opts.order === 'rand') for (var i = idx.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = idx[i]; idx[i] = idx[j]; idx[j] = x; }
        if (!idx.length) return;
      }
      Sync.keep(formId); localStorage.removeItem(attemptKey(formId));
      EX = findForm(ff.form.id).exam; A = newAttempt(ff.form, EX, pack, mode, idx); P = pack;
      saveAttempt();
      go({ name: 'cbt' });
    });
  }
  function resume(formId) {
    var ff = findForm(formId), a = load(attemptKey(formId), null);
    if (!a) return;
    loadPack(ff.form).then(function (pack) { A = a; P = pack; EX = findForm(ff.form.id).exam; go({ name: 'cbt' }); if (A.mode === 'practice') pauseModal(true); })
      .catch(function () { alertModal(t('ui.packmissing')); });
  }

  // ------------------------------------------------------------------ the exam screen
  var hbOpen = false, hbWidth = load('ncees.hbwidth', 48), showExp = false, showHint = false;
  function curQ() { return P.questions[A.order[A.cur]]; }
  // practice redo after Explain: a second try that never changes the recorded first answer
  function redoing(qi) { return A.mode === 'practice' && A.redo && A.redo[qi] && !A.redo[qi].off; }
  function secRange() { return A.bounds[A.sec]; }
  function modePill(test) { return ' <span class="mode-pill ' + (test ? 't' : 'p') + '">' + t(test ? 'mode.test' : 'mode.practice') + '</span>'; }
  function vCbt() {
    if (A.phase === 'review') return vSectionReview();
    if (A.phase === 'breakAsk' || A.phase === 'break') return vBreak();
    var q = curQ(), qi = A.order[A.cur], r = EX.rules, test = A.mode === 'test';
    var rg = secRange(), pos = A.cur - rg[0] + 1, cnt = rg[1] - rg[0];
    A.visited[qi] = 1;
    var redo = !test && redoing(qi);
    var locked = false;   // practice: answers stay changeable after Hint and Explain; test: until the section is submitted
    var v = redo ? A.redo[qi].v : A.ans[qi];
    var filterInfo = A.filter ? '<span class="filter-pill">' + t('cbt.reviewing', { what: t('rk.' + A.filter.kind), a: A.filter.list.indexOf(A.cur) + 1, b: A.filter.list.length }) + '</span>' : '';
    var head = '<header class="cbt-top">' +
      '<div class="cbt-title"><b>' + esc(findForm(A.form).exam.name ? 'FE ' + findForm(A.form).exam.name : '') + '</b> &middot; ' + esc(findForm(A.form).form.label) +
      (test ? ' &middot; ' + t('cbt.section', { a: A.sec + 1, b: A.bounds.length }) : '') + modePill(test) + '</div>' +
      '<div class="cbt-clocks">' +
      (test ? '<button class="clock main" data-act="toggleclock" title="' + t('cbt.hideclock') + '"><span class="lbl">' + t('cbt.remaining') + '</span><span id="clk-exam" class="val"></span></button>'
            : '<div class="clock main" title="' + t('cbt.budgethint') + '"><span class="lbl" id="clk-lbl">' + t('cbt.budget') + '</span><span id="clk-exam" class="val"></span></div>') +
      (!test ? '<div class="clock pace" title="' + t('cbt.pacehint', { pace: (r.paceSeconds / 60).toFixed(1) }) + '"><span class="lbl">' + t('cbt.qtimer') + '</span><span id="clk-q" class="val"></span></div>' : '') +
      '</div><div class="cbt-qnum"><span class="qn-ico">' + I('list') + '</span> ' + t('cbt.qof', { a: pos, b: cnt }) + '<span class="qn-mode">' + (test ? t('cbt.section', { a: A.sec + 1, b: A.bounds.length }) : t('mode.practice')) + '</span></div></header>';
    var tools = '<div class="cbt-tools qtools">' +
      '<button class="btn tool' + (hbOpen ? ' on' : '') + '" data-act="hb"><span class="ico">' + I('book') + '</span> ' + lbl('cbt.handbook', 'cbt.handbook1') + '</button>' + calcBtn() +
      (!test ? '<button class="btn tool' + (showHint ? ' on' : '') + '" data-act="hint"><span class="ico">' + I('compass') + '</span> ' + t('cbt.hint') + '</button>' : '') +
      (!test ? '<button class="btn tool' + (showExp ? ' on' : '') + '" data-act="explain"><span class="ico">' + I('bulb') + '</span> ' + t('cbt.explain') + '</button>' : '') +
      filterInfo + '<span class="grow"></span>' +
      (!test ? '<button class="btn tool" data-act="pause"><span class="ico">' + I('pause') + '</span> ' + t('cbt.pause') + '</button>' : '') +
      (test ? '' : prefsHtml()) +   // the real exam screen has no language or color controls
      '<button class="btn tool flagbtn' + (A.flag[qi] ? ' flagged' : '') + '" data-act="flag" aria-pressed="' + (A.flag[qi] ? 'true' : 'false') + '"><span class="ico">' + I('flagf') + '</span> ' + lbl(A.flag[qi] ? 'cbt.flagged' : 'cbt.flag', 'cbt.flag1') + '</button></div>';
    var body = '<div class="qpane-inner"><div class="qhead"><span class="qno">' + t('cbt.question') + ' ' + pos + '</span>' +
      '<span class="muted small">' + (test ? '' : t('cbt.bankno', { n: q.n })) + (A.flag[qi] ? (test ? '' : ' &middot; ') + '<span class="flag-ink">' + I('flagf') + ' ' + t('cbt.flagged') + '</span>' : '') + '</span></div>' +
      (redo ? '<div class="redo-bar" role="status">' + I('bulb') + ' ' + t('redo.note') + '</div>' : '') +
      questionHtml(q, v, locked || false, !test && A.exp[qi] && !redo) +
      (redo ? redoHtml(q, qi) : '') +
      (!test && showHint ? hbLinks(hintHtml(q)) : '') + (!test && showExp && !redo ? explainHtml(q, v) + redoBtn(q, qi) : '') + '</div>';
    var prevDis = A.filter ? A.filter.list.indexOf(A.cur) <= 0 : A.cur <= rg[0];
    var foot = '<footer class="cbt-bottom">' +
      '<button class="btn nav" data-act="navigator">' + I('grid') + ' ' + t(test ? 'cbt.reviewscreen' : 'cbt.navigator') + '</button><span class="grow"></span>' +
      '<button class="btn nav" data-act="prev"' + (prevDis ? ' disabled' : '') + '>&#8592; ' + t('cbt.prev') + '</button>' +
      '<button class="btn nav primary" data-act="next">' + t('cbt.next') + ' &#8594;</button></footer>';
    app.innerHTML = '<div class="cbt">' + head + tools + '<div class="cbt-body' + (hbOpen ? ' with-hb' : '') + '" style="--hbw:' + hbWidth + '%">' +
      (hbOpen ? '<section class="hbpane" id="hbpane"></section><div class="splitter" id="splitter" title="' + t('cbt.drag') + '"></div>' : '') +
      '<section class="qpane" id="qpane">' + body + '</section>' +
      '</div>' + foot + '</div>';
    if (hbOpen) mountHandbook();
    startTimer();
    tickPaint();
    saveAttempt();
  }
  function redoHtml(q, qi) {
    var R = A.redo[qi], res = '';
    if (R.checked != null) res = R.checked ? '<p class="redo-res ok">&#10003; ' + t('redo.ok') + '</p>' : '<p class="redo-res bad">&#10007; ' + t('redo.bad') + '</p>';
    return '<div class="redo-box"><button class="btn primary" data-act="redocheck">' + t('redo.check') + '</button> ' +
      '<button class="btn" data-act="redoend">' + t('redo.end') + '</button>' + res + '</div>';
  }
  function redoBtn(q, qi) {
    if (A.mode !== 'practice' || qType(q) === 'self') return '';
    var last = A.redo && A.redo[qi] && A.redo[qi].checked != null ? ' <span class="muted small">' + t('redo.last', { r: t(A.redo[qi].checked ? 'redo.lastok' : 'redo.lastbad') }) + '</span>' : '';
    return '<div class="redo-cta"><button class="btn" data-act="redo">' + I('flag') + ' ' + t('redo.btn') + '</button>' + last + '<p class="muted small">' + t('redo.help') + '</p></div>';
  }
  function questionHtml(q, v, locked, reveal) {
    var ty = qType(q), html = '';
    if (ty === 'spot') return spotHtml(q, v, locked, reveal);
    if (q.img) html += '<div class="qimg"><img src="' + q.img + '" alt="Question ' + q.n + '" data-act="zoom" title="' + t('img.zoom') + '"></div><p class="zoom-tip muted small">' + t('img.zoom') + '</p>';
    if (q.q) html += '<div class="qtext">' + q.q + '</div>';
    if (ty === 'single' || ty === 'multi') {
      if (ty === 'multi') html += '<p class="muted small">' + t('cbt.selectall') + '</p>';
      html += '<div class="opts" role="' + (ty === 'multi' ? 'group' : 'radiogroup') + '">' + q.ch.map(function (c, i) {
        var on = ty === 'multi' ? (v || []).indexOf(i) >= 0 : v === i;
        var cls = 'opt' + (on ? ' on' : '') + (ty === 'multi' ? ' multi' : '');
        if (reveal) { var ok = ty === 'multi' ? q.ans.indexOf(i) >= 0 : q.ans === i; if (ok) cls += ' right'; else if (on) cls += ' wrong'; }
        return '<button class="' + cls + '" data-act="pick" data-i="' + i + '"' + (locked ? ' disabled' : '') + ' role="' + (ty === 'multi' ? 'checkbox' : 'radio') + '" aria-checked="' + on + '">' +
          '<span class="mark"></span><span class="let">' + 'ABCDEFGH'[i] + '.</span><span class="otext">' + (c || '') + '</span></button>';
      }).join('') + '</div>';
    } else if (ty === 'match') {
      html += matchHtml(q, v, locked, reveal);
    } else if (ty === 'num') {
      html += '<div class="numans"><label>' + t('cbt.youranswer') + ' <input type="text" inputmode="decimal" data-num value="' + esc(v || '') + '"' + (locked ? ' disabled' : '') + '> ' + (q.unit || '') + '</label></div>';
    } else {
      html += '<div class="numans"><label>' + t('cbt.selfans') + '<textarea data-self rows="2"' + (locked ? ' disabled' : '') + '>' + esc(v || '') + '</textarea></label><p class="muted small">' + t('cbt.selfhint') + '</p></div>';
    }
    return html;
  }
  // text typed under the old "grade it yourself" form of a question stays visible
  function oldNote(v) { return typeof v === 'string' && v.trim() ? '<p class="muted small">&ldquo;' + esc(v) + '&rdquo;</p>' : ''; }

  // point and click: the mark goes to the nearest allowed point of the picture, or to the area that was tapped
  function spotOverlay(q, v, reveal) {
    var S = q.spots, out = '', cls = function (i) { return (v === i ? ' on' : '') + (reveal && q.ans === i ? ' right' : reveal && v === i ? ' wrong' : ''); };
    S.items.forEach(function (it, i) {
      var c = cls(i);
      if (it.poly) out += '<polygon class="sp-area' + c + '" points="' + it.poly.map(function (p) { return p.join(','); }).join(' ') + '"/>';
      else if (c) out += '<g class="sp-pt' + c + '"><circle cx="' + it.x + '" cy="' + it.y + '" r="13"/><path d="M' + (it.x - 20) + ' ' + it.y + 'h40M' + it.x + ' ' + (it.y - 20) + 'v40"/></g>';
    });
    return out;
  }
  function spotRead(q, v) { return typeof v === 'number' ? t('spot.mark', { a: ansLabel(q, v) }) : t('spot.none'); }
  function spotHtml(q, v, locked, reveal) {
    var S = q.spots, dis = locked ? ' disabled' : '';
    return (q.q ? '<div class="qtext">' + q.q + '</div>' : '') + '<div class="spot' + (locked ? ' locked' : '') + '"><div class="qimg"><div class="spot-wrap"><img src="' + q.img + '" alt="Question ' + q.n + '">' +
      '<svg class="spot-ov" viewBox="0 0 ' + S.w + ' ' + S.h + '" preserveAspectRatio="none" aria-hidden="true"' + (locked ? '' : ' data-act="spot"') + '>' + spotOverlay(q, v, reveal) + '</svg></div></div>' +
      (locked ? '' : '<p class="muted small">' + t('spot.help') + '</p>') +
      '<div class="spot-bar"><button class="btn" data-act="spotstep" data-d="-1" aria-label="' + t('spot.prev') + '" title="' + t('spot.prev') + '"' + dis + '>&#9664;</button>' +
      '<span class="spot-read" aria-live="polite">' + spotRead(q, v) + '</span>' +
      '<button class="btn" data-act="spotstep" data-d="1" aria-label="' + t('spot.next') + '" title="' + t('spot.next') + '"' + dis + '>&#9654;</button></div>' + oldNote(v) + '</div>';
  }
  function inPoly(p, x, y) {
    for (var i = 0, j = p.length - 1, c = false; i < p.length; j = i++)
      if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return c;
  }
  function spotAt(q, svg, cx, cy) {
    var S = q.spots, r = svg.getBoundingClientRect(), x = (cx - r.left) / r.width * S.w, y = (cy - r.top) / r.height * S.h, best = null, bd = S.reach || 70;
    S.items.forEach(function (it, i) {
      if (it.poly) { if (inPoly(it.poly, x, y)) best = i; return; }
      var d = Math.sqrt((it.x - x) * (it.x - x) + (it.y - y) * (it.y - y)); if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  // drag and drop: v[i] is the box that holds item i (null = still in the list)
  var mSel = null;   // item picked up with a tap or the keyboard
  function matchHtml(q, v, locked, reveal) {
    var M = q.match, w = Array.isArray(v) ? v : [], dis = locked ? ' disabled' : '';
    var chip = function (i) {
      var c = 'm-chip' + (mSel === i && !locked ? ' sel' : '') + (reveal && w[i] != null ? (w[i] === q.ans[i] ? ' right' : ' wrong') : '');
      return '<button class="' + c + '" data-act="mitem" data-i="' + i + '" aria-pressed="' + (mSel === i) + '"' + dis + '>' + M.items[i] + '</button>';
    };
    var chips = function (k) { return M.items.map(function (x, i) { return (w[i] == null ? null : w[i]) === k ? chip(i) : ''; }).join(''); };
    return '<div class="match' + (locked ? ' locked' : '') + (mSel != null && !locked ? ' picking' : '') + '">' + (locked ? '' : '<p class="muted small">' + t(M.one ? 'match.help1' : 'match.help') + '</p>') +
      '<div class="m-pool" data-act="mslot" data-i="-1">' + (M.title ? '<span class="m-t">' + M.title + '</span>' : '') + (chips(null) || '<span class="muted small">' + t('match.empty') + '</span>') + '</div>' +
      '<div class="m-slots">' + M.slots.map(function (s, k) {
        return '<div class="m-slot" data-act="mslot" data-i="' + k + '"><button class="m-h" data-act="mslot" data-i="' + k + '"' + dis + '>' + s + '</button><div class="m-in">' + chips(k) + '</div></div>';
      }).join('') + '</div><p class="muted small" aria-live="polite">' + t('match.count', { a: matchCount(q, w), b: matchTotal(q) }) + '</p>' + oldNote(v) + '</div>';
  }
  function placeItem(i, k) {
    var q = curQ(), v = curAns(), w = q.match.items.map(function (x, j) { return Array.isArray(v) && v[j] != null ? v[j] : null; });
    if (k >= 0 && q.match.one) w = w.map(function (x) { return x === k ? null : x; });   // one item per box: the old one goes back to the list
    w[i] = k >= 0 ? k : null; mSel = null;
    setAnswer(w.some(function (x) { return x != null; }) ? w : null);
  }
  function tapItem(it) {
    var v = curAns(), at = Array.isArray(v) && v[it] != null ? v[it] : null;
    if (mSel != null && mSel !== it && at != null) placeItem(mSel, at);   // tapped an item that sits in a box: use that box
    else { mSel = mSel === it ? null : it; paintAnswer(curQ(), v); }
    var c = document.querySelector('.m-chip[data-i="' + it + '"]'); if (c) c.focus();
  }
  function curAns() { var qi = A.order[A.cur]; return redoing(qi) ? A.redo[qi].v : A.ans[qi]; }
  function setAnswer(v) {   // spot and match questions
    var q = curQ(), qi = A.order[A.cur];
    if (redoing(qi)) { A.redo[qi].v = v; A.redo[qi].checked = null; var rr = document.querySelector('.redo-res'); if (rr) rr.remove(); }
    else A.ans[qi] = v;
    saveAttempt();
    if (A.mode === 'practice' && A.exp[qi] && !redoing(qi)) {   // solution shown: repaint right/wrong marks
      var im = document.querySelector('.spot .qimg'), sx = im ? im.scrollLeft : 0; rerenderKeep(); im = document.querySelector('.spot .qimg'); if (im) im.scrollLeft = sx; return;
    }
    paintAnswer(q, v);
  }
  function paintAnswer(q, v) {   // only the answer area, so the page does not jump
    if (qType(q) === 'spot') { document.querySelector('.spot-ov').innerHTML = spotOverlay(q, v, false); document.querySelector('.spot-read').innerHTML = spotRead(q, v); return; }
    var m = document.querySelector('.match'), qi = A.order[A.cur]; if (m) m.outerHTML = matchHtml(q, v, false, A.mode === 'practice' && A.exp[qi] && !redoing(qi));
  }
  // dragging with a mouse or a finger; a press without movement stays a tap
  (function () {
    var d = null, done = 0, tapped = 0;
    document.addEventListener('pointerdown', function (e) {
      var c = e.target.closest && e.target.closest('.m-chip'); if (!c || c.disabled || e.button > 0 || !A || view.name !== 'cbt') return;
      d = { c: c, i: +c.dataset.i, x: e.clientX, y: e.clientY, id: e.pointerId, g: null };
    });
    document.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id) return;
      if (!d.g) {
        if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 7) return;
        var r = d.c.getBoundingClientRect();
        d.g = d.c.cloneNode(true); d.g.className = 'm-chip ghost'; d.g.removeAttribute('data-act'); d.g.style.width = r.width + 'px'; d.dx = d.x - r.left; d.dy = d.y - r.top;
        document.body.appendChild(d.g); d.c.classList.add('away');
      }
      d.g.style.left = e.clientX - d.dx + 'px'; d.g.style.top = e.clientY - d.dy + 'px';
      var o = over(e), old = document.querySelector('.m-over'); if (old && old !== o) old.classList.remove('m-over'); if (o) o.classList.add('m-over');
      var pane = document.getElementById('qpane');   // near the edge of the page: scroll it
      if (pane) { var pr = pane.getBoundingClientRect(); if (e.clientY > pr.bottom - 40) pane.scrollTop += 12; else if (e.clientY < pr.top + 40) pane.scrollTop -= 12; }
      e.preventDefault();
    });
    function over(e) { var el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest ? el.closest('.m-slot, .m-pool') : null; }
    function end(e, drop) {
      if (!d || e.pointerId !== d.id) return;
      var x = d; d = null;
      if (!x.g) {   // a finger tap: phones can leave out the click right after a fast drag, so do not wait for it
        if (drop && e.pointerType === 'touch') { tapped = Date.now(); setTimeout(function () { if (A && view.name === 'cbt' && document.contains(x.c)) tapItem(x.i); }, 30); }
        return;
      }
      x.g.remove(); x.c.classList.remove('away'); var o = drop ? over(e) : null, old = document.querySelector('.m-over'); if (old) old.classList.remove('m-over');
      done = 1; setTimeout(function () { done = 0; if (o && A && view.name === 'cbt') placeItem(x.i, +o.dataset.i); }, 30);   // after touchend: replacing the touched button earlier makes the browser drop the next tap
    }
    document.addEventListener('pointerup', function (e) { end(e, true); });
    document.addEventListener('pointercancel', function (e) { end(e, false); });
    document.addEventListener('click', function (e) { if (done || (e.detail && Date.now() - tapped < 700 && e.target.closest('.m-chip'))) { done = 0; e.stopPropagation(); e.preventDefault(); } }, true);   // the click that ends a drag is not a tap
  })();
  function correctText(q) {
    var ty = qType(q);
    if (ty === 'spot' || ty === 'match') return ansLabel(q, q.ans);
    if (ty === 'single') return '(' + 'ABCD'[q.ans] + ') ' + q.ch[q.ans];
    if (ty === 'multi') return q.ans.map(function (i) { return '(' + 'ABCDEFGH'[i] + ')'; }).join(', ');
    if (ty === 'num') return esc(q.ans) + ' ' + (q.unit || '');
    return q.ansText || t('exp.seesol');
  }
  // turn handbook references such as "[HB 98]", "[HB 49, 51]", "[HB 65–66]" or "HB 95–101" into buttons that open that printed page
  function hbLinks(html) {
    if (!EX || !EX.handbook) return html;
    return html.split(/(<[^>]*>)/).map(function (part) {
      if (part.charAt(0) === '<') return part;
      // "[HB 64]" becomes one button (the brackets were only there to mark the ref in print)
      return part.replace(/(\[\s*)?HB\s*(\d+(?:\s*[\u2013-]\s*\d+)?(?:\s*,\s*\d+(?:\s*[\u2013-]\s*\d+)?)*)(?!\.\d|\d)(\s*\])?/g, function (m, open, list, close) {
        var keep = open && close ? ['', ''] : [open || '', close || ''];
        return keep[0] + list.split(/\s*,\s*/).map(function (pg, k) {
          var first = pg.split(/\s*[\u2013-]\s*/)[0];
          return '<button type="button" class="hbref" data-act="hbgo" data-p="' + first + '" title="' + t('hint.gopage', { p: pg }) + '">' + (k ? '' : 'HB ') + pg.replace('-', '\u2013') + '</button>';
        }).join(', ') + keep[1];
      });
    }).join('');
  }
  var selfGraded = false;   // review of an older result whose question was graded by the user
  function explainHtml(q, v, noLinks) {
    var out = explainHtml0(q, v);
    return noLinks ? out : hbLinks(out);
  }
  // US units for readers who know SI: how the units change, the same numbers in SI, and a check in SI
  function unitsHtml(u) {   // the US unit changes this solution needs (÷27, ÷12, mph in the formula...)
    return u && u.conv.length ? '<div class="units"><h4>' + t('unit.title') + '</h4><ul>' + u.conv.map(function (x) { return '<li>' + x.replace(/\((HB[ \u00A0]\d+)\)([.,:]?)/g, '<span class="eq">($1)$2</span>') + '</li>'; }).join('') + '</ul></div>' : '';
  }
  var morePick = {};   // choice in the optional harder question ('pack:question:i' -> choice, -1 = only the solution was opened); kept until the page closes
  function pickMore(b) {
    var n = +b.dataset.n, q = P.questions.filter(function (x) { return x.n === n; })[0], old = b.closest('.more'), key = old.dataset.k, c = b.dataset.c;
    if (c == null) delete morePick[key]; else morePick[key] = +c;
    var d = document.createElement('div'); d.innerHTML = explainHtml(q, null, view.name === 'review');   // only this block is replaced, so the page does not jump
    var nu = [].filter.call(d.querySelectorAll('.more'), function (x) { return x.dataset.k === key; })[0]; var pane = old.closest('.qpane'), y = pane ? pane.scrollTop : 0;
    if (pane) pane.style.overflowAnchor = 'none';   // the longer block must not push the choices out of view
    old.replaceWith(nu);
    if (pane) { pane.scrollTop = y; requestAnimationFrame(function () { pane.style.overflowAnchor = ''; }); }
    var f = nu.querySelector(c >= 0 ? '.mopt[data-c="' + c + '"]' : '.mopt'); if (f) f.focus({ preventScroll: c >= 0 });
  }
  function explainHtml0(q, v) {
    var ty = qType(q), ans = isAnswered(q, v), ok = isCorrect(q, v, A && A.self && A.self[q.n]);
    var verdict = ty === 'self' || selfGraded ? '' : (!ans ? '<div class="verdict none">' + t('exp.noans') + '</div>' : ok ? '<div class="verdict ok">&#10003; ' + t('exp.right') + '</div>' : '<div class="verdict bad">&#10007; ' + t('exp.wrong', { you: ansLabel(q, v) }) + '</div>');
    var h = '<div class="explain"><h3>' + t('exp.title') + '</h3>' + verdict +
      '<p class="ansline"><b>' + t('exp.answer') + '</b> ' + correctText(q) + '</p>';
    var qi0 = A && A.order ? A.order[A.cur] : null;
    if (A && A.mode === 'practice' && view.name === 'cbt' && A.pre && qi0 != null && (qi0 in A.pre) && JSON.stringify(A.pre[qi0]) !== JSON.stringify(v) && ty !== 'num' && ty !== 'self')
      h += '<p class="small muted">' + t('exp.scored', { a: isAnswered(q, A.pre[qi0]) ? ansLabel(q, A.pre[qi0]) : t('res.blank') }) + '</p>';
    var area = P.areas.filter(function (a) { return a.code === q.area; })[0];
    if (area) h += '<p class="small"><b>' + t('exp.topic') + '</b> ' + esc(area.title) + (q.hb ? ' &middot; ' + q.hb : '') + '</p>';
    if (q.find) h += '<p><b>' + t('exp.find') + '</b> ' + q.find + '</p>';
    h += figHtml(q);
    var stepsHtml = function (list) {
      return '<ol class="steps">' + list.map(function (s) {
        if (s.text) return '<li><div class="st-t">' + s.text + (s.hb || '') + '</div></li>';
        return '<li><div class="st-t"><b>' + s.title + '</b>' + (s.hb || '') + '</div>' +
          (s.f ? '<div class="st-row"><span class="st-l">' + t('exp.formula') + '</span><span class="st-m">' + s.f + '</span></div>' : '') +
          (s.sub ? '<div class="st-row"><span class="st-l">' + t('exp.plug') + '</span><span class="st-m">' + s.sub + ' <span class="eq">=</span> <b class="res">' + s.res + '</b></span></div>' : '') + '</li>';
      }).join('') + '</ol>';
    };
    var keysHtml = function (list, deg) {
      return list && list.length ? '<h4>' + t('exp.keys', { calc: esc(EX.calculator || 'Calculator') }) + (deg ? ' <span class="muted">(' + t('exp.deg') + ')</span>' : '') + '</h4><div class="keys">' +
        list.map(function (k) { return '<div class="keyline"><span class="st-l">' + t('exp.step', { n: k.step }) + '</span><span class="kl">' + k.keys + ' <span class="arrow-to">&rarr;</span> <b>' + k.res + '</b></span></div>'; }).join('') + '</div>' : '';
    };
    var ways = q.ways && q.ways.length;
    var hasSteps = q.steps && q.steps.length;
    var fromHb = hasSteps && q.steps.some(function (s) { return /HB/.test(s.hb || s.text || ''); });   // no printed formula at all: plain "Way 1"
    if (hasSteps) h += '<h4>' + (!ways ? t('exp.solution') : fromHb ? t('exp.way1') : t('exp.wayn', { n: 1 })) + '</h4>' + stepsHtml(q.steps);
    h += keysHtml(q.keys, q.deg) + unitsHtml(q.units);
    // uploaded official pack: the scanned NCEES solution is Way 1 unless the pack gives handbook steps first
    if (q.solImg) h += (ways || hasSteps ? '<h4>' + (hasSteps ? t('exp.official') : t('exp.way1off')) + '</h4>' : '') +
      '<div class="qimg sol"><img src="' + q.solImg + '" alt="Solution ' + q.n + '" data-act="zoom" title="' + t('img.zoom') + '"></div><p class="zoom-tip muted small">' + t('img.zoom') + '</p>';
    if (ways) q.ways.forEach(function (w, i) {
      h += '<div class="way"><h4>' + t('exp.wayn', { n: i + 2 }) + ': ' + w.title + '</h4>' + (w.note ? '<p class="way-note">' + w.note + '</p>' : '') + stepsHtml(w.steps) + keysHtml(w.keys, w.deg) + '</div>';
    });
    var whyHtml = function (list) { return '<h4>' + t('exp.why') + '</h4><ul class="why">' + list.map(function (w) { return '<li><b>(' + w[0] + ')</b> ' + w[1] + ': ' + w[2] + '.</li>'; }).join('') + '</ul>'; };
    (q.more || []).forEach(function (m, i) {   // formulas to remember, then an optional harder question; nothing here is scored or saved
      var key = P.id + ':' + q.n + ':' + i, sel = morePick[key], done = sel != null;
      h += '<div class="way more" data-k="' + key + '"><h4>' + m.title + '</h4><p class="way-note">' + m.note + '</p><ul class="rules">' +
        m.rules.map(function (s) { return '<li><div class="st-t"><b>' + s.title + '</b>' + s.hb + '</div><div class="st-m">' + s.f + '</div></li>'; }).join('') + '</ul><p class="way-note">' + m.tip + '</p>' +
        '<h4>' + t('more.title') + '</h4><p class="small muted">' + t('more.sub') + '</p><p class="more-q">' + m.ask + '</p><div class="mopts">' + m.ch.map(function (c, k) {
          return '<button type="button" class="mopt' + (done && k === m.ans ? ' right' : done && k === sel ? ' wrong' : '') + '" data-act="morepick" data-n="' + q.n + '" data-i="' + i + '" data-c="' + k + '" aria-pressed="' + (k === sel) + '"><b>' + 'ABCD'[k] + '.</b><span>' + c + '</span></button>'; }).join('') + '</div>' +
        (!done ? '<button type="button" class="btn sm" data-act="morepick" data-n="' + q.n + '" data-i="' + i + '" data-c="-1">' + t('more.show') + '</button>'
          : (sel < 0 ? '' : sel === m.ans ? '<div class="verdict ok">&#10003; ' + t('exp.right') + '</div>' : '<div class="verdict bad">&#10007; ' + t('exp.wrong', { you: 'ABCD'[sel] }) + '</div>') +
            '<p class="ansline"><b>' + t('exp.answer') + '</b> ' + 'ABCD'[m.ans] + '. ' + m.ch[m.ans] + '</p>' + figHtml(q, m.fig) + '<h4>' + t('exp.solution') + '</h4>' + stepsHtml(m.steps) + keysHtml(m.keys, m.deg) + whyHtml(m.why) +
            '<button type="button" class="btn sm" data-act="morepick" data-n="' + q.n + '" data-i="' + i + '">' + t('more.again') + '</button>') + '</div>';
    });
    if (q.tip) h += '<div class="tip"><b>' + t('exp.shortcut', { calc: esc(EX.calculator || '') }) + '</b> ' + q.tip + '</div>';
    if (q.why && q.why.length) h += whyHtml(q.why);
    return h.replace(/<span class="nohb"><\/span>/g, '<span class="nohb">' + t('exp.nohb') + '</span>') + '</div>';
  }

  function hintHtml(q) {
    var h = q.hint;
    if (!h) return '<div class="hint"><h3>' + t('hint.title') + '</h3><p class="muted">' + t('hint.none') + '</p></div>';
    var row = function (lbl, body) { return body ? '<div class="h-row"><div class="h-l">' + lbl + '</div><div class="h-b">' + body + '</div></div>' : ''; };
    return '<div class="hint"><h3>' + I('compass') + ' ' + t('hint.title') + '</h3><p class="muted small">' + t('hint.sub') + '</p>' +
      row(t('hint.concept'), h.concept) +
      row(t('hint.where'), (h.section || '') + (h.page ? String(h.page).split(/\s*,\s*/).map(function (pg) {   // "49, 51" or "65--66": one chip per page or range
        return ' <button class="chip" data-act="hbgo" data-p="' + esc(pg.split('--')[0]) + '">' + I('book') + ' ' + t('hint.gopage', { p: esc(pg.replace('--', '\u2013')) }) + '</button>';
      }).join('') : '')) +
      row(t('hint.search'), (h.search || []).map(function (s) { return '<button class="chip" data-act="hbsearch" data-q="' + esc(s) + '" title="' + t('hint.searchbtn') + '">' + I('search') + ' ' + esc(s) + '</button>'; }).join(' ')) +
      row(t('hint.formula'), h.formula) +
      row(t('hint.why'), h.why) + '</div>';
  }
  function hbSearch(term) {
    if (!hbOpen) { hbOpen = true; rerenderKeep(); }
    handbookModule().then(function (m) { m.pane(EX.handbook).searchFor(term); });
  }

  // handbook pane
  function mountHandbook() {
    var host = document.getElementById('hbpane'); if (!host) return;
    host.innerHTML = '<p class="muted pad">' + t('hb.loading') + '</p>';
    handbookModule().then(function (m) {
      var v = m.pane(EX.handbook);
      host.replaceChildren(v.el);
      if (v.attached) v.attached();
    }).catch(function (e) { host.innerHTML = '<p class="err pad">' + esc(e.message) + '</p>'; });
    var sp = document.getElementById('splitter');
    sp.addEventListener('pointerdown', function (e) {
      e.preventDefault(); sp.setPointerCapture(e.pointerId);
      var body = sp.parentNode, rect = body.getBoundingClientRect();
      function mv(ev) { hbWidth = Math.min(75, Math.max(25, 100 * (ev.clientX - rect.left) / rect.width)); body.style.setProperty('--hbw', hbWidth + '%'); }
      function up() { sp.removeEventListener('pointermove', mv); sp.removeEventListener('pointerup', up); save('ncees.hbwidth', hbWidth); }
      sp.addEventListener('pointermove', mv); sp.addEventListener('pointerup', up);
    });
  }
  window.addEventListener('handbook-changed', function () {
    if (view.name === 'cbt' && hbOpen) mountHandbook();
    if (view.name === 'exam') render();
  });

  // section review screen (test) / navigator (practice)
  function vSectionReview() {
    var test = A.mode === 'test', rg = secRange();
    var cells = [], un = 0, fl = 0;
    for (var i = rg[0]; i < rg[1]; i++) {
      var qi = A.order[i], q = P.questions[qi], ansd = isAnswered(q, A.ans[qi]);
      if (!ansd) un++; if (A.flag[qi]) fl++;
      var st = ansd ? t('rev.answered') : (A.visited[qi] ? t('rev.unanswered') : t('rev.unseen'));
      // practice: a question whose solution was opened shows whether its first answer was right
      var fv = A.pre && (qi in A.pre) ? A.pre[qi] : A.ans[qi], done = !test && A.exp[qi] && isAnswered(q, fv) && qType(q) !== 'self' ? (isCorrect(q, fv) ? '<span class="ok-ink">&#10003;</span>' : '<span class="bad-ink">&#10007;</span>') : '';
      var cls = 'rv-cell' + (ansd ? ' ans' : ' un') + (A.flag[qi] ? ' fl' : '') + (!test && A.exp[qi] ? ' ex' : '');
      cells.push('<button class="' + cls + '" data-act="jump" data-i="' + i + '"><span class="fl-ico' + (A.flag[qi] ? ' on' : '') + '" title="' + (A.flag[qi] ? t('cbt.flagged') : '') + '">' + (A.flag[qi] ? '' + I('flagf') + '' : '' + I('flag') + '') + '</span><span class="n">' + t('cbt.question') + ' ' + (i - rg[0] + 1) + '</span><span class="st">' + (ansd ? '' : st) + '</span>' + done + (!test && A.exp[qi] ? '<span class="ex-ico" title="' + t('cbt.explain') + '">' + I('bulb') + '</span>' : '') + '</button>');
    }
    var head = '<header class="cbt-top"><div class="cbt-title keep"><b>' + t(test ? 'rev.title' : 'rev.navtitle', { a: A.sec + 1 }) + '</b>' + modePill(test) + '</div><div class="cbt-qnum"></div><div class="cbt-clocks">' +
      (test ? '<div class="clock main"><span class="lbl">' + t('cbt.remaining') + '</span><span id="clk-exam" class="val"></span></div>' : '<div class="clock main"><span class="lbl" id="clk-lbl">' + t('cbt.budget') + '</span><span id="clk-exam" class="val"></span></div>') +
      '</div></header>';
    var len = rg[1] - rg[0];
    app.innerHTML = '<div class="cbt">' + head + '<div class="cbt-tools"><span class="muted">' + t('rev.instr') + '</span><span class="grow"></span>' + (test ? '<button class="btn tool" data-act="leavetest">' + t('cbt.saveexit') + '</button>' : prefsHtml()) + '</div>' +
      '<div class="cbt-body"><section class="qpane"><div class="qpane-inner wide' + (test ? '' : ' nav-p') + '">' +
      '<div class="rev-sum"><span><b>' + (len - un) + '</b> ' + t('rev.answered') + '</span><span><b>' + un + '</b> ' + t('rev.unanswered') + '</span><span><b>' + fl + '</b> ' + t('cbt.flagged') + '</span></div>' +
      '<div class="row wrap-row"><button class="btn" data-act="revall">' + t('rev.all') + '</button>' +
      '<button class="btn" data-act="revun"' + (un ? '' : ' disabled') + '>' + t('rev.incomplete') + '</button>' +
      '<button class="btn" data-act="revfl"' + (fl ? '' : ' disabled') + '>' + t('rev.flaggedbtn') + '</button></div>' +
      '<div class="rv-sec">' + (test ? I('minus') + ' ' + t('cbt.section', { a: A.sec + 1, b: A.bounds.length }) : t('rev.chosen', { n: len })) + '</div><div class="rv-grid">' + cells.join('') + '</div></div></section></div>' +
      '<footer class="cbt-bottom"><button class="btn nav" data-act="backq">&#9664; ' + t('rev.back') + '</button><span class="grow"></span>' +
      (test ? '<button class="btn nav danger" data-act="submitsec">' + t(A.sec + 1 < A.bounds.length ? 'rev.submit' : 'rev.submitlast') + '</button>'
            : '<button class="btn nav" data-act="finish">' + t('rev.finish') + '</button>') + '</footer></div>';
    startTimer(); tickPaint(); saveAttempt();
  }
  function vBreak() {
    var r = EX.rules;
    if (A.phase === 'breakAsk') {
      app.innerHTML = '<div class="cbt">' + '<header class="cbt-top"><div class="cbt-title keep"><b>' + t('brk.done', { a: A.sec }) + '</b></div><div></div><div class="cbt-clocks"><div class="clock main"><span class="lbl">' + t('cbt.remaining') + '</span><span id="clk-exam" class="val"></span></div></div></header>' +
        '<main class="wrap narrow"><div class="card center"><h2>' + t('brk.title', { m: r.breakMinutes }) + '</h2><p>' + t('brk.ask', { m: r.breakMinutes }) + '</p><p class="muted small">' + t('brk.rule') + '</p>' +
        '<div class="row center"><button class="btn primary lg" data-act="takebreak">' + t('brk.take') + '</button><button class="btn lg" data-act="skipbreak">' + t('brk.skip', { a: A.sec + 1 }) + '</button></div></div></main></div>';
    } else {
      app.innerHTML = '<div class="cbt">' + '<header class="cbt-top"><div class="cbt-title keep"><b>' + t('brk.on') + '</b></div><div></div><div class="cbt-clocks"><div class="clock main"><span class="lbl">' + t('cbt.remaining') + '</span><span id="clk-exam" class="val"></span></div></div></header>' +
        '<main class="wrap narrow"><div class="card center"><h2>' + t('brk.left') + '</h2><div class="bigclock" id="clk-break"></div><p id="brk-over" class="err" hidden></p>' +
        '<div class="row center"><button class="btn primary lg" data-act="endbreak">' + t('brk.end', { a: A.sec + 1 }) + '</button></div></div></main></div>';
    }
    startTimer(); tickPaint(); saveAttempt();
  }

  // ------------------------------------------------------------------ clock
  var timer = null, last = 0, paused = false, reopened = false;   // reopened: the pause window came from opening the page, not from working here
  function startTimer() { if (timer) return; last = performance.now(); timer = setInterval(tick, 250); }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }
  function tick() {
    var now = performance.now(), dt = (now - last) / 1000; last = now;
    // Test: the clock goes on while the page is hidden (browsers then wake a page only once a minute). A sleeping laptop does not burn exam time.
    var gap = A && A.mode === 'test' ? 75 : 5;
    if (!A || A.done || paused || dt > gap) { if (dt > gap) saveAttempt(); return; }
    var test = A.mode === 'test';
    if (A.phase === 'q' || A.phase === 'review') {
      A.elapsed += dt;
      if (A.phase === 'q') { var qi = A.order[A.cur]; A.tq[qi] = (A.tq[qi] || 0) + dt; }
      if (test) A.examLeft -= dt;
    } else if (A.phase === 'break') {
      A.breakLeft -= dt;
      if (A.breakLeft < 0) { A.examLeft -= dt; A.breakOver += dt; }
    }
    if (test && A.examLeft <= 0) { A.examLeft = 0; finishAttempt(true); return; }
    tickPaint();
    if (Math.floor(now / 5000) !== Math.floor((now - dt * 1000) / 5000)) saveAttempt();
  }
  function tickPaint() {
    if (!A) return;
    var e = document.getElementById('clk-exam');
    if (e) {
      var test = A.mode === 'test';
      if (test && A.hideClock) e.textContent = t('cbt.hidden');
      else if (test) e.textContent = fmt(A.examLeft, true);
      else if (A.budget) {
        var bl = A.budget - A.elapsed;
        e.textContent = bl >= 0 ? fmt(bl, true) : '+' + fmt(-bl, true);
        var lb = document.getElementById('clk-lbl'); if (lb) lb.textContent = t(bl >= 0 ? 'cbt.budget' : 'cbt.overtime');
        e.parentNode.classList.toggle('low', bl < 0);
      } else e.textContent = fmt(A.elapsed, true);
      if (test) e.parentNode.classList.toggle('low', A.examLeft < 600);
    }
    var q = document.getElementById('clk-q');
    if (q && A.phase === 'q') {
      var used = A.tq[A.order[A.cur]] || 0, left = EX.rules.paceSeconds - used;
      q.textContent = left >= 0 ? fmt(left) : '+' + fmt(-left);
      q.parentNode.classList.toggle('warn', left < 30 && left >= 0);
      q.parentNode.classList.toggle('over', left < 0);
    }
    var b = document.getElementById('clk-break');
    if (b) {
      b.textContent = fmt(Math.max(0, A.breakLeft));
      var o = document.getElementById('brk-over');
      if (A.breakLeft < 0) { o.hidden = false; o.textContent = t('brk.over', { t: fmt(-A.breakLeft) }); }
    }
  }

  // ------------------------------------------------------------------ navigation in the exam
  function goto(i) { A.cur = i; showExp = A.mode === 'practice' && !!A.exp[A.order[i]]; showHint = false; render(); var qp = document.getElementById('qpane'); if (qp) qp.scrollTop = 0; }
  function next() {
    var rg = secRange();
    if (A.filter) {
      var k = A.filter.list.indexOf(A.cur);
      if (k >= 0 && k + 1 < A.filter.list.length) return goto(A.filter.list[k + 1]);
      A.filter = null; A.phase = 'review'; return render();
    }
    if (A.cur + 1 < rg[1]) return goto(A.cur + 1);
    A.phase = 'review'; render();
  }
  function prev() {
    if (A.filter) { var k = A.filter.list.indexOf(A.cur); if (k > 0) goto(A.filter.list[k - 1]); return; }
    if (A.cur > secRange()[0]) goto(A.cur - 1);
  }
  function startFilter(kind) {
    var rg = secRange(), list = [];
    for (var i = rg[0]; i < rg[1]; i++) {
      var qi = A.order[i], q = P.questions[qi];
      if (kind === 'all' || (kind === 'incomplete' && !isAnswered(q, A.ans[qi])) || (kind === 'flagged' && A.flag[qi])) list.push(i);
    }
    if (!list.length) return;
    A.filter = { kind: kind, list: list }; A.phase = 'q'; goto(list[0]);
  }
  function submitSection() {
    var rg = secRange(), un = 0;
    for (var i = rg[0]; i < rg[1]; i++) if (!isAnswered(P.questions[A.order[i]], A.ans[A.order[i]])) un++;
    var last = A.sec + 1 >= A.bounds.length;
    confirmModal(t(last ? 'sub.titlelast' : 'sub.title', { a: A.sec + 1 }),
      (un ? '<p class="err">' + t('sub.unans', { n: un }) + '</p>' : '') + '<p>' + t(last ? 'sub.bodylast' : 'sub.body', { a: A.sec + 1 }) + '</p>',
      t(last ? 'sub.oklast' : 'sub.ok'), function () {
        A.filter = null;
        if (last) return finishAttempt(false);
        A.sec++; A.cur = A.bounds[A.sec][0]; A.phase = EX.rules.breakMinutes ? 'breakAsk' : 'q';
        render();
      });
  }
  function finishAttempt(timeUp) {
    stopTimer();
    A.done = true;
    var per = {}, areas = {}, correct = 0, total = 0, prac = A.mode === 'practice';
    A.order.forEach(function (qi) {
      // practice: once Explain was opened, the answer picked before it is the one scored
      var q = P.questions[qi], v = prac && A.exp[qi] && A.pre && (qi in A.pre) ? A.pre[qi] : A.ans[qi], ok = isCorrect(q, v, A.self && A.self[q.n]);
      if (prac && !isAnswered(q, v)) {   // practice: a skipped question is not scored (a self-graded one still can be, in the review)
        per[q.n] = { a: null, ok: 0, t: Math.round(A.tq[qi] || 0), f: A.flag[qi] ? 1 : 0, x: A.exp[qi] ? 1 : 0, h: A.hint[qi] ? 1 : 0, skip: 1 };
        return;
      }
      total++;
      if (ok) correct++;
      per[q.n] = { a: v == null ? null : v, ok: ok ? 1 : 0, t: Math.round(A.tq[qi] || 0), f: A.flag[qi] ? 1 : 0, x: A.exp[qi] ? 1 : 0, h: A.hint[qi] ? 1 : 0 };
      var ar = areas[q.area] || (areas[q.area] = [0, 0]); ar[1]++; if (ok) ar[0]++;
    });
    if (A.mode === 'test') var secs = A.bounds.map(function (b) {
      var c = 0; for (var i = b[0]; i < b[1]; i++) if (per[P.questions[A.order[i]].n].ok) c++; return [c, b[1] - b[0]]; });
    var rec = { id: A.id, secs: secs || null, form: A.form, exam: A.exam, mode: A.mode, date: Date.now(), started: A.started, correct: correct, total: total, auto: 1,
      used: Math.round(A.mode === 'test' ? EX.rules.examMinutes * 60 - A.examLeft : A.elapsed), budget: A.budget || null, size: A.order.length, breakOver: Math.round(A.breakOver || 0), timeUp: !!timeUp,
      order: A.order.map(function (qi) { return P.questions[qi].n; }), per: per, areas: areas };
    var h = history(); h.unshift(rec); if (h.length > 60) h.length = 60; save('ncees.history', h);
    Sync.soon();
    var st = qstats(A.form);
    Object.keys(per).forEach(function (n) {
      if (per[n].a == null && A.mode === 'practice') return;   // skipped in practice: no evidence either way
      var l = st[n] || (st[n] = []);
      l.push({ ok: per[n].ok, t: per[n].t, d: rec.date, m: A.mode === 'test' ? 'T' : 'P', h: A.hint[A.order.filter(function (qi) { return P.questions[qi].n === +n; })[0]] ? 1 : 0, x: per[n].x });
      if (l.length > 30) l.splice(0, l.length - 30);
    });
    save('ncees.qstats.' + A.form, st);
    localStorage.removeItem(attemptKey(A.form));
    if (!total) { localStorage.removeItem(attemptKey(A.form)); A = null; hbOpen = false; return go({ name: 'exam', id: rec.exam }); }
    var id = rec.id; A = null; hbOpen = false;
    go({ name: 'results', id: id, timeUp: timeUp });
  }

  // ------------------------------------------------------------------ results
  function vResults() {
    var rec = history().filter(function (h) { return h.id === view.id; })[0];
    if (!rec) return go({ name: 'home' });
    var ff = findForm(rec.form), ex = ff.exam, r = ex.rules;
    app.innerHTML = topbar() + '<main class="wrap"><p class="muted">' + t('ui.loading') + '</p></main>';
    loadPack(ff.form).then(function (pack) {
      if (view.name !== 'results') return;
      P = pack; EX = findForm(ff.form.id).exam;
      var byN = {}; pack.questions.forEach(function (q) { byN[q.n] = q; });
      var pct = Math.round(100 * rec.correct / rec.total), pass = pct >= r.target;
      var answered = rec.order.filter(function (n) { return isAnswered(byN[n], rec.per[n].a); }).length;
      var timed = rec.order.filter(function (n) { return !rec.per[n].skip; });
      var avg = timed.reduce(function (s, n) { return s + rec.per[n].t; }, 0) / Math.max(1, timed.length);
      var slow = rec.order.filter(function (n) { return rec.per[n].t > r.paceSeconds; }).length;
      var areaRows = pack.areas.filter(function (a) { return rec.areas[a.code]; }).map(function (a) {
        var c = rec.areas[a.code], p = Math.round(100 * c[0] / c[1]);
        return '<tr><td>' + esc(a.title) + '</td><td class="num">' + c[0] + ' / ' + c[1] + '</td><td class="barcell"><div class="bar"><span style="width:' + p + '%" class="' + (p >= r.target ? 'good' : p >= 50 ? 'mid' : 'low') + '"></span><i style="left:' + r.target + '%"></i></div></td><td class="num"><b>' + p + '%</b></td></tr>';
      }).join('');
      var flt = view.filter || 'all';
      var rows = rec.order.map(function (n, i) {
        var q = byN[n], pr = rec.per[n];
        if (flt === 'skipped' ? !pr.skip : pr.skip && flt === 'all') return '';
        if (flt === 'wrong' && (pr.ok || pr.skip)) return '';
        if (flt === 'flagged' && !pr.f) return '';
        if (flt === 'slow' && pr.t <= r.paceSeconds) return '';
        var you = isAnswered(q, pr.a) ? ansLabel(q, pr.a, true) : '<span class="muted">' + t(pr.skip ? 'res.skipped' : 'res.blank') + '</span>';
        var right = qType(q) === 'single' ? 'ABCD'[q.ans] : qType(q) === 'multi' ? letters(q.ans) : qType(q) === 'num' ? esc(q.ans) : qType(q) === 'self' ? '–' : ansLabel(q, q.ans, true);
        return '<tr class="' + (pr.skip ? '' : pr.ok ? 'r-ok' : 'r-bad') + '"><td class="num">' + (i + 1) + '</td><td class="num muted">' + n + '</td><td>' + esc(areaName(pack, q.area)) + '</td>' +
          '<td class="num">' + you + '</td><td class="num">' + right + '</td><td class="num">' + (pr.skip ? '' : pr.ok ? '<span class="ok-ink">&#10003;</span>' : '<span class="bad-ink">&#10007;</span>') + '</td>' +
          '<td class="num' + (pr.t > r.paceSeconds ? ' bad-ink' : '') + '">' + fmt(pr.t) + '</td><td class="num">' + (pr.f ? '' + I('flagf') + '' : '') + (pr.h ? ' ' + I('compass') + '' : '') + (pr.x ? ' ' + I('bulb') + '' : '') + '</td>' +
          '<td><button class="btn sm ghost" data-act="revq" data-i="' + i + '">' + t('res.review') + '</button></td></tr>';
      }).join('');
      var skipped = rec.order.filter(function (n) { return rec.per[n].skip; }).length;
      var seg = ['all', 'wrong', 'flagged', 'slow'].concat(skipped ? ['skipped'] : []).map(function (k) { return '<button class="' + (flt === k ? 'on' : '') + '" data-act="resfilter" data-v="' + k + '">' + (k === 'skipped' ? t('res.f.skipped', { n: skipped }) : t(k === 'all' && skipped ? 'rev.answered' : 'res.f.' + k)) + '</button>'; }).join('');
      app.innerHTML = topbar() + '<main class="wrap">' +
        '<button class="link back" data-act="exam" data-id="' + ex.id + '">&larr; ' + esc(findExam(ex.id).fam.name + ' ' + ex.name) + '</button>' +
        (view.timeUp ? '<div class="banner err">' + t('res.timeup') + '</div>' : '') +
        '<div class="card score-card"><div class="score ' + (pass ? 'good' : 'low') + '"><span class="pct">' + pct + '%</span><span class="muted">' + rec.correct + ' / ' + rec.total + ' ' + t('res.correct') + '</span></div>' +
        '<div class="score-meta"><h2>' + esc(ff.form.label) + ' &middot; ' + t(rec.mode === 'test' ? 'mode.test' : 'mode.practice') + '</h2>' +
        '<p>' + t(pass ? 'res.above' : 'res.below', { target: r.target }) + '</p>' +
        '<div class="kv"><span>' + t('res.used') + '</span><b>' + fmt(rec.used, true) + (rec.budget ? ' <span class="muted">(' + t('res.budget', { b: fmt(rec.budget, true) }) + ')</span>' + (rec.used > rec.budget ? ' <span class="bad-ink">' + t('res.over', { t: fmt(rec.used - rec.budget, true) }) + '</span>' : '') : '') + '</b><span>' + t('res.avg') + '</span><b>' + fmt(avg) + ' <span class="muted">(' + t('res.pace', { p: fmt(r.paceSeconds) }) + ')</span></b>' +
        '<span>' + t('res.answered') + '</span><b>' + answered + ' / ' + rec.order.length + '</b><span>' + t('res.slow') + '</span><b>' + slow + '</b>' +
        (rec.secs ? rec.secs.map(function (sc, i) { return '<span>' + t('res.sec', { a: i + 1 }) + '</span><b>' + Math.round(100 * sc[0] / sc[1]) + '% <span class="muted">(' + sc[0] + '/' + sc[1] + ')</span></b>'; }).join('') : '') +
        (rec.breakOver ? '<span>' + t('res.brkover') + '</span><b>' + fmt(rec.breakOver) + '</b>' : '') + '</div>' +
        '<p class="muted small">' + (rec.mode === 'test' && r.day ? t('res.real') + ' ' : '') + t('res.note') + '</p></div></div>' +
        '<div class="card"><h3>' + t('res.byarea') + '</h3><table class="tbl areas-t"><tbody>' + areaRows + '</tbody></table></div>' +
        nextStepsHtml(rec, pack, r, byN) +
        '<div class="card"><div class="row between"><h3>' + t('res.questions') + '</h3><div class="seg small">' + seg + '</div></div>' +
        '<div class="tbl-wrap"><table class="tbl qtbl"><thead><tr><th class="num">#</th><th class="num">' + t('res.bank') + '</th><th>' + t('res.area') + '</th><th class="num">' + t('res.you') + '</th><th class="num">' + t('res.key') + '</th><th></th><th class="num">' + t('res.time') + '</th><th></th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
        '<div class="row center"><button class="btn" data-act="exam" data-id="' + ex.id + '">' + t('res.backexam') + '</button></div>' + starBanner() + '</main>';
    });
  }
  function nextStepsHtml(rec, pack, r, byN) {
    var missed = rec.order.filter(function (n) { return !rec.per[n].ok && !rec.per[n].skip; });
    var slow = rec.order.filter(function (n) { return rec.per[n].t > r.paceSeconds; });
    var weak = pack.areas.filter(function (a) { var c = rec.areas[a.code]; return c && c[0] / c[1] < r.target / 100; })
      .map(function (a) { var c = rec.areas[a.code]; return { a: a, c: c, stake: specMid(a) * (1 - c[0] / c[1]) }; })
      .sort(function (x, y) { return y.stake - x.stake; });
    var items = weak.slice(0, 5).map(function (x) {
      var ms = missed.filter(function (n) { return byN[n].area === x.a.code; });
      var terms = [];
      ms.forEach(function (n) { var h = byN[n].hint; if (h && h.search) h.search.forEach(function (s) { if (terms.indexOf(s) < 0) terms.push(s); }); });
      return '<li><b>' + esc(x.a.title) + '</b> &middot; ' + x.c[0] + '/' + x.c[1] + ' <span class="muted">(' + t('prog.worth', { q: esc(x.a.spec) }) + ')</span><br>' +
        t('prog.ns.read', { hb: x.a.hb }) + (terms.length ? ' ' + t('prog.ns.search') + ' ' + terms.slice(0, 5).map(function (s) { return '<code>' + esc(s) + '</code>'; }).join(' ') : '') +
        (ms.length ? '<br><span class="muted">' + t('res.missedq') + ' ' + ms.join(', ') + '</span>' : '') + '</li>';
    }).join('');
    return '<div class="card"><h3>' + t('prog.next') + '</h3>' + (items ? '<ol class="nextsteps">' + items + '</ol>' : '<p>' + t('prog.allgood', { target: r.target }) + '</p>') +
      '<div class="row wrap-row">' + (missed.length ? '<button class="btn primary" data-act="retry" data-form="' + rec.form + '" data-list="' + missed.join(',') + '">' + t('res.retrymissed', { n: missed.length }) + '</button>' : '') +
      (slow.length ? '<button class="btn" data-act="retry" data-form="' + rec.form + '" data-list="' + slow.join(',') + '">' + t('res.retryslow', { n: slow.length }) + '</button>' : '') +
      '<button class="btn ghost" data-act="progress" data-id="' + rec.exam + '">' + t('prog.open') + '</button></div></div>';
  }
  function areaName(pack, code) { var a = pack.areas.filter(function (x) { return x.code === code; })[0]; return a ? a.title : code; }

  // ------------------------------------------------------------------ progress dashboard (all forms of one exam)
  function specMid(a) { var m = String(a.spec || '').match(/(\d+)\D+(\d+)/); return m ? (+m[1] + +m[2]) / 2 : 1; }
  function band(p) { return p >= 65 ? 'pass' : p >= 55 ? 'border' : 'fail'; }
  function progLine(ex) {
    var h = history().filter(function (x) { return x.exam === ex.id; });
    if (!h.length) return t('prog.empty');
    var tests = h.filter(function (x) { return x.mode === 'test'; });
    var lt = tests[0] ? Math.round(100 * tests[0].correct / tests[0].total) + '%' : '–';
    return t('prog.line', { n: h.length, last: lt });
  }
  function loadExamPacks(ex) {
    return Promise.all(ex.forms.filter(function (f) { return f.ready; }).map(function (f) {
      return loadPack(f).then(function (p) { return { form: f, pack: p }; }, function () { return null; });
    })).then(function (l) { return l.filter(Boolean); });
  }
  function analyse(ex, fps) {
    // latest result per question per form, grouped by knowledge area
    var areas = {}, order = [];
    fps.forEach(function (fp) { fp.pack.areas.forEach(function (a) { if (!areas[a.code]) { areas[a.code] = { a: a, w: specMid(a), tried: 0, right: 0, time: 0, tn: 0, total: 0, missed: [], slow: [], terms: [] }; order.push(a.code); } }); });
    var rows = [];
    fps.forEach(function (fp) {
      var qs = qstats(fp.form.id);
      fp.pack.questions.forEach(function (q) {
        var ar = areas[q.area]; if (!ar) return;
        ar.total++;
        var l = qs[q.n]; if (!l || !l.length) { rows.push({ fp: fp, q: q, l: [] }); return; }
        var last = l[l.length - 1], avg = l.reduce(function (s, x) { return s + x.t; }, 0) / l.length;
        ar.tried++; ar.right += last.ok; ar.time += avg; ar.tn++;
        if (!last.ok) { ar.missed.push({ form: fp.form.id, n: q.n }); if (q.hint && q.hint.search) q.hint.search.forEach(function (s) { if (ar.terms.indexOf(s) < 0) ar.terms.push(s); }); }
        if (avg > ex.rules.paceSeconds) ar.slow.push({ form: fp.form.id, n: q.n });
        rows.push({ fp: fp, q: q, l: l, avg: avg, last: last });
      });
    });
    var list = order.map(function (c) { var x = areas[c]; x.acc = x.tried ? x.right / x.tried : null; x.avg = x.tn ? x.time / x.tn : null; x.stake = x.w * (x.acc == null ? 1 : 1 - x.acc); return x; });
    var wt = 0, ws = 0, wAll = 0;
    list.forEach(function (x) { wAll += x.w; if (x.acc != null) { wt += x.w; ws += x.w * x.acc; } });
    return { areas: list, rows: rows, ready: wt ? Math.round(100 * ws / wt) : null, coverage: wAll ? wt / wAll : 0 };
  }
  function retryBtns(items, label) { // items: [{form, n}] -> one button per form
    var by = {};
    items.forEach(function (x) { (by[x.form] = by[x.form] || []).push(x.n); });
    return Object.keys(by).map(function (f) { var ff = findForm(f); return '<button class="btn sm" data-act="retry" data-form="' + f + '" data-list="' + by[f].join(',') + '">' + label + ' ' + (Object.keys(by).length > 1 ? esc(ff.form.label) + ' ' : '') + '(' + by[f].length + ')</button>'; }).join(' ');
  }
  function trendSvg(h, target) {
    var pts = h.slice().reverse().filter(function (x) { return x.total >= 10; });
    if (!pts.length) return '<p class="muted">' + t('prog.notrend') + '</p>';
    var W = 1000, H = 250, L = 44, Rr = 16, T = 12, B = 16, n = pts.length;
    var x = function (i) { return n === 1 ? (L + W - Rr) / 2 : L + i * (W - L - Rr) / (n - 1); }, y = function (p) { return T + (100 - p) * (H - T - B) / 100; };
    var g = '';
    [0, 25, 50, 75, 100].forEach(function (p) { g += '<line class="grid" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y(p) + '" y2="' + y(p) + '"/><text class="axis" x="' + (L - 6) + '" y="' + (y(p) + 4) + '" text-anchor="end">' + p + '%</text>'; });
    g += '<rect class="band" x="' + L + '" width="' + (W - L - Rr) + '" y="' + y(65) + '" height="' + (y(55) - y(65)) + '"><title>' + t('prog.bandtip') + '</title></rect>';
    g += '<text class="axis band-l" x="' + (W - Rr - 4) + '" y="' + (y(65) + 12) + '" text-anchor="end">' + t('prog.bandlbl') + '</text>';
    g += '<line class="target" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y(target) + '" y2="' + y(target) + '"/><text class="axis" x="' + (L + 4) + '" y="' + (y(target) - 5) + '">' + t('prog.target', { p: target }) + '</text>';
    var d = pts.map(function (r, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(100 * r.correct / r.total).toFixed(1); }).join(' ');
    g += '<path class="line" d="' + d + '"/>';
    pts.forEach(function (r, i) {
      var p = Math.round(100 * r.correct / r.total), ff = findForm(r.form);
      var tip = new Date(r.date).toLocaleDateString() + ' · ' + (ff ? ff.form.label : '') + ' · ' + t(r.mode === 'test' ? 'mode.test' : 'mode.practice') + ' · ' + p + '% (' + r.correct + '/' + r.total + ')';
      g += r.mode === 'test'
        ? '<rect class="pt test" x="' + (x(i) - 5) + '" y="' + (y(p) - 5) + '" width="10" height="10" rx="2"><title>' + esc(tip) + '</title></rect>'
        : '<circle class="pt prac" cx="' + x(i) + '" cy="' + y(p) + '" r="5"><title>' + esc(tip) + '</title></circle>';
      g += '<rect class="hit" x="' + (x(i) - 12) + '" y="' + T + '" width="24" height="' + (H - T - B) + '" data-tip="' + esc(tip) + '"><title>' + esc(tip) + '</title></rect>';
    });
    var lastP = Math.round(100 * pts[n - 1].correct / pts[n - 1].total);
    g += '<text class="val-l" x="' + Math.min(x(n - 1), W - Rr - 4) + '" y="' + (y(lastP) - 10) + '" text-anchor="' + (n > 1 ? 'end' : 'middle') + '">' + lastP + '%</text>';
    return '<svg class="trend" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + t('prog.trend') + '">' + g + '</svg>' +
      '<div class="legend small muted"><span><svg width="12" height="12"><rect class="pt test" x="1" y="1" width="10" height="10" rx="2"/></svg> ' + t('mode.test') + '</span><span><svg width="12" height="12"><circle class="pt prac" cx="6" cy="6" r="5"/></svg> ' + t('mode.practice') + '</span></div>';
  }
  function vProgress() {
    var fx = findExam(view.id), ex = fx.exam, r = ex.rules;
    app.innerHTML = topbar() + '<main class="wrap"><p class="muted">' + t('ui.loading') + '</p></main>';
    loadExamPacks(ex).then(function (fps) {
      if (view.name !== 'progress') return;
      var h = history().filter(function (x) { return x.exam === ex.id; });
      var an = analyse(ex, fps);
      var tests = h.filter(function (x) { return x.mode === 'test'; });
      var lastT = tests[0], bestT = tests.reduce(function (b, x) { var p = x.correct / x.total; return p > b ? p : b; }, 0);
      var status = an.ready == null ? '<span class="pill">' + t('prog.nodata') + '</span>'
        : an.coverage < 0.3 ? '<span class="pill">' + I('alert') + ' ' + t('prog.b.early', { p: Math.round(an.coverage * 100) }) + '</span>'
        : '<span class="pill ' + band(an.ready) + '">' + (band(an.ready) === 'pass' ? '&#10003; ' : band(an.ready) === 'border' ? '' + I('alert') + ' ' : '&#10007; ') + t('prog.b.' + band(an.ready)) + '</span>';
      var head = '<div class="card status-card"><div class="stat-big"><span class="lbl">' + t('prog.ready') + '</span><span class="num">' + (an.ready == null || an.coverage < 0.3 ? '–' : an.ready + '%') + '</span>' + status + '</div>' +
        '<div class="kv"><span>' + t('prog.coverage') + '</span><b>' + Math.round(an.coverage * 100) + '% ' + t('prog.ofbp') + '</b>' +
        '<span>' + t('prog.lasttest') + '</span><b>' + (lastT ? Math.round(100 * lastT.correct / lastT.total) + '%' + (lastT.secs ? ' <span class="muted">(' + lastT.secs.map(function (s, i) { return t('res.sec', { a: i + 1 }) + ' ' + Math.round(100 * s[0] / s[1]) + '%'; }).join(', ') + ')</span>' : '') : '–') + '</b>' +
        '<span>' + t('prog.besttest') + '</span><b>' + (tests.length ? Math.round(100 * bestT) + '%' : '–') + '</b>' +
        '<span>' + t('prog.attempts') + '</span><b>' + h.length + '</b></div>' +
        '<p class="muted small">' + t('prog.estnote', { target: r.target }) + '</p></div>';
      var ranked = an.areas.slice().sort(function (a, b) { return b.stake - a.stake; });
      var areaRows = ranked.map(function (x) {
        var p = x.acc == null ? null : Math.round(100 * x.acc);
        return '<tr><td>' + esc(x.a.title) + '</td><td class="num">' + esc(x.a.spec) + '</td><td class="num">' + x.tried + ' / ' + x.total + '</td>' +
          '<td class="barcell">' + (p == null ? '<span class="muted">' + t('prog.untried') + '</span>' : '<div class="bar"><span style="width:' + p + '%" class="' + (p >= r.target ? 'good' : p >= 50 ? 'mid' : 'low') + '"></span><i style="left:' + r.target + '%"></i></div>') + '</td>' +
          '<td class="num"><b>' + (p == null ? '–' : p + '%') + '</b></td>' +
          '<td class="num' + (x.avg > r.paceSeconds ? ' bad-ink' : '') + '">' + (x.avg == null ? '–' : fmt(x.avg)) + '</td>' +
          '<td class="num">' + x.stake.toFixed(1) + '</td></tr>';
      }).join('');
      var steps = ranked.filter(function (x) { return x.acc == null || x.acc < r.target / 100; }).slice(0, 4).map(function (x) {
        return '<li><b>' + esc(x.a.title) + '</b> <span class="muted">(' + t('prog.worth', { q: esc(x.a.spec) }) + ')</span><br>' +
          (x.acc == null ? t('prog.ns.untried') : t('prog.ns.acc', { p: Math.round(100 * x.acc) })) + ' ' + t('prog.ns.read', { hb: x.a.hb }) +
          (x.terms.length ? '<br>' + t('prog.ns.search') + ' ' + x.terms.slice(0, 5).map(function (s) { return '<code>' + esc(s) + '</code>'; }).join(' ') : '') +
          '<div class="row">' + (x.missed.length ? retryBtns(x.missed, t('prog.retrymissed')) : '') +
          (x.acc == null ? retryBtns(an.rows.filter(function (rw) { return rw.q.area === x.a.code; }).map(function (rw) { return { form: rw.fp.form.id, n: rw.q.n }; }), t('prog.practicearea')) : '') + '</div></li>';
      }).join('');
      var slowAll = [].concat.apply([], an.areas.map(function (x) { return x.slow; }));
      if (slowAll.length) steps += '<li><b>' + t('prog.ns.pace') + '</b><br>' + t('prog.ns.pacebody', { n: slowAll.length, p: (r.paceSeconds / 60).toFixed(1) }) + '<div class="row">' + retryBtns(slowAll, t('prog.retryslow')) + '</div></li>';
      var flt = view.filter || 'all', fsel = view.form || (fps[0] && fps[0].form.id);
      var qrows = an.rows.filter(function (rw) { return rw.fp.form.id === fsel; }).filter(function (rw) {
        return flt === 'all' || (flt === 'missed' && rw.last && !rw.last.ok) || (flt === 'slow' && rw.avg > r.paceSeconds) || (flt === 'new' && !rw.l.length);
      }).map(function (rw) {
        var right = rw.l.filter(function (x) { return x.ok; }).length;
        return '<tr><td class="num">' + rw.q.n + '</td><td>' + esc(areaName(rw.fp.pack, rw.q.area)) + '</td><td class="num">' + rw.l.length + '</td><td class="num">' + (rw.l.length ? right + ' / ' + rw.l.length : '–') + '</td>' +
          '<td class="num">' + (rw.last ? (rw.last.ok ? '<span class="ok-ink">&#10003;</span>' : '<span class="bad-ink">&#10007;</span>') : '') + '</td>' +
          '<td class="num' + (rw.avg > r.paceSeconds ? ' bad-ink' : '') + '">' + (rw.l.length ? fmt(rw.avg) : '–') + '</td>' +
          '<td class="num muted">' + (rw.l.length ? rw.l.map(function (x) { return x.ok ? '&#10003;' : '&#10007;'; }).slice(-6).join('') : '') + '</td>' +
          '<td><button class="btn sm ghost" data-act="retry" data-form="' + rw.fp.form.id + '" data-list="' + rw.q.n + '">' + t('prog.retry') + '</button></td></tr>';
      }).join('');
      var formSeg = fps.map(function (fp) { return '<button class="' + (fsel === fp.form.id ? 'on' : '') + '" data-act="progform" data-v="' + fp.form.id + '">' + esc(fp.form.label) + '</button>'; }).join('');
      var fSeg = ['all', 'missed', 'slow', 'new'].map(function (k) { return '<button class="' + (flt === k ? 'on' : '') + '" data-act="progfilter" data-v="' + k + '">' + t('prog.f.' + k) + '</button>'; }).join('');
      app.innerHTML = topbar() + '<main class="wrap">' +
        '<button class="link back" data-act="exam" data-id="' + ex.id + '">&larr; ' + fx.fam.name + ' ' + esc(ex.name) + '</button>' +
        '<div class="hero"><h1>' + t('prog.title') + '</h1><p class="muted">' + t('prog.sub') + '</p></div>' + head +
        '<div class="card"><h3>' + t('prog.trend') + '</h3>' + trendSvg(h, r.target) + '</div>' +
        '<div class="card"><h3>' + t('prog.next') + '</h3>' + (steps ? '<ol class="nextsteps">' + steps + '</ol>' : '<p>' + t('prog.allgood', { target: r.target }) + '</p>') + '</div>' +
        '<div class="card"><h3>' + t('prog.areas') + '</h3><p class="muted small">' + t('prog.areasnote', { pace: fmt(r.paceSeconds) }) + '</p><div class="tbl-wrap"><table class="tbl areas-t"><thead><tr><th>' + t('res.area') + '</th><th>' + t('prog.examq') + '</th><th>' + t('prog.tried') + '</th><th></th><th>' + t('prog.acc') + '</th><th>' + t('prog.avgt') + '</th><th title="' + t('prog.staketip') + '">' + t('prog.stake') + '</th></tr></thead><tbody>' + areaRows + '</tbody></table></div></div>' +
        '<div class="card"><div class="row between wrap-row"><h3>' + t('prog.qhist') + '</h3><div class="row wrap-row"><div class="seg small">' + formSeg + '</div><div class="seg small">' + fSeg + '</div></div></div>' +
        '<div class="tbl-wrap"><table class="tbl qtbl"><thead><tr><th>' + t('res.bank') + '</th><th>' + t('res.area') + '</th><th>' + t('prog.tries') + '</th><th>' + t('prog.right') + '</th><th>' + t('prog.last') + '</th><th>' + t('prog.avgt') + '</th><th>' + t('prog.recent') + '</th><th></th></tr></thead><tbody>' + (qrows || '<tr><td colspan="8" class="muted">' + t('prog.noq') + '</td></tr>') + '</tbody></table></div></div>' +
        starBanner() + footer() + '</main>';
    });
  }

  // review one question after the exam, with its explanation
  function vReview() {
    var rec = history().filter(function (h) { return h.id === view.id; })[0];
    var ff = findForm(rec.form);
    loadPack(ff.form).then(function (pack) {
      P = pack; EX = findForm(ff.form.id).exam;
      var byN = {}; pack.questions.forEach(function (q) { byN[q.n] = q; });
      var n = rec.order[view.i], q = byN[n], pr = rec.per[n];
      var save0 = A; A = null;
      var body = '<div class="qhead"><span class="qno">' + t('cbt.question') + ' ' + (view.i + 1) + ' / ' + rec.order.length + '</span><span class="muted small">' + t('cbt.bankno', { n: n }) +
        ' &middot; ' + t('res.time') + ' ' + fmt(pr.t) + (pr.f ? ' &middot; ' + I('flagf') + '' : '') + '</span></div>' + questionHtml(q, pr.a, true, true);
      // results saved before these questions were scored by the app keep the user's own grade
      selfGraded = !rec.auto && (qType(q) === 'spot' || qType(q) === 'match');
      body += explainHtml(q, pr.a, true);
      if (qType(q) === 'self' || selfGraded) body += '<div class="row"><span>' + t('res.selfgrade') + '</span><button class="btn sm" data-act="selfmark" data-v="1">' + t('res.gotit') + '</button><button class="btn sm" data-act="selfmark" data-v="0">' + t('res.missed') + '</button></div>';
      A = save0; selfGraded = false;
      app.innerHTML = '<div class="cbt">' + '<header class="cbt-top"><div class="cbt-title"><b>' + esc(ff.form.label) + '</b> &middot; ' + t('res.reviewmode') + '</div><div class="cbt-qnum">' + t('cbt.qof', { a: view.i + 1, b: rec.order.length }) + '</div><div></div></header>' +
        '<div class="cbt-tools"><button class="btn tool' + (hbOpen ? ' on' : '') + '" data-act="hb"><span class="ico">' + I('book') + '</span> ' + t('cbt.handbook') + '</button>' + calcBtn() + '<span class="grow"></span>' + prefsHtml() + '</div>' +
        '<div class="cbt-body' + (hbOpen ? ' with-hb' : '') + '" style="--hbw:' + hbWidth + '%">' + (hbOpen ? '<section class="hbpane" id="hbpane"></section><div class="splitter" id="splitter"></div>' : '') +
        '<section class="qpane"><div class="qpane-inner">' + body + '</div></section></div>' +
        '<footer class="cbt-bottom"><button class="btn nav" data-act="revprev"' + (view.i ? '' : ' disabled') + '>&#9664; ' + t('cbt.prev') + '</button>' +
        '<button class="btn nav" data-act="revback">' + I('grid') + ' ' + t('res.backres') + '</button>' +
        '<button class="btn nav primary" data-act="revnext"' + (view.i + 1 < rec.order.length ? '' : ' disabled') + '>' + t('cbt.next') + ' &#9654;</button></footer></div>';
      if (hbOpen) mountHandbook();
      document.querySelector('.qpane').scrollTop = 0;
    });
  }

  // ------------------------------------------------------------------ modals
  function confirmModal(title, body, okText, onOk, cancelText) {
    modalRoot.innerHTML = '<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true"><h3>' + title + '</h3>' + body +
      '<div class="row end"><button class="btn" data-m="cancel">' + (cancelText || t('ui.cancel')) + '</button><button class="btn primary" data-m="ok">' + okText + '</button></div></div></div>';
    modalRoot.querySelector('[data-m=ok]').onclick = function () { closeModal(); onOk(); };
    modalRoot.querySelector('[data-m=cancel]').onclick = closeModal;
    modalRoot.querySelector('[data-m=ok]').focus();
  }
  function alertModal(msg) {
    modalRoot.innerHTML = '<div class="modal-bg"><div class="modal"><p>' + msg + '</p><div class="row end"><button class="btn primary" data-m="ok">OK</button></div></div></div>';
    modalRoot.querySelector('[data-m=ok]').onclick = closeModal;
  }
  function closeModal() { modalRoot.innerHTML = ''; if (window.__sync) window.__sync.shown(); }
  // step-by-step guide: get the handbook from NCEES, load and check it, search it in the exam, optional official practice pack
  function guideModal() {
    var sec = function (h, keys) { return '<h4>' + t(h) + '</h4><ol>' + keys.map(function (k) { return '<li>' + t(k) + '</li>'; }).join('') + '</ol>'; };
    modalRoot.innerHTML = '<div class="modal-bg"><div class="modal guide" role="dialog" aria-label="' + t('guide.title') + '"><div class="row between"><h3>' + t('guide.title') + '</h3>' +
      '<button class="btn sm ghost" data-m="ok">' + t('guide.close') + '</button></div>' +
      sec('guide.a', ['guide.a1', 'guide.a2', 'guide.a3']) + sec('guide.b', ['guide.b1', 'guide.b2', 'guide.b3', 'guide.b4']) +
      sec('guide.c', ['guide.c1', 'guide.c2', 'guide.c3']) + sec('guide.d', ['guide.d1', 'guide.d2']) + sec('guide.e', ['guide.e1']) +
      '<div class="row end"><button class="btn primary" data-m="ok">' + t('onb.close') + '</button></div></div></div>';
    modalRoot.querySelectorAll('[data-m=ok]').forEach(function (b) { b.onclick = function () { settings.guide = 1; applySettings(); closeModal(); }; });
  }
  function pauseModal(reloaded) {
    if (!A || A.mode !== 'practice') return;
    paused = true; reopened = !!reloaded; saveAttempt(); Sync.soon(300);
    var n = A.order.length, done = A.order.filter(function (qi) { return isAnswered(P.questions[qi], A.ans[qi]); }).length;
    modalRoot.innerHTML = '<div class="modal-bg solid"><div class="modal center"><div class="pause-ico">' + I('pause') + '</div><h3>' + t(reloaded ? 'cbt.continue' : 'cbt.paused') + '</h3>' +
      '<p>' + t('cbt.pprog', { a: done, b: n, q: A.cur + 1, t: fmt(A.elapsed, true) }) + '</p><p class="muted small">' + t('cbt.pausedsub') + '</p>' + otherSessions(A.form) + '<div class="pause-prefs">' + prefsHtml() + '</div><div class="row center"><button class="btn lg" data-m="exit">' + t('cbt.saveexit') + '</button><button class="btn primary lg" data-m="ok">' + t('cbt.resume') + '</button></div></div></div>';
    modalRoot.querySelector('[data-m=ok]').onclick = function () { paused = false; last = performance.now(); closeModal(); };
    modalRoot.querySelector('[data-m=exit]').onclick = function () { saveAttempt(); var ex = A.exam; paused = false; A = null; hbOpen = false; closeModal(); go({ name: 'exam', id: ex }); };
    modalRoot.querySelector('[data-m=ok]').focus();
    if (!reloaded) maybeUpdate();
  }

  // ------------------------------------------------------------------ events
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    var act = b.dataset.act, id = b.dataset.id;
    switch (act) {
      case 'home': if (view.name === 'cbt') return; go({ name: 'home' }); break;
      case 'theme': settings.theme = settings.theme === 'dark' ? 'light' : 'dark'; applySettings(); rerenderKeep(); if (paused) pauseModal(reopened); break;
      case 'exam': go({ name: 'exam', id: id }); break;
      case 'history': go({ name: 'history', id: id }); break;
      case 'setup': go({ name: 'setup', id: id }); break;
      case 'intro': go({ name: 'intro', id: id }); break;
      case 'resume': resume(id); break;
      case 'useother': if (A) { saveAttempt(); A = null; paused = false; closeModal(); } Sync.use(id, b.dataset.o); resume(id); break;
      case 'dropother': { var oid = b.dataset.o; confirmModal(t('exam.discardq'), '<p>' + t('exam.discardb') + '</p>', t('exam.discard'), function () { Sync.drop(id, oid); render(); }); break; }
      case 'discard': confirmModal(t('exam.discardq'), '<p>' + t('exam.discardb') + '</p>', t('exam.discard'), function () { var da = load(attemptKey(id), null), gn = load('ncees.gone', {}); if (da) { gn[da.id] = Date.now(); save('ncees.gone', gn); } localStorage.removeItem(attemptKey(id)); Sync.soon(); render(); }); break;
      case 'starttest': countEvent('start-test-' + id); begin(id, 'test', {}); break;
      case 'startpractice': {
        var scope = document.querySelector('[data-seg=scope] .on').dataset.v, order = document.querySelector('[data-seg=order] .on').dataset.v;
        var areas = [].map.call(document.querySelectorAll('[data-area]:checked'), function (x) { return x.dataset.area; });
        if (scope === 'areas' && !areas.length) return alertModal(t('setup.noarea'));
        countEvent('start-practice-' + id); begin(id, 'practice', { scope: scope, order: order, areas: areas }); break;
      }
      case 'areasall': case 'areasnone': document.querySelectorAll('[data-area]').forEach(function (x) { x.checked = act === 'areasall'; }); setupSum(); break;
      case 'morepick': pickMore(b); break;
      case 'pick': pick(+b.dataset.i); break;
      case 'flag': { var qi = A.order[A.cur]; if (A.flag[qi]) delete A.flag[qi]; else A.flag[qi] = 1; render(); break; }
      case 'hb': hbOpen = !hbOpen; rerenderKeep(); break;
      case 'calc': calcOpen = !calcOpen; if (calcOpen) window.CALC.open(); else window.CALC.show(false); calcMark(); break;
      case 'explain': { var qj = A.order[A.cur]; if (redoing(qj)) { A.redo[qj].off = 1; showExp = false; } showExp = !showExp;
        if (showExp) { A.pre = A.pre || {}; if (!(qj in A.pre)) A.pre[qj] = A.ans[qj] == null ? null : JSON.parse(JSON.stringify(A.ans[qj])); A.exp[qj] = 1; } render(); if (showExp) { var ex = document.querySelector('.explain'); if (ex) ex.scrollIntoView({ behavior: 'smooth', block: 'start' }); } break; }
      case 'pause': pauseModal(); break;
      case 'hint': { showHint = !showHint; if (showHint) A.hint[A.order[A.cur]] = 1; render(); if (showHint) { var hn = document.querySelector('.hint'); if (hn) hn.scrollIntoView({ behavior: 'smooth', block: 'start' }); } break; }
      case 'hbsearch': hbSearch(b.dataset.q); break;
      case 'redo': { var qr = A.order[A.cur]; A.redo = A.redo || {}; A.redo[qr] = { v: null, checked: null }; showExp = false; showHint = false; render(); var qp0 = document.getElementById('qpane'); if (qp0) qp0.scrollTop = 0; break; }
      case 'redocheck': { var qc = A.order[A.cur], Rc = A.redo[qc], qq = curQ();
        if (!isAnswered(qq, Rc.v)) { alertModal(t('redo.pick')); break; }
        Rc.checked = isCorrect(qq, Rc.v) ? 1 : 0; rerenderKeep(); break; }
      case 'redoend': { var qe = A.order[A.cur]; A.redo[qe].off = 1; showExp = true; render(); var ex2 = document.querySelector('.explain'); if (ex2) ex2.scrollIntoView({ block: 'start' }); break; }
      case 'hbgo': if (!hbOpen) { hbOpen = true; rerenderKeep(); } handbookModule().then(function (m) { m.pane(EX.handbook).goLabel(b.dataset.p); }); break;
      case 'progress': go({ name: 'progress', id: id }); break;
      case 'retry': begin(b.dataset.form, 'practice', { scope: 'list', list: b.dataset.list.split(',').map(Number) }); break;
      case 'starred': settings.starred = 1; applySettings(); setTimeout(rerenderKeep, 400); break;
      case 'starshow': settings.starred = 0; applySettings(); rerenderKeep(); break;
      case 'onbclose': settings.onb = 1; applySettings(); render(); break;
      case 'guide': guideModal(); break;
      case 'sync': Sync.modal(); break;
      case 'zoom': {   // a scanned page at full size, scrollable and pinch-zoomable
        modalRoot.innerHTML = '<div class="modal-bg zoom-bg" data-m="close"><div class="zoom-box"><img src="' + b.getAttribute('src') + '" alt="' + esc(b.alt) + '"></div><button class="btn primary zoom-x" data-m="close">' + t('guide.close') + '</button></div>';
        modalRoot.querySelector('.zoom-x').onclick = closeModal;
        modalRoot.querySelector('.zoom-bg').onclick = function (ev) { if (ev.target === this) closeModal(); };
        break; }
      case 'prev': prev(); break;
      case 'next': next(); break;
      case 'navigator': A.phase = 'review'; A.filter = null; render(); break;
      case 'toggleclock': A.hideClock = !A.hideClock; tickPaint(); break;
      case 'jump': A.filter = null; A.phase = 'q'; goto(+b.dataset.i); break;
      case 'revall': startFilter('all'); break;
      case 'revun': startFilter('incomplete'); break;
      case 'revfl': startFilter('flagged'); break;
      case 'backq': A.phase = 'q'; render(); break;
      case 'submitsec': submitSection(); break;
      case 'leavetest': confirmModal(t('cbt.saveexit'), '<p>' + t('exit.body') + '</p>', t('cbt.saveexit'), function () { if (!A) return; saveAttempt(); Sync.soon(300); var le = A.exam; A = null; hbOpen = false; go({ name: 'exam', id: le }); }); break;
      case 'finish': confirmModal(t('fin.title'), '<p>' + t('fin.body') + '</p>', t('fin.ok'), function () { finishAttempt(false); }); break;
      case 'takebreak': A.phase = 'break'; render(); break;
      case 'skipbreak': A.phase = 'q'; render(); break;
      case 'endbreak': A.phase = 'q'; render(); break;
      case 'openres': go({ name: 'results', id: id }); break;
      case 'resfilter': view.filter = b.dataset.v; render(); break;
      case 'progfilter': view.filter = b.dataset.v; render(); break;
      case 'progform': view.form = b.dataset.v; render(); break;
      case 'revq': go({ name: 'review', id: view.id, i: +b.dataset.i, back: view.filter }); break;
      case 'revprev': view.i--; render(); break;
      case 'revnext': view.i++; render(); break;
      case 'revback': hbOpen = false; go({ name: 'results', id: view.id, filter: view.back }); break;
      case 'spot': { var sp = spotAt(curQ(), b, e.clientX, e.clientY); if (sp != null) setAnswer(sp); break; }
      case 'spotstep': { var n0 = curQ().spots.items.length, v0 = curAns(), d0 = +b.dataset.d; setAnswer(typeof v0 === 'number' ? (v0 + d0 + n0) % n0 : d0 > 0 ? 0 : n0 - 1); break; }
      case 'mitem': tapItem(+b.dataset.i); break;
      case 'mslot': if (mSel != null && !b.closest('.locked')) placeItem(mSel, +b.dataset.i); break;
      case 'selfmark': selfMark(b.dataset.v === '1'); break;
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.dataset.area) return setupSum();
    if (el.dataset.pref === 'lang') { settings.lang = el.value; applySettings(); rerenderKeep(); if (paused) pauseModal(reopened); return; }
    if (el.hasAttribute('data-hbfile') && el.files[0]) {
      var ex = findExam(view.id).exam;
      var stEl = document.getElementById('hbstatus');
      if (stEl) stEl.innerHTML = '<span class="muted">' + t('hb.checking', { a: 0, b: '…' }) + '</span>';
      handbookModule().then(function (m) {
        return m.storeFile(ex.handbook, el.files[0], function (a, b) { var e2 = document.getElementById('hbstatus'); if (e2) e2.innerHTML = '<span class="muted">' + t('hb.checking', { a: a, b: b }) + '</span>'; });
      }).then(render).catch(function (er) { render(); alertModal(esc(er.message)); });
    }
    if (el.dataset.packfile && el.files[0]) {
      var ff = findForm(el.dataset.packfile);
      importPack(ff.form, el.files[0]).then(render).catch(function (er) { alertModal(esc(er.message)); });
    }
  });
  document.addEventListener('input', function (e) {
    if (!A || view.name !== 'cbt') return;
    var qi = A.order[A.cur];
    if (e.target.hasAttribute('data-num') || e.target.hasAttribute('data-self')) {
      if (redoing(qi)) { A.redo[qi].v = e.target.value; A.redo[qi].checked = null; var rr = document.querySelector('.redo-res'); if (rr) rr.remove(); }
      else A.ans[qi] = e.target.value;
      saveAttempt();
    }
  });
  document.addEventListener('click', function (e) { // segmented buttons
    var b = e.target.closest('.seg button'); if (!b || b.dataset.act || b.disabled) return;
    b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
    setupSum();
    if (b.parentNode.dataset.seg === 'order') { var oh = document.getElementById('order-help'); if (oh) oh.textContent = t(b.dataset.v === 'rand' ? 'setup.randhelp' : 'setup.seqhelp'); }
    if (b.parentNode.dataset.seg === 'scope') document.querySelector('.areas').hidden = b.dataset.v !== 'areas';
  });
  document.addEventListener('keydown', function (e) {
    if (modalRoot.firstChild) { if (e.key === 'Escape' && !paused) closeModal(); return; }
    if (window.CALC && window.CALC.isOpen() && window.CALC.key(e)) return;   // calculator open: number keys are for the calculator, not for the answers
    if (view.name !== 'cbt' || !A || A.phase !== 'q') return;
    var tg = e.target; if (tg.closest && tg.closest('input,textarea,select,.hb')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key.toLowerCase(), idx = 'abcd'.indexOf(k);
    if (idx < 0 && '1234'.indexOf(k) >= 0 && k.length === 1) idx = +k - 1;
    if (idx >= 0 && curQ().ch && idx < curQ().ch.length) { pick(idx); e.preventDefault(); }
    else if (k === 'arrowright' || k === 'n') { next(); e.preventDefault(); }
    else if (k === 'arrowleft' || k === 'p') { prev(); e.preventDefault(); }
    else if (k === 'f') { document.querySelector('[data-act=flag]').click(); }
    else if (k === 'h') { document.querySelector('[data-act=hb]').click(); }
    else if (k === 'e' && A.mode === 'practice') { document.querySelector('[data-act=explain]').click(); }
    else if (k === 'i' && A.mode === 'practice') { document.querySelector('[data-act=hint]').click(); }
  });
  function pick(i) {
    var q = curQ(), qi = A.order[A.cur];
    if (redoing(qi)) {
      var R = A.redo[qi];
      if (qType(q) === 'multi') { var rv = (R.v || []).slice(), rk = rv.indexOf(i); if (rk >= 0) rv.splice(rk, 1); else rv.push(i); R.v = rv; } else R.v = i;
      R.checked = null; rerenderKeep(); return;
    }
    if (qType(q) === 'multi') {
      var v = (A.ans[qi] || []).slice(), k = v.indexOf(i);
      if (k >= 0) v.splice(k, 1); else v.push(i);
      A.ans[qi] = v;
    } else A.ans[qi] = A.ans[qi] === i && A.mode === 'practice' ? A.ans[qi] : i;
    // repaint only the options, so the question pane does not jump
    document.querySelectorAll('.opt').forEach(function (o) {
      var j = +o.dataset.i, on = qType(q) === 'multi' ? A.ans[qi].indexOf(j) >= 0 : A.ans[qi] === j;
      o.classList.toggle('on', on); o.setAttribute('aria-checked', on);
    });
    if (A.mode === 'practice' && A.exp[qi]) { saveAttempt(); rerenderKeep(); return; }   // solution shown: repaint right/wrong marks
    saveAttempt();
  }
  function selfMark(ok) {
    var h = history(), rec = h.filter(function (x) { return x.id === view.id; })[0];
    var n = rec.order[view.i], was = rec.per[n].ok;
    var q = P.questions.filter(function (x) { return x.n === n; })[0];
    rec.per[n].self = 1;
    if (rec.per[n].skip) {   // left blank in practice, graded now: it starts to count
      delete rec.per[n].skip; rec.total++;
      if (q) (rec.areas[q.area] || (rec.areas[q.area] = [0, 0]))[1]++;
    }
    rec.per[n].ok = ok ? 1 : 0; rec.edited = Date.now();
    rec.correct += (ok ? 1 : 0) - was;
    if (q) rec.areas[q.area][0] += (ok ? 1 : 0) - was;
    save('ncees.history', h); Sync.soon(); alertModal(t('res.saved'));
  }
  function rerenderKeep() { // re-render the same screen (language/theme/handbook) without leaving it
    var y = (document.querySelector('.qpane') || {}).scrollTop;
    render();
    if (y) { var qp = document.querySelector('.qpane'); if (qp) qp.scrollTop = y; }
    if (hbModule && view.name === 'cbt') hbModule.then(function () {});
  }
  window.addEventListener('beforeunload', function () { saveAttempt(); });
  window.addEventListener('pagehide', function () { saveAttempt(); });
  // practice pauses itself when the page leaves the screen (another tab or app, the laptop lid), as the SoundGuard test does
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) return;
    saveAttempt();
    if (A && view.name === 'cbt' && A.mode === 'practice' && !paused) pauseModal();
  });

  // ------------------------------------------------------------------ sync across devices (optional)
  // Results, question stats and unfinished exams go to a secret gist in the user's own GitHub account,
  // with a token that can only use gists. The handbook and the official exam never leave the device.
  function when(ts) { return ts ? new Date(ts).toLocaleString(settings.lang === 'zh' ? 'zh-CN' : settings.lang) : t('sync.never'); }
  var Sync = window.__sync = (function () {
    var API = 'https://api.github.com', FN = 'fe-pe-practice-progress.json';
    var TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=FE%20PE%20Practice%20Exam%20sync';
    var cfg = load('ncees.sync', {}), busy = null, again = false, soonT = null, lastPush = -1e9, dirty = false, looked = false, tried = -1e9, fresh = false, news = false, state = cfg.err && cfg.err !== 'wait' ? 'err' : '', urgent = false, noSave = -1e9, noRead = -1e9;
    function on() { return !!cfg.token; }
    function saveCfg() { save('ncees.sync', cfg); }
    function req(method, path, body) {
      var ac = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ac) ac.abort(); }, 25000);   // a request cut off by a sleeping phone must not block the next sync
      return fetch(API + path, { method: method, cache: 'no-store', signal: ac ? ac.signal : undefined,
        headers: { 'Authorization': 'Bearer ' + cfg.token, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined }).then(function (r) {
        var left = r.headers.get('x-ratelimit-remaining'), reset = r.headers.get('x-ratelimit-reset') * 1000, after = r.headers.get('retry-after');
        if (method === 'PATCH' && left != null) { save('ncees.saves', { left: +left, reset: reset }); if (r.ok && left === '0') hold(method, reset); }
        if (r.status === 429 || (r.status === 403 && (after || left === '0'))) return limited(method, after ? Date.now() + after * 1000 : reset);
        if (r.status === 403) return r.text().then(function (x) { if (/rate limit/i.test(x)) return limited(method, 0); var e = new Error('auth'); e.auth = 1; e.status = 403; throw e; });
        if (r.status === 401) { var e = new Error('auth'); e.auth = 1; e.status = 401; throw e; }
        if (!r.ok) { var e2 = new Error('http ' + r.status); e2.status = r.status; throw e2; }
        return r.status === 204 ? null : r.json();
      }).finally(function () { clearTimeout(to); });
    }
    // GitHub takes 100 saves of a gist an hour from one account, all devices together. 'ncees.saves' = what GitHub said is left, and when the hour ends.
    // The first saves go out at once; after that they are spread over the rest of the hour, and the last ones are kept for leaving the page or finishing.
    function hold(method, until) {   // no more now: wait for the new hour, but look again every 5 minutes in case the clock of this device is wrong
      var now = Date.now(), ms = until > now ? Math.min(3e5, until - now + 2000) : 6e4;
      if (method === 'PATCH') noSave = performance.now() + ms; else noRead = performance.now() + ms;
      cfg.until = until > now ? until : now + ms;
    }
    function limited(method, until) { hold(method, until); var e = new Error('limit'); e.limit = 1; throw e; }
    function gap() {   // the shortest time between two saves now
      var s = load('ncees.saves', {}), rest = s.reset - Date.now();
      if (!(rest > 0) || s.left > 60) return 8000;
      return Math.min(3e5, Math.max(8000, Math.min(rest, 36e5) / Math.max(1, s.left - 12)));
    }
    function sortKeys(o) { var r = {}; Object.keys(o).sort().forEach(function (k) { r[k] = o[k]; }); return r; }
    function used(a) { return (a && a.elapsed) || 0; }
    function acted(a) { return a.act || a.started || 0; }
    function blank(a) { return !['ans', 'exp', 'hint', 'flag'].some(function (k) { return a[k] && Object.keys(a[k]).length; }); }   // opened, nothing done yet
    function canon(o) {   // the same content always gives the same text
      return JSON.stringify(o, function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) ? sortKeys(v) : v; });
    }
    function clockless(d) { return canon(JSON.parse(JSON.stringify(d, function (k, v) { return /^(elapsed|tq|at|atE|atN|examLeft|breakLeft|breakOver|visited)$/.test(k) ? undefined : v; }))); }
    function step(a) { return a.mode === 'test' ? a.sec * 3 + (a.phase === 'breakAsk' ? 0 : a.phase === 'break' ? 1 : 2) : 0; }   // a submitted section stays submitted
    function newer(a, b) { return (step(a) - step(b)) || (acted(a) - acted(b)) || (used(a) - used(b)); }
    // two copies of one session: the device used last gives the place and the clock, and every question keeps its latest change, so no answer is lost
    function join(a, b) {
      var w = newer(b, a) > 0 ? b : a, o = w === a ? b : a, r = Object.assign({}, w), qs = {};
      function at(x, qi) { return (x.qt && x.qt[qi]) || 0; }
      function has(x, qi) { return QF.some(function (f) { return x[f] && qi in x[f]; }); }
      QF.forEach(function (f) { if (w[f] || o[f]) r[f] = Object.assign({}, w[f]); for (var qi in o[f] || {}) qs[qi] = 1; });
      for (var k in o.qt || {}) qs[k] = 1;
      if (w.qt || o.qt) r.qt = Object.assign({}, w.qt);
      Object.keys(qs).forEach(function (qi) {
        var tw = at(w, qi), to = at(o, qi);
        if (to < tw || (to === tw && has(w, qi))) return;
        QF.forEach(function (f) { if (o[f] && qi in o[f]) r[f][qi] = o[f][qi]; else if (r[f]) delete r[f][qi]; });
        if (to) r.qt[qi] = to;
      });
      r.tq = Object.assign({}, o.tq, w.tq); r.visited = Object.assign({}, o.visited, w.visited); r.act = Math.max(acted(a), acted(b));
      if (r.mode === 'test') { r.elapsed = Math.max(used(a), used(b)); r.examLeft = Math.min(a.examLeft, b.examLeft); }
      return r;
    }
    // 'attempts' holds the unfinished session used last, one per exam; 'more' holds the others (id -> session), so that a session started on one device never hides one from another
    function sessions(d) {
      var l = []; for (var f in d.attempts || {}) l.push(d.attempts[f]);
      for (var id in d.more || {}) l.push(d.more[id]);
      return l.filter(function (a) { return a && a.id && a.form && a.order && a.ans && !a.done; });
    }
    function localDoc() {
      var d = { history: load('ncees.history', []), qstats: {}, attempts: {}, more: load('ncees.more', {}), gone: load('ncees.gone', {}) };
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf('ncees.qstats.') === 0) d.qstats[k.slice(13)] = load(k, {});
        if (k.indexOf('ncees.attempt.') === 0) { var a = load(k, null); if (a && !a.done) d.attempts[k.slice(14)] = a; }
      });
      if (A && !A.done) d.attempts[A.form] = A;
      return d;
    }
    function merge(x, y) {
      var gone = {}, cut = Date.now() - 200 * 864e5;
      [x.gone || {}, y.gone || {}].forEach(function (g) { for (var k in g) if (g[k] > cut) gone[k] = Math.max(gone[k] || 0, g[k]); });
      var hist = {};
      (x.history || []).concat(y.history || []).forEach(function (r) {
        if (!r || !r.id) return;
        var o = hist[r.id]; if (!o || (r.edited || r.date) > (o.edited || o.date)) hist[r.id] = r;
      });
      var history = Object.keys(hist).map(function (k) { return hist[k]; }).sort(function (a, b) { return b.date - a.date; }).slice(0, 60);
      var done = {}; Object.keys(hist).forEach(function (k) { done[k] = 1; });
      var qstats = {};
      [x.qstats || {}, y.qstats || {}].forEach(function (qs) {
        for (var f in qs) { var F = qstats[f] || (qstats[f] = {});
          for (var n in qs[f]) { var l = F[n] || (F[n] = []);
            (qs[f][n] || []).forEach(function (e) { if (!l.some(function (z) { return z.d === e.d && z.m === e.m; })) l.push(e); }); } }
      });
      for (var f in qstats) { for (var n in qstats[f]) { var l = qstats[f][n].sort(function (a, b) { return a.d - b.d; }); if (l.length > 30) l.splice(0, l.length - 30); } qstats[f] = qstats[f]; }
      var byId = {}, forms = {}, attempts = {}, more = {};
      sessions(x).concat(sessions(y)).forEach(function (a) {
        if (gone[a.id] || done[a.id] || blank(a)) return;
        byId[a.id] = byId[a.id] ? join(byId[a.id], a) : a;
      });
      Object.keys(byId).sort().forEach(function (id) { var a = byId[id]; (forms[a.form] = forms[a.form] || []).push(a); });
      for (var g in forms) {
        var l2 = forms[g].sort(function (a, b) { return acted(b) - acted(a); }).slice(0, 4);
        attempts[g] = l2[0]; l2.slice(1).forEach(function (a) { more[a.id] = a; });
      }
      return { app: 'fe-pe-practice', v: 1, history: history, qstats: sortKeys(qstats), attempts: sortKeys(attempts), more: sortKeys(more), gone: sortKeys(gone) };
    }
    // what the user can see of the progress: tells news from another device apart from a mere rewrite
    function digest() {
      var q = {}, u = [];
      Object.keys(localStorage).sort().forEach(function (k) {
        if (k.indexOf('ncees.qstats.') === 0) { var o = load(k, {}), n = 0; for (var i in o) n += o[i].length; q[k] = n; }
        if (k.indexOf('ncees.attempt.') === 0) { var a = load(k, null); if (a && !a.done) u.push([k, a.id, acted(a), Object.keys(a.ans).length]); }
      });
      var m = load('ncees.more', {}); Object.keys(m).sort().forEach(function (id) { u.push([id, acted(m[id]), Object.keys(m[id].ans).length]); });
      return JSON.stringify([load('ncees.history', []).map(function (r) { return r.id + (r.edited || r.date); }).sort(), q, u]);
    }
    function applyLocal(m) {
      var before = digest(), all = sessions(m), done = {}, more = {};
      m.history.forEach(function (r) { done[r.id] = 1; });
      save('ncees.history', m.history); save('ncees.gone', m.gone);
      for (var f in m.qstats) save('ncees.qstats.' + f, m.qstats[f]);
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf('ncees.attempt.') !== 0) return;
        var a = load(k, null);
        if (A && A.form === k.slice(14)) return;   // the open exam on this screen is handled in run()
        if (!a || a.done || m.gone[a.id] || done[a.id]) localStorage.removeItem(k);
      });
      all.forEach(function (ra) {
        seenAct = Math.max(seenAct, acted(ra));
        if (A && A.form === ra.form) { if (A.id !== ra.id) more[ra.id] = ra; }
        else if (m.attempts[ra.form].id === ra.id) save(attemptKey(ra.form), ra);   // the session used last is the one shown
        else more[ra.id] = ra;                                                      // an older one stays in the list on the exam page
      });
      save('ncees.more', more);
      return before !== digest();
    }
    function others(form) {
      var m = load('ncees.more', {});
      return Object.keys(m).map(function (id) { return m[id]; }).filter(function (a) { return a.form === form; }).sort(function (a, b) { return acted(b) - acted(a); });
    }
    // continue the session from the other device; this device's own session takes its place in the list, nothing is lost
    function use(form, id) {
      var m = load('ncees.more', {}), a = m[id], cur = load(attemptKey(form), null); if (!a) return;
      delete m[id]; if (cur && !cur.done && !blank(cur)) m[cur.id] = cur;
      save('ncees.more', m); save(attemptKey(form), Object.assign({}, a, { act: actNow() })); send(300);   // choosing it makes it the one used last
    }
    // a new session is about to replace this device's unfinished one: that one stays available in the list
    function keep(form) {
      var cur = load(attemptKey(form), null), m = load('ncees.more', {}); if (!cur || cur.done || blank(cur)) return;
      m[cur.id] = cur; save('ncees.more', m);
    }
    function drop(form, id) {
      var m = load('ncees.more', {}), gone = load('ncees.gone', {});
      delete m[id]; gone[id] = Date.now(); save('ncees.more', m); save('ncees.gone', gone); send(300);
    }
    var extra = [];   // other progress files of the same account (two devices connected at the same moment): read once, the oldest file is used from then on
    function findGist() {
      var page = 1, found = [];
      function next() {
        return req('GET', '/gists?per_page=100&page=' + page).then(function (list) {
          found = found.concat((list || []).filter(function (x) { return x.files && x.files[FN]; }));
          if (list && list.length === 100 && page < 10) { page++; return next(); }
          if (found.length) {
            found.sort(function (a, b) { return String(a.created_at || '') < String(b.created_at || '') ? -1 : 1; });
            extra = found.slice(1).map(function (g) { return g.id; });
            return found[0].id;
          }
          return req('POST', '/gists', { description: 'FE PE Practice Exam (unofficial): my progress', public: false, files: (function () { var o = {}; o[FN] = { content: '{}' }; return o; })() }).then(function (n) { return n.id; });
        });
      }
      return next();
    }
    function readGist(id) {
      return req('GET', '/gists/' + (id || cfg.gist)).then(function (g) {
        cfg.login = (g.owner && g.owner.login) || cfg.login;
        var f = g.files && g.files[FN]; if (!f) return {};
        var p = f.truncated ? fetch(f.raw_url, { cache: 'no-store' }).then(function (r) { return r.text(); }) : Promise.resolve(f.content);
        return p.then(function (s) { try { return JSON.parse(s || '{}') || {}; } catch (e) { return {}; } });
      });
    }
    function run() {
      if (!on()) return Promise.resolve();
      if (!navigator.onLine) { state = 'err'; cfg.err = 'off'; saveCfg(); paint(); return Promise.resolve(); }
      if (busy) { again = true; return busy; }
      if (performance.now() < noRead) return Promise.resolve();
      var now = urgent; urgent = false;
      tried = performance.now();
      state = 'busy'; paint();
      var wasDirty = dirty; dirty = false;
      busy = (cfg.gist && looked ? Promise.resolve(cfg.gist) : findGist().then(function (id) { looked = true; cfg.gist = id; saveCfg(); return id; }))
        .then(function () { return readGist().catch(function (e) { if (e.status === 404) { cfg.gist = null; return findGist().then(function (id) { cfg.gist = id; saveCfg(); return readGist(); }); } throw e; }); })
        .then(function (remote) {
          var ids = extra; extra = [];
          return ids.reduce(function (p, id) { return p.then(function (d) { return readGist(id).then(function (e) { return merge(d, e); }, function () { return d; }); }); }, Promise.resolve(remote)).then(function (d) { return [remote, d]; });
        })
        .then(function (two) {
          var remote = merge(two[0], {}), m = merge(localDoc(), two[1]), changed = applyLocal(m), out = JSON.stringify(Object.assign({ updated: Date.now() }, m));
          var since = performance.now() - lastPush, still = !A || paused || since > (document.hidden ? 18e4 : 6e5);   // the clock alone is sent when the exam is paused, else rarely
          var want = clockless(remote) !== clockless(m) || (still && canon(remote) !== canon(m));
          var wait = performance.now() < noSave, push = want && !wait && (now || since >= gap() - 500);
          openExam(m, changed);
          if (changed) { fresh = true; news = true; shown(); }
          return (push ? req('PATCH', '/gists/' + cfg.gist, { files: (function () { var o = {}; o[FN] = { content: out }; return o; })() }).catch(function (e) { if (!e.limit) throw e; push = false; wait = true; }) : Promise.resolve()).then(function () {
            if (push) lastPush = performance.now();
            if (want && !push) dirty = true; else cfg.last = Date.now();   // not sent yet: it goes out with one of the next checks
            cfg.err = want && wait ? 'wait' : ''; saveCfg(); state = 'ok';
            save('ncees.syncwho', cfg.login || '');
          });
        })
        .catch(function (e) { if (wasDirty) dirty = true; if (e.limit) { cfg.err = 'wait'; saveCfg(); state = 'ok'; return; } cfg.err = e.auth ? 'auth' : (navigator.onLine ? 'net' : 'off'); saveCfg(); state = 'err'; console.warn('sync', e); })
        .then(function () { busy = null; paint(); var m = document.querySelector('.modal.sync'); if (m) syncModal(); if (again) { again = false; return run(); } });
      return busy;
    }
    // the exam open on this screen: follow the device used last, without asking
    function openExam(m, changed) {
      if (!A || A.done || view.name !== 'cbt' || (modalRoot.innerHTML && !paused)) return;   // an open window is never closed: the next check comes in a few seconds
      var ra = sessions(m).filter(function (a) { return a.id === A.id; })[0], top = m.attempts[A.form], mine = acted(A), form = A.form;
      if (m.gone[A.id] || m.history.some(function (r) { return r.id === A.id; })) { var ex = A.exam; localStorage.removeItem(attemptKey(form)); paused = false; A = null; hbOpen = false; closeModal(); go({ name: 'exam', id: ex }); toast(); return; }
      if (top && top.id !== A.id && A.mode === 'practice' && (acted(top) > mine || (reopened && blank(A)))) {   // another session of this exam was used later; this one stays in the list
        var more = load('ncees.more', {}), cur = ra || A;
        delete more[top.id]; if (!blank(cur)) more[cur.id] = cur;
        save('ncees.more', more); A = null; paused = false; closeModal(); save(attemptKey(form), top); resume(form); toast(); return;
      }
      if (ra && ra !== A) {
        var ahead = acted(ra) > mine || step(ra) > step(A), was = paused, qi = A.order[A.cur], old = qSig(qi);
        if (ahead) { A = ra; saveAttempt(); showExp = showHint = false; stopTimer(); render(); if (A.mode === 'practice') pauseModal(was ? reopened : true); toast(); return; }
        if (paused ? canon(ra) !== canon(A) : clockless(ra) !== clockless(A)) {   // used last here: only take in what the other device added
          if (!paused) { ra.elapsed = A.elapsed; ra.tq = A.tq; if ('examLeft' in A) ra.examLeft = A.examLeft; }
          A = ra; saveAttempt();
          if (paused) pauseModal(reopened); else if (qSig(qi) !== old) rerenderKeep();
          return;
        }
      }
      if (paused && changed) pauseModal(reopened);
    }
    // show what arrived: at once on the lists, or as soon as an open window is closed
    function shown() {
      if (!fresh || !(view.name in { home: 1, exam: 1, history: 1, progress: 1 })) return;
      var mine = document.querySelector('.modal.sync');
      if (modalRoot.innerHTML && !mine) return;
      fresh = false; render(); if (mine) syncModal();
      if (news) { news = false; toast(); }
    }
    function toast() {
      var e = document.querySelector('.toast'); if (e) e.remove();
      e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t('sync.toast');
      document.body.appendChild(e); setTimeout(function () { e.remove(); }, 5000);
    }
    function send(ms) { urgent = true; soon(ms); }   // paused, finished, left: do not wait for the next turn
    function soon(ms) { if (!on()) return; clearTimeout(soonT); soonT = setTimeout(function () { soonT = null; run(); }, ms == null ? 400 : ms); }
    // called at every save; a real action goes out within a few seconds
    function changed(real) { if (!on()) return; dirty = true; if (real && !soonT) soon(Math.max(3000, gap() - (performance.now() - lastPush))); }
    function cls() { return !on() ? '' : (state === 'err' ? ' linked-err' : ' linked') + (state === 'busy' ? ' busy' : ''); }
    function paint() {
      document.querySelectorAll('.sync-btn').forEach(function (b) { b.className = 'btn sm ghost sync-btn' + cls(); });
    }
    function summary() {
      var l = sessions(localDoc()).filter(function (a) { return !blank(a); }), seen = {};
      l = l.filter(function (a) { if (seen[a.id]) return false; seen[a.id] = 1; return true; }).sort(function (a, b) { return acted(b) - acted(a); });
      return '<div class="sync-have"><b>' + t('sync.have') + '</b><ul><li>' + t('sync.haver', { n: load('ncees.history', []).length }) + '</li><li>' + t('sync.haveu', { n: l.length }) +
        (l.length ? '<ul>' + l.map(function (a) { var ff = findForm(a.form); return '<li>' + esc(ff ? ff.form.label : a.form) + ', ' + t(a.mode === 'test' ? 'mode.test' : 'mode.practice') + ' ' + t('exam.inprogD', { a: Object.keys(a.ans).length, b: a.order.length, t: fmt(a.elapsed, true) }) + '</li>'; }).join('') + '</ul>' : '') + '</li></ul></div>';
    }
    // another person's GitHub account on this browser: never mix the two
    function clearProgress() {
      Object.keys(localStorage).forEach(function (k) { if (/^ncees\.(history|gone|more|qstats\..*|attempt\..*)$/.test(k)) localStorage.removeItem(k); });
    }
    function hasProgress() {
      return load('ncees.history', []).length > 0 || sessions(localDoc()).some(function (a) { return !blank(a); });
    }
    function syncModal() {
      var body;
      if (!on()) {
        body = '<p>' + t('sync.intro') + '</p><ol><li>' + t('sync.s1') + '</li><li>' + t('sync.s2', { url: TOKEN_URL }) + '</li><li>' + t('sync.s3') + '</li></ol>' +
          '<label class="sync-tok">' + t('sync.token') + '<input type="password" autocomplete="off" spellcheck="false" placeholder="ghp_…" data-tok></label>' +
          '<p class="err" data-msg hidden></p><p class="muted small">' + t('sync.privacy') + '</p>' +
          '<div class="row end"><button class="btn" data-m="close">' + t('guide.close') + '</button><button class="btn primary" data-m="connect">' + t('sync.connect') + '</button></div>';
      } else {
        var st = state === 'busy' ? t('sync.busy') : cfg.err === 'auth' ? '<span class="err">' + t('sync.errauth') + '</span>' : cfg.err === 'wait' ? t('sync.wait', { t: new Date(cfg.until).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }) : cfg.err ? '<span class="err">' + t(cfg.err === 'off' ? 'sync.erroff' : 'sync.errnet') + '</span>' : '';
        body = '<p>' + t('sync.conn', { u: esc(cfg.login || 'GitHub') }) + '</p><p>' + t('sync.last', { t: when(cfg.last) }) + '</p>' + (st ? '<p>' + st + '</p>' : '') + summary() +
          '<p class="muted small">' + t('sync.how') + '</p>' +
          (cfg.gist ? '<p class="small"><a href="https://gist.github.com/' + esc(cfg.login || '') + '/' + esc(cfg.gist) + '" target="_blank" rel="noopener">' + t('sync.view') + '</a></p>' : '') +
          '<div class="row end"><button class="btn ghost" data-m="off">' + t('sync.disconnect') + '</button><button class="btn" data-m="close">' + t('guide.close') + '</button><button class="btn primary" data-m="now"' + (state === 'busy' ? ' disabled' : '') + '>' + t('sync.now') + '</button></div>';
      }
      modalRoot.innerHTML = '<div class="modal-bg"><div class="modal sync" role="dialog" aria-label="' + t('sync.title') + '"><h3>' + t('sync.title') + '</h3>' + body + '</div></div>';
      var q = function (s) { return modalRoot.querySelector(s); };
      q('[data-m=close]').onclick = closeModal;
      if (q('[data-m=now]')) q('[data-m=now]').onclick = function () { urgent = true; run(); syncModal(); };
      if (q('[data-m=off]')) q('[data-m=off]').onclick = function () { cfg = {}; saveCfg(); state = ''; paint(); syncModal(); };
      if (q('[data-m=connect]')) q('[data-m=connect]').onclick = function () {
        var tok = q('[data-tok]').value.trim(), msg = q('[data-msg]');
        if (!/^(ghp_|github_pat_|gho_)[A-Za-z0-9_]{20,}$/.test(tok)) { msg.hidden = false; msg.textContent = t('sync.badtok'); msg.scrollIntoView({ block: 'center' }); return; }
        cfg = { token: tok }; this.disabled = true; msg.hidden = false; msg.className = 'muted'; msg.textContent = t('sync.busy'); msg.scrollIntoView({ block: 'center' });
        var no = function (key) { cfg = {}; saveCfg(); state = ''; paint(); syncModal(); var m2 = q('[data-msg]'); m2.hidden = false; m2.textContent = t(key); m2.scrollIntoView({ block: 'center' }); };
        var start = function () { looked = false; saveCfg(); run().then(function () { if (cfg.err === 'auth') no('sync.errauth'); }); };
        req('GET', '/user').then(function (u) {
          var who = load('ncees.syncwho', ''); cfg.login = u && u.login;
          if (!who || !cfg.login || who === cfg.login || !hasProgress()) return start();
          var keep = cfg; cfg = {};
          confirmModal(t('sync.switch', { u: esc(keep.login) }), '<p>' + t('sync.switchb', { a: esc(who), b: esc(keep.login) }) + '</p>', t('sync.switchok', { b: esc(keep.login) }), function () {
            clearProgress(); cfg = keep; render(); syncModal(); start();
          });
        }).catch(function (e) { no(e.auth ? 'sync.errauth' : 'sync.errnet'); });
      };
      if (q('[data-tok]')) q('[data-tok]').focus({ preventScroll: true });
    }
    window.addEventListener('online', function () { soon(500); });
    function back() { if (on() && !document.hidden && performance.now() - tried > 2000) soon(50); }
    window.addEventListener('focus', back); window.addEventListener('pageshow', back);
    document.addEventListener('visibilitychange', function () {
      if (!on()) return;
      if (document.hidden) { if (dirty || (A && !A.done)) { urgent = true; run(); } } else back();
    });
    // while the page is on screen: look for news from the other devices, and send what changed here
    setInterval(function () { if (on() && !busy && cfg.err !== 'auth' && (!document.hidden || dirty) && performance.now() - tried > 12000) run(); }, 3000);
    return { run: run, soon: send, changed: changed, modal: syncModal, paint: paint, cls: cls, on: on, others: others, use: use, keep: keep, drop: drop, shown: shown, acted: acted, blank: blank };
  })();
  function syncBtn() {
    return '<button class="btn sm ghost sync-btn' + Sync.cls() + '" data-act="sync" title="' + t('sync.title') + '" aria-label="' + t('sync.title') + '">' + I('cloud') + '<span class="bt"> ' + t('sync.btn') + '</span></button>';
  }

  // start: resume a running attempt after a reload
  (function boot() {
    var keys = Object.keys(localStorage).filter(function (k) { return k.indexOf('ncees.attempt.') === 0; });
    var running = keys.map(function (k) { return load(k, null); }).filter(function (a) { return a && !a.done; });
    var lastA = running.filter(function (a) { return a.form === load('ncees.lastform', ''); })[0] || (running.length === 1 ? running[0] : null);
    if (lastA && load('ncees.lastview', '') === 'cbt') return resume(lastA.form);
    render();
  })();
  if (Sync.on()) { Sync.paint(); Sync.soon(50); }
  function maybeUpdate() {
    if (!window.__newVersion || (typeof view !== 'undefined' && view.name === 'cbt' && !(A && A.mode === 'practice' && paused))) return;
    try { sessionStorage.setItem('ncees.reloaded', window.__newVersion); } catch (e) {}
    saveAttempt(); location.reload();
  }
  var _go = go; go = function (v) { save('ncees.lastview', v.name); if (v.name === 'cbt' && A) save('ncees.lastform', A.form); _go(v); maybeUpdate(); };
})();
