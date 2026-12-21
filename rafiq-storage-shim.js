/* ============================================================
   رفيق المسلم — حماية من تعطّل التخزين
   ------------------------------------------------------------
   في بعض المتصفحات/الأوضاع (تصفح خاص، WebView مقيّد، تخزين محجوب بالإعدادات،
   امتلاء الحصة) يرمي الوصول إلى localStorage/sessionStorage استثناءً، فتتعطّل
   صفحات كاملة (مثل الصحابة). هذا الملف يُحمَّل أولًا؛ فإن لم يعمل التخزين
   يستبدله بتخزين مؤقت في الذاكرة لتعمل كل الصفحات، ويُنبّه المستخدم مرة واحدة
   أن التقدّم لن يُحفظ بعد إغلاق التطبيق.
   ============================================================ */
(function () {
  'use strict';
  if (window.__RFQ_STORAGE_SHIM__) return;
  window.__RFQ_STORAGE_SHIM__ = true;
  /* تعريف iOS مرة واحدة لكل الصفحات (rafiq-storage-shim.js يُحمّل أول ملف في كل الصفحات) */
  try {
    var _ua = navigator.userAgent || '';
    window.RFQ_IOS = /iPhone|iPad|iPod/.test(_ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    window.RFQ_IOS_PWA = !!(window.RFQ_IOS && (navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)));
  } catch (e) { window.RFQ_IOS = false; window.RFQ_IOS_PWA = false; }
  /* حفظ ملف للجهاز: على iPhone عبر ورقة المشاركة (حفظ في الملفات) لأن روابط التنزيل تفتح معاينة بلا زر رجوع في التطبيق المثبّت.
     على باقي الأجهزة نفس سلوك روابط التنزيل القديم. يعيد Promise<boolean>: true = تم العرض/الحفظ، false = تعذّر. */
  window.rfqSaveFile = function (blob, name, title) {
    name = name || 'file';
    title = title || name;
    if (window.RFQ_IOS) {
      try {
        var f = new File([blob], name, { type: blob.type || 'application/octet-stream' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          return navigator.share({ files: [f], title: title }).then(function () { return true; }).catch(function (e) {
            if (e && e.name === 'AbortError') return true; /* المستخدم أغلق الورقة بنفسه */
            if (window.RFQ_IOS_PWA) return false;
            return _rfqAnchorSave(blob, name);
          });
        }
      } catch (e) {}
      if (window.RFQ_IOS_PWA) return Promise.resolve(false);
    }
    return Promise.resolve(_rfqAnchorSave(blob, name));
  };
  function _rfqAnchorSave(blob, name) {
    try {
      var u = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = u; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(u); } catch (e) {} }, 60000);
      return true;
    } catch (e) { return false; }
  }
  var broken = [];

  function works(name) {
    try {
      var s = window[name], k = '__rfq_probe__';
      s.setItem(k, '1'); var ok = s.getItem(k) === '1'; s.removeItem(k);
      return ok;
    } catch (e) { return false; }
  }

  function memoryStorage() {
    var data = Object.create(null);
    var api = {
      getItem: function (k) { k = String(k); return k in data ? data[k] : null; },
      setItem: function (k, v) { data[String(k)] = String(v); },
      removeItem: function (k) { delete data[String(k)]; },
      clear: function () { data = Object.create(null); },
      key: function (i) { var ks = Object.keys(data); return i >= 0 && i < ks.length ? ks[i] : null; }
    };
    Object.defineProperty(api, 'length', { configurable: true, get: function () { return Object.keys(data).length; } });
    if (typeof Proxy !== 'function') return api;
    return new Proxy(api, {
      get: function (t, p) { if (p in t) return t[p]; return typeof p === 'string' && p in data ? data[p] : undefined; },
      set: function (t, p, v) { if (p in t) return false; data[String(p)] = String(v); return true; },
      deleteProperty: function (t, p) { delete data[String(p)]; return true; },
      has: function (t, p) { return p in t || (typeof p === 'string' && p in data); },
      ownKeys: function () { return Object.keys(data); },
      getOwnPropertyDescriptor: function (t, p) { return typeof p === 'string' && p in data ? { enumerable: true, configurable: true, value: data[p] } : undefined; }
    });
  }

  ['localStorage', 'sessionStorage'].forEach(function (name) {
    if (works(name)) return;
    broken.push(name);
    var mem = memoryStorage();
    try { Object.defineProperty(window, name, { configurable: true, get: function () { return mem; } }); } catch (e) {}
  });

  if (!broken.length) return;
  window.__RFQ_STORAGE_VOLATILE__ = true;
  try { console.warn('[Rafiq] التخزين غير متاح (' + broken.join(', ') + '): استُخدم تخزين مؤقت في الذاكرة.'); } catch (e) {}

  /* تنبيه واحد في الصفحة الرئيسية فقط (لا في الإطارات الداخلية) */
  function notice() {
    try {
      if (window.top !== window || !document.body || document.getElementById('rfqStorageNotice')) return;
      var d = document.createElement('div');
      d.id = 'rfqStorageNotice'; d.setAttribute('role', 'alert');
      d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483600;padding:9px 14px;background:#7c2d12;color:#fff;font:700 .8rem/1.6 Tajawal,sans-serif;text-align:center;direction:rtl';
      d.innerHTML = '⚠️ التخزين في المتصفح معطّل (ربما وضع التصفح الخاص): لن يُحفظ تقدّمك وإعداداتك بعد إغلاق التطبيق. <button type="button" style="margin-inline-start:8px;border:0;border-radius:8px;padding:3px 10px;font:inherit;cursor:pointer">حسنًا</button>';
      d.querySelector('button').onclick = function () { d.remove(); };
      document.body.appendChild(d);
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notice); else notice();
})();

/* ═══ أرقام إنجليزية في كل الواجهة (٠١٢٣ → 0123) ═══
   يعمل على أي صفحة تحمّل هذا الملف. لا يلمس الحقول أو الأكواد. */
(function () {
  if (window.__rfqLatinDigits) return;
  window.__rfqLatinDigits = true;
  var MAP = { '\u0660': '0', '\u0661': '1', '\u0662': '2', '\u0663': '3', '\u0664': '4', '\u0665': '5', '\u0666': '6', '\u0667': '7', '\u0668': '8', '\u0669': '9', '\u06F0': '0', '\u06F1': '1', '\u06F2': '2', '\u06F3': '3', '\u06F4': '4', '\u06F5': '5', '\u06F6': '6', '\u06F7': '7', '\u06F8': '8', '\u06F9': '9' };
  var RE = /[\u0660-\u0669\u06F0-\u06F9]/;
  function fix(str) { return str.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) { return MAP[c]; }); }
  function skip(el) {
    if (!el) return true;
    var tag = el.nodeType === 1 ? el.tagName : '';
    return tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'NOSCRIPT';
  }
  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      if (RE.test(node.nodeValue) && !skip(node.parentNode)) node.nodeValue = fix(node.nodeValue);
      return;
    }
    if (node.nodeType !== 1 || skip(node)) return;
    var kids = node.childNodes;
    for (var i = 0; i < kids.length; i++) walk(kids[i]);
  }
  function run() {
    try { walk(document.body); } catch (e) {}
    try { if (document.title && RE.test(document.title)) document.title = fix(document.title); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  window.addEventListener('pageshow', run);
  window.__rfqPersist = function () {
    try {
      if (!(navigator.storage && navigator.storage.persist)) return Promise.resolve(false);
      if (!window.__rfqPersistPromise) window.__rfqPersistPromise = navigator.storage.persist().catch(function () { return false; });
      return window.__rfqPersistPromise;
    } catch (e) { return Promise.resolve(false); }
  };
  try {
    var pending = false;
    var mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'characterData') {
          if (RE.test(m.target.nodeValue) && !skip(m.target.parentNode)) m.target.nodeValue = fix(m.target.nodeValue);
        } else {
          for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
        }
      }
    });
    var start = function () { try { mo.observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {} };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  } catch (e) {}
})();
