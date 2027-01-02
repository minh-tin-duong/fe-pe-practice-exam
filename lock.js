/* Access lock of the public site. The app and all questions are published only as encrypted files (data/*.bin, AES-256-GCM).
   A personal code gets the content key from the access service (SERVER, see server/Code.gs), which can also refuse it later.
   The owner's own code opens the content key in LOCKS without the service. No code is in any file here. Built by tools/site.mjs. */
(function () {
  'use strict';
  var V = '20270102d', LOCKS = {"salt":"TwLM8rvEtBVCZxnQic8xWA==","iter":200000,"keys":["pagQ2niLpcJA0HMYZFZA7Tr8VlXDM46qp/nkMG9YP3Y2T9GTgB0k6exCPMus7bnImxU2gYlH8Uno17xb"]}, START = ["exams/registry.js","texts.js","calc.js","app.js"], SERVER = "https://script.google.com/macros/s/AKfycbz43Pprjd14mciVJ96d_O0_hEh5UeqfcNeD9BZKadMERT10EJp1uupo71Zy55fTws0/exec";
  var KEY = 'ncees.key', CK = 'ncees.ck', DEV = 'ncees.device', OFFLINE_DAYS = 30, enc = new TextEncoder(), ck = null, root = document.getElementById('app');
  var L = document.documentElement.lang || 'en';
  var T = {
    title: { en: 'This app is private', vi: 'Ứng dụng này là riêng tư', es: 'Esta aplicación es privada', zh: '此应用为私人应用' },
    body: { en: 'Enter your access code to open it. You need to do this only once on this device.', vi: 'Nhập mã truy cập để mở. Bạn chỉ cần làm việc này một lần trên thiết bị này.', es: 'Escribe tu código de acceso para abrirla. Solo hace falta una vez en este dispositivo.', zh: '请输入访问代码以打开应用。每台设备只需输入一次。' },
    label: { en: 'Access code', vi: 'Mã truy cập', es: 'Código de acceso', zh: '访问代码' },
    open: { en: 'Open the app', vi: 'Mở ứng dụng', es: 'Abrir la aplicación', zh: '打开应用' },
    busy: { en: 'One moment…', vi: 'Xin chờ…', es: 'Un momento…', zh: '请稍候…' },
    bad: { en: 'This code does not work. Check every letter and number and try again.', vi: 'Mã này không đúng. Hãy kiểm tra từng chữ và số rồi thử lại.', es: 'Este código no funciona. Revisa cada letra y número e inténtalo de nuevo.', zh: '此代码无效。请检查每个字母和数字后重试。' },
    old: { en: 'Your access code no longer works. Your progress on this device is still here.', vi: 'Mã truy cập của bạn không còn dùng được. Tiến độ của bạn trên thiết bị này vẫn còn.', es: 'Tu código de acceso ya no funciona. Tu progreso en este dispositivo sigue aquí.', zh: '您的访问代码已失效。您在此设备上的进度仍然保留。' },
    off: { en: 'This access code was taken back by the owner of the app.', vi: 'Chủ ứng dụng đã thu hồi mã truy cập này.', es: 'El propietario de la aplicación ha retirado este código de acceso.', zh: '应用所有者已收回此访问代码。' },
    devices: { en: 'This code is already used on the highest number of devices. Ask the owner of the app to free a place.', vi: 'Mã này đã được dùng trên số thiết bị tối đa. Hãy nhờ chủ ứng dụng giải phóng một chỗ.', es: 'Este código ya se usa en el número máximo de dispositivos. Pide al propietario de la aplicación que libere un lugar.', zh: '此代码已达到设备数量上限。请联系应用所有者释放一个名额。' },
    net: { en: 'The app could not be loaded. Check your internet connection and try again.', vi: 'Không tải được ứng dụng. Hãy kiểm tra kết nối mạng rồi thử lại.', es: 'No se pudo cargar la aplicación. Revisa tu conexión a internet e inténtalo de nuevo.', zh: '无法加载应用。请检查网络连接后重试。' },
    browser: { en: 'This browser is too old for this app. Please update it.', vi: 'Trình duyệt này quá cũ. Vui lòng cập nhật.', es: 'Este navegador es demasiado antiguo. Actualízalo.', zh: '此浏览器版本过旧，请更新。' },
    help: { en: 'No code? Ask the person who gave you this link.', vi: 'Chưa có mã? Hãy hỏi người đã gửi cho bạn liên kết này.', es: '¿No tienes código? Pídeselo a quien te dio este enlace.', zh: '没有代码？请向给您此链接的人索取。' },
    asktitle: { en: 'No code yet? Ask for access', vi: 'Chưa có mã? Xin quyền truy cập', es: '¿Aún no tienes código? Solicita acceso', zh: '还没有代码？申请访问' },
    askbody: { en: 'The owner of the app decides on every request. If it is approved, your personal code comes by email. Your name, email address and message go only to the owner.', vi: 'Chủ ứng dụng xem xét từng yêu cầu. Nếu được chấp thuận, mã cá nhân sẽ được gửi qua email. Tên, email và lời nhắn của bạn chỉ gửi đến chủ ứng dụng.', es: 'El propietario de la aplicación decide sobre cada solicitud. Si se aprueba, recibirás tu código personal por correo. Tu nombre, correo y mensaje solo los recibe el propietario.', zh: '应用所有者会逐一审核申请。获批后，您的个人代码将通过电子邮件发送。您的姓名、邮箱和留言仅发送给所有者。' },
    name: { en: 'Your name', vi: 'Tên của bạn', es: 'Tu nombre', zh: '您的姓名' },
    email: { en: 'Email address', vi: 'Địa chỉ email', es: 'Correo electrónico', zh: '电子邮箱' },
    note: { en: 'Message (optional)', vi: 'Lời nhắn (không bắt buộc)', es: 'Mensaje (opcional)', zh: '留言（可选）' },
    send: { en: 'Ask for access', vi: 'Gửi yêu cầu', es: 'Solicitar acceso', zh: '提交申请' },
    sent: { en: 'Your request was sent. If it is approved, you get an email with your code. Look in the spam folder too.', vi: 'Đã gửi yêu cầu. Nếu được chấp thuận, bạn sẽ nhận email có mã. Hãy kiểm tra cả thư mục thư rác.', es: 'Tu solicitud se ha enviado. Si se aprueba, recibirás un correo con tu código. Mira también en la carpeta de spam.', zh: '申请已提交。获批后您会收到含代码的邮件。请同时查看垃圾邮件文件夹。' },
    form: { en: 'Enter your name and a correct email address.', vi: 'Hãy nhập tên và địa chỉ email đúng.', es: 'Escribe tu nombre y un correo electrónico correcto.', zh: '请输入姓名和正确的电子邮箱。' },
    later: { en: 'The request could not be sent now. Please try again later.', vi: 'Hiện chưa gửi được yêu cầu. Vui lòng thử lại sau.', es: 'Ahora no se pudo enviar la solicitud. Inténtalo más tarde.', zh: '暂时无法提交申请，请稍后再试。' }
  };
  function t(k) { return T[k][L] || T[k].en; }
  function un64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  // capital or small letters, spaces and dashes do not matter; O is read as 0, I and L as 1
  function norm(s) { return String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); }
  function fail(kind) { var e = new Error(kind); e.kind = kind; return e; }

  // the content key, or null when the access key is not (or no longer) valid
  async function unlock(key) {
    var base = await crypto.subtle.importKey('raw', enc.encode(key), 'PBKDF2', false, ['deriveKey']);
    var k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un64(LOCKS.salt), iterations: LOCKS.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    for (var i = 0; i < LOCKS.keys.length; i++) {
      var b = un64(LOCKS.keys[i]), raw;
      try { raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)); } catch (e) { continue; }
      return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    }
    return null;
  }
  // ---- the access service
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function device() { var d = get(DEV); if (!d) { d = Array.from(crypto.getRandomValues(new Uint8Array(12)), function (x) { return (x + 256).toString(16).slice(1); }).join(''); set(DEV, d); } return d; }
  async function ask(q) {   // plain text on purpose: the browser then sends it without a preflight, which Apps Script cannot answer
    try { var r = await fetch(SERVER, { method: 'POST', body: JSON.stringify(q), credentials: 'omit', signal: AbortSignal.timeout(30000) }); return await r.json(); } catch (e) { throw fail('net'); }
  }
  function content(b64) { return crypto.subtle.importKey('raw', un64(b64), 'AES-GCM', false, ['decrypt']); }
  async function fromServer(key) {   // the content key for a personal code; it is kept on the device so the app also opens offline
    var r = await ask({ do: 'open', code: key, dev: device() });
    if (r.ok) { set(CK, JSON.stringify({ ck: r.ck, at: Date.now() })); return content(r.ck); }
    throw fail(/^(bad|off|devices)$/.test(r.why) ? r.why : 'net');
  }
  function recheck(key) {   // is the code still good? Only a clear no closes the app, never a lost connection
    if (navigator.onLine) fromServer(key).catch(function (e) { if (e.kind !== 'net') { set(CK, null); location.reload(); } });
  }

  async function text(path) {
    var buf;
    try {
      var r = await fetch('data/' + path.replace(/\.js$/, '.bin') + '?v=' + V);
      if (!r.ok) throw 0;
      buf = new Uint8Array(await r.arrayBuffer());
    } catch (e) { throw fail('net'); }
    var zip;
    try { zip = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12), additionalData: enc.encode(path) }, ck, buf.slice(12)); } catch (e) { throw fail('ck'); }
    return new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  function run(path, code) {
    var s = document.createElement('script');
    s.textContent = code + '\n//# sourceURL=' + path; document.head.appendChild(s); s.remove();
  }
  async function start() {
    var codes = await Promise.all(START.map(text));
    window.APP_LOCK = { v: V, load: function (path) { return text(path).then(function (c) { run(path, c); }); } };
    root.innerHTML = '';
    START.forEach(function (p, i) { run(p, codes[i]); });
  }

  var BOX = 'font:16px var(--font);width:100%;padding:10px 12px;border:1px solid var(--muted);border-radius:6px;background:var(--card);color:var(--ink);margin-bottom:12px', LAB = 'display:block;font-weight:600;margin-bottom:6px';
  function page(body) {
    root.innerHTML = '<header class="appbar"><span class="brand" style="cursor:default"><span class="logo" aria-hidden="true">FE<br>PE</span><span>FE PE Practice Exam</span></span></header><main style="max-width:460px;margin:0 auto;padding:32px 16px">' + body + '</main>';
  }
  function button(k) { return '<button class="btn primary lg" type="submit" style="width:100%;justify-content:center">' + t(k) + '</button>'; }
  function form(msg) {
    page('<form class="card" id="lockform"><h1 style="font-size:24px">' + t('title') + '</h1><p>' + t('body') + '</p>' +
      '<label for="lockkey" style="' + LAB + '">' + t('label') + '</label>' +
      '<input id="lockkey" type="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-describedby="lockmsg" style="' + BOX.replace('var(--font)', 'ui-monospace,Menlo,Consolas,monospace') + '">' +
      '<p id="lockmsg" class="err" role="alert" style="margin:0 0 12px"></p>' + button('open') + (SERVER ? '' : '<p class="muted small" style="margin:14px 0 0">' + t('help') + '</p>') + '</form>' +
      (!SERVER ? '' : '<form class="card" id="askform" novalidate><h2 style="font-size:19px">' + t('asktitle') + '</h2><p class="small muted">' + t('askbody') + '</p>' +
        '<label for="askname" style="' + LAB + '">' + t('name') + '</label><input id="askname" autocomplete="name" maxlength="80" style="' + BOX + '">' +
        '<label for="askmail" style="' + LAB + '">' + t('email') + '</label><input id="askmail" type="email" autocomplete="email" maxlength="120" style="' + BOX + '">' +
        '<label for="asknote" style="' + LAB + '">' + t('note') + '</label><textarea id="asknote" rows="2" maxlength="300" style="' + BOX + ';resize:vertical"></textarea>' +
        '<input id="askweb" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px"><p id="askmsg" role="alert" style="margin:0 0 12px"></p>' + button('send') + '</form>'));
    var f = document.getElementById('lockform'), i = document.getElementById('lockkey'), m = document.getElementById('lockmsg'), b = f.querySelector('button');
    if (msg) m.textContent = t(msg);
    if (window.innerWidth > 700) i.focus();
    f.onsubmit = function (e) {
      e.preventDefault();
      var key = norm(i.value); if (!key) { i.focus(); return; }
      b.disabled = true; b.textContent = t('busy'); m.textContent = '';
      unlock(key).then(function (k) {
        if (k) { set(CK, null); return k; }
        if (!SERVER) throw fail('bad');
        return fromServer(key);
      }).then(function (k) { ck = k; return start(); }).then(function () { set(KEY, key); })
        .catch(function (e) { console.warn(e); b.disabled = false; b.textContent = t('open'); m.textContent = t(T[e.kind] ? e.kind : 'net'); i.focus(); });
    };
    var a = document.getElementById('askform'); if (!a) return;
    a.onsubmit = function (e) {
      e.preventDefault();
      var v = function (id) { return document.getElementById(id).value.trim(); }, am = document.getElementById('askmsg'), ab = a.querySelector('button');
      var say = function (k, good) { am.className = good ? 'ok-ink' : 'err'; am.textContent = t(k); };
      if (!v('askname') || !/^[^\s@,;"]+@[^\s@,;"]+\.[^\s@,;".]+$/.test(v('askmail'))) { say('form'); return; }
      ab.disabled = true; ab.textContent = t('busy'); am.textContent = '';
      ask({ do: 'ask', name: v('askname'), email: v('askmail'), note: v('asknote'), web: v('askweb'), lang: L }).then(function (r) {
        if (r.ok) { ab.remove(); say('sent', true); return; }
        throw fail(r.why === 'form' ? 'form' : 'later');
      }).catch(function (e) { ab.disabled = false; ab.textContent = t('send'); say(e.kind === 'form' ? 'form' : 'later'); });
    };
  }

  // old saved copies of the site held open files: this also brings a device without a code to the encrypted version
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  if (!window.crypto || !crypto.subtle || !window.DecompressionStream || !AbortSignal.timeout) { form('browser'); return; }
  async function boot(key) {
    var c = null; try { c = JSON.parse(get(CK)); } catch (e) {}
    if (SERVER && c && Date.now() - c.at < OFFLINE_DAYS * 864e5) {
      try { ck = await content(c.ck); await start(); recheck(key); return; } catch (e) { if (e.kind !== 'ck') throw e; }   // 'ck': the content key was changed
    }
    ck = await unlock(key);
    if (!ck) { if (!SERVER) throw fail('bad'); ck = await fromServer(key); }
    await start();
  }
  var saved = norm(get(KEY));
  if (!saved) { form(); return; }
  boot(saved).catch(function (e) {
    console.warn(e);
    if (/^(bad|off|devices)$/.test(e.kind)) { form(e.kind === 'bad' ? 'old' : e.kind); return; }
    page('<div class="card"><p>' + t('net') + '</p><button class="btn primary" onclick="location.reload()">&#8635;</button></div>');
  });
})();
