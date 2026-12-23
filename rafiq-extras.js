/* رفيق المسلم — إضافات:
   1) إشعار داخل التطبيق عند وجود إصدار جديد + زر «تحميل الآن» + زر «تحقق من وجود تحديث» في الإعدادات.
   2) اختيار مدة التنبيه قبل الأذان (5 / 10 / 15 دقيقة).
   3) جدول مواقيت الصلاة الشهري (طباعة / مشاركة) محسوب محليًا بدون إنترنت.
   4) تنبيه الإمساك والإفطار في رمضان، وتذكير الصلاة على النبي يوم الجمعة (داخل التطبيق).
*/
(function () {
  'use strict';

  var APP_VERSION = '16.13';
  var APP_VERSION_CODE = 1613;
  var LS_DISMISS = 'rfq_update_dismiss_v1';
  var LS_LAST = 'rfq_last_update_check';

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function ar(n) { try { if (typeof toArabicNum === 'function') return toArabicNum(n); } catch (_) {} return String(n); }
  function toast(title, body) {
    try {
      if (typeof window.showInAppToast === 'function') { window.showInAppToast(title, body || '', '🔄'); return; }
    } catch (_) {}
    var el = $('rfqExtrasToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rfqExtrasToast';
      el.style.cssText = 'position:fixed;z-index:2147483000;inset-inline:14px;bottom:86px;margin:auto;max-width:520px;padding:13px 16px;border-radius:15px;border:1px solid rgba(212,175,55,.5);background:rgba(15,23,42,.97);color:#fff8df;font:700 .92rem/1.7 Tajawal,Arial,sans-serif;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.4);transition:opacity .25s';
      document.body.appendChild(el);
    }
    el.innerHTML = '<div>' + esc(title) + '</div>' + (body ? '<div style="font-weight:400;font-size:.8rem;opacity:.85;margin-top:3px">' + esc(body) + '</div>' : '');
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.style.opacity = '0'; }, 4200);
  }

  function getState() {
    try { return window.RafiqMuslim && window.RafiqMuslim.getState ? window.RafiqMuslim.getState() : null; } catch (_) { return null; }
  }
  function notifSettings() {
    var st = getState();
    return (st && st.settings && st.settings.notifSettings) || {};
  }
  function setNotifSetting(key, val) {
    var st = getState();
    if (st && st.settings && st.settings.notifSettings) st.settings.notifSettings[key] = val;
    if (typeof window.__rfqSetSetting === 'function') { try { window.__rfqSetSetting(key, val); return true; } catch (_) {} }
    try {
      var saved = JSON.parse(localStorage.getItem('rm_pq_notif_settings') || '{}') || {};
      saved[key] = val;
      localStorage.setItem('rm_pq_notif_settings', JSON.stringify(saved));
    } catch (_) {}
    return false;
  }

  /* ===================== 1) فحص التحديث ===================== */
  var updateState = { checking: false, ok: null, hasUpdate: false, remoteName: '', error: '', at: 0 };

  function isApkShell() { try { return location.hostname.indexOf('appassets') >= 0; } catch (_) { return false; } }
  function downloadUrl() { return isApkShell() ? 'https://rafiqalmuslim.pages.dev/download.html' : './download.html'; }

  function dismissedToday(name) {
    try {
      var d = JSON.parse(localStorage.getItem(LS_DISMISS) || 'null');
      return !!(d && d.name === name && d.date === todayKey());
    } catch (_) { return false; }
  }
  function dismissBanner(name) {
    try { localStorage.setItem(LS_DISMISS, JSON.stringify({ name: name, date: todayKey() })); } catch (_) {}
    var b = $('rfqUpdBanner'); if (b) b.remove();
  }

  function updateHint() {
    return '<div style="font-weight:400;font-size:.74rem;opacity:.9;margin-top:2px;line-height:1.5">قبل التثبيت اعمل نسخة احتياطية من الإعدادات (رمز QR). لو نسختك أقدم من 15.96 وظهر خطأ «لم يتم تثبيت التطبيق»: امسح التطبيق ثم ثبّت النسخة الجديدة مرة واحدة (تحميلاتك على الويب تبقى).</div>';
  }

  function showBanner(name) {
    var b = $('rfqUpdBanner');
    if (b) { var t = b.querySelector('.rfq-upd-t'); if (t) t.innerHTML = '<div>يتوفر إصدار جديد ' + esc(name) + '</div>' + updateHint(); return; }
    b = document.createElement('div');
    b.id = 'rfqUpdBanner';
    b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;z-index:13000;top:calc(8px + env(safe-area-inset-top,0px));inset-inline:10px;margin:auto;max-width:560px;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:15px;border:1px solid rgba(212,175,55,.6);background:linear-gradient(135deg,rgba(20,42,48,.98),rgba(15,23,42,.98));color:#fff8df;font:700 .86rem/1.5 Tajawal,Arial,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.45)';
    b.innerHTML = '<span style="font-size:1.2rem">🚀</span><span class="rfq-upd-t" style="flex:1;min-width:0"><div>يتوفر إصدار جديد ' + esc(name) + '</div>' + updateHint() + '</span>' +
      '<a class="rfq-upd-go" href="' + esc(downloadUrl()) + '" target="_blank" rel="noopener" style="flex:none;text-decoration:none;background:#f4d58d;color:#111;border-radius:11px;padding:8px 13px;font-weight:900;font-size:.84rem">⬇️ تحميل الآن</a>' +
      '<button type="button" class="rfq-upd-x" aria-label="إغلاق" style="flex:none;background:rgba(255,255,255,.12);border:0;color:#fff;border-radius:50%;width:30px;height:30px;font-size:1rem;cursor:pointer">×</button>';
    document.body.appendChild(b);
    b.querySelector('.rfq-upd-x').addEventListener('click', function () { dismissBanner(name); });
  }

  function setLastCheck(res) {
    try { localStorage.setItem(LS_LAST, JSON.stringify(res)); } catch (_) {}
  }
  function loadLastCheck() {
    try { return JSON.parse(localStorage.getItem(LS_LAST) || 'null'); } catch (_) { return null; }
  }

  function checkForUpdate(manual) {
    if (updateState.checking) return Promise.resolve(updateState);
    updateState.checking = true;
    renderUpdateStatus();
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (v) {
        var code = Number(v && v.versionCode) || 0;
        var name = String((v && v.versionName) || '');
        var has = code > APP_VERSION_CODE;
        updateState = { checking: false, ok: true, hasUpdate: has, remoteName: name, remoteCode: code, error: '', at: Date.now() };
        setLastCheck({ at: updateState.at, code: code, name: name, has: has });
        if (has && manual !== false) {
          if (manual || !dismissedToday(name)) {
            if (manual) { try { localStorage.removeItem(LS_DISMISS); } catch (_) {} }
            showBanner(name);
          }
        }
        renderUpdateStatus();
        if (manual) {
          toast(has ? 'يوجد إصدار جديد ' + name : 'التطبيق محدّث', has ? 'اضغط «تحميل الآن» للتحديث إلى أحدث نسخة.' : 'أنت على أحدث إصدار (' + APP_VERSION + ').');
        }
        return updateState;
      })
      .catch(function (e) {
        updateState = { checking: false, ok: false, hasUpdate: false, remoteName: '', remoteCode: 0, error: (e && e.message) || 'خطأ في الاتصال', at: Date.now() };
        renderUpdateStatus();
        if (manual) toast('تعذّر فحص التحديث', 'تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.');
        return updateState;
      });
  }

  function renderUpdateStatus() {
    var el = $('rfqUpdStatus');
    if (!el) return;
    var txt;
    if (updateState.checking) txt = '⏳ جارٍ فحص التحديث…';
    else if (updateState.ok && updateState.hasUpdate) txt = '🚀 يوجد إصدار جديد: ' + updateState.remoteName;
    else if (updateState.ok) txt = '✅ التطبيق على أحدث إصدار (' + APP_VERSION + ').';
    else if (updateState.ok === false) txt = '⚠️ تعذّر الفحص: ' + updateState.error;
    else {
      var last = loadLastCheck();
      txt = last ? (last.has ? '🚀 آخر فحص: يوجد إصدار جديد ' + last.name : '✅ آخر فحص: التطبيق محدّث (' + APP_VERSION + ').') : 'الإصدار الحالي: ' + APP_VERSION;
    }
    el.textContent = txt;
    var go = $('rfqUpdGo');
    if (go) go.hidden = !(updateState.ok && updateState.hasUpdate);
    var ver = $('rsVer');
    if (ver) ver.textContent = 'الإصدار: ' + APP_VERSION;
  }

  /* ===================== 2) التنبيه قبل الأذان ===================== */
  function getPreAzan() {
    var v = Number(notifSettings().preAzanMinutes);
    return [5, 10, 15].indexOf(v) >= 0 ? v : 15;
  }
  function setPreAzan(v) {
    v = Number(v);
    if ([5, 10, 15].indexOf(v) < 0) return;
    if (typeof window.__rfqSetPreAzanMinutes === 'function') {
      try { window.__rfqSetPreAzanMinutes(v); } catch (_) {}
    } else {
      setNotifSetting('preAzanMinutes', v);
    }
    renderPreAzanButtons();
    toast('⏰ تم حفظ التنبيه قبل الأذان', 'سيصلك تذكير قبل الأذان بـ ' + v + ' دقيقة.');
  }
  function renderPreAzanButtons() {
    var cur = getPreAzan();
    var box = $('rfqPreAzanBtns');
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('button[data-min]'), function (b) {
      var on = Number(b.getAttribute('data-min')) === cur;
      b.className = 'rs-btn' + (on ? ' active' : '');
      b.style.background = on ? '#f4d58d' : 'rgba(212,175,55,.14)';
      b.style.color = on ? '#111' : '#f1f5f9';
      b.style.fontWeight = on ? '900' : '700';
    });
  }

  /* ===================== 3) جدول المواقيت الشهري ===================== */
  var MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var monthOffset = 0;

  function ensurePrintCss() {
    if ($('rfqMonthPrintCss')) return;
    var st = document.createElement('style');
    st.id = 'rfqMonthPrintCss';
    st.textContent = '@media print{body.rfq-printing>*:not(#rfqMonthModal){display:none!important}body.rfq-printing{background:#fff!important;overflow:visible!important}' +
      'body.rfq-printing #rfqMonthModal{position:static!important;display:block!important;background:#fff!important;color:#000!important;padding:0!important;overflow:visible!important}' +
      'body.rfq-printing #rfqMonthModal .rfq-mo-box{max-width:none!important;background:#fff!important;color:#000!important;box-shadow:none!important;border:0!important;padding:0!important}' +
      'body.rfq-printing #rfqMonthModal .rfq-mo-actions{display:none!important}' +
      'body.rfq-printing #rfqMonthModal table{color:#000!important;width:100%!important}body.rfq-printing #rfqMonthModal th,body.rfq-printing #rfqMonthModal td{border:1px solid #999!important;color:#000!important;background:#fff!important;padding:5px!important;font-size:11px!important}}';
    document.head.appendChild(st);
  }

  function monthTimes(year, monthIdx, day) {
    var st = getState();
    if (!st || !st.settings) return null;
    var s = st.settings;
    var loc = s.location || {};
    var dt = new Date(year, monthIdx, day, 12, 0, 0);
    if (s.manualMode && s.manualTimes) {
      var m = s.manualTimes;
      return { fajr: m.fajr, duha: m.duha, dhuhr: m.dhuhr, asr: m.asr, maghrib: m.maghrib, isha: m.isha, sunrise: m.duha ? '' : '' };
    }
    if (typeof window.__rfqLocalTimes === 'function') {
      try {
        var t = window.__rfqLocalTimes(loc.lat, loc.lng, s.method, dt);
        if (t) return t;
      } catch (_) {}
    }
    return null;
  }

  function openMonthTable(offset) {
    if (typeof offset === 'number') monthOffset = offset;
    ensurePrintCss();
    var now = new Date();
    var base = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    var y = base.getFullYear(), m = base.getMonth();
    var days = new Date(y, m + 1, 0).getDate();
    var st = getState();
    var loc = (st && st.settings && st.settings.location) || {};
    var rows = '';
    var t, lastTimes = null;
    for (var d = 1; d <= days; d++) {
      t = monthTimes(y, m, d);
      if (t) lastTimes = t;
      var dt = new Date(y, m, d);
      var isToday = todayKey(dt) === todayKey();
      var cell = function (v) { return '<td style="padding:6px 4px;text-align:center;direction:ltr">' + esc(v || '—') + '</td>'; };
      rows += '<tr' + (isToday ? ' style="background:rgba(212,175,55,.18);font-weight:900"' : '') + '><td style="padding:6px 4px;text-align:center">' + ar(d) + '</td>' +
        '<td style="padding:6px 4px;text-align:center">' + DAYS_AR[dt.getDay()] + '</td>' +
        cell(t && t.fajr) + cell(t && t.duha) + cell(t && t.dhuhr) + cell(t && t.asr) + cell(t && t.maghrib) + cell(t && t.isha) + '</tr>';
    }
    if (!st || !st.settings) {
      toast('المواقيت غير جاهزة', 'افتح شاشة مواقيت الصلاة مرة واحدة ثم أعد المحاولة.');
      return;
    }
    var old = $('rfqMonthModal'); if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'rfqMonthModal';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.style.cssText = 'position:fixed;inset:0;z-index:14000;background:rgba(2,6,23,.94);overflow-y:auto;padding:14px;direction:rtl;font-family:Tajawal,Arial,sans-serif;color:#f1f5f9';
    ov.innerHTML = '<div class="rfq-mo-box" style="max-width:640px;margin:0 auto;background:#0f1a2c;border:1px solid rgba(212,175,55,.35);border-radius:18px;padding:14px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px"><b style="color:#d4af37;font-size:1.05rem;line-height:1.5">🗓️ مواقيت ' + MONTHS_AR[m] + ' ' + ar(y) + '<br><small style="color:#9fb0c4;font-weight:400;font-size:.74rem">' + esc(loc.city || '') + (loc.country ? ' — ' + esc(loc.country) : '') + ' · محسوبة بدون إنترنت</small></b>' +
      '<button type="button" data-rfq-mo="close" aria-label="إغلاق" style="background:rgba(255,255,255,.12);border:0;color:#fff;border-radius:50%;width:36px;height:36px;font-size:1.2rem;cursor:pointer">×</button></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px" class="rfq-mo-actions">' +
      '<button type="button" class="rs-btn" data-rfq-mo="prev">◀ الشهر السابق</button><button type="button" class="rs-btn" data-rfq-mo="next">الشهر التالي ▶</button>' +
      '<button type="button" class="rs-btn" data-rfq-mo="print">🖨️ طباعة</button><button type="button" class="rs-btn" data-rfq-mo="share">📤 مشاركة</button>' +
      '<button type="button" class="rs-btn" data-rfq-mo="today">📅 الشهر الحالي</button></div>' +
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.82rem;background:#111f35;border-radius:12px;overflow:hidden">' +
      '<thead><tr style="background:rgba(212,175,55,.16);color:#f6e3a1">' +
      ['اليوم', 'الخميس', 'الفجر', 'الضحى', 'الظهر', 'العصر', 'المغرب', 'العشاء'].map(function (h, i) { return '<th style="padding:8px 4px;font-size:.78rem">' + (i === 1 ? 'الـيوم' : h) + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div style="margin-top:8px;font-size:.72rem;color:#9fb0c4;line-height:1.7">ملاحظة: المواقيت تقديرية حسب الموقع وطريقة الحساب المختارة داخل التطبيق.</div></div>';
    document.body.appendChild(ov);
    ov._years = [y, m];
    ov.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-rfq-mo]');
      if (!btn) { if (e.target === ov) ov.remove(); return; }
      var act = btn.getAttribute('data-rfq-mo');
      if (act === 'close') { ov.remove(); return; }
      if (act === 'prev') { openMonthTable(monthOffset - 1); return; }
      if (act === 'next') { openMonthTable(monthOffset + 1); return; }
      if (act === 'today') { openMonthTable(0); return; }
      if (act === 'print') { document.body.classList.add('rfq-printing'); try { window.print(); } finally { setTimeout(function () { document.body.classList.remove('rfq-printing'); }, 500); } return; }
      if (act === 'share') {
        var text = '🗓️ مواقيت الصلاة — ' + MONTHS_AR[m] + ' ' + ar(y) + (loc.city ? ' — ' + loc.city : '') + '\n';
        var lines = [];
        for (var dd = 1; dd <= days; dd++) {
          var tt = monthTimes(y, m, dd); if (!tt) continue;
          lines.push(ar(dd) + ': الفجر ' + tt.fajr + ' | الظهر ' + tt.dhuhr + ' | العصر ' + tt.asr + ' | المغرب ' + tt.maghrib + ' | العشاء ' + tt.isha);
        }
        text += lines.join('\n');
        if (navigator.share) { navigator.share({ title: 'مواقيت الصلاة', text: text }).catch(function () {}); }
        else if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { toast('📋 تم نسخ الجدول', 'يمكنك لصقه في أي تطبيق للمشاركة.'); }, function () { toast('تعذّرت المشاركة', ''); }); }
        else { toast('المشاركة غير متاحة على هذا الجهاز', ''); }
      }
    });
  }

  /* ===================== 4) رمضان والجمعة (تذكير داخل التطبيق) ===================== */
  function hijri(d) {
    try {
      var parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d || new Date());
      var o = {};
      parts.forEach(function (p) { if (p.type === 'day' || p.type === 'month' || p.type === 'year') o[p.type] = parseInt(String(p.value).replace(/\D/g, ''), 10); });
      return o;
    } catch (_) { return null; }
  }
  function claimDaily(key) {
    var k = 'rfq_extras_once:' + key + ':' + todayKey();
    try { if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); return true; } catch (_) { return false; }
  }
  function ramadanEnabled() { return notifSettings().ramadanFastingEnabled !== false; }
  function fridayEnabled() { return notifSettings().fridaySalawatEnabled !== false; }

  function maybeShowReminders() {
    if (!getState()) return;
    var now = new Date();
    var ns = notifSettings();
    var quiet = ns.quietEnabled !== false;
    if (quiet) { var hh = now.getHours(); if (hh >= 23 || hh < 5) return; }
    var h = hijri(now);
    if (h && h.month === 9 && ramadanEnabled()) {
      var st = getState();
      var loc = st.settings.location || {};
      var t = null;
      try { t = window.__rfqLocalTimes ? window.__rfqLocalTimes(loc.lat, loc.lng, st.settings.method, now) : null; } catch (_) {}
      if (t) {
        var mins = now.getHours() * 60 + now.getMinutes();
        var pm = function (s) { var p = String(s || '').split(':'); return Number(p[0]) * 60 + Number(p[1]); };
        var f = pm(t.fajr), mg = pm(t.maghrib);
        if (mins === f && claimDaily('imsak')) toast('🌙 وقت الإمساك', 'أمسك عن الطعام والشراب من الآن، وتقبّل الله صيامك.');
        if (mins === mg && claimDaily('iftar')) toast('🌅 حان وقت الإفطار', 'ذهب الظمأ وابتلت العروق وثبت الأجر إن شاء الله.');
      }
    }
    if (now.getDay() === 5 && fridayEnabled() && now.getHours() === 11 && now.getMinutes() < 30 && claimDaily('friday-salawat')) {
      toast('🕌 يوم الجمعة — صلِّ على النبي ﷺ', '«اللهم صلِّ وسلِّم على نبينا محمد» — أكثر من الصلاة عليه اليوم.');
    }
  }

  /* ===================== حقن قسم الإعدادات ===================== */
  function settingsSectionHtml() {
    return '<details class="rs-sec" id="rfqExtrasSec"><summary>➕ التحديث والتنبيهات والتقويم</summary><div class="rs-in">' +
      '<div class="rs-sub" style="margin-top:6px"><b>🔄 تحديث التطبيق</b><br><span id="rfqUpdStatus">الإصدار الحالي: ' + APP_VERSION + '</span></div>' +
      '<div class="rs-grid" style="margin-bottom:12px"><button type="button" class="rs-btn" id="rfqUpdCheck">🔍 تحقق من وجود تحديث</button>' +
      '<a id="rfqUpdGo" class="rs-btn" href="' + esc(downloadUrl()) + '" target="_blank" rel="noopener" hidden style="display:flex;align-items:center;justify-content:center;text-decoration:none;background:#f4d58d;color:#111;font-weight:900">⬇️ تحميل الآن</a></div>' +
      '<div class="rs-sub"><b>⏰ التنبيه قبل الأذان</b><br>اختار المدة اللي تحب يصلك فيها تذكير قبل الأذان.</div>' +
      '<div class="rs-grid" id="rfqPreAzanBtns" style="margin-bottom:12px">' +
      [5, 10, 15].map(function (m) { return '<button type="button" class="rs-btn" data-min="' + m + '">' + m + ' دقائق</button>'; }).join('') + '</div>' +
      '<div class="rs-sub"><b>🗓️ جدول المواقيت الشهري</b><br>جدول كامل للشهر مع إمكانية الطباعة أو المشاركة (يعمل بدون إنترنت).</div>' +
      '<div class="rs-grid" style="margin-bottom:12px"><button type="button" class="rs-btn full" id="rfqMonthOpen">🗓️ افتح جدول مواقيت الشهر</button></div>' +
      '<div class="rs-row" style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;font-size:.88rem"><span>🌙 تنبيه الإمساك والإفطار في رمضان</span><button type="button" class="rs-btn" id="rfqTglRamadan" style="padding:7px 12px"></button></div>' +
      '<div class="rs-row" style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;font-size:.88rem"><span>🕌 تذكير الصلاة على النبي يوم الجمعة</span><button type="button" class="rs-btn" id="rfqTglFriday" style="padding:7px 12px"></button></div>' +
      '</div></details>';
  }

  function paintToggles() {
    [['rfqTglRamadan', ramadanEnabled()], ['rfqTglFriday', fridayEnabled()]].forEach(function (pair) {
      var b = $(pair[0]); if (!b) return;
      b.textContent = pair[1] ? 'مُفعّل ✓' : 'مُتوقف';
      b.style.background = pair[1] ? 'rgba(52,211,153,.22)' : 'rgba(255,255,255,.08)';
      b.style.borderColor = pair[1] ? 'rgba(52,211,153,.55)' : 'rgba(255,255,255,.2)';
    });
    renderPreAzanButtons();
    renderUpdateStatus();
  }

  function ensureSettingsSection() {
    var ov = $('rsOv');
    if (!ov || !ov.classList.contains('show')) return;
    var box = ov.querySelector('.rs-box');
    if (!box) return;
    if (box.querySelector('#rfqExtrasSec')) { paintToggles(); return; }
    var wrap = document.createElement('div');
    wrap.innerHTML = settingsSectionHtml();
    var sec = wrap.firstChild;
    var verEl = box.querySelector("#rsVer");
    if (verEl) box.insertBefore(sec, verEl); else box.appendChild(sec);
    $('rfqUpdCheck').addEventListener('click', function () { checkForUpdate(true); });
    Array.prototype.forEach.call($('rfqPreAzanBtns').querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () { setPreAzan(b.getAttribute('data-min')); paintToggles(); });
    });
    $('rfqMonthOpen').addEventListener('click', function () { monthOffset = 0; openMonthTable(0); });
    $('rfqTglRamadan').addEventListener('click', function () {
      var v = !ramadanEnabled(); setNotifSetting('ramadanFastingEnabled', v); paintToggles(); toast(v ? 'تم تفعيل تنبيه رمضان' : 'تم إيقاف تنبيه رمضان', '');
    });
    $('rfqTglFriday').addEventListener('click', function () {
      var v = !fridayEnabled(); setNotifSetting('fridaySalawatEnabled', v); paintToggles(); toast(v ? 'تم تفعيل تذكير الجمعة' : 'تم إيقاف تذكير الجمعة', '');
    });
    paintToggles();
  }

  function hookSettings() {
    if (window.rafiqSettings && typeof window.rafiqSettings.open === 'function' && !window.rafiqSettings.__rfqExtrasHooked) {
      var origOpen = window.rafiqSettings.open;
      window.rafiqSettings.open = function () {
        var r = origOpen.apply(this, arguments);
        setTimeout(ensureSettingsSection, 30);
        setTimeout(ensureSettingsSection, 250);
        return r;
      };
      window.rafiqSettings.__rfqExtrasHooked = true;
    }
    var ov = $('rsOv');
    if (ov && !ov.__rfqExtrasObs) {
      ov.__rfqExtrasObs = true;
      try {
        new MutationObserver(function () { if (ov.classList.contains('show')) ensureSettingsSection(); }).observe(ov, { childList: true, subtree: false });
      } catch (_) {}
    }
  }

  /* ===================== بدء التشغيل ===================== */
  function init() {
    hookSettings();
    try {
      new MutationObserver(function () { hookSettings(); }).observe(document.body, { childList: true, subtree: false });
    } catch (_) {}
    try { if (window.__rfqPersist) window.__rfqPersist(); } catch (_) {}
    setTimeout(function () { checkForUpdate(false); }, 4000);
    setInterval(function () { checkForUpdate(false); }, 6 * 60 * 60 * 1000);
    setInterval(maybeShowReminders, 45 * 1000);
    setTimeout(maybeShowReminders, 5000);
    // زر جدول الشهر داخل شاشة مواقيت الصلاة
    try {
      new MutationObserver(function () {
        var po = $('rm-prayer-overlay');
        if (!po || $('rfqMonthBtnInPrayer')) return;
        var rows = po.querySelectorAll('.rm-buttons-row');
        if (!rows.length) return;
        var b = document.createElement('button');
        b.id = 'rfqMonthBtnInPrayer';
        b.className = 'rm-btn rm-btn-full';
        b.type = 'button';
        b.textContent = '🗓️ جدول مواقيت الشهر';
        b.addEventListener('click', function () { openMonthTable(0); });
        rows[rows.length - 1].parentNode.insertBefore(b, rows[rows.length - 1]);
      }).observe(document.body, { childList: true, subtree: true });
    } catch (_) {}
  }

  window.RFQExtras = {
    version: APP_VERSION, versionCode: APP_VERSION_CODE,
    checkForUpdate: checkForUpdate, openMonthTable: openMonthTable,
    setPreAzan: setPreAzan, getPreAzan: getPreAzan
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
