/* رفيق المسلم — سطر «ويدجت الصلاة» تحت المظهر ثلاثي الأبعاد.
   يعرض معاينة 5×2 ويشغّل/يوقف ويدجت الهوم في تطبيق الأندرويد.
   أدوات الواجهة في index-part-08.js، والمنطق هنا. */
(function () {
  'use strict';
  var KEY = 'rfq_widget_on', busy = false;

  function nb() {
    try {
      var n = window.RafiqNative;
      return n && typeof n.widgetStatus === 'function' && typeof n.setWidgetEnabled === 'function' ? n : null;
    } catch (e) { return null; }
  }
  function status() {
    var n = nb();
    if (!n) {
      var on = false;
      try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}
      return { web: true, enabled: on, added: false, canPin: false, pin: '' };
    }
    try { return JSON.parse(n.widgetStatus()); } catch (e) { return { enabled: false, added: false, canPin: false, pin: '' }; }
  }
  function label(st) {
    if (st.web) {
      return st.enabled
        ? 'محفوظ — الويدجت بيظهر في تطبيق الأندرويد المثبّت. حمّل الـ APK من «التطبيق والتحميل» وثبّته عشان تضيفه للشاشة الرئيسية.'
        : 'الويدجت بيظهر في تطبيق الأندرويد المثبّت بس. شغّله بعد تثبيت الـ APK.';
    }
    if (!st.enabled) return 'متوقف — الويدجت مش ظاهر على الشاشة الرئيسية للموبايل.';
    if (st.added) return 'مفعّل ✓ وظاهر على الشاشة الرئيسية للموبايل.';
    if (st.pin === 'fail' || st.canPin === false) {
      return 'مفعّل — ضيفه يدويًا: اضغط مطولًا على الشاشة الرئيسية ← الأدوات (Widgets) ← رفيق المسلم.';
    }
    return 'مفعّل — وافق على طلب الإضافة اللي هيظهر لك (ممكن ياخد كام ثانية).';
  }
  function paint() {
    var cb = document.getElementById('rfqWgChk');
    var hint = document.getElementById('rfqWgHint');
    var pin = document.getElementById('rfqWgPin');
    if (!cb && !hint && !pin) return;
    var st = status();
    if (cb) cb.checked = !!st.enabled;
    if (hint) hint.textContent = label(st);
    if (pin) pin.hidden = !(st.enabled && !st.added && !st.web);
  }
  function later() {
    setTimeout(paint, 900);
    setTimeout(paint, 4000);
    setTimeout(paint, 10000);
  }

  window.rfqWidgetRefresh = paint;

  window.rfqWidgetSet = function (on) {
    if (busy) { paint(); return; }
    busy = true;
    var n = nb();
    if (n) {
      try { n.setWidgetEnabled(!!on); } catch (e) {}
    } else {
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    }
    paint();
    setTimeout(function () { busy = false; paint(); }, 1200);
    later();
  };

  window.rfqWidgetPin = function () {
    var n = nb();
    if (!n) { paint(); return; }
    try { n.pinWidgetNow(); } catch (e) {}
    later();
  };

  document.addEventListener('visibilitychange', function () { if (!document.hidden) paint(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
})();
