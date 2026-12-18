/* رفيق المسلم — تحليلات استخدام (محلي، بدون خدمة خارجية، privacy-friendly)
   يسجل أحداثًا في localStorage (حد 500) ويُصدِّر JSON. */
(function () {
  'use strict';
  var KEY = 'rfq_analytics_v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function save(arr) { try { localStorage.setItem(KEY, JSON.stringify(arr.slice(-500))); } catch (e) {} }
  function track(name, props) {
    try {
      var arr = load();
      arr.push({ name: String(name), props: props || {}, ts: Date.now(), url: location.pathname });
      save(arr);
    } catch (e) {}
  }
  function exportData() {
    try {
      var blob = new Blob([JSON.stringify(load(), null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'rafiq-analytics.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    } catch (e) {}
  }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  window.RafiqAnalytics = { track: track, export: exportData, clear: clear, count: function () { return load().length; } };
  // auto-track page view
  try { track('page_view', { referrer: document.referrer || '' }); } catch (e) {}
})();
