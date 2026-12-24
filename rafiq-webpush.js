/* رفيق المسلم — عميل Web Push
   يشترك في إشعارات نظام المتصفح عبر خادم Cloudflare Worker + VAPID، ويُرسل جدول التنبيهات
   (مواقيت الصلاة + رياض الصالحين) حتى تصلك الإشعارات والتبويب مغلق. */
(function () {
  'use strict';
  var CONFIG_URL = './webpush-config.json';
  var ON_KEY = 'rfq_webpush_on';
  var ENDPOINT_KEY = 'rfq_webpush_endpoint';
  var SUB_KEY = 'rfq_webpush_sub';
  var _cfg = null;
  function isNative() { try { return !!window.__RM_NATIVE_APP__ || !!window.__rfqNativeScheduleFromMessage; } catch (e) { return false; } }
  function supported() { return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window); }
  function urlB64ToUint8Array(base64String) {
    var padding = '='.repeat((4 - base64String.length % 4) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(base64);
    var arr = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return arr;
  }
  function getEndpoint() { try { return localStorage.getItem(ENDPOINT_KEY) || ''; } catch (e) { return ''; } }
  function setEndpoint(u) { try { localStorage.setItem(ENDPOINT_KEY, u || ''); } catch (e) {} }
  async function getConfig(force) {
    if (_cfg && !force) return _cfg;
    try {
      var r = await fetch(CONFIG_URL + '?t=' + Date.now(), { cache: 'no-store' });
      var j = await r.json();
      if (j && j.publicKey && j.endpoint) { _cfg = j; setEndpoint(j.endpoint); return _cfg; }
    } catch (e) {}
    var ep = getEndpoint();
    if (ep) return { publicKey: '', endpoint: ep };
    return null;
  }
  function collectJobs(ctx) {
    try {
      if (ctx && Array.isArray(ctx.jobs) && ctx.jobs.length) return ctx.jobs;
      if (typeof window.__rfqBuildPushJobs === 'function') return window.__rfqBuildPushJobs() || [];
    } catch (e) {}
    return [];
  }
  async function postSubscription(sub, cfg, jobs) {
    var ep = (cfg && cfg.endpoint) || getEndpoint();
    if (!ep) return { ok: false, reason: 'no-endpoint' };
    var body = JSON.stringify({ subscription: sub, jobs: jobs || [] });
    var r = await fetch(ep + '/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body });
    return r.json();
  }
  async function subscribe(ctx) {
    if (isNative()) return { ok: false, reason: 'native' };
    if (!supported()) return { ok: false, reason: 'unsupported' };
    try {
      var perm = Notification.permission;
      if (perm !== 'granted') perm = await Notification.requestPermission();
      if (perm !== 'granted') return { ok: false, reason: 'permission' };
      var cfg = await getConfig(true);
      if (!cfg || !cfg.publicKey) return { ok: false, reason: 'no-config' };
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(cfg.publicKey) });
      }
      try { localStorage.setItem(SUB_KEY, JSON.stringify(sub)); localStorage.setItem(ON_KEY, '1'); } catch (e) {}
      var jobs = collectJobs(ctx);
      var res = await postSubscription(sub, cfg, jobs);
      if (res && res.ok) {
        try { window.dispatchEvent(new CustomEvent('rfq-push-ready', { detail: res })); } catch (e) {}
        return { ok: true, id: res.id, jobs: res.jobs };
      }
      return { ok: false, reason: (res && res.error) || 'server' };
    } catch (e) { return { ok: false, reason: (e && e.message) || 'error' }; }
  }
  async function refresh(ctx) {
    if (isNative() || !supported()) return { ok: false, reason: 'skipped' };
    try { if (localStorage.getItem(ON_KEY) !== '1') return { ok: false, reason: 'off' }; } catch (e) { return { ok: false, reason: 'off' }; }
    if (Notification.permission !== 'granted') return { ok: false, reason: 'permission' };
    try {
      var cfg = await getConfig(false);
      if (!cfg || !cfg.publicKey) return { ok: false, reason: 'no-config' };
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(cfg.publicKey) });
      try { localStorage.setItem(SUB_KEY, JSON.stringify(sub)); } catch (e) {}
      var jobs = collectJobs(ctx);
      var res = await postSubscription(sub, cfg, jobs);
      return res && res.ok ? { ok: true, jobs: res.jobs } : { ok: false, reason: (res && res.error) || 'server' };
    } catch (e) { return { ok: false, reason: (e && e.message) || 'error' }; }
  }
  async function unsubscribe() {
    try {
      var sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) {
        var cfg = await getConfig(false);
        if (cfg && cfg.endpoint) { try { await fetch(cfg.endpoint + '/unsubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }); } catch (e) {} }
        try { await sub.unsubscribe(); } catch (e) {}
      }
    } catch (e) {}
    try { localStorage.setItem(ON_KEY, '0'); } catch (e) {}
    return { ok: true };
  }
  function getSubscription() { try { return JSON.parse(localStorage.getItem(SUB_KEY) || 'null'); } catch (e) { return null; } }
  function isOn() { try { return localStorage.getItem(ON_KEY) === '1'; } catch (e) { return false; } }
  function statusText() {
    if (isNative()) return 'الإشعارات في التطبيق الأصلي تُدار بمنبّهات أندرويد الدقيقة.';
    if (!supported()) return 'المتصفح الحالي لا يدعم Web Push (على iPhone أضف التطبيق للشاشة الرئيسية أولًا).';
    if (!isOn()) return 'إشعارات الخلفية غير مفعّلة — اضغط الزر لتشغيلها.';
    if (Notification.permission !== 'granted') return 'إذن الإشعارات غير ممنوح.';
    return '✅ إشعارات الخلفية مفعّلة — تعمل والتبويب مغلق (آخر مزامنة: ' + new Date().toLocaleTimeString('ar-EG') + ').';
  }
  window.RafiqWebPush = { subscribe: subscribe, refresh: refresh, unsubscribe: unsubscribe, getSubscription: getSubscription, statusText: statusText, isOn: isOn, supported: supported, getEndpoint: getEndpoint, setEndpoint: setEndpoint };
  // مزامنة تلقائية عند فتح التطبيق أو عودة الاتصال إذا كان مفعّلًا
  function autoRefresh() { if (isOn() && Notification.permission === 'granted') refresh(); }
  window.addEventListener('load', function () { setTimeout(autoRefresh, 2500); });
  window.addEventListener('online', function () { setTimeout(autoRefresh, 1500); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') setTimeout(autoRefresh, 1200); });
  if ('serviceWorker' in navigator) { try { navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.type === 'SW_VERSION') setTimeout(autoRefresh, 800); }); } catch (e) {} }
})();
