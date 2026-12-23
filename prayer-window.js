/* نافذة وقت الصلاة + وقت تذكير «لسه فيه وقت» — مصدر واحد يستخدمه الـ Service Worker والصفحة. */
(function (g) {
  'use strict';
  function toMin(t) {
    var p = String(t || '').split(':');
    var h = Number(p[0]), m = Number(p[1]);
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
  }
  /* هل وقت الصلاة key ما زال مفتوحًا عند الدقيقة now (دقائق من منتصف الليل)؟ */
  function isWindowOpen(times, key, now) {
    try {
      times = times || {};
      var next = { fajr: 'sunrise', dhuhr: 'asr', asr: 'maghrib', maghrib: 'isha', isha: 'fajr' }[key];
      if (!next) return false;
      var start = toMin(times[key]), end0 = toMin(times[next]);
      if (start === null || end0 === null) return false;
      var end = end0;
      if (end <= start) end += 1440;
      var n = now;
      if (key === 'isha' && n < start) n += 1440;
      return n >= start && n < end - 10;
    } catch (e) { return false; }
  }
  /* وقت التذكير بعد الأذان: لا يسبق الإقامة، ويكون بعدها بعشر دقائق على الأقل. */
  function postAfter(postMin, iqamaDelay) {
    var p = Number.isFinite(Number(postMin)) ? Number(postMin) : 15;
    var i = Math.max(1, Number(iqamaDelay) || 15);
    return Math.max(p, i + 10);
  }
  g.RFQ_PRAYER_WINDOW = { toMin: toMin, isWindowOpen: isWindowOpen, postAfter: postAfter };
})(typeof self !== 'undefined' ? self : this);
