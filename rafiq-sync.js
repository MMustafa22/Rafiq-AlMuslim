/* رفيق المسلم — مزامنة (عميل): تصدير/استيراد JSON + دمج */
(function () {
  'use strict';
  function collect() {
    var out = { version: 1, ts: Date.now(), localStorage: {} };
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('rfq_') === 0) out.localStorage[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return out;
  }
  function download() {
    try {
      var blob = new Blob([JSON.stringify(collect(), null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'rafiq-sync.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    } catch (e) {}
  }
  function importData(json) {
    try {
      var o = (typeof json === 'string') ? JSON.parse(json) : json;
      if (!o || !o.localStorage) return { ok: false, reason: 'invalid' };
      var n = 0;
      Object.keys(o.localStorage).forEach(function (k) {
        try { localStorage.setItem(k, o.localStorage[k]); n++; } catch (e) {}
      });
      return { ok: true, imported: n };
    } catch (e) { return { ok: false, reason: e && e.message }; }
  }
  function pickFile(cb) {
    try {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'application/json';
      inp.onchange = function () {
        var f = inp.files && inp.files[0];
        if (!f) return;
        var r = new FileReader();
        r.onload = function () { cb(importData(r.result)); };
        r.readAsText(f);
      };
      inp.click();
    } catch (e) { cb({ ok: false, reason: e && e.message }); }
  }
  window.RafiqSync = { export: download, importData: importData, pickFile: pickFile };
})();
