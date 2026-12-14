/* رفيق المسلم — مشاركة الإعدادات برمز QR واستعادتها برمز
   الرمز = RFQ1.<base64url(اتجاه مضغوط)> أو RFQ0.<base64url(نص عادي)> */
(function () {
  'use strict';

  var PREFIX = 'RFQ2.';
  var RAW = 'RFQ0.';
  var OLD = 'RFQ1.';
  var MAX = 1800;

  /* إعدادات فقط، بأسماء مختصرة — عشان الرمز يفضل سهل المسح */
  var MAP = {
    'rm_pq_location': 'L', 'rm_pq_method': 'M', 'rm_pq_tune': 'T', 'rm_pq_notif_settings': 'N',
    'rm_pq_notif_volume': 'V', 'rm_pq_manual_times': 'H', 'rm_pq_manual_mode': 'X', 'rm_pq_auto_loc': 'A',
    'rfq_adhan_voice_v1': 'a', 'rfq_fajr_voice_v1': 'f', 'rfq_multi_adhan_v1': 'm',
    'rfq_iqama_start_sec': 'i', 'rfq_calm_mode': 'c', 'rfq_theme': 't', 'rafiq_theme': 'u',
    'rfq_ui_prefs_v1': 'p', 'rfq_ui_lang': 'g'
  };
  var UNMAP = {};
  Object.keys(MAP).forEach(function (k) { UNMAP[MAP[k]] = k; });

  function collect() {
    var d = {};
    try {
      Object.keys(MAP).forEach(function (k) {
        var v = localStorage.getItem(k);
        if (typeof v === 'string' && v.length && v.length <= 2000) d[MAP[k]] = v;
      });
    } catch (e) {}
    return d;
  }

  function b64url(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i += 4096) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 4096));
    }
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function unb64url(str) {
    str = String(str).replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    var bin = atob(str);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function deflate(text) {
    if (typeof CompressionStream !== 'function') return null;
    try {
      var cs = new CompressionStream('deflate-raw');
      var w = cs.writable.getWriter();
      var out = new Response(cs.readable).arrayBuffer();
      await w.write(new TextEncoder().encode(text)).catch(function () {});
      await w.close().catch(function () {});
      return new Uint8Array(await out);
    } catch (e) { return null; }
  }

  async function inflate(bytes) {
    if (typeof DecompressionStream !== 'function') throw new Error('no-inflate');
    var ds = new DecompressionStream('deflate-raw');
    var w = ds.writable.getWriter();
    var out = new Response(ds.readable).text();
    await w.write(bytes).catch(function () {});
    await w.close().catch(function () {});
    return await out;
  }

  async function makeCode() {
    var payload = { app: 'rafiq-almuslim', v: 2, date: new Date().toISOString().slice(0, 10), data: collect() };
    var json = JSON.stringify(payload);
    var packed = await deflate(json);
    if (packed && packed.length < json.length) return PREFIX + b64url(packed);
    return RAW + b64url(new TextEncoder().encode(json));
  }

  function expand(data) {
    var d = {};
    Object.keys(data || {}).forEach(function (k) {
      var full = UNMAP[k] || k;
      if (typeof data[k] === 'string') d[full] = data[k];
    });
    return d;
  }

  async function readCode(code) {
    code = String(code || '').trim();
    var obj = null;
    if (code.indexOf(PREFIX) === 0) {
      obj = JSON.parse(await inflate(unb64url(code.slice(PREFIX.length))));
    } else if (code.indexOf(OLD) === 0) {
      obj = JSON.parse(await inflate(unb64url(code.slice(OLD.length))));
    } else if (code.indexOf(RAW) === 0) {
      obj = JSON.parse(new TextDecoder().decode(unb64url(code.slice(RAW.length))));
    }
    if (!obj) throw new Error('bad');
    if (obj.v === 2) obj.data = expand(obj.data);
    return obj;
  }

  function apply(obj) {
    if (!obj || obj.app !== 'rafiq-almuslim' || !obj.data) throw new Error('bad');
    if (!confirm('هتستبدل إعداداتك الحالية بالرمز ده. متأكد؟')) return false;
    var ok = 0;
    Object.keys(obj.data).forEach(function (k) {
      if (typeof k !== 'string') return;
      if (!/^(rm_|rfq_|rafiq_|khatma)/.test(k)) return;
      if (k.indexOf('rfq_contest_session') === 0) return;
      var v = obj.data[k];
      if (typeof v !== 'string' || v.length > 300000) return;
      localStorage.setItem(k, v);
      ok++;
    });
    if (!ok) { alert('الرمز لا يحتوي إعدادات معروفة'); return false; }
    location.reload();
    return true;
  }

  function css() {
    if (document.getElementById('rfqQrCss')) return;
    var s = document.createElement('style');
    s.id = 'rfqQrCss';
    s.textContent =
      '.rfq-qr{position:fixed;inset:0;z-index:10005;display:flex;align-items:center;justify-content:center;' +
      'padding:16px;background:rgba(2,6,23,.78)}' +
      '.rfq-qr-card{width:100%;max-width:440px;max-height:92vh;overflow:auto;background:linear-gradient(165deg,#0e1c2e,#0a1524);' +
      'border:1px solid rgba(212,175,55,.3);border-radius:20px;padding:16px;direction:rtl;color:#f1f5f9;' +
      'font-family:Tajawal,Cairo,sans-serif}' +
      '.rfq-qr-card h3{margin:0 0 6px;color:#f4d58d;font-size:1.05rem}' +
      '.rfq-qr-card p{margin:0 0 10px;font-size:.8rem;line-height:1.8;color:#9fb0c4}' +
      '.rfq-qr-card canvas{display:block;width:100%;height:auto;max-width:300px;margin:0 auto;image-rendering:pixelated;background:#fff;padding:8px;border-radius:12px}' +
      '.rfq-qr-card textarea{width:100%;min-height:74px;margin-top:10px;background:#0f172a;color:#e2e8f0;' +
      'border:1px solid rgba(212,175,55,.4);border-radius:10px;padding:9px;font-size:.72rem;direction:ltr;font-family:ui-monospace,monospace}' +
      '.rfq-qr-acts{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}' +
      '.rfq-qr-acts button{flex:1;min-width:120px;min-height:42px;border-radius:12px;border:1px solid rgba(244,213,141,.4);' +
      'background:rgba(244,213,141,.12);color:#f5e7c1;font-family:inherit;font-weight:800;font-size:.86rem;cursor:pointer}' +
      '.rfq-qr-acts button.p{background:#f4d58d;color:#111}' +
      '.rfq-qr-x{float:left;width:34px;height:34px;border-radius:50%;border:1px solid rgba(244,213,141,.3);' +
      'background:rgba(244,213,141,.12);color:#f4d58d;font-size:1.1rem;cursor:pointer}';
    document.head.appendChild(s);
  }

  function modal(title, bodyHtml, onMount) {
    css();
    var ov = document.createElement('div');
    ov.className = 'rfq-qr';
    ov.innerHTML = '<div class="rfq-qr-card" role="dialog" aria-modal="true"><button class="rfq-qr-x" aria-label="إغلاق">×</button>' +
      '<h3>' + title + '</h3>' + bodyHtml + '</div>';
    document.body.appendChild(ov);
    function close() { try { ov.remove(); } catch (e) {} }
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.classList.contains('rfq-qr-x')) close();
    });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }
    });
    if (onMount) onMount(ov.querySelector('.rfq-qr-card'), close);
    return close;
  }

  function drawQr(canvas, text) {
    if (typeof window.qrcode !== 'function') return false;
    var qr = window.qrcode(0, 'L');
    qr.addData(text);
    qr.make();
    var n = qr.getModuleCount();
    var pad = 4;
    var size = Math.min(4, Math.floor(560 / (n + pad * 2))) || 2;
    var px = (n + pad * 2) * size;
    canvas.width = px;
    canvas.height = px;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = '#000';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx.fillRect((c + pad) * size, (r + pad) * size, size, size);
      }
    }
    return true;
  }

  window.rfqBackupQr = async function () {
    if (typeof window.showInAppToast === 'function') window.showInAppToast('📱 جارٍ تجهيز الرمز…', 'ثانية واحدة', '⏳');
    var code;
    try { code = await makeCode(); } catch (e) {
      alert('تعذّر تجهيز الرمز على هذا الجهاز. استخدم حفظ نسخة احتياطية كملف.');
      return;
    }
    var tooBig = code.length > MAX;
    var body = '<p>امسح الرمز بكاميرا الجهاز التاني، أو انسخ النص. على الجهاز التاني: الإعدادات ← النسخ الاحتياطي ← استعادة برمز.</p>' +
      (tooBig ? '<p style="color:#fca5a5">الرمز كبير (' + code.length + ' حرف). جرّب كاميرا قريبة جدًا أو استخدم الملف.</p>' :
        '<div class="rs-qr-box"><canvas id="rfqQrCanvas" width="280" height="280" aria-label="رمز QR للإعدادات"></canvas></div>') +
      '<textarea id="rfqQrCode" readonly>' + code.replace(/</g, '&lt;') + '</textarea>' +
      '<div class="rfq-qr-acts"><button type="button" class="p" id="rfqQrCopy">📋 نسخ الرمز</button>' +
      '<button type="button" id="rfqQrFile">💾 حفظ كملف</button></div>' +
      '<p style="margin-top:10px">عدد الحروف: ' + code.length + '</p>';
    modal('📱 مشاركة الإعدادات برمز QR', body, function (card) {
      var cv = card.querySelector('#rfqQrCanvas');
      if (cv && !drawQr(cv, code)) {
        cv.replaceWith(Object.assign(document.createElement('p'), { textContent: 'تعذّر رسم الرمز — استخدم النص.' }));
      }
      card.querySelector('#rfqQrCopy').addEventListener('click', function () {
        var t = card.querySelector('#rfqQrCode');
        t.select();
        (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(function () {
          if (window.showInAppToast) window.showInAppToast('✅ تم النسخ', 'الصقه في الجهاز التاني', '📋');
        }, function () { try { document.execCommand('copy'); } catch (e) {} });
      });
      card.querySelector('#rfqQrFile').addEventListener('click', function () {
        var b = new Blob([code], { type: 'text/plain' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = 'rafiq-settings-code.txt';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { a.remove(); }, 400);
      });
    });
  };

  window.rfqBackupRestore = function () {
    var body = '<p>الصق رمز النسخة (يبدأ بـ RFQ2 أو RFQ1 أو RFQ0) ثم اضغط استعادة.</p>' +
      '<textarea id="rfqQrIn" placeholder="RFQ1...."></textarea>' +
      '<div class="rfq-qr-acts"><button type="button" class="p" id="rfqQrApply">📥 استعادة</button></div>';
    modal('📥 استعادة برمز', body, function (card, close) {
      card.querySelector('#rfqQrApply').addEventListener('click', async function () {
        var code = card.querySelector('#rfqQrIn').value;
        try {
          var obj = await readCode(code);
          if (apply(obj)) close();
        } catch (e) {
          alert('الرمز غير صالح — تأكد إنك نسخته كامل.');
        }
      });
    });
  };
})();
