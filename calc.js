/* On-screen calculator for practice: same 41 keys, menus and order of operations as the TI-30XS MultiView that NCEES provides on screen.
   Independent work, no Texas Instruments code or artwork. Part 1 (core) has no DOM and is tested in Node by tools/calctest.js; part 2 is the window. */
(function (G) {
  'use strict';

  // ================================================================== part 1: numbers
  // value: { v: number, ex: exact form or null, dec: show as a decimal }   exact form: p/q * sqrt(r) * pi^k
  function Err(m) { this.calc = m; }
  function fail(m) { throw new Err(m); }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  var BIG = 1e12;
  function exact(p, q, r, k) {
    if (r == null) r = 1; k = k || 0;
    if (!q || k < 0 || k > 1) return null;
    if (p === 0) return { p: 0, q: 1, r: 1, k: 0 };
    if (r > 1e7) return null;
    for (var f = 2; f * f <= r; f++) while (r % (f * f) === 0) { r /= f * f; p *= f; }
    var g = gcd(p, q); p /= g; q /= g; if (q < 0) { p = -p; q = -q; }
    if (Math.abs(p) > BIG || q > BIG) return null;
    return { p: p, q: q, r: r, k: k };
  }
  function exVal(e) { return e.p / e.q * Math.sqrt(e.r) * (e.k ? Math.PI : 1); }
  function num(v, ex, dec) {
    if (typeof v !== 'number' || isNaN(v)) fail('DOMAIN');
    if (Math.abs(v) >= 1e100) fail('OVERFLOW');
    if (Math.abs(v) < 1e-99) v = 0;
    if (!ex && Number.isInteger(v) && Math.abs(v) < BIG) ex = exact(v, 1);
    return { v: v, ex: ex || null, dec: !!dec };
  }
  function int(n) { return num(n, exact(n, 1)); }
  function add(a, b, s) {
    s = s || 1; var x = a.ex, y = b.ex, e = null, v = a.v + s * b.v;
    if (x && y) {
      if (!x.p) e = exact(s * y.p, y.q, y.r, y.k);
      else if (!y.p) e = x;
      else if (x.r === y.r && x.k === y.k) e = exact(x.p * y.q + s * y.p * x.q, x.q * y.q, x.r, x.k);
    }
    if (Math.abs(v) < 1e-13 * Math.max(Math.abs(a.v), Math.abs(b.v))) v = 0;   // 13 working digits, like the real one
    return num(e && !e.p ? 0 : v, e, a.dec || b.dec);
  }
  function mul(a, b) {
    var x = a.ex, y = b.ex, e = x && y ? exact(x.p * y.p, x.q * y.q, x.r * y.r, x.k + y.k) : null;
    return num(a.v * b.v, e, a.dec || b.dec);
  }
  function inv(a) {
    if (a.v === 0) fail('DIVIDE BY 0');
    var x = a.ex, e = x && !x.k ? exact(x.q, x.p * x.r, x.r) : null;
    return num(1 / a.v, e, a.dec);
  }
  function div(a, b, key) {   // key: the ÷ key, whose answers are decimals; a fraction bar keeps the fraction
    if (b.v === 0) fail('DIVIDE BY 0');
    var x = a.ex, y = b.ex, e = null;
    if (x && y) e = x.k && y.k ? exact(x.p * y.q, x.q * y.p * y.r, x.r * y.r) : !y.k ? exact(x.p * y.q, x.q * y.p * y.r, x.r * y.r, x.k) : null;
    return num(a.v / b.v, e, a.dec || b.dec || key);
  }
  function neg(a) { return num(-a.v || 0, a.ex && exact(-a.ex.p, a.ex.q, a.ex.r, a.ex.k), a.dec); }
  function sqrt(a) {
    if (a.v < 0) fail('DOMAIN');
    var x = a.ex, e = x && x.r === 1 && !x.k && x.p * x.q <= 1e7 ? exact(1, x.q, x.p * x.q || 1) : null;
    if (x && x.p === 0) e = exact(0, 1);
    return num(e ? exVal(e) : Math.sqrt(a.v), e, a.dec);
  }
  function near(v) { var r = Math.round(v); return r && Math.abs(v - r) < 1e-12 * Math.abs(r) ? r : v; }
  function root(n, a) {   // nth root
    if (n.v === 0) fail('DIVIDE BY 0');
    if (n.v === 2) return sqrt(a);
    var v;
    if (a.v < 0) { if (Number.isInteger(n.v) && Math.abs(n.v) % 2 === 1) v = -Math.pow(-a.v, 1 / n.v); else fail('DOMAIN'); }
    else { if (a.v === 0 && n.v < 0) fail('DIVIDE BY 0'); v = Math.pow(a.v, 1 / n.v); }
    return num(near(v), null, true);
  }
  function pow(a, b) {
    var n = b.v;
    if (a.v === 0 && n <= 0) fail(n === 0 ? 'DOMAIN' : 'DIVIDE BY 0');
    if (Number.isInteger(n) && Math.abs(n) <= 64 && a.ex) {
      var r = int(1), i, m = Math.abs(n);
      for (i = 0; i < m; i++) { if (!r.ex) break; r = mul(r, a); }
      if (r.ex && i === m) { r = n < 0 ? inv(r) : r; r.dec = a.dec || b.dec; if (r.ex) return num(Number.isInteger(a.v) && n > 0 ? Math.pow(a.v, n) : r.v, r.ex, r.dec); }
    }
    if (b.ex && b.ex.p === 1 && b.ex.q > 1 && b.ex.r === 1 && !b.ex.k) { var o = root(int(b.ex.q), a); o.dec = o.dec || b.dec; return o; }
    if (a.v < 0 && !Number.isInteger(n)) {
      if (b.ex && b.ex.r === 1 && !b.ex.k && b.ex.q % 2 === 1) return pow(root(int(b.ex.q), a), int(b.ex.p));
      fail('DOMAIN');
    }
    return num(near(Math.pow(a.v, n)), null, a.dec || b.dec);
  }

  // display of a number: up to 10 digits
  function trim0(s) { return s.indexOf('.') < 0 ? s : s.replace(/0+$/, '').replace(/\.$/, ''); }
  function minus(s) { return s.replace('-', '\u2212'); }
  function fmtNum(v, m) {   // -> { m: mantissa, e: exponent or null }
    var fix = m.fix, sci = function (step) {
      if (v === 0) return { m: fix == null ? '0' : (0).toFixed(fix), e: 0 };
      var p = v.toExponential(9).split('e'), e = +p[1], man = +p[0];
      if (step === 3) { var s = ((e % 3) + 3) % 3; man = +(man * Math.pow(10, s)).toPrecision(10); e -= s; }
      var t = fix == null ? trim0(man.toFixed(Math.max(0, 9 - Math.floor(Math.log10(Math.abs(man)))))) : man.toFixed(fix);
      if (Math.abs(+t) >= (step === 3 ? 1000 : 10)) { t = fix == null ? '1' : (v < 0 ? -1 : 1).toFixed(fix); if (v < 0 && fix == null) t = '-1'; e += step === 3 ? 3 : 1; }
      return { m: t, e: e };
    };
    var r;
    if (m.not === 'SCI') r = sci(1); else if (m.not === 'ENG') r = sci(3);
    else {
      var a = Math.abs(v), w = +v.toPrecision(10), aw = Math.abs(w);
      if (a !== 0 && (aw >= 1e10 || aw < 1e-9)) r = sci(1);
      else {
        var ip = aw >= 1 ? String(Math.floor(aw)).length : 1, d = 10 - ip;
        if (fix != null) r = { m: v.toFixed(Math.min(fix, d)), e: null };
        else {
          var s = trim0(v.toFixed(d));
          if (aw < 0.001 && Math.abs(+s - v) > 1e-12 * a) r = sci(1); else r = { m: s, e: null };
        }
        if (r.e == null && /^-0(\.0*)?$/.test(r.m)) r.m = r.m.slice(1);
      }
    }
    return { m: minus(r.m), e: r.e == null ? null : minus(String(r.e)) };
  }
  // a simple fraction close to a decimal, for the toggle key
  function toFrac(v) {
    var x = Math.abs(v), h0 = 0, h1 = 1, k0 = 1, k1 = 0, y = x;
    for (var i = 0; i < 20; i++) {
      var a = Math.floor(y), h = a * h1 + h0, k = a * k1 + k0; h0 = h1; h1 = h; k0 = k1; k1 = k;
      if (k > 9999 || h > 1e9) return null;
      if (Math.abs(h / k - x) < 1e-12 * Math.max(1, x)) return exact(v < 0 ? -h : h, k);
      if (y === a) return null; y = 1 / (y - a);
    }
    return null;
  }
  function showable(e) { return !!e && Math.abs(e.p) <= 9999999 && e.q <= 9999 && e.r <= 9999; }
  function plainInt(e) { return e.q === 1 && e.r === 1 && !e.k; }

  // ------------------------------------------------------------------ entry: rows of tokens (strings) and structures (objects)
  var KIDS = { frac: ['n', 'd'], mix: ['w', 'n', 'd'], pow: ['a'], xp: ['a'], ee: ['a'], root: ['a'], nroot: ['n', 'a'] };
  function node(k, o) { var x = { k: k }; KIDS[k].forEach(function (c) { x[c] = (o && o[c]) || []; }); if (o && o.b) x.b = o.b; return x; }
  var FN = { sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, sinh: 1, cosh: 1, tanh: 1, asinh: 1, acosh: 1, atanh: 1, log: 1, ln: 1, sqrtf: 1, randint: 2, 'R>Pr': 2, 'R>Pt': 2, 'P>Rx': 2, 'P>Ry': 2, 'xp(': 1, 'yp(': 1, '10^': 1, 'e^': 1 };
  var VARS = ['x', 'y', 'z', 't', 'a', 'b', 'c'];
  function isDigit(t) { return typeof t === 'string' && /^[0-9.]$/.test(t); }

  function trig(name, x, env) {
    var u = env.ang === 'DEG' ? 180 : env.ang === 'GRAD' ? 200 : Math.PI, v = x.v, r;
    if (/h$/.test(name)) {
      if (name === 'acosh' && v < 1 || name === 'atanh' && Math.abs(v) >= 1) fail('DOMAIN');
      return num(Math[name](v), null, true);
    }
    if (name[0] === 'a') {
      if (name !== 'atan' && Math.abs(v) > 1) fail('DOMAIN');
      r = Math[name](v) / Math.PI;                                    // in half turns
      var t12 = r * 12, n12 = Math.round(t12);
      if (Math.abs(t12 - n12) < 1e-12) { var e = env.ang === 'RAD' ? exact(n12, 12, 1, n12 ? 1 : 0) : exact(n12 * u, 12); return num(exVal(e), e, env.ang === 'RAD' ? x.dec : true); }
      return num(r * u, null, true);
    }
    var turns = v / u * 12, n = Math.round(turns), hit = Math.abs(turns - n) < 1e-11 * Math.max(1, Math.abs(turns)) && (env.ang !== 'RAD' || x.ex && (x.ex.k || v === 0) || Math.abs(turns - n) < 1e-12);
    if (hit) {
      n = ((n % 24) + 24) % 24;
      var S = function (i) { i = ((i % 24) + 24) % 24; var sg = i >= 12 ? -1 : 1; i %= 12; if (i > 6) i = 12 - i; return { 0: exact(0, 1), 2: exact(sg, 2), 3: exact(sg, 2, 2), 4: exact(sg, 2, 3), 6: exact(sg, 1) }[i] || null; };
      var s = S(n), c = S(n + 6);
      if (name === 'tan') { if (n % 12 === 6) fail('DOMAIN'); if (s && c) { var d = div(num(exVal(s), s), num(exVal(c), c)); return num(d.v, d.ex, true); } }
      else { var z = name === 'sin' ? s : c; if (z) return num(exVal(z), z, true); }
    }
    return num(Math[name](v / u * Math.PI), null, true);
  }
  function fact(a) { var n = a.v; if (!Number.isInteger(n) || n < 0 || n > 69) fail('DOMAIN'); var r = 1; for (var i = 2; i <= n; i++) r *= i; return num(r); }
  function comb(n, r, perm) {
    n = n.v; r = r.v; if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) fail('DOMAIN');
    if (r > n) return int(0);
    var x = 1; if (perm) for (var i = 0; i < r; i++) x *= n - i; else { r = Math.min(r, n - r); for (var j = 1; j <= r; j++) x = x * (n - r + j) / j; x = Math.round(x) || x; }
    return num(x);
  }

  // recursive descent, in the calculator's order: ( ) and functions, fractions, x² x⁻¹ ! % °, powers and roots, (−), nPr nCr, × ÷, + −, conversions
  function evalRow(row, env) {
    var p = 0;
    function peek() { return row[p]; }
    function sub(r) { if (!r.length) fail('SYNTAX'); return evalRow(r, env); }
    function expr() {
      var a = term();
      for (;;) { var t = peek(); if (t === '+') { p++; a = add(a, term()); } else if (t === '-') { p++; a = add(a, term(), -1); } else return a; }
    }
    function starts(t) { return t != null && (typeof t === 'object' ? t.k !== 'pow' && t.k !== 'ee' : isDigit(t) || t === '(' || t === 'pi' || t === 'ans' || t === 'rand' || t in FN || VARS.indexOf(t) >= 0 || t.slice(0, 2) === 'S:'); }
    function term() {
      var a = perm();
      for (;;) {
        var t = peek();
        if (t === '*') { p++; a = mul(a, perm()); }
        else if (t === '/') { p++; a = div(a, perm(), true); }
        else if (starts(t)) a = mul(a, perm());
        else return a;
      }
    }
    function perm() {
      var a = signed();
      for (;;) { var t = peek(); if (t === 'npr' || t === 'ncr') { p++; a = comb(a, signed(), t === 'npr'); } else return a; }
    }
    function signed() { if (peek() === 'neg') { p++; return neg(signed()); } return power(); }
    function power() {
      var a = postfix(atom()), t = peek();
      if (t && t.k === 'pow') {   // MathPrint: right to left
        var ups = []; while (peek() && peek().k === 'pow') ups.push(sub(row[p++].a));
        var e = ups.pop(); while (ups.length) e = pow(ups.pop(), e);
        a = postfix(pow(a, e)); if (peek() && peek().k === 'pow') return pow(a, sub(row[p++].a));
        return a;
      }
      while (peek() === '^' || peek() === 'nrt') {   // Classic: left to right
        var op = row[p++], sg = false; while (peek() === 'neg') { p++; sg = !sg; }
        var b = postfix(atom()); if (sg) b = neg(b);
        a = op === '^' ? pow(a, b) : root(a, b);
      }
      return a;
    }
    function toMode(v, from) { var full = { DEG: 180, RAD: Math.PI, GRAD: 200 }; return from === env.ang ? v : num(v.v / full[from] * full[env.ang], null, true); }
    function postfix(a) {
      for (;;) {
        var t = peek();
        if (t === 'sq') { p++; a = mul(a, a); }
        else if (t === 'inv') { p++; a = inv(a); }
        else if (t === 'fact') { p++; a = fact(a); }
        else if (t === '%') { p++; a = div(a, int(100), true); }
        else if (t === 'frac/') { p++; var b = atom(), c = null; if (peek() === 'frac/') { p++; c = atom(); } a = c ? add(a, div(b, c)) : div(a, b); }
        else if (t === 'deg') {
          p++; var d = a;
          for (;;) {   // 5°30′12″
            if (!isDigit(peek())) break;
            var save = p, m = number(); if (peek() === 'min') { p++; d = add(d, div(m, int(60), true)); } else if (peek() === 'sec') { p++; d = add(d, div(m, int(3600), true)); } else { p = save; break; }
          }
          a = toMode(d, 'DEG');
        }
        else if (t === 'min') { p++; a = toMode(div(a, int(60), true), 'DEG'); }
        else if (t === 'sec') { p++; a = toMode(div(a, int(3600), true), 'DEG'); }
        else if (t === 'rad') { p++; a = toMode(a, 'RAD'); }
        else if (t === 'grad') { p++; a = toMode(a, 'GRAD'); }
        else return a;
      }
    }
    function number() {
      var s = ''; while (isDigit(peek())) s += row[p++];
      if ((s.match(/\./g) || []).length > 1 || s === '.') fail('SYNTAX');
      var v = +s, e = null, dp = s.indexOf('.') < 0 ? 0 : s.length - 1 - s.indexOf('.');
      if (dp <= 9 && s.replace('.', '').length <= 12) e = exact(+s.replace('.', ''), Math.pow(10, dp));
      var x = num(v, e, dp > 0);
      if (peek() && peek().k === 'ee' || peek() === 'E') x = ten(x);
      return x;
    }
    function ten(x) {   // ×10ⁿ belongs to the number in front of it
      var t = row[p++], n;
      if (t === 'E') { var sg = 1; if (peek() === 'neg') { p++; sg = -1; } var s = ''; while (isDigit(peek())) s += row[p++]; if (!/^\d+$/.test(s)) fail('SYNTAX'); n = sg * s; }
      else n = sub(t.a).v;
      if (!Number.isInteger(n)) fail('SYNTAX');
      return num(+(x.v + 'e' + n) || x.v * Math.pow(10, n), null, true);
    }
    function args(n) {   // after the opening parenthesis; a missing ) is closed for you
      var l = [expr()]; while (peek() === ',') { p++; l.push(expr()); }
      if (peek() === ')') p++; else if (p < row.length && !stop(peek())) fail('SYNTAX');
      if (l.length !== n) fail('ARGUMENT');
      return l;
    }
    function stop(t) { return t === 'sto' || t[0] === '>'; }
    function atom() {
      var t = row[p];
      if (t == null) fail('SYNTAX');
      if (isDigit(t)) return number();
      if (typeof t === 'object') {
        p++;
        if (t.k === 'frac') return div(sub(t.n), sub(t.d));
        if (t.k === 'mix') return add(sub(t.w), div(sub(t.n), sub(t.d)));
        if (t.k === 'root') return sqrt(sub(t.a));
        if (t.k === 'nroot') return root(sub(t.n), sub(t.a));
        if (t.k === 'xp') return t.b === 'e' ? num(Math.exp(sub(t.a).v), null, true) : pow(int(10), sub(t.a));
        if (t.k === 'ee') { p--; return ten(int(1)); }
        fail('SYNTAX');
      }
      if (t === '(') { p++; var a = expr(); if (peek() === ')') p++; else if (p < row.length && !stop(peek())) fail('SYNTAX'); return a; }
      p++;
      if (t === 'pi') return num(Math.PI, exact(1, 1, 1, 1));
      if (t === 'E') { p--; return ten(int(1)); }
      if (t === 'ans') return env.ans || int(0);
      if (t === 'rand') return num(env.rand(), null, true);
      if (VARS.indexOf(t) >= 0) return env.vars[t] || int(0);
      if (t.slice && t.slice(0, 2) === 'S:') { var s = env.stat && env.stat[t.slice(2)]; if (s == null) fail('DOMAIN'); return num(s, null, true); }
      if (t in FN) {
        var l = args(FN[t]), x = l[0], y = l[1], fu = { DEG: 180, RAD: Math.PI, GRAD: 200 }[env.ang];
        if (t === 'log' || t === 'ln') { if (x.v <= 0) fail('DOMAIN'); return num(t === 'ln' ? Math.log(x.v) : near(Math.log10(x.v)), null, true); }
        if (t === 'sqrtf') { var q = sqrt(x); q.dec = true; return q; }
        if (t === '10^') return pow(int(10), x);
        if (t === 'e^') return num(Math.exp(x.v), null, true);
        if (t === 'randint') { if (!Number.isInteger(x.v) || !Number.isInteger(y.v)) fail('DOMAIN'); var lo = Math.min(x.v, y.v), hi = Math.max(x.v, y.v); return int(lo + Math.floor(env.rand() * (hi - lo + 1))); }
        if (t === 'R>Pr') return num(Math.hypot(x.v, y.v), null, true);
        if (t === 'R>Pt') return num(Math.atan2(y.v, x.v) / Math.PI * fu, null, true);
        if (t === 'P>Rx') return num(mul(x, trig('cos', y, env)).v, null, true);
        if (t === 'P>Ry') return num(mul(x, trig('sin', y, env)).v, null, true);
        if (t === 'xp(' || t === 'yp(') { var st = env.stat; if (!st || st.a == null) fail('DOMAIN'); return num(t === 'yp(' ? st.a * x.v + st.b : (x.v - st.b) / st.a, null, true); }
        return trig(t, x, env);
      }
      fail('SYNTAX');
    }
    if (!row.length) fail('SYNTAX');
    var out = expr();
    if (p < row.length) {
      var c = row[p];
      if (c === 'sto') { var vn = row[p + 1]; if (VARS.indexOf(vn) < 0 && vn !== 'rand' || row.length > p + 2 || !env.top) fail('SYNTAX'); if (vn === 'rand') env.seed(out.v); else env.vars[vn] = out; return out; }
      if (typeof c === 'string' && c[0] === '>' && p === row.length - 1) return { v: out.v, ex: out.ex, dec: out.dec, conv: c };
      fail('SYNTAX');
    }
    return out;
  }
  function evaluate(row, env) { env.top = true; var o = { ang: env.ang, vars: env.vars, ans: env.ans, stat: env.stat, rand: env.rand, seed: env.seed, top: true }; return evalRow(row, o); }

  // form of an answer: 'dec' | 'ex' | 'mix' | 'pct' | 'dms'
  function firstForm(val, mode) {
    var c = val.conv, e = val.ex;
    if (c === '>%') return 'pct'; if (c === '>dms') return 'dms';
    if (c === '>nd') return showable(e) && e.r === 1 && !e.k && e.q > 1 && Math.abs(e.p) > e.q ? 'mix' : 'ex';
    if (c === '>fd') return val.dec ? 'ex' : 'dec';
    if (!val.dec && showable(e) && !plainInt(e) && (mode.view === 'MATHPRINT' || e.r === 1 && !e.k)) return 'ex';
    return 'dec';
  }
  function toggleForm(val, form) {
    if (form !== 'dec') return 'dec';
    if (!val.ex) val.ex = toFrac(val.v);
    return showable(val.ex) && !plainInt(val.ex) ? 'ex' : 'dec';
  }

  function stats(xs, fs, ys) {
    var n = 0, sx = 0, sxx = 0, sy = 0, syy = 0, sxy = 0, all = [];
    xs.forEach(function (x, i) {
      var f = fs ? fs[i] : 1; if (f == null || f < 0 || (!ys && fs && !Number.isInteger(f) && f !== +f)) fail('FRQ DOMAIN');
      n += f; sx += f * x; sxx += f * x * x; if (ys) { sy += ys[i]; syy += ys[i] * ys[i]; sxy += x * ys[i]; }
      if (!ys && Number.isInteger(f)) for (var j = 0; j < Math.min(f, 5000); j++) all.push(x);
    });
    if (!n) fail('STAT');
    var dev = function (s, ss) { var mm = s / n, z = Math.max(0, ss - n * mm * mm); return Math.abs(z) < 1e-12 * ss ? 0 : z; };
    var r = { n: n, xm: sx / n }, dx = dev(sx, sxx);
    r.Sx = n > 1 ? Math.sqrt(dx / (n - 1)) : null; r.ox = Math.sqrt(dx / n);
    if (ys) {
      var dy = dev(sy, syy), cxy = sxy - sx * sy / n;
      r.ym = sy / n; r.Sy = n > 1 ? Math.sqrt(dy / (n - 1)) : null; r.oy = Math.sqrt(dy / n);
      r.sx = sx; r.sxx = sxx; r.sy = sy; r.syy = syy; r.sxy = sxy;
      if (dx > 0) { r.a = cxy / dx; r.b = r.ym - r.a * r.xm; if (dy > 0) r.r = cxy / Math.sqrt(dx * dy); }
    } else {
      r.sx = sx; r.sxx = sxx;
      if (all.length) {
        all.sort(function (a, b) { return a - b; });
        var med = function (l) { var h = l.length >> 1; return l.length % 2 ? l[h] : (l[h - 1] + l[h]) / 2; }, h2 = all.length >> 1;
        r.min = all[0]; r.q1 = all.length > 1 ? med(all.slice(0, h2)) : all[0]; r.med = med(all); r.q3 = all.length > 1 ? med(all.slice(all.length - h2)) : all[0]; r.max = all[all.length - 1];
      }
    }
    return r;
  }

  var core = { evaluate: evaluate, node: node, fmtNum: fmtNum, firstForm: firstForm, toggleForm: toggleForm, stats: stats, num: num, int: int, KIDS: KIDS, VARS: VARS, Err: Err };

  // ================================================================== part 2: the machine (keys, screens); still without DOM
  function Machine() {
    var M = this, seed = Math.random();
    M.mode = { ang: 'DEG', not: 'NORM', fix: null, view: 'MATHPRINT' };
    M.vars = {}; M.ans = null; M.hist = []; M.shown = 0; M.second = false; M.hyp = false; M.off = false; M.contrast = 0;
    M.lists = [[], [], []]; M.stat = null; M.statKind = 0; M.K = null; M.fn = [];
    M.scr = { t: 'home' }; M.sel = null; M.cyc = null; M.ed = newEd();
    M.env = function () { return { ang: M.mode.ang, vars: M.vars, ans: M.ans, stat: M.stat, rand: function () { seed = (seed * 9301.13 + 0.49297) % 1; return seed; }, seed: function (v) { seed = Math.abs(Math.sin(v * 12.9898 + 1) * 43758.5453) % 1; } }; };
  }
  function newEd(r) { r = r || []; return { root: r, row: r, i: r.length }; }
  function parentOf(root, row) {
    for (var j = 0; j < root.length; j++) { var x = root[j]; if (typeof x !== 'object') continue; for (var c = 0; c < KIDS[x.k].length; c++) { var kid = x[KIDS[x.k][c]]; if (kid === row) return { row: root, i: j, x: x, c: c }; var d = parentOf(kid, row); if (d) return d; } }
    return null;
  }
  var P = Machine.prototype;
  P.math = function () { return this.mode.view === 'MATHPRINT'; };
  P.put = function (tk) { var e = this.ed; e.row.splice(e.i, 0, tk); e.i++; };
  P.into = function (x, kid) { var e = this.ed; e.row.splice(e.i, 0, x); e.row = x[kid]; e.i = e.row.length; };
  P.takeNumber = function (digits) { var e = this.ed, j = e.i; while (j > 0 && (isDigit(e.row[j - 1]) || !digits && (e.row[j - 1] === 'pi' || e.row[j - 1] === 'ans' || VARS.indexOf(e.row[j - 1]) >= 0))) j--; var l = e.row.splice(j, e.i - j); e.i = j; return l; };
  P.needAns = function () { if (this.scr.t === 'home' && !this.ed.root.length && this.ans) this.put('ans'); };
  // move the cursor through the entry; false when it is already at that end
  P.move = function (dir) {
    var e = this.ed, x, up;
    if (dir > 0) {
      if (e.i < e.row.length) { x = e.row[e.i]; if (typeof x === 'object') { e.row = x[KIDS[x.k][0]]; e.i = 0; } else e.i++; return true; }
      up = parentOf(e.root, e.row); if (!up) return false;
      if (up.c + 1 < KIDS[up.x.k].length) { e.row = up.x[KIDS[up.x.k][up.c + 1]]; e.i = 0; } else { e.row = up.row; e.i = up.i + 1; }
      return true;
    }
    if (e.i > 0) { x = e.row[e.i - 1]; if (typeof x === 'object') { var l = KIDS[x.k]; e.row = x[l[l.length - 1]]; e.i = e.row.length; } else e.i--; return true; }
    up = parentOf(e.root, e.row); if (!up) return false;
    if (up.c > 0) { e.row = up.x[KIDS[up.x.k][up.c - 1]]; e.i = e.row.length; } else { e.row = up.row; e.i = up.i; }
    return true;
  };
  // up and down inside a fraction or a root with an index
  P.vert = function (dir) {
    var e = this.ed, row = e.row, up;
    while ((up = parentOf(e.root, row))) {
      var ks = KIDS[up.x.k], n = up.c + dir;
      if ((up.x.k === 'frac' || up.x.k === 'nroot' || up.x.k === 'mix') && n >= (up.x.k === 'mix' ? 1 : 0) && n < ks.length) { e.row = up.x[ks[n]]; e.i = e.row.length; return true; }
      if (up.x.k === 'pow' || up.x.k === 'xp' || up.x.k === 'ee') { if (dir > 0) { e.row = up.row; e.i = up.i + 1; return true; } }
      row = up.row;
    }
    return false;
  };
  P.del = function () {
    var e = this.ed, x;
    if (e.i < e.row.length) { e.row.splice(e.i, 1); return; }
    if (e.i > 0) {
      x = e.row[e.i - 1];
      if (typeof x === 'object' && KIDS[x.k].some(function (c) { return x[c].length; })) { this.move(-1); return; }
      e.row.splice(--e.i, 1); return;
    }
    var up = parentOf(e.root, e.row); if (!up) return;
    var rest = []; KIDS[up.x.k].forEach(function (c) { rest = rest.concat(up.x[c]); });   // an empty box: the structure goes, what else it held stays
    up.row.splice.apply(up.row, [up.i, 1].concat(rest)); e.row = up.row; e.i = up.i + rest.length;
  };
  P.error = function (e) { if (!e || !e.calc) { if (!e || !(e instanceof RangeError)) throw e; e = new Err('OVERFLOW'); } this.scr = { t: 'err', m: e.calc, back: this.scr }; };
  P.run = function (row) { return evaluate(row, this.env()); };
  P.finish = function (row, shownRow) {
    try {
      var v = this.run(row);
      this.ans = { v: v.v, ex: v.ex, dec: v.dec };
      this.hist.push({ row: shownRow || row, val: v, form: firstForm(v, this.mode), math: this.math() });
      if (this.hist.length > 40) { this.hist.shift(); this.shown = Math.max(0, this.shown - 1); }
      this.ed = newEd(); return true;
    } catch (x) { this.error(x); return false; }
  };
  function clone(r) { return JSON.parse(JSON.stringify(r)); }
  P.home = function () { this.scr = { t: 'home' }; this.sel = null; };
  P.menu = function (tabs) { this.scr = { t: 'menu', tabs: tabs, tab: 0, i: 0, back: this.scr.t === 'menu' ? this.scr.back : this.scr }; };
  P.fromMenu = function (tk, ans) { this.scr = this.scr.back; if (ans) this.needAns(); this.put(tk); };
  // answers as rows of tokens, used when an answer is pasted
  P.valueRow = function (h) {
    var e = h.val.ex, s, r = [];
    if (h.form === 'ex' || h.form === 'mix') {
      if (e.p < 0) r.push('neg');
      var top = String(Math.abs(e.p)).split(''), f = [];
      if (e.r > 1 || e.k) { if (top.join('') === '1') top = []; if (e.r > 1) top.push(this.math() ? node('root', { a: String(e.r).split('') }) : 'sqrtf'); if (e.r > 1 && !this.math()) top = top.concat(String(e.r).split(''), [')']); if (e.k) top.push('pi'); }
      if (e.q === 1) f = top; else if (this.math()) f = [node('frac', { n: top, d: String(e.q).split('') })]; else f = ['('].concat(top, [')', 'frac/'], String(e.q).split(''));
      return r.concat(f);
    }
    s = fmtNum(h.val.v, { not: 'NORM', fix: null });
    s.m.split('').forEach(function (c) { r.push(c === '\u2212' ? 'neg' : c); });
    if (s.e != null) { var x = s.e.split('').map(function (c) { return c === '\u2212' ? 'neg' : c; }); if (this.math()) r.push(node('ee', { a: x })); else r = r.concat(['E'], x); }
    return r;
  };

  P.press = function (key) {
    var M = this;
    if (M.off) { if (key === 'on') { M.off = false; M.home(); } return; }
    if (key === '2nd') { M.second = !M.second; return; }
    var k = M.second ? SECOND[key] || key : key, cyc = M.cyc; M.second = false; M.cyc = null;
    if (k === 'off') { M.off = true; M.home(); return; }
    if (k === 'on') { M.home(); M.ed = newEd(); M.hyp = false; return; }
    if (k === 'light' || k === 'dark') { M.contrast = Math.max(-3, Math.min(3, M.contrast + (k === 'dark' ? 1 : -1))); return; }
    if (k === 'hyp') { M.hyp = !M.hyp; return; }
    var s = M.scr;
    if (s.t === 'err') { M.scr = s.back; if (k !== 'clear' && k !== 'enter' && k !== 'quit') M.press(key); return; }
    if (k === 'quit') { M.home(); return; }
    if (k === 'mode') { if (s.t === 'form' && s.mode) { M.home(); return; } M.openMode(); return; }
    if (s.t === 'menu') return M.menuKey(k);
    if (s.t === 'form') return M.formKey(k);
    if (s.t === 'data') return M.dataKey(k, cyc);
    if (s.t === 'table') return M.tableKey(k, cyc);
    if (k === 'reset') return M.menu([{ h: 'Reset', it: [['No', function () { M.home(); }], ['Yes', function () { var n = new Machine(); for (var a in n) if (n.hasOwnProperty(a)) M[a] = n[a]; M.env = n.env; }]] }]);
    if (k === 'data') { M.sel = null; M.scr = { t: 'data', c: 0, r: 0 }; M.ed = newEd(); return; }
    if (k === 'stat') return M.openStat();
    if (k === 'table') { M.scr = { t: 'table', step: 'fn' }; M.ed = newEd(clone(M.fn)); return; }
    if (k === 'K' && s.t !== 'k') { if (M.K) { M.K = null; return; } M.scr = { t: 'k' }; M.ed = newEd(); return; }
    if (k === 'recall') return M.menu([{ h: 'Recall Var', it: VARS.map(function (v) { return [v + '=' + plain(M.vars[v] || int(0), M.mode), function () { M.fromMenu(v); }]; }) }]);
    if (k === 'clearvar') return M.menu([{ h: 'Clear Var', it: [['Yes', function () { M.vars = {}; M.home(); }], ['No', function () { M.home(); }]] }]);
    if (k === 'up' || k === 'down') {
      var d = k === 'up' ? -1 : 1;
      if (M.sel == null && M.vert(d)) return;
      if (s.t !== 'home') return;
      var n = M.hist.length * 2; if (!n) return;
      if (M.sel == null) { if (d < 0) M.sel = n - 1; } else { M.sel += d; if (M.sel < 0) M.sel = 0; if (M.sel >= n) M.sel = null; }
      if (M.sel != null) M.shown = Math.min(M.shown, M.sel >> 1);
      return;
    }
    if (M.sel != null) {   // a past entry or answer is highlighted
      var h = M.hist[M.sel >> 1], ans = M.sel % 2;
      if (k === 'left' || k === 'right') { M.sel = (M.sel >> 1) * 2 + (k === 'right' ? 1 : 0); return; }
      if (k === 'toggle' && ans) { h.form = toggleForm(h.val, h.form); return; }
      M.sel = null;
      if (k === 'enter') { (ans ? M.valueRow(h) : clone(h.row)).forEach(function (x) { M.put(x); }); return; }
      if (k === 'clear') return;
    }
    if (k === 'toggle') {
      if (M.ed.root.length) { if (!M.enter()) return; }
      var last = M.hist[M.hist.length - 1]; if (last) last.form = toggleForm(last.val, last.form);
      return;
    }
    if (k === 'enter') return M.enter();
    if (k === 'clear') { if (M.ed.root.length) M.ed = newEd(); else if (s.t === 'k') M.home(); else M.shown = M.hist.length; return; }
    M.edit(k, cyc);
  };
  P.enter = function () {
    var M = this;
    if (M.scr.t === 'k') { if (!M.ed.root.length) { M.home(); return; } M.K = M.ed.root; M.ed = newEd(); M.home(); return; }
    var row = M.ed.root, last = M.hist[M.hist.length - 1];
    if (M.K) { if (!row.length) row = ['ans']; return M.finish(['('].concat(row, [')'], clone(M.K)), row.concat(clone(M.K))); }
    if (!row.length) { if (!last) return; row = clone(last.row); }   // enter again repeats the last entry
    return M.finish(row);
  };
  var BIN = { '+': 1, '-': 1, '*': 1, '/': 1, sq: 1, inv: 1, '%': 1, '^': 1, sto: 1, '>%': 1, '>nd': 1, '>fd': 1, E: 0 };
  // keys that write into the entry
  P.edit = function (k, cyc) {
    var M = this, e = M.ed, m = M.math();
    if (k === 'left') { if (!M.move(-1)) { e.row = e.root; e.i = e.root.length; } return; }
    if (k === 'right') { if (!M.move(1)) { e.row = e.root; e.i = 0; } return; }
    if (k === 'delete' || k === 'back') { if (k === 'back' && e.i > 0 && e.i < e.row.length) e.i--; M.del(); return; }
    if (k === 'insert') return;   // new keys are always inserted at the cursor
    if (BIN[k]) M.needAns();
    if (/^[0-9.]$/.test(k) || ['+', '-', '*', '/', '(', ')', ',', 'neg', 'pi', 'ans', 'sq', 'inv', '%', 'sto', '>%', '>nd', '>fd'].indexOf(k) >= 0) { M.put(k); return; }
    if (k === 'var') {
      if (cyc && e.row[e.i - 1] === VARS[cyc.n]) { cyc.n = (cyc.n + 1) % VARS.length; e.row[e.i - 1] = VARS[cyc.n]; M.cyc = cyc; }
      else { M.put('x'); M.cyc = { n: 0 }; }
      return;
    }
    if (['sin', 'cos', 'tan', 'asin', 'acos', 'atan'].indexOf(k) >= 0) { M.put(M.hyp ? k + 'h' : k); M.hyp = false; return; }
    if (k === 'log' || k === 'ln') { M.put(k); return; }
    if (k === '^') { if (m) M.into(node('pow'), 'a'); else M.put('^'); return; }
    if (k === '10^' || k === 'e^') { if (m) M.into(node('xp', { b: k === 'e^' ? 'e' : '10' }), 'a'); else M.put(k); return; }
    if (k === 'E') { if (m) M.into(node('ee'), 'a'); else M.put('E'); return; }
    if (k === 'root') { if (m) M.into(node('root'), 'a'); else M.put('sqrtf'); return; }
    if (k === 'nroot') { if (!m) { M.needAns(); M.put('nrt'); return; } var ix = M.takeNumber(); M.into(node('nroot', { n: ix }), ix.length ? 'a' : 'n'); return; }
    if (k === 'frac') { if (!m) { M.put('frac/'); return; } var nu = M.takeNumber(); M.into(node('frac', { n: nu }), nu.length ? 'd' : 'n'); return; }
    if (k === 'mix') { if (!m) { M.put('frac/'); return; } var w = M.takeNumber(true); M.into(node('mix', { w: w }), w.length ? 'n' : 'w'); return; }
    var pick = function (tk, a) { return function () { M.fromMenu(tk, a); }; };
    if (k === 'prb') return M.menu([{ h: 'PRB', it: [['nPr', pick('npr', 1)], ['nCr', pick('ncr', 1)], ['!', pick('fact', 1)]] }, { h: 'RAND', it: [['rand', pick('rand')], ['randint(', pick('randint')]] }]);
    if (k === 'angle') return M.menu([{ h: 'DMS', it: [['\u00b0', pick('deg', 1)], ['\u2032', pick('min', 1)], ['\u2033', pick('sec', 1)], ['r', pick('rad', 1)], ['g', pick('grad', 1)], ['\u25b8DMS', pick('>dms', 1)]] },
      { h: 'R\u25c2\u25b8P', it: [['R\u25b8Pr(', pick('R>Pr')], ['R\u25b8P\u03b8(', pick('R>Pt')], ['P\u25b8Rx(', pick('P>Rx')], ['P\u25b8Ry(', pick('P>Ry')]] }]);
  };
  P.menuKey = function (k) {
    var s = this.scr, it = s.tabs[s.tab].it;
    if (k === 'clear') { this.scr = s.back; return; }
    if (k === 'left' || k === 'right') { s.tab = (s.tab + (k === 'right' ? 1 : s.tabs.length - 1)) % s.tabs.length; s.i = 0; return; }
    if (k === 'up') { s.i = (s.i + it.length - 1) % it.length; return; }
    if (k === 'down') { s.i = (s.i + 1) % it.length; return; }
    if (/^[1-9]$/.test(k) && it[k - 1]) { it[k - 1][1](); return; }
    if (k === 'enter') it[s.i][1]();
  };
  // screens with rows of choices: mode, stat setup, table setup
  P.openMode = function () {
    var M = this, m = M.mode, f = ['FLOAT', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    M.scr = { t: 'form', mode: true, r: 0, c: 0, rows: [
      { o: ['DEG', 'RAD', 'GRAD'], v: ['DEG', 'RAD', 'GRAD'].indexOf(m.ang), set: function (i, o) { m.ang = o; } },
      { o: ['NORM', 'SCI', 'ENG'], v: ['NORM', 'SCI', 'ENG'].indexOf(m.not), set: function (i, o) { m.not = o; } },
      { o: f, v: m.fix == null ? 0 : m.fix + 1, set: function (i) { m.fix = i ? i - 1 : null; } },
      { o: ['CLASSIC', 'MATHPRINT'], v: m.view === 'CLASSIC' ? 0 : 1, set: function (i, o) { if (m.view !== o) { m.view = o; M.ed = newEd(); M.K = null; M.fn = []; } } }] };
    M.scr.c = M.scr.rows[0].v;
  };
  P.formKey = function (k) {
    var s = this.scr, R = s.rows, r = R[s.r];
    if (k === 'clear') { this.home(); return; }
    if (k === 'up' || k === 'down') { s.r = Math.max(0, Math.min(R.length - 1, s.r + (k === 'up' ? -1 : 1))); s.c = R[s.r].v || 0; return; }
    if (k === 'left' || k === 'right') { s.c = Math.max(0, Math.min(r.o.length - 1, s.c + (k === 'left' ? -1 : 1))); if (!s.mode) r.v = s.c; return; }
    if (k === 'enter') { if (r.go) { r.go(); return; } r.v = s.c; if (r.set) r.set(s.c, r.o[s.c]); if (!s.mode && s.r + 1 < R.length) { s.r++; s.c = R[s.r].v || 0; } }
  };
  P.openStat = function () {
    var M = this, L = ['L1', 'L2', 'L3'], it = [['1-Var Stats', function () {
      var rows = [{ h: 'DATA:', o: L, v: 0 }, { h: 'FRQ:', o: ['ONE'].concat(L), v: 0 }, { o: ['CALC'], v: 0, go: function () { M.calcStat(1, rows[0].v, rows[1].v - 1); } }];
      M.scr = { t: 'form', h: '1-VAR STATS', rows: rows, r: 0, c: 0 };
    }], ['2-Var Stats', function () {
      var rows = [{ h: 'xDATA:', o: L, v: 0 }, { h: 'yDATA:', o: L, v: 1 }, { o: ['CALC'], v: 0, go: function () { M.calcStat(2, rows[0].v, rows[1].v); } }];
      M.scr = { t: 'form', h: '2-VAR STATS', rows: rows, r: 0, c: 0 };
    }]];
    if (M.stat) it.push(['StatVars', function () { M.showStat(); }]);
    M.menu([{ h: 'STATS', it: it }]);
  };
  P.calcStat = function (kind, a, b) {
    try {
      var x = this.lists[a], y = b >= 0 ? this.lists[b] : null;
      if (!x.length) fail('STAT');
      if (y && y.length !== x.length) fail('DIM MISMATCH');
      this.stat = kind === 1 ? stats(x, y) : stats(x, null, y); this.statKind = kind; this.showStat();
    } catch (e) { this.error(e); }
  };
  var STATNAMES = { n: 'n', xm: 'x\u0304', Sx: 'Sx', ox: '\u03c3x', ym: 'y\u0304', Sy: 'Sy', oy: '\u03c3y', sx: '\u03a3x', sxx: '\u03a3x\u00b2', sy: '\u03a3y', syy: '\u03a3y\u00b2', sxy: '\u03a3xy', a: 'a', b: 'b', r: 'r', min: 'minX', q1: 'Q1', med: 'Med', q3: 'Q3', max: 'maxX' };
  P.showStat = function () {
    var M = this, S = M.stat, ks = M.statKind === 1 ? ['n', 'xm', 'Sx', 'ox', 'sx', 'sxx', 'min', 'q1', 'med', 'q3', 'max'] : ['n', 'xm', 'Sx', 'ox', 'ym', 'Sy', 'oy', 'sx', 'sxx', 'sy', 'syy', 'sxy', 'a', 'b', 'r'];
    var it = ks.filter(function (q) { return S[q] != null; }).map(function (q) { return [STATNAMES[q] + '=' + plain(num(S[q], null, true), M.mode), function () { M.home(); M.put('S:' + q); }]; });
    if (M.statKind === 2 && S.a != null) { it.push(['x\u2032(', function () { M.home(); M.put('xp('); }]); it.push(['y\u2032(', function () { M.home(); M.put('yp('); }]); }
    M.scr = { t: 'menu', tabs: [{ h: M.statKind + '-Var: n=' + S.n, it: it }], tab: 0, i: 0, back: { t: 'home' } };
  };
  P.dataKey = function (k, cyc) {
    var M = this, s = M.scr, L = M.lists[s.c], step = function (d) { s.r = Math.max(0, Math.min(Math.min(L.length, 41), s.r + d)); M.ed = newEd(); };
    if (k === 'data') {
      var clr = function (l) { return function () { l.forEach(function (i) { M.lists[i] = []; }); M.scr = { t: 'data', c: 0, r: 0 }; M.ed = newEd(); }; };
      return M.menu([{ h: 'CLR', it: [['Clear L1', clr([0])], ['Clear L2', clr([1])], ['Clear L3', clr([2])], ['Clear ALL', clr([0, 1, 2])]] }]);
    }
    if (k === 'stat') { M.home(); M.ed = newEd(); return M.openStat(); }
    var typing = M.ed.root.length;
    if (k === 'enter' || (typing && (k === 'down' || k === 'up') && !M.vert(k === 'up' ? -1 : 1))) {
      if (typing) { try { L[s.r] = M.run(M.ed.root).v; } catch (e) { return M.error(e); } }
      return step(k === 'up' ? -1 : 1);
    }
    if (k === 'up' || k === 'down') { if (!typing) step(k === 'up' ? -1 : 1); return; }
    if (!typing && (k === 'left' || k === 'right')) { s.c = Math.max(0, Math.min(2, s.c + (k === 'left' ? -1 : 1))); s.r = Math.min(s.r, M.lists[s.c].length); return; }
    if (!typing && (k === 'delete' || k === 'back')) { if (s.r < L.length) L.splice(s.r, 1); return; }
    if (k === 'clear') { if (typing) M.ed = newEd(); return; }
    if (['table', 'K', 'recall', 'clearvar', 'reset', 'sto', 'toggle'].indexOf(k) >= 0) return;
    M.edit(k, cyc);
  };
  P.tableKey = function (k, cyc) {
    var M = this, s = M.scr, val = function () { return M.run(M.ed.root).v; };
    if (s.step === 'show') {
      if (k === 'up' || k === 'down') { if (s.auto) s.top += k === 'up' ? -1 : 1; else s.sel = Math.max(0, Math.min(s.xs.length, s.sel + (k === 'up' ? -1 : 1))); return; }
      if (k === 'table') { s.step = 'fn'; M.ed = newEd(clone(M.fn)); return; }
      if (k === 'clear') { if (M.ed.root.length) M.ed = newEd(); else { M.home(); M.ed = newEd(); } return; }
      if (s.auto) return;
      if (k === 'enter') { if (!M.ed.root.length) return; try { s.xs[s.sel] = val(); s.sel++; M.ed = newEd(); } catch (e) { M.error(e); } return; }
      return M.edit(k, cyc);
    }
    if (k === 'clear') { if (M.ed.root.length) M.ed = newEd(); else M.home(); return; }
    if (k === 'up' || k === 'down') { M.vert(k === 'up' ? -1 : 1); return; }
    if (k === 'enter' || k === 'table') {
      if (!M.ed.root.length) return;
      try {
        if (s.step === 'fn') { M.fn = M.ed.root; s.step = 'start'; M.ed = newEd(['0']); }
        else if (s.step === 'start') { s.start = val(); s.step = 'inc'; M.ed = newEd(['1']); }
        else {
          s.inc = val(); if (!s.inc) fail('DOMAIN'); M.ed = newEd();
          M.scr = { t: 'menu', tabs: [{ h: 'TABLE', it: [['Auto', function () { s.step = 'show'; s.auto = true; s.top = 0; M.scr = s; }], ['Ask-x', function () { s.step = 'show'; s.auto = false; s.xs = []; s.sel = 0; M.scr = s; }]] }], tab: 0, i: 0, back: s };
        }
      } catch (e) { M.error(e); }
      return;
    }
    if (['data', 'stat', 'K', 'recall', 'clearvar', 'reset', 'sto', 'toggle'].indexOf(k) >= 0) return;
    M.edit(k, cyc);
  };
  P.fnAt = function (x) { var e = this.env(), v = {}; for (var a in this.vars) v[a] = this.vars[a]; v.x = num(x); e.vars = v; try { return plain(evaluate(this.fn, e), this.mode, true); } catch (er) { return 'ERROR'; } };
  function plain(v, mode, dec) { var f = fmtNum(v.v, mode); return f.m + (f.e == null ? '' : '\u1d07' + f.e); }

  // keys: [name, face, second name, second face, class]
  var KEYS = [
    ['2nd', '2nd', '', '', 'k2'], ['mode', 'mode', 'quit', 'quit', ''], ['delete', 'delete', 'insert', 'insert', ''], null, null,
    ['log', 'log', '10^', '10<sup>x</sup>', ''], ['prb', 'prb', 'angle', 'angle', ''], ['data', 'data', 'stat', 'stat', ''], null, null,
    ['ln', 'ln', 'e^', 'e<sup>x</sup>', ''], ['frac', '<span class="cf"><i>n</i><i>d</i></span>', 'mix', 'U n/d', ''], ['E', '&times;10<sup><i>n</i></sup>', '>nd', '<small>n/d&#9666;&#9656;U n/d</small>', ''], ['table', 'table', '>fd', 'f&#9666;&#9656;d', ''], ['clear', 'clear', '', '', ''],
    ['pi', '&pi;', 'hyp', 'hyp', ''], ['sin', 'sin', 'asin', 'sin<sup>&minus;1</sup>', ''], ['cos', 'cos', 'acos', 'cos<sup>&minus;1</sup>', ''], ['tan', 'tan', 'atan', 'tan<sup>&minus;1</sup>', ''], ['/', '&divide;', 'K', 'K', 'op'],
    ['^', '^', 'nroot', '<sup>x</sup>&radic;', ''], ['inv', 'x<sup>&minus;1</sup>', '', '', ''], ['(', '(', '%', '%', ''], [')', ')', '>%', '&#9656;%', ''], ['*', '&times;', '', '', 'op'],
    ['sq', 'x<sup>2</sup>', 'root', '&radic;', ''], ['7', '7', '', '', 'dg'], ['8', '8', '', '', 'dg'], ['9', '9', '', '', 'dg'], ['-', '&minus;', 'light', '<span class="hc"></span>&minus;', 'op'],
    ['var', 'x<span class="cv"><i>yzt</i><i>abc</i></span>', 'clearvar', 'clear var', ''], ['4', '4', '', '', 'dg'], ['5', '5', '', '', 'dg'], ['6', '6', '', '', 'dg'], ['+', '+', 'dark', '<span class="hc"></span>+', 'op'],
    ['sto', 'sto&#9656;', 'recall', 'recall', ''], ['1', '1', '', '', 'dg'], ['2', '2', '', '', 'dg'], ['3', '3', '', '', 'dg'], ['toggle', '&#9666;&#9656;', '', '', 'wt'],
    ['on', 'on', 'off', 'off', ''], ['0', '0', 'reset', 'reset', 'dg'], ['.', '.', ',', ',', 'dg'], ['neg', '(&minus;)', 'ans', 'ans', 'dg'], ['enter', 'enter', '', '', 'wt']];
  var SECOND = {}; KEYS.forEach(function (k) { if (k && k[2]) SECOND[k[0]] = k[2]; });
  core.Machine = Machine; core.KEYS = KEYS; core.SECOND = SECOND; core.plain = plain;
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }

  // ================================================================== part 3: the window
  var T = { '*': '&times;', '/': '&divide;', '-': '&minus;', neg: '<span class="ng">&minus;</span>', pi: '&pi;', sq: '<sup>2</sup>', inv: '<sup>&minus;1</sup>', fact: '!', ans: 'ans', sto: '&rarr;', npr: ' nPr ', ncr: ' nCr ', rand: 'rand', deg: '&deg;', min: '&prime;', sec: '&Prime;', rad: '<sup>r</sup>', grad: '<sup>g</sup>',
    asin: 'sin<sup>&minus;1</sup>(', acos: 'cos<sup>&minus;1</sup>(', atan: 'tan<sup>&minus;1</sup>(', asinh: 'sinh<sup>&minus;1</sup>(', acosh: 'cosh<sup>&minus;1</sup>(', atanh: 'tanh<sup>&minus;1</sup>(', sqrtf: '&radic;(', 'R>Pr': 'R&#9656;Pr(', 'R>Pt': 'R&#9656;P&theta;(', 'P>Rx': 'P&#9656;Rx(', 'P>Ry': 'P&#9656;Ry(', 'xp(': 'x&prime;(', 'yp(': 'y&prime;(',
    '10^': '10^(', 'e^': 'e^(', '^': '^', nrt: '<sup>x</sup>&radic;', 'frac/': '/', E: '\u1d07', '>%': '&#9656;%', '>nd': '&#9656;<small>n/d&#9666;&#9656;Un/d</small>', '>fd': '&#9656;<small>f&#9666;&#9656;d</small>', '>dms': '&#9656;DMS' };
  function tok(t) { return T[t] || (t in FN ? t + '(' : t.slice(0, 2) === 'S:' ? STATNAMES[t.slice(2)] : t); }
  var CUR = '<span class="cur"></span>';
  function rowHtml(row, ed) {
    var h = '', at = ed && ed.row === row;
    if (!row.length) return at ? '<span class="bx">' + CUR + '</span>' : '<span class="bx"></span>';
    row.forEach(function (x, i) { if (at && ed.i === i) h += CUR; h += typeof x === 'object' ? nodeHtml(x, ed) : '<span class="tk">' + tok(x) + '</span>'; });
    return h + (at && ed.i === row.length ? CUR : '');
  }
  function fr(n, d) { return '<span class="fr"><span>' + n + '</span><span>' + d + '</span></span>'; }
  function rt(a) { return '<span class="rt"><span class="rs">&radic;</span><span class="ra">' + a + '</span></span>'; }
  function nodeHtml(x, ed) {
    var r = function (c) { return rowHtml(x[c], ed); };
    return { frac: function () { return fr(r('n'), r('d')); }, mix: function () { return '<span class="tk">' + r('w') + '</span>' + fr(r('n'), r('d')); }, pow: function () { return '<sup class="pw">' + r('a') + '</sup>'; }, xp: function () { return x.b + '<sup class="pw">' + r('a') + '</sup>'; },
      ee: function () { return '&times;10<sup class="pw">' + r('a') + '</sup>'; }, root: function () { return rt(r('a')); }, nroot: function () { return '<sup class="ix">' + r('n') + '</sup>' + rt(r('a')); } }[x.k]();
  }
  function numHtml(v, mode, math) { var f = fmtNum(v, mode); return f.m + (f.e == null ? '' : math ? '&times;10<sup>' + f.e + '</sup>' : '\u1d07' + f.e); }
  function ansHtml(h, M) {
    var v = h.val, e = v.ex, s = v.v < 0 ? '&minus;' : '', m = h.math;
    if (h.form === 'pct') return numHtml(+(v.v * 100).toPrecision(13), M.mode, m) + '%';
    if (h.form === 'dms') { var a = Math.abs(v.v) * (M.mode.ang === 'RAD' ? 180 / Math.PI : M.mode.ang === 'GRAD' ? 0.9 : 1), t = +(a * 3600).toFixed(6), d = Math.floor(t / 3600), mi = Math.floor((t - d * 3600) / 60); return s + d + '&deg;' + mi + '&prime;' + trim0((t - d * 3600 - mi * 60).toFixed(3)) + '&Prime;'; }
    if ((h.form !== 'ex' && h.form !== 'mix') || !e || !showable(e) || plainInt(e)) return numHtml(v.v, M.mode, m);
    var p = Math.abs(e.p), top = (p === 1 && (e.r > 1 || e.k) ? '' : p) + (e.r > 1 ? m ? rt(e.r) : '&radic;(' + e.r + ')' : '') + (e.k ? '&pi;' : '');
    if (h.form === 'mix' && e.q > 1) { var w = Math.floor(p / e.q); return s + w + (m ? '' : ' ') + (m ? fr(p % e.q, e.q) : (p % e.q) + '/' + e.q); }
    return s + (e.q === 1 ? top : m ? fr(top, e.q) : top + '/' + e.q);
  }
  var box = null, M = new Machine(), drag = null;
  function txt(k) { return G.APP_T ? G.APP_T(k) : k; }
  function build() {
    box = document.createElement('div'); box.className = 'calc'; box.tabIndex = -1; box.hidden = true; box.setAttribute('role', 'dialog');
    var keys = KEYS.map(function (k, i) {
      if (!k) return i === 3 ? '<div class="pad"><button data-ck="up" aria-label="up">&#9650;</button><button data-ck="left" aria-label="left">&#9664;</button><button data-ck="right" aria-label="right">&#9654;</button><button data-ck="down" aria-label="down">&#9660;</button></div>' : '';
      return '<div class="ck ' + k[4] + '"><span class="sc">' + k[3] + '</span><button data-ck="' + k[0].replace('>', '&gt;') + '">' + k[1] + '</button></div>';
    }).join('');
    box.innerHTML = '<div class="calc-bar"><b></b><button class="calc-x" data-cx="1">&times;</button></div><div class="calc-body"><div class="calc-lcd"><div class="ind"></div><div class="lcd" aria-live="polite"></div></div><div class="calc-keys">' + keys + '</div></div>';
    document.body.appendChild(box);
    box.addEventListener('mousedown', function (e) { if (e.target.closest('button')) { e.preventDefault(); box.focus({ preventScroll: true }); } });
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-cx]')) return api.close();
      var o = e.target.closest('[data-fr]'); if (o) { M.scr.r = +o.dataset.fr; M.scr.c = +o.dataset.fc; M.press('enter'); return paint(); }
      var mi = e.target.closest('[data-mi]'); if (mi) { M.scr.i = +mi.dataset.mi; M.press('enter'); return paint(); }
      var b = e.target.closest('[data-ck]'); if (b) { M.press(b.dataset.ck); paint(); }
    });
    box.addEventListener('keydown', onKey);
    var bar = box.querySelector('.calc-bar');
    bar.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return; e.preventDefault(); box.focus({ preventScroll: true });
      var r = box.getBoundingClientRect(); drag = { x: e.clientX - r.left, y: e.clientY - r.top }; bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', function (e) { if (drag) place(e.clientX - drag.x, e.clientY - drag.y, window.innerWidth <= 600 || window.innerHeight <= 560); });
    ['pointerup', 'pointercancel'].forEach(function (n) { bar.addEventListener(n, function () { drag = null; }); });
    window.addEventListener('resize', function () { if (!box.hidden) { var r = box.getBoundingClientRect(); place(r.left, r.top); } });
  }
  // low: on a phone it can be pulled down until only its blue bar shows, to read the question behind it
  function place(x, y, low) { box.style.left = Math.max(0, Math.min(window.innerWidth - box.offsetWidth, x)) + 'px'; box.style.top = Math.max(0, Math.min(window.innerHeight - (low ? 34 : Math.min(box.offsetHeight, window.innerHeight)), y)) + 'px'; }
  var KB = { Enter: 'enter', '=': 'enter', Backspace: 'back', Delete: 'delete', Escape: 'clear', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '*': '*', '/': '/', '+': '+', '-': '-', '^': '^', '(': '(', ')': ')', '.': '.', '!': 'fact', '%': '%', ',': ',' };
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Tab') return; e.stopPropagation();
    if (e.key === ' ' && e.target.closest('button')) return;
    var k = /^[0-9]$/.test(e.key) ? e.key : KB[e.key];
    if (!k) return;
    e.preventDefault();
    if (k === '%' || k === ',') { M.second = true; k = k === '%' ? '(' : '.'; }
    if (k === 'fact') { if (M.scr.t === 'home') { M.needAns(); M.put('fact'); } } else M.press(k);
    paint();
  }
  function short(v) { var s = plain(num(v, null, true), M.mode); return s.length > 9 ? plain({ v: +v.toPrecision(5) }, { not: 'NORM', fix: null }) : s; }
  function screen() {
    var s = M.scr, h = '';
    if (s.t === 'err') return '<div class="ln"><b>' + s.m + '</b> Error</div>';
    if (s.t === 'menu') {
      var tb = s.tabs[s.tab], top = Math.max(0, Math.min(s.i - 1, tb.it.length - 3));
      h = '<div class="ln hd">' + s.tabs.map(function (x, i) { return '<span class="' + (i === s.tab && s.tabs.length > 1 ? 'iv' : '') + '">' + x.h + '</span>'; }).join(' ') + '</div>';
      return h + tb.it.slice(top, top + 3).map(function (x, i) { i += top; return '<div class="ln mi" data-mi="' + i + '"><span class="' + (i === s.i ? 'iv' : '') + '">' + (i + 1) + ':</span>' + x[0] + (i === top + 2 && i + 1 < tb.it.length ? '<span class="mo">&#8595;</span>' : i === top && top ? '<span class="mo">&#8593;</span>' : '') + '</div>'; }).join('');
    }
    if (s.t === 'form') return (s.h ? '<div class="ln hd">' + s.h + '</div>' : '') + s.rows.map(function (r, i) { return '<div class="ln fo">' + (r.h ? r.h + ' ' : '') + r.o.map(function (o, j) { return '<span data-fr="' + i + '" data-fc="' + j + '" class="' + (j === r.v && !r.go ? 'iv ' : '') + (i === s.r && j === s.c ? 'fc' : '') + '">' + o + '</span>'; }).join(' ') + '</div>'; }).join('');
    if (s.t === 'data') {
      var t0 = Math.max(0, s.r - 1); h = '<table class="dt"><tr><th>L1</th><th>L2</th><th>L3</th></tr>';
      for (var i = t0; i < t0 + 2; i++) h += '<tr>' + [0, 1, 2].map(function (c) { var v = M.lists[c][i], on = c === s.c && i === s.r; return '<td class="' + (on ? 'iv' : '') + '">' + (v == null ? on || i === M.lists[c].length ? '- - -' : '' : short(v)) + '</td>'; }).join('') + '</tr>';
      return h + '</table><div class="ln">L' + (s.c + 1) + '(' + (s.r + 1) + ')=' + (M.ed.root.length ? rowHtml(M.ed.root, M.ed) : (M.lists[s.c][s.r] != null ? plain(num(M.lists[s.c][s.r]), M.mode) : '') + CUR) + '</div>';
    }
    if (s.t === 'table') {
      if (s.step !== 'show') return '<div class="ln hd">' + (s.step === 'fn' ? 'TABLE' : 'TABLE SETUP') + '</div><div class="ln">' + { fn: 'y=', start: 'Start=', inc: 'Step=' }[s.step] + (M.ed.root.length ? rowHtml(M.ed.root, M.ed) : CUR) + '</div>';
      h = '<table class="dt two"><tr><th>x</th><th>y</th></tr>';
      var xs = s.auto ? [0, 1, 2].map(function (j) { return +(s.start + (s.top + j) * s.inc).toPrecision(12); }) : s.xs.slice(Math.max(0, s.sel - 2), Math.max(0, s.sel - 2) + 2);
      xs.forEach(function (x) { h += '<tr><td>' + short(x) + '</td><td>' + M.fnAt(x) + '</td></tr>'; });
      return h + '</table>' + (s.auto ? '' : '<div class="ln">x=' + (M.ed.root.length ? rowHtml(M.ed.root, M.ed) : CUR) + '</div>');
    }
    if (s.t === 'k') return '<div class="ln">K=' + (M.ed.root.length ? rowHtml(M.ed.root, M.ed) : CUR) + '</div>';
    M.hist.forEach(function (x, j) {
      if (j < M.shown) return;
      h += '<div class="hs"><span class="en' + (M.sel === j * 2 ? ' iv' : '') + '">' + rowHtml(x.row) + '</span><span class="an' + (M.sel === j * 2 + 1 ? ' iv' : '') + '">' + ansHtml(x, M) + '</span></div>';
    });
    return h + '<div class="ln ent">' + (M.ed.root.length ? rowHtml(M.ed.root, M.sel == null ? M.ed : null) : M.sel == null ? CUR : '') + '</div>';
  }
  function paint() {
    if (!box) return;
    var m = M.mode, lcd = box.querySelector('.lcd');
    box.querySelector('.calc-bar b').textContent = txt('calc.title'); box.setAttribute('aria-label', txt('calc.title')); box.querySelector('.calc-x').setAttribute('aria-label', txt('guide.close'));
    box.classList.toggle('sec', M.second); box.classList.toggle('off', M.off);
    box.style.setProperty('--ct', 1 + M.contrast * 0.12);
    box.querySelector('.ind').innerHTML = M.off ? '' : [M.second ? '2nd' : '', M.hyp ? 'HYP' : '', M.K ? 'K' : '', m.fix != null ? 'FIX' : '', m.not !== 'NORM' ? m.not : '', m.ang, M.hist.length ? '&#8593;&#8595;' : ''].filter(Boolean).map(function (x) { return '<span>' + x + '</span>'; }).join('');
    lcd.innerHTML = M.off ? '' : screen();
    var iv = M.sel != null && lcd.querySelector('.hs .iv');
    if (iv) lcd.scrollTop = iv.closest('.hs').offsetTop; else if (M.scr.t === 'home') {
      lcd.scrollTop = lcd.scrollHeight;
      lcd.querySelectorAll('.hs').forEach(function (h) { if (h.offsetTop < lcd.scrollTop - 2) h.style.visibility = 'hidden'; });   // no half lines at the top
    }
    var ln = lcd.querySelector('.cur'), lr = lcd.getBoundingClientRect(); if (ln) { var cr = ln.getBoundingClientRect(), pn = ln.closest('.ln'); if (pn && cr.right > lr.right - 4) pn.scrollLeft += cr.right - lr.right + 30; }
  }
  var api = G.CALC = {
    isOpen: function () { return !!box && !box.hidden; },
    open: function () {
      if (!box) build();
      var first = !box.style.left; box.hidden = false; paint();
      if (first) place(window.innerWidth <= 600 ? (window.innerWidth - box.offsetWidth) / 2 : window.innerWidth - box.offsetWidth - 24, window.innerWidth <= 600 ? window.innerHeight - box.offsetHeight - 52 : 92); else { var r = box.getBoundingClientRect(); place(r.left, r.top); }
      box.focus({ preventScroll: true });
    },
    show: function (on) { if (box) { box.hidden = !on; if (on) paint(); } },   // follows the screen: only next to a question
    close: function () { if (box) box.hidden = true; if (api.onclose) api.onclose(); },
    clear: function () { M = new Machine(); if (box) { box.style.left = box.style.top = ''; paint(); } },
    key: function (e) {   // a key pressed while something else has the focus: numbers always, + - * / ( ) . Enter only when no button or field has it
      if (e.target.closest && e.target.closest('input,textarea,select,.hb')) return false;
      if (e.metaKey || e.ctrlKey || e.altKey) return false;
      if (!/^[0-9.]$/.test(e.key) && (!KB[e.key] || /^Arrow|Escape|Delete/.test(e.key) || e.key === 'Enter' && e.target !== document.body)) return false;
      onKey(e); return true;
    },
    paint: paint, core: core
  };
})(typeof window !== 'undefined' ? window : globalThis);
