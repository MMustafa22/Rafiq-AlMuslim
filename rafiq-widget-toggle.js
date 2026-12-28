/* رفيق المسلم — سطر «ويدجت الصلاة» تحت المظهر ثلاثي الأبعاد.
   يعرض معاينة 5×2 ويشغّل/يوقف ويدجت الهوم في تطبيق الأندرويد.
   أدوات الواجهة في index-part-08.js، والمنطق هنا. */
(function () {
  'use strict';
  var KEY = 'rfq_widget_on', pending = null, pendingUntil = 0, token = 0, timers = [], forcePin = false;

  function nb() {
    try {
      var n = window.RafiqNative;
      return n && typeof n.setWidgetEnabled === 'function' ? n : null;
    } catch (e) { return null; }
  }
  function localOn() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function status() {
    var n = nb();
    var base = { enabled: localOn(), added: false, canPin: false, pin: '', web: true, okNative: false };
    if (!n || typeof n.widgetStatus !== 'function') return base;
    try {
      var st = JSON.parse(n.widgetStatus());
      if (st && typeof st === 'object') {
        return { web: false, okNative: true, enabled: !!st.enabled, added: !!st.added, canPin: !!st.canPin, pin: String(st.pin || '') };
      }
    } catch (e) {}
    return base;
  }
  function label(st) {
    if (st.web) {
      return st.enabled
        ? 'محفوظ — الويدجت بيظهر في تطبيق الأندرويد المثبّت. حمّل الـ APK من «التطبيق والتحميل» وثبّته عشان تضيفه للشاشة الرئيسية.'
        : 'الويدجت بيظهر في تطبيق الأندرويد المثبّت بس. شغّله بعد تثبيت الـ APK.';
    }
    if (!st.enabled) return 'متوقف — الويدجت مش ظاهر على الشاشة الرئيسية للموبايل.';
    if (st.added) return 'مفعّل ✓ وظاهر على الشاشة الرئيسية للموبايل.';
    if (forcePin) return 'مفعّل — اضغط «أضفها للشاشة الرئيسية دلوقتي» لإضافة الويدجت على الهوم.';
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
    if (st.added) forcePin = false;
    /* أثناء انتظار تنفيذ الطلب في الأندرويد نعرض الحالة المطلوبة بدل ما الزرار يرجع لوحده */
    var shown = pending !== null ? pending : !!st.enabled;
    if (cb) cb.checked = shown;
    if (hint) hint.textContent = label({ web: st.web, enabled: shown, added: st.added, canPin: st.canPin, pin: st.pin });
    if (pin) pin.hidden = !(shown && !st.added && !st.web);
    if (pin && forcePin && shown && !st.added && !st.web) pin.hidden = false;
  }
  function clearTimers() {
    while (timers.length) clearTimeout(timers.pop());
  }
  function poll(myToken) {
    clearTimers();
    [250, 700, 1400, 2400, 3600].forEach(function (d) {
      timers.push(setTimeout(function () {
        if (myToken !== token) return;
        var st = status();
        if (st.added) forcePin = false;
        if (st.okNative && !!st.enabled === pending) pending = null;
        if (Date.now() >= pendingUntil) pending = null;
        paint();
      }, d));
    });
  }

  window.rfqWidgetRefresh = paint;

  window.rfqWidgetSet = function (on) {
    on = !!on;
    var was = localOn();
    token++;
    var n = nb();
    /* إيقاف ثم تشغيل: أظهر زر «أضفها للشاشة الرئيسية» فورًا */
    if (!on) forcePin = false;
    else if (!was) forcePin = true;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    if (!n) { pending = null; paint(); return; }
    pending = on;
    pendingUntil = Date.now() + 4500;
    try { n.setWidgetEnabled(on); } catch (e) {}
    paint();
    poll(token);
  };

  window.rfqWidgetPin = function () {
    var n = nb();
    if (!n || typeof n.pinWidgetNow !== 'function') { paint(); return; }
    token++;
    pending = true;
    pendingUntil = Date.now() + 4500;
    try { n.pinWidgetNow(); } catch (e) {}
    paint();
    poll(token);
  };

  document.addEventListener('visibilitychange', function () { if (!document.hidden) paint(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
})();
