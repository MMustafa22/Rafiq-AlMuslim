/* رفيق المسلم — قسم «ويدجت الصلاة» داخل الإعدادات: تشغيل/إيقاف ويدجت الهوم في الموبايل */
(function () {
  "use strict";
  var ID = "rfqWgSec", busy = false;

  function nb() { try { var n = window.RafiqNative; return n && typeof n.widgetStatus === "function" && typeof n.setWidgetEnabled === "function" ? n : null; } catch (e) { return null; } }
  function status() { var n = nb(); if (!n) return null; try { return JSON.parse(n.widgetStatus()); } catch (e) { return null; } }
  function label(st) {
    if (!st.enabled) return "متوقف — الويدجت مش ظاهر على الشاشة الرئيسية للموبايل.";
    if (st.added) return "مفعّل ✓ وظاهر على الشاشة الرئيسية للموبايل.";
    if (st.pin === "fail" || !st.canPin) return "مفعّل — ضيفه يدويًا: اضغط مطولًا على الشاشة الرئيسية ← الأدوات (Widgets) ← رفيق المسلم.";
    return "مفعّل — وافق على طلب الإضافة اللي هيظهر لك (ممكن ياخد كام ثانية).";
  }
  function paint(sec) {
    var st = status(); if (!st || !sec) return;
    var cb = sec.querySelector("input[type=checkbox]"), sub = sec.querySelector(".rfq-wg-sub");
    if (cb) cb.checked = !!st.enabled;
    if (sub) sub.textContent = label(st);
  }
  function make() {
    var d = document.createElement("details"); d.className = "rs-sec"; d.id = ID; d.open = true;
    d.innerHTML = '<summary>🕌 ويدجت الصلاة القادمة</summary><div class="rs-in">' +
      '<div class="rs-sub rfq-wg-sub">…</div>' +
      '<div class="rs-row"><span>إظهار الويدجت على الشاشة الرئيسية للموبايل</span>' +
      '<label class="rs-sw"><input type="checkbox"><i></i></label></div>' +
      '<div class="rs-sub" style="margin:8px 0 0">بيعرض اسم الصلاة القادمة وموعدها والوقت المتبقي من غير ما تفتح التطبيق. لو أوقفته بيتشال من الشاشة، ولو شغّلته تاني بيطلب إضافته من جديد.</div></div>';
    var cb = d.querySelector("input");
    cb.addEventListener("change", function (ev) {
      ev.stopPropagation();
      if (busy) { paint(d); return; }
      busy = true;
      try { nb().setWidgetEnabled(!!cb.checked); } catch (e) {}
      setTimeout(function () { paint(d); busy = false; }, 900);
      setTimeout(function () { paint(d); }, 4000);
      setTimeout(function () { paint(d); }, 10000);
    });
    paint(d);
    return d;
  }
  function inject() {
    if (!nb()) return;
    var ov = document.querySelector(".rs-ov"); if (!ov) return;
    var box = ov.querySelector(".rs-box"); if (!box) return;
    var cur = document.getElementById(ID);
    if (cur && box.contains(cur)) return;
    var first = box.querySelector("details.rs-sec");
    if (!first) return; /* الإعدادات لسه بتتحمّل */
    var sec = make();
    first.parentNode.insertBefore(sec, first.nextSibling); /* بعد قسم المظهر مباشرة */
  }
  function hook() {
    var ov = document.querySelector(".rs-ov");
    if (!ov) return false;
    if (ov.__rfqWg) return true;
    ov.__rfqWg = true;
    try { new MutationObserver(function () { inject(); }).observe(ov, { childList: true }); } catch (e) {}
    inject();
    return true;
  }
  /* الإعدادات بتتبني أول مرة عند أول فتح، فنراقب body لحد ما يظهر .rs-ov */
  function boot() {
    if (!nb()) return;
    if (hook()) return;
    try {
      var mo = new MutationObserver(function () { if (hook()) mo.disconnect(); });
      mo.observe(document.body, { childList: true });
    } catch (e) {}
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) paint(document.getElementById(ID)); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
