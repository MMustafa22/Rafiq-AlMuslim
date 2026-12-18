/* رفيق المسلم — عميل Web Push (scaffold)
   يتطلب خادم خلفي (VAPID) لتسليم الإشعارات. يخزّن الاشتراك محليًا ويُرسله إلى endpoint قابل للتكوين. */
(function () {
  'use strict';
  var ENDPOINT_KEY = 'rfq_webpush_endpoint';
  var SUB_KEY = 'rfq_webpush_sub';
  function getEndpoint() { try { return localStorage.getItem(ENDPOINT_KEY) || ''; } catch (e) { return ''; } }
  function setEndpoint(u) { try { localStorage.setItem(ENDPOINT_KEY, u || ''); } catch (e) {} }
  async function subscribe() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return { ok: false, reason: 'unsupported' };
    try {
      var perm = await Notification.requestPermission();
      if (perm !== 'granted') return { ok: false, reason: 'permission' };
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: null }).catch(function () { return null; });
      if (!sub) return { ok: false, reason: 'subscribe-failed' };
      try { localStorage.setItem(SUB_KEY, JSON.stringify(sub)); } catch (e) {}
      var ep = getEndpoint();
      if (ep) { try { await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub) }); } catch (e) {} }
      return { ok: true, subscription: sub };
    } catch (e) { return { ok: false, reason: e && e.message }; }
  }
  function getSubscription() { try { return JSON.parse(localStorage.getItem(SUB_KEY) || 'null'); } catch (e) { return null; } }
  window.RafiqWebPush = { subscribe: subscribe, getSubscription: getSubscription, setEndpoint: setEndpoint, getEndpoint: getEndpoint };
})();
