/* رفيق المسلم — تحميل مؤجّل لملفات الميزات بعد ظهور الرئيسية
   الهدف: شاشة الانترو تظهر وتتحرك بسلاسة والرئيسية تفتح فورًا،
   ثم تُحمَّل الملفات الإضافية في الخلفية واحدًا تلو الآخر بنفس ترتيبها الأصلي. */
(function () {
  "use strict";
  if (window.__rfqLazyBoot) return;
  window.__rfqLazyBoot = true;
  var FILES = [
    "./athkar-data.js",
    "./index-part-02.js?v=20261224-1619",
    "./rafiq-weekly-reminders.js",
    "./prayer-window.js?v=1",
    "./adhkar-merged.js?v=3",
    "./rafiq-adhan-voices.js?v=13",
    "./rafiq-messages.js?v=1",
    "./riyad-hourly-data.js?v=1618",
    "./rafiq-names.js?v=1622",
    "./rafiq-audio-focus.js?v=9",
    "./rafiq-car.js?v=3",
    "./rafiq-ibtihalat.js?v=7",
    "./rafiq-names-study.js?v=2",
    "./rafiq-audio.js?v=1627",
    "./rafiq-clip.js",
    "./rafiq-voice-polish.js",
    "./rafiq-offline.js?v=1628",
    "./rafiq-enhancements.js",
    "./ilm-link.js",
    "./qasas-link.js",
    "./books-link.js?v=4",
    "./qrcode.js?v=1",
    "./rafiq-sound-lab.js?v=2",
    "./rafiq-backup-qr.js?v=1",
    "./rafiq-wird.js?v=1622",
    "./rafiq-reading.js?v=20261107-contest-overlay",
    "./zakat.js",
    "./rafiq-offline-hub.js",
    "./quran-resume-guard.js?v=10",
    "./rafiq-sources.js?v=3",
    "./rafiq-tv.js?v=3",
    "./rafiq-radio.js?v=1633",
    "./rafiq-ramadan.js?v=1623",
    "./rafiq-daily-ayah.js?v=11",
    "./rafiq-lazy-sections.js?v=6",
    "./rafiq-analytics.js?v=1",
    "./rafiq-webpush.js?v=3",
    "./rafiq-sync.js?v=1"
  ];
  var started = false, idx = 0;
  function next() {
    if (idx >= FILES.length) {
      try { document.documentElement.classList.add("rfq-lazy-ready"); } catch (e) {}
      return;
    }
    var src = FILES[idx++];
    var s = document.createElement("script");
    s.src = src; s.async = false;
    s.onload = s.onerror = function () { s.onload = s.onerror = null; next(); };
    document.head.appendChild(s);
  }
  function start() { if (started) return; started = true; setTimeout(next, 50); }
  function afterIntro() {
    if (!document.body || document.body.classList.contains("intro-done")) { start(); return; }
    var mo = null;
    try {
      mo = new MutationObserver(function () {
        if (document.body.classList.contains("intro-done")) { mo.disconnect(); start(); }
      });
      mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    } catch (e) {}
    setTimeout(function () { if (mo) mo.disconnect(); start(); }, 3500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", afterIntro, { once: true });
  else afterIntro();
})();
