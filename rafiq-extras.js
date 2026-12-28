/* رفيق المسلم — إضافات:
   1) إشعار داخل التطبيق عند وجود إصدار جديد + زر «تحميل الآن» + زر «تحقق من وجود تحديث» في الإعدادات.
   2) اختيار مدة التنبيه قبل الأذان (5 / 10 / 15 دقيقة).
   3) جدول مواقيت الصلاة الشهري (طباعة / مشاركة) محسوب محليًا بدون إنترنت.
   4) تنبيه الإمساك والإفطار في رمضان، وتذكير الصلاة على النبي يوم الجمعة (داخل التطبيق).
*/
(function () {
  'use strict';

  var APP_VERSION = '16.32';
  var APP_VERSION_CODE = 1632;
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
  function hasNative() { try { return !!(window.RafiqNative && typeof window.RafiqNative === 'object'); } catch (_) { return false; } }
  function hasNativeUpdater() { try { return !!(window.RafiqNative && typeof window.RafiqNative.apkUpdateStart === 'function'); } catch (_) { return false; } }
  function downloadUrl() { return 'https://github.com/MMustafa22/Rafiq-AlMuslim/releases/latest'; }
  var REMOTE_BASES = ['https://mmustafa22.github.io/Rafiq-AlMuslim/', 'https://rafiqalmuslim.pages.dev/'];
  var apkState = { phase: 'idle', pct: 0, received: 0, total: 0 };

  function fetchWithTimeout(url, ms) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (_) {} }, ms || 12000) : 0;
    var opts = { cache: 'no-store' };
    if (ctl) opts.signal = ctl.signal;
    return fetch(url, opts).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  function remoteJson(name) {
    var i = 0;
    function next() {
      if (i >= REMOTE_BASES.length) return Promise.reject(new Error('تعذّر الاتصال بالخادم'));
      var base = REMOTE_BASES[i++];
      return fetchWithTimeout(base + name + '?t=' + Date.now(), 12000).catch(function () { return next(); });
    }
    return next();
  }
  function fetchVersionJson() {
    if (isApkShell()) return remoteJson('version.json');
    return fetchWithTimeout('version.json?t=' + Date.now(), 12000).catch(function () { return remoteJson('version.json'); });
  }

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
    if (hasNativeUpdater()) return '<div style="font-weight:400;font-size:.74rem;opacity:.9;margin-top:2px;line-height:1.5">سيتم تنزيل التحديث داخل التطبيق مع شريط تقدّم، والتحقق من بصمة الملف، ثم فتح شاشة التثبيت مباشرة.</div>';
    return '<div style="font-weight:400;font-size:.74rem;opacity:.9;margin-top:2px;line-height:1.5">قبل التثبيت اعمل نسخة احتياطية من الإعدادات (رمز QR). لو نسختك أقدم من 15.96 وظهر خطأ «لم يتم تثبيت التطبيق»: امسح التطبيق ثم ثبّت النسخة الجديدة مرة واحدة (تحميلاتك على الويب تبقى).</div>';
  }

  function apkErrText(code) {
    if (code === 'hash') return 'البصمة غير مطابقة — أُلغي التنزيل حفاظًا على الأمان.';
    if (code === 'network') return 'تعذّر تنزيل التحديث. تحقق من الاتصال وحاول مرة أخرى.';
    if (code === 'install') return 'تعذّر فتح شاشة التثبيت.';
    if (code === 'input') return 'رابط التحديث أو بصمته غير صالحة.';
    if (code === 'cancelled') return 'تم إلغاء التنزيل.';
    if (code === 'prepare') return (apkState && apkState.msg) || 'تعذّر تجهيز التحديث.';
    return 'تعذّر التحديث.';
  }
  function progText() {
    var p = apkState || {};
    if (p.phase === 'prepare') return 'جارٍ تجهيز التحديث…';
    if (p.phase === 'download') {
      var pct = Number(p.pct) || 0;
      var size = p.total > 0 ? (' (' + (p.received / 1048576).toFixed(1) + ' / ' + (p.total / 1048576).toFixed(1) + ' م.ب)') : '';
      return 'جارٍ تنزيل التحديث… ' + pct.toFixed(0) + '%' + size;
    }
    if (p.phase === 'verified') return '✓ تم التحقق من بصمة الملف — جارٍ تجهيز التثبيت…';
    if (p.phase === 'need_permission') return 'اسمح بتثبيت التطبيقات من الإعدادات التي فُتحت، ثم ارجع للتطبيق — سيبدأ التثبيت تلقائيًا.';
    if (p.phase === 'installing') return 'جارٍ فتح شاشة التثبيت…';
    if (p.phase === 'error') return '⚠️ ' + apkErrText(p.code);
    return '';
  }
  function paintApkProgress() {
    var p = apkState || { phase: 'idle' };
    var active = ['prepare', 'download', 'verified', 'need_permission', 'installing', 'error'].indexOf(p.phase) >= 0;
    Array.prototype.forEach.call(document.querySelectorAll('.rfq-upd-prog'), function (el) {
      el.hidden = !active;
      if (!active) return;
      var bar = el.querySelector('.rfq-upd-bar i');
      var txt = el.querySelector('.rfq-upd-ptxt');
      if (txt) txt.textContent = progText();
      var pct = p.phase === 'download' ? Number(p.pct) || 0 : (p.phase === 'verified' || p.phase === 'installing' || p.phase === 'need_permission') ? 100 : p.phase === 'prepare' ? 3 : 0;
      if (bar) { bar.style.width = pct + '%'; bar.style.background = p.phase === 'error' ? '#ef4444' : '#f4d58d'; }
    });
    Array.prototype.forEach.call(document.querySelectorAll('button.rfq-upd-go'), function (b) {
      var busy = p.phase === 'prepare' || p.phase === 'download' || p.phase === 'installing';
      b.disabled = busy;
      b.style.opacity = busy ? '.65' : '1';
      b.textContent = p.phase === 'download' ? ('⏳ ' + (Number(p.pct) || 0).toFixed(0) + '%') : p.phase === 'need_permission' ? '🔄 إعادة المحاولة' : '⬇️ تحديث الآن';
    });
  }
  function onApkProgress(d) {
    if (!d || typeof d !== 'object') return;
    apkState = d;
    if (d.phase === 'error') toast('تعذّر تحديث التطبيق', apkErrText(d.code));
    else if (d.phase === 'need_permission') toast('خطوة أخيرة للتثبيت', 'اسمح بتثبيت التطبيقات ثم ارجع للتطبيق.');
    else if (d.phase === 'verified') toast('تم التحقق من التحديث ✓', 'جارٍ فتح شاشة التثبيت.');
    paintApkProgress();
  }
  function startUpdateFlow() {
    if (!hasNativeUpdater()) {
      try { window.open(downloadUrl(), '_blank', 'noopener'); } catch (_) {}
      return;
    }
    if (apkState && (apkState.phase === 'prepare' || apkState.phase === 'download' || apkState.phase === 'installing')) return;
    // لو الملف سبق تنزيله والتحقق منه وناقص فقط السماح بالتثبيت: أكمل بدون إعادة تنزيل.
    try {
      if (window.RafiqNative && typeof window.RafiqNative.apkRetryInstall === 'function') {
        if (window.RafiqNative.apkRetryInstall()) {
          if (!apkState || apkState.phase !== 'need_permission') apkState = { phase: 'installing' };
          paintApkProgress();
          return;
        }
      }
    } catch (_) {}
    apkState = { phase: 'prepare' };
    paintApkProgress();
    remoteJson('apk-info.json').then(function (info) {
      if (!info || !(Number(info.versionCode) > APP_VERSION_CODE)) throw new Error('لا يتوفر ملف تحديث مطابق لهذا الإصدار بعد.');
      if (!/^[0-9a-fA-F]{64}$/.test(String(info.sha256 || ''))) throw new Error('بصمة التحديث غير متوفرة.');
      if (!/^https:\/\/github\.com\/.+\/releases\/download\/.+\.apk$/i.test(String(info.url || ''))) throw new Error('رابط التحديث غير صالح.');
      apkState = { phase: 'download', pct: 0, received: 0, total: Number(info.size) || 0 };
      paintApkProgress();
      var ok = false;
      try { ok = window.RafiqNative.apkUpdateStart(String(info.url), String(info.sha256)); } catch (_) {}
      if (!ok) throw new Error('تعذّر بدء التنزيل.');
    }).catch(function (e) {
      onApkProgress({ phase: 'error', code: 'prepare', msg: (e && e.message) || '' });
    });
  }


  function latestNotes(text, name) {
    text = String(text || '');
    if (!text) return '';
    var key = 'تحديث ' + String(name || '') + ':';
    var i = name ? text.lastIndexOf(key) : -1;
    if (i < 0) return '';
    var rest = text.slice(i + key.length);
    var j = rest.indexOf(' تحديث ');
    return (j >= 0 ? rest.slice(0, j) : rest).trim();
  }
  function showWhatsNew(notes, name) {
    var old = $('rfqWhatsNew'); if (old) old.remove();
    var txt = String(notes || '').trim() || 'مفيش تفاصيل إضافية عن التحديث.';
    var ov = document.createElement('div');
    ov.id = 'rfqWhatsNew';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.style.cssText = 'position:fixed;z-index:14000;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    var box = document.createElement('div');
    box.style.cssText = 'max-width:520px;width:100%;max-height:80vh;overflow:auto;border-radius:18px;padding:18px;background:#10202f;color:#f3ead2;border:1px solid rgba(212,175,55,.5);box-shadow:0 16px 40px rgba(0,0,0,.5);font:600 .9rem/1.8 Tajawal,Arial,sans-serif';
    var head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:8px';
    var title = document.createElement('b');
    title.style.cssText = 'flex:1;font-size:1rem;color:#f4d58d';
    title.textContent = '📝 الجديد في الإصدار ' + (name || '');
    var x = document.createElement('button');
    x.type = 'button';
    x.setAttribute('aria-label', 'إغلاق');
    x.textContent = '×';
    x.style.cssText = 'border:0;border-radius:50%;width:30px;height:30px;background:rgba(255,255,255,.12);color:#fff;font-size:1rem;cursor:pointer';
    x.onclick = function () { ov.remove(); };
    head.appendChild(title); head.appendChild(x);
    var body = document.createElement('div');
    body.style.cssText = 'white-space:pre-wrap';
    body.textContent = txt;
    box.appendChild(head); box.appendChild(body);
    ov.appendChild(box);
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
  }
  window.rfqShowWhatsNew = showWhatsNew;

  function bindBanner(b) {
    var x = b.querySelector('.rfq-upd-x');
    if (x) x.onclick = function () {
      var last = loadLastCheck();
      dismissBanner((updateState && updateState.remoteName) || (last && last.name) || '');
    };
    var g = b.querySelector('button.rfq-upd-go');
    if (g) g.onclick = function () { startUpdateFlow(); };
    var w = b.querySelector('.rfq-upd-whats');
    if (w) w.onclick = function () {
      var last = loadLastCheck();
      showWhatsNew((updateState && updateState.notes) || (last && last.notes) || '', (updateState && updateState.remoteName) || (last && last.name) || '');
    };
  }

  function showBanner(name) {
    var b = $('rfqUpdBanner');
    var native = hasNativeUpdater();
    var btn = native
      ? '<button type="button" class="rfq-upd-go" style="flex:none;border:0;cursor:pointer;background:#f4d58d;color:#111;border-radius:11px;padding:8px 13px;font-weight:900;font-size:.84rem;font-family:inherit">⬇️ تحديث الآن</button>'
      : '<a class="rfq-upd-go" href="' + esc(downloadUrl()) + '" target="_blank" rel="noopener" style="flex:none;text-decoration:none;background:#f4d58d;color:#111;border-radius:11px;padding:8px 13px;font-weight:900;font-size:.84rem">⬇️ تحميل الآن</a>';
    var prog = '<div class="rfq-upd-prog" hidden style="margin-top:6px;font-weight:400;font-size:.74rem;line-height:1.5"><div class="rfq-upd-bar" style="height:6px;border-radius:99px;background:rgba(255,255,255,.15);overflow:hidden;margin-bottom:4px"><i style="display:block;height:100%;width:0;background:#f4d58d;transition:width .25s"></i></div><span class="rfq-upd-ptxt"></span></div>';
    var whats = '<button type="button" class="rfq-upd-whats" style="display:block;margin-top:6px;border:0;background:none;padding:0;color:#f4d58d;text-decoration:underline;font:700 .76rem Tajawal,Arial,sans-serif;cursor:pointer;text-align:right">📝 إيه الجديد في التحديث؟</button>';
    if (b) {
      var t = b.querySelector('.rfq-upd-t');
      if (t) t.innerHTML = '<div>يتوفر إصدار جديد ' + esc(name) + '</div>' + updateHint() + whats + prog;
      bindBanner(b);
      paintApkProgress();
      return;
    }
    b = document.createElement('div');
    b.id = 'rfqUpdBanner';
    b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;z-index:13000;top:calc(8px + env(safe-area-inset-top,0px));inset-inline:10px;margin:auto;max-width:560px;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:15px;border:1px solid rgba(212,175,55,.6);background:linear-gradient(135deg,rgba(20,42,48,.98),rgba(15,23,42,.98));color:#fff8df;font:700 .86rem/1.5 Tajawal,Arial,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.45)';
    b.innerHTML = '<span style="font-size:1.2rem">🚀</span><span class="rfq-upd-t" style="flex:1;min-width:0"><div>يتوفر إصدار جديد ' + esc(name) + '</div>' + updateHint() + whats + prog + '</span>' +
      btn +
      '<button type="button" class="rfq-upd-x" aria-label="إغلاق" style="flex:none;background:rgba(255,255,255,.12);border:0;color:#fff;border-radius:50%;width:30px;height:30px;font-size:1rem;cursor:pointer">×</button>';
    document.body.appendChild(b);
    bindBanner(b);
    paintApkProgress();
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
    return fetchVersionJson()
      .then(function (v) {
        var code = Number(v && v.versionCode) || 0;
        var name = String((v && v.versionName) || '');
        var has = code > APP_VERSION_CODE;
        updateState = { checking: false, ok: true, hasUpdate: has, remoteName: name, remoteCode: code, error: '', at: Date.now(), notes: latestNotes(String((v && v.notes) || ''), name) };
        setLastCheck({ at: updateState.at, code: code, name: name, has: has, notes: updateState.notes });
        if (has && manual !== false) {
          if (manual || !dismissedToday(name)) {
            if (manual) { try { localStorage.removeItem(LS_DISMISS); } catch (_) {} }
            showBanner(name);
          }
        }
        renderUpdateStatus();
        if (manual) {
          toast(has ? 'يوجد إصدار جديد ' + name : 'التطبيق محدّث', has ? (hasNativeUpdater() ? 'اضغط «تحديث الآن» — سيُنزَّل داخل التطبيق ويُثبَّت مباشرة.' : 'اضغط «تحميل الآن» للتحديث إلى أحدث نسخة.') : 'أنت على أحدث إصدار (' + APP_VERSION + ').');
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

  /* ===================== إشعارات: فحص + اختبار + ملخص أسبوعي ===================== */
  function diagRow(ok, label, detail, fix) {
    var icon = ok === true ? '✅' : ok === false ? '❌' : 'ℹ️';
    return '<div style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;font-size:.8rem;line-height:1.65"><span style="flex:none">' + icon + '</span><span><b>' + esc(label) + '</b>' + (detail ? ' — ' + esc(detail) : '') + (fix ? '<br><span style="opacity:.85">' + esc(fix) + '</span>' : '') + '</span></div>';
  }
  function supportsScheduledNotifs() {
    try { return ('Notification' in window) && typeof TimestampTrigger === 'function' && ('showTrigger' in Notification.prototype); } catch (_) { return false; }
  }
  function runNotificationDiagnostics() {
    var out = $('rfqNotifDiag');
    if (!out) return;
    out.innerHTML = '<div class="rs-sub">⏳ جارٍ فحص حالة الإشعارات…</div>';
    var rows = [];
    var ua = navigator.userAgent || '';
    var ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var standalone = false;
    try { standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (_) {}
    var nd = null;
    if (hasNative()) { try { nd = JSON.parse(window.RafiqNative.notifDiagnostics() || '{}') || {}; } catch (_) { nd = null; } }
    if (nd && nd.platform === 'android') {
      var man = String(nd.manufacturer || '').toLowerCase();
      rows.push(diagRow(nd.permission === 'granted', 'إذن الإشعارات', nd.permission === 'granted' ? 'مفعّل' : (nd.permission === 'denied' ? 'مرفوض' : 'لم يُطلب بعد'), nd.permission === 'granted' ? '' : 'اضغط «إعدادات الإشعارات» وفعّل إشعارات التطبيق.'));
      rows.push(diagRow(nd.notificationsEnabled !== false, 'إشعارات التطبيق في النظام', nd.notificationsEnabled !== false ? 'مسموحة' : 'مغلقة', nd.notificationsEnabled !== false ? '' : 'افتح «إعدادات الإشعارات» وفعّل السماح بالإشعارات.'));
      rows.push(diagRow(!nd.channelBlocked, 'قنوات الأذان والتنبيهات', nd.channelBlocked ? 'إحدى القنوات مكتومة' : 'تعمل', nd.channelBlocked ? 'من «إعدادات الإشعارات» فعّل قنوات الأذان والتنبيهات.' : ''));
      rows.push(diagRow(nd.exactAlarm !== false, 'المنبهات الدقيقة', nd.exactAlarm !== false ? 'مفعّلة' : 'متوقفة — قد تتأخر الإشعارات المجدولة', nd.exactAlarm !== false ? '' : 'اضغط «المنبهات الدقيقة» وفعّلها (سامسونج: المنبهات والتذكيرات).'));
      rows.push(diagRow(!nd.batteryOptimized, 'توفير البطارية', nd.batteryOptimized ? 'مفعّل — قد يمنع الإشعارات عند إغلاق التطبيق' : 'غير مقيّد', nd.batteryOptimized ? 'اضغط «إعدادات البطارية» واختر عدم التقييد / بدون قيود.' : ''));
      if (/xiaomi|redmi|poco/.test(man)) rows.push(diagRow(null, 'نصيحة شاومي', 'من إعدادات التطبيق: الإشعارات العائمة + القفل + «بدون قيود» للبطارية، وفعّل «التشغيل التلقائي».'));
      else if (/samsung/.test(man)) rows.push(diagRow(null, 'نصيحة سامسونج', 'من العناية بالجهاز: أخرج التطبيق من «النوم العميق» و«النوم» وفعّل المنبهات والتذكيرات.'));
      else if (/huawei|honor/.test(man)) rows.push(diagRow(null, 'نصيحة هواوي', 'من إعدادات التطبيق: التشغيل التلقائي، وإدارة البطارية «إدارة تلقائية» ثم إيقاف التوفير.'));
      else if (/oppo|realme|oneplus/.test(man)) rows.push(diagRow(null, 'نصيحة OPPO/Realme', 'فعّل التشغيل التلقائي، واسمح بالنشاط في الخلفية، واختر «بدون قيود» للبطارية.'));
      else if (/vivo/.test(man)) rows.push(diagRow(null, 'نصيحة Vivo', 'اسمح بالتشغيل في الخلفية من إدارة البطارية.'));
      var pj = Number(nd.pendingJobs) || 0;
      rows.push(diagRow(null, 'تنبيهات مجدولة قادمة', pj + ' تنبيه', pj ? 'ستعمل والتطبيق مغلق طالما المنبهات الدقيقة مفعّلة والبطارية غير مقيّدة.' : 'افتح التطبيق وأعد تفعيل الإشعارات من إعدادات الأذان.'));
      if (nd.canInstallApk === false) rows.push(diagRow(null, 'تثبيت التحديثات', 'السماح بتثبيت التطبيقات غير مفعّل', 'سيُطلب منك السماح تلقائيًا عند أول تحديث داخل التطبيق.'));
    } else {
      var perm = ('Notification' in window) ? Notification.permission : 'unsupported';
      rows.push(diagRow(perm === 'granted', 'إذن الإشعارات', perm === 'granted' ? 'مفعّل' : perm === 'denied' ? 'مرفوض' : perm === 'unsupported' ? 'المتصفح لا يدعم الإشعارات' : 'لم يُطلب بعد', perm === 'granted' ? '' : 'اضغط «إشعار تجريبي الآن» للسماح، أو فعّل الإشعارات من إعدادات الموقع/المتصفح.'));
      var swOk = ('serviceWorker' in navigator);
      var ctl = false; try { ctl = !!(navigator.serviceWorker && navigator.serviceWorker.controller); } catch (_) {}
      if (swOk) rows.push(diagRow(ctl, 'خدمة الخلفية (Service Worker)', ctl ? 'نشطة' : 'غير نشطة بعد', ctl ? '' : 'أعد تحميل الصفحة مرة، وتأكد أنك تستخدم https.'));
      else rows.push(diagRow(false, 'خدمة الخلفية', 'غير مدعومة في هذا المتصفح', 'استخدم Chrome أو تطبيق أندرويد.'));
      var sched = supportsScheduledNotifs();
      rows.push(diagRow(sched, 'جدولة إشعارات مع إغلاق التطبيق', sched ? 'مدعومة في هذا المتصفح' : 'غير مدعومة — الجدولة تحتاج Chrome على أندرويد أو تطبيق أندرويد', sched ? '' : 'على iPhone أو بعض المتصفحات قد لا يصل الأذان والتطبيق مغلق؛ تطبيق أندرويد هو الأكثر اعتمادية.'));
      rows.push(diagRow(standalone ? true : null, 'تثبيت التطبيق', standalone ? 'مثبّت على الجهاز' : 'يعمل من المتصفح', standalone ? '' : 'ثبّت التطبيق (إضافة إلى الشاشة الرئيسية) لتحسين الإشعارات والاستمرارية.'));
      if (ios) rows.push(diagRow(null, 'ملاحظة iPhone', 'إشعارات PWA على iPhone محدودة عند إغلاق التطبيق ولا تدعم الجدولة الكاملة.', 'إن أردت اعتمادية أعلى للأذان استخدم تطبيق أندرويد.'));
      var ns = notifSettings();
      rows.push(diagRow(null, 'الوضع الهادئ', ns.quietEnabled === true ? ('مفعّل من ' + (ns.quietStart || '23:30') + ' إلى ' + (ns.quietEnd || '05:00')) : 'غير مفعّل', 'الأذان لا يتأثر بالوضع الهادئ.'));
    }
    out.innerHTML = rows.join('');
  }

  function testNotificationNow() {
    if (hasNative()) {
      try {
        if (window.RafiqNative.notifPermission() !== 'granted') {
          try { window.RafiqNative.requestNotifPermission(); } catch (_) {}
          toast('الإشعارات غير مفعّلة', 'وافق على طلب الإذن ثم اضغط الاختبار مرة أخرى.');
          return;
        }
        window.RafiqNative.showNotificationEx('🔔 اختبار الإشعارات', 'إذا ظهر هذا الإشعار فالإشعارات الفورية تعمل الآن.', 'rafiq-test-now-' + Date.now(), false, '', '', '');
        toast('تم إرسال إشعار تجريبي', 'اسحب شريط الإشعارات لرؤيته.');
        return;
      } catch (_) {}
    }
    if (!('Notification' in window)) { toast('الإشعارات غير مدعومة', 'هذا المتصفح لا يدعم إشعارات النظام.'); return; }
    function fire() {
      var opts = { body: 'إذا ظهر هذا الإشعار فالإشعارات الفورية تعمل الآن.', tag: 'rafiq-test-now', dir: 'rtl', lang: 'ar', data: { testId: 'now-' + Date.now() } };
      var p;
      if ('serviceWorker' in navigator) p = navigator.serviceWorker.ready.then(function (reg) { return reg.showNotification('🔔 اختبار الإشعارات', opts); });
      else p = Promise.resolve(new Notification('🔔 اختبار الإشعارات', opts));
      Promise.resolve(p).then(function () { toast('تم إرسال إشعار تجريبي', 'لو ما وصلش، استخدم الفحص أعلاه.'); }).catch(function (e) { toast('تعذّر عرض الإشعار', (e && e.message) || 'تحقق من الإذن.'); });
    }
    if (Notification.permission === 'granted') fire();
    else if (Notification.permission === 'denied') toast('الإشعارات مرفوضة', 'فعّلها من إعدادات المتصفح/النظام.');
    else Notification.requestPermission().then(function (p) { if (p === 'granted') fire(); else toast('لم يُسمح بالإشعارات', ''); });
  }

  function testNotificationMinute() {
    if (hasNative()) {
      try {
        if (window.RafiqNative.notifPermission() !== 'granted') {
          try { window.RafiqNative.requestNotifPermission(); } catch (_) {}
          toast('الإشعارات غير مفعّلة', 'وافق على طلب الإذن ثم أعد المحاولة.');
          return;
        }
        var ok = window.RafiqNative.scheduleOne('rafiq-test-min-' + Date.now(), '⏱️ اختبار إشعار مجدول', 'إذا ظهر هذا الإشعار بعد دقيقة فجدولة التنبيهات تعمل.', Date.now() + 60000, false);
        if (!ok) { toast('تعذّر جدولة الاختبار', 'تحقق من إذن الإشعارات والمنبهات الدقيقة.'); return; }
        toast('⏱️ تم جدولة اختبار بعد دقيقة', 'تقدر تقفل التطبيق لاختبار وصوله في الخلفية.');
        return;
      } catch (_) {}
    }
    if (!supportsScheduledNotifs()) { toast('الجدولة غير مدعومة هنا', 'المتصفح لا يدعم إشعارات مجدولة مع الإغلاق. جرّب Chrome على أندرويد أو تطبيق أندرويد.'); return; }
    if (!('Notification' in window) || Notification.permission !== 'granted') { toast('فعّل الإذن أولًا', 'اضغط «إشعار تجريبي الآن» للسماح بالإشعارات.'); return; }
    navigator.serviceWorker.ready.then(function (reg) {
      return reg.showNotification('⏱️ اختبار إشعار مجدول', { body: 'إذا ظهر هذا الإشعار بعد دقيقة فجدولة التنبيهات تعمل.', tag: 'rafiq-test-min', dir: 'rtl', lang: 'ar', showTrigger: new TimestampTrigger(Date.now() + 60000), data: { testId: 'min-' + Date.now() } });
    }).then(function () { toast('⏱️ تم جدولة اختبار بعد دقيقة', 'تقدر تقفل التطبيق لو المتصفح يدعم الجدولة.'); }).catch(function (e) { toast('تعذّر جدولة الاختبار', (e && e.message) || ''); });
  }

  function dayKey(d) { return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  function readSWPrayed() {
    return new Promise(function (res) {
      try {
        var r = indexedDB.open('rm-sw-data', 1);
        r.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains('schedule')) db.createObjectStore('schedule');
          if (!db.objectStoreNames.contains('notified')) db.createObjectStore('notified');
        };
        r.onerror = function () { res({}); };
        r.onsuccess = function () {
          try {
            var db = r.result, map = {};
            if (!db.objectStoreNames.contains('notified')) { db.close(); res(map); return; }
            var tx = db.transaction('notified', 'readonly');
            var c = tx.objectStore('notified').openCursor();
            c.onsuccess = function () {
              var cur = c.result;
              if (!cur) { try { db.close(); } catch (_) {} res(map); return; }
              var k = String(cur.key || '');
              var m = /^prayed-(\d{8})-([a-z]+)$/.exec(k);
              if (m && cur.value) { (map[m[1]] = map[m[1]] || {})[m[2]] = true; }
              cur.continue();
            };
            c.onerror = function () { try { db.close(); } catch (_) {} res(map); };
          } catch (_) { try { r.result.close(); } catch (_2) {} res({}); }
        };
      } catch (_) { res({}); }
    });
  }
  function getWeeklyAdherence() {
    var keys = [], labels = [], now = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      keys.push(dayKey(d));
      labels.push(DAYS_AR[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1));
    }
    var nativeMap = {};
    if (hasNative()) { try { nativeMap = JSON.parse(window.RafiqNative.getPrayedLog(7) || '{}') || {}; } catch (_) { nativeMap = {}; } }
    return readSWPrayed().then(function (swMap) {
      var prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
      return keys.map(function (k, idx) {
        var set = {};
        [swMap[k], nativeMap[k]].forEach(function (o) { if (o) Object.keys(o).forEach(function (pk) { if (pk !== 'duha' && o[pk]) set[pk] = true; }); });
        var count = 0;
        prayers.forEach(function (p) { if (set[p]) count++; });
        return { key: k, label: labels[idx], count: count, total: 5 };
      });
    });
  }
  function showWeeklySummary() {
    var out = $('rfqWeeklyOut');
    if (!out) return;
    out.innerHTML = '<div class="rs-sub">جارٍ الحساب…</div>';
    getWeeklyAdherence().then(function (rows) {
      var total = 0, all = rows.length * 5;
      rows.forEach(function (r) { total += r.count; });
      var pct = all ? Math.round(total * 100 / all) : 0;
      out.innerHTML = rows.map(function (r) {
        return '<div class="rs-row" style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;font-size:.82rem"><span>' + esc(r.label) + '</span><span>' + (r.count ? '✅✅✅✅✅'.slice(0, r.count * 2) + ' ' : '') + r.count + '/5</span></div>';
      }).join('') + '<div class="rs-sub" style="margin-top:6px"><b>المجموع: ' + total + ' من ' + all + ' صلاة (' + pct + '%)</b><br>' + ((window.RFQ_MESSAGES && typeof window.RFQ_MESSAGES.weekly === "function") ? window.RFQ_MESSAGES.weekly(total, pct) : "استمر 🌿 كل صلاة خطوة قريبة من الله.") + '<br><span style="opacity:.75">يُحسب من زر «صليت ✅» في إشعارات التذكير خلال آخر 7 أيام.</span></div>';
    }).catch(function () { out.innerHTML = '<div class="rs-sub">تعذّر حساب الملخص.</div>'; });
  }

  /* ===================== نسخة احتياطية مشفّرة (تُحفظ في سحابة المستخدم) ===================== */
  function b64enc(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }
  function b64dec(str) {
    var s = atob(String(str || '')), b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }
  function deriveBackupKey(pass, salt, iter) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function backupSay(msg, err) {
    var st = $('rfqBkStatus');
    if (st) { st.textContent = msg; st.style.color = err ? '#fca5a5' : 'rgba(241,209,138,.95)'; }
  }
  function collectBackupData() {
    var d = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (!k || !/^(rm_|rfq_|rafiq_|khatma)/.test(k)) continue;
      if (k.indexOf('rfq_contest_session') === 0) continue;
      var v = localStorage.getItem(k);
      if (typeof v !== 'string' || v.length > 300000) continue;
      d[k] = v;
    }
    return d;
  }
  function applyBackupData(data) {
    var ok = 0;
    Object.keys(data).forEach(function (k) {
      if (!/^(rm_|rfq_|rafiq_|khatma)/.test(k)) return;
      if (k.indexOf('rfq_contest_session') === 0) return;
      var v = data[k];
      if (typeof v !== 'string' || v.length > 300000) return;
      if (k === 'rm_pq_location') {
        try {
          var loc = JSON.parse(v);
          if (!loc || typeof loc !== 'object' || Array.isArray(loc)) return;
          if (typeof loc.city === 'string') loc.city = loc.city.replace(/[<>"'&]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
          if (typeof loc.country === 'string') loc.country = loc.country.replace(/[<>"'&]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
          v = JSON.stringify(loc);
        } catch (_) { return; }
      }
      try { localStorage.setItem(k, v); ok++; } catch (_) {}
    });
    return ok;
  }
  function exportEncryptedBackup() {
    var passEl = $('rfqBkPass');
    var pass = passEl ? String(passEl.value || '') : '';
    if (pass.length < 4) { backupSay('اكتب كلمة مرور (4 أحرف على الأقل) لتشفير النسخة.', true); return; }
    if (!window.crypto || !crypto.subtle || !TextEncoder) { backupSay('التشفير غير متاح على هذا الجهاز.', true); return; }
    backupSay('جارٍ التشفير…');
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var plain = JSON.stringify({ app: 'rafiq-almuslim', kind: 'encrypted-backup', v: 1, date: new Date().toISOString(), data: collectBackupData() });
    deriveBackupKey(pass, salt, 200000).then(function (key) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(plain));
    }).then(function (ct) {
      var env = JSON.stringify({ app: 'rafiq-almuslim', kind: 'encrypted-backup', v: 1, enc: 'AES-GCM', kdf: 'PBKDF2-SHA256', iter: 200000, date: new Date().toISOString(), salt: b64enc(salt), iv: b64enc(iv), data: b64enc(ct) });
      var blob = new Blob([env], { type: 'application/json' });
      var name = 'rafiq-backup-' + todayKey() + '.rafiqbackup';
      var p = window.rfqSaveFile ? window.rfqSaveFile(blob, name, 'نسخة احتياطية مشفّرة') : Promise.resolve(false);
      return Promise.resolve(p).catch(function () { return false; }).then(function () {
        backupSay('✅ تم تجهيز الملف المشفّر (' + Math.max(1, Math.round(env.length / 1024)) + ' ك.ب). احفظه في السحابة أو الملفات. كلمة المرور غير محفوظة — احتفظ بها.');
      });
    }).catch(function (e) { backupSay('تعذّر التشفير: ' + ((e && e.message) || 'خطأ'), true); });
  }
  function importEncryptedBackup(file) {
    var passEl = $('rfqBkPass');
    var pass = passEl ? String(passEl.value || '') : '';
    if (!file) return;
    if (pass.length < 4) { backupSay('اكتب كلمة المرور المستخدمة عند إنشاء النسخة أولًا.', true); return; }
    if (file.size > 8 * 1024 * 1024) { backupSay('الملف أكبر من المتوقع.', true); return; }
    if (!window.crypto || !crypto.subtle) { backupSay('فك التشفير غير متاح على هذا الجهاز.', true); return; }
    backupSay('جارٍ فك التشفير…');
    var fr = new FileReader();
    fr.onerror = function () { backupSay('تعذّر قراءة الملف.', true); };
    fr.onload = function () {
      try {
        var env = JSON.parse(String(fr.result || ''));
        if (!env || env.app !== 'rafiq-almuslim' || env.kind !== 'encrypted-backup' || env.enc !== 'AES-GCM' || !env.salt || !env.iv || !env.data) throw new Error('bad');
        var iter = Math.max(100000, Math.min(600000, Number(env.iter) || 200000));
        deriveBackupKey(pass, b64dec(env.salt), iter).then(function (key) {
          return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64dec(env.iv) }, key, b64dec(env.data));
        }).then(function (pt) {
          var obj = JSON.parse(new TextDecoder().decode(pt));
          if (!obj || obj.app !== 'rafiq-almuslim' || !obj.data || typeof obj.data !== 'object') throw new Error('bad');
          if (!confirm('هتستبدل إعداداتك الحالية بالنسخة المشفّرة بتاريخ ' + String(obj.date || '').slice(0, 10) + '. متأكد؟')) { backupSay('أُلغيت الاستعادة.'); return; }
          var n = applyBackupData(obj.data);
          backupSay('✅ تمت الاستعادة (' + n + ' إعداد). جارٍ إعادة التشغيل…');
          setTimeout(function () { location.reload(); }, 500);
        }).catch(function () { backupSay('كلمة المرور غير صحيحة أو الملف تالف.', true); });
      } catch (_) { backupSay('الملف غير صالح أو غير مشفّر بهذه الصيغة.', true); }
    };
    fr.readAsText(file);
  }

  /* ===================== حقن قسم الإعدادات ===================== */
  function settingsSectionHtml() {
    var native = hasNativeUpdater();
    var updBtn = native
      ? '<button type="button" id="rfqUpdGo" class="rs-btn" hidden style="background:#f4d58d;color:#111;font-weight:900">⬇️ تحديث الآن</button>'
      : '<a id="rfqUpdGo" class="rs-btn" href="' + esc(downloadUrl()) + '" target="_blank" rel="noopener" hidden style="display:flex;align-items:center;justify-content:center;text-decoration:none;background:#f4d58d;color:#111;font-weight:900">⬇️ تحميل الآن</a>';
    var nativeBtns = '<button type="button" class="rs-btn rfq-native-only" id="rfqOpenNotifSet">🔔 إعدادات الإشعارات</button>' +
      '<button type="button" class="rs-btn rfq-native-only" id="rfqOpenBattSet">🔋 إعدادات البطارية</button>' +
      '<button type="button" class="rs-btn rfq-native-only" id="rfqOpenAlarmSet">⏰ المنبهات الدقيقة</button>';
    return '<details class="rs-sec" id="rfqExtrasSec"><summary>➕ التحديث والإشعارات والتقويم</summary><div class="rs-in">' +
      '<div class="rs-sub" style="margin-top:6px"><b>🔄 تحديث التطبيق</b><br><span id="rfqUpdStatus">الإصدار الحالي: ' + APP_VERSION + '</span></div>' +
      '<div class="rs-grid" style="margin-bottom:6px"><button type="button" class="rs-btn" id="rfqUpdCheck">🔍 تحقق من وجود تحديث</button>' + updBtn + '</div>' +
      '<div class="rs-grid" style="margin-bottom:10px"><button type="button" class="rs-btn full" id="rfqUpdWhats">📝 إيه الجديد في آخر إصدار؟</button></div>' +
      '<div class="rfq-upd-prog" hidden style="margin:4px 0 10px;font-size:.78rem;line-height:1.6"><div class="rfq-upd-bar" style="height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;margin-bottom:4px"><i style="display:block;height:100%;width:0;background:#f4d58d;transition:width .25s"></i></div><span class="rfq-upd-ptxt"></span></div>' +
      '<div class="rs-sub"><b>⏰ التنبيه قبل الأذان</b><br>اختار المدة اللي تحب يصلك فيها تذكير قبل الأذان.</div>' +
      '<div class="rs-grid" id="rfqPreAzanBtns" style="margin-bottom:12px">' +
      [5, 10, 15].map(function (m) { return '<button type="button" class="rs-btn" data-min="' + m + '">' + m + ' دقائق</button>'; }).join('') + '</div>' +
      '<div class="rs-sub"><b>🗓️ جدول المواقيت الشهري</b><br>جدول كامل للشهر مع إمكانية الطباعة أو المشاركة (يعمل بدون إنترنت).</div>' +
      '<div class="rs-grid" style="margin-bottom:12px"><button type="button" class="rs-btn full" id="rfqMonthOpen">🗓️ افتح جدول مواقيت الشهر</button></div>' +
      '<div class="rs-row" style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;font-size:.88rem"><span>🌙 تنبيه الإمساك والإفطار في رمضان</span><button type="button" class="rs-btn" id="rfqTglRamadan" style="padding:7px 12px"></button></div>' +
      '<div class="rs-row" style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;font-size:.88rem"><span>🕌 تذكير الصلاة على النبي يوم الجمعة</span><button type="button" class="rs-btn" id="rfqTglFriday" style="padding:7px 12px"></button></div>' +
      '<hr style="border:0;border-top:1px solid rgba(255,255,255,.12);margin:12px 0">' +
      '<div class="rs-sub"><b>🔔 فحص الإشعارات</b><br>اعرف سبب عدم وصول الإشعار: الإذن، توفير البطارية، المنبهات الدقيقة، أو دعم المتصفح. وجرّب إشعارًا فوريًا أو مجدولًا بعد دقيقة.</div>' +
      '<div class="rs-grid" style="margin-bottom:8px"><button type="button" class="rs-btn" id="rfqDiagRun">🩺 فحص حالة الإشعارات</button><button type="button" class="rs-btn" id="rfqNotifTestNow">🔔 إشعار تجريبي الآن</button><button type="button" class="rs-btn" id="rfqNotifTestMin">⏱️ إشعار بعد دقيقة</button>' + nativeBtns + '</div>' +
      '<div id="rfqNotifDiag" style="margin-bottom:10px"></div>' +
      '<div class="rs-grid" style="margin-bottom:6px"><button type="button" class="rs-btn full" id="rfqPushBtn">🔔 تشغيل إشعارات الخلفية (Web Push)</button></div>' +
      '<div id="rfqPushStatus" class="rs-sub" style="margin-bottom:8px;line-height:1.7"></div>' +
      '<hr style="border:0;border-top:1px solid rgba(255,255,255,.12);margin:12px 0">' +
      '<div class="rs-sub"><b>📊 ملخص الالتزام الأسبوعي</b><br>آخر 7 أيام من زر «صليت ✅» في إشعارات الصلاة.</div>' +
      '<div class="rs-grid" style="margin-bottom:8px"><button type="button" class="rs-btn full" id="rfqWeeklyRun">📊 عرض ملخص الأسبوع</button></div>' +
      '<div id="rfqWeeklyOut"></div>' +
      '<hr style="border:0;border-top:1px solid rgba(255,255,255,.12);margin:12px 0">' +
      '<div class="rs-sub"><b>☁️ نسخة احتياطية مشفّرة (سحابة)</b><br>تُشفَّر إعداداتك على جهازك بكلمة مرور قبل الحفظ. احفظ الملف في Google Drive أو iCloud أو الملفات، ثم استورده على أي جهاز آخر بنفس كلمة المرور. لا يُرفع شيء إلى أي خادم، وكلمة المرور لا تُحفظ.</div>' +
      '<input type="password" id="rfqBkPass" autocomplete="new-password" placeholder="كلمة مرور النسخة (4 أحرف على الأقل)" style="width:100%;box-sizing:border-box;margin:6px 0 8px;padding:10px 12px;border-radius:10px;border:1px solid rgba(212,175,55,.4);background:rgba(255,255,255,.06);color:inherit;font:inherit;text-align:right">' +
      '<div class="rs-grid" style="margin-bottom:6px"><button type="button" class="rs-btn" id="rfqBkExport">📤 إنشاء ملف مشفّر</button><button type="button" class="rs-btn" id="rfqBkImportBtn">📥 استعادة من ملف مشفّر</button></div>' +
      '<input type="file" id="rfqBkFile" accept=".rafiqbackup,.json,application/json" hidden>' +
      '<div id="rfqBkStatus" class="rs-sub" style="min-height:18px;line-height:1.6"></div>' +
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
    if (box.querySelector('#rfqExtrasSec')) { paintToggles(); paintApkProgress(); return; }
    var wrap = document.createElement('div');
    wrap.innerHTML = settingsSectionHtml();
    var sec = wrap.firstChild;
    var verEl = box.querySelector("#rsVer");
    if (verEl) box.insertBefore(sec, verEl); else box.appendChild(sec);
    $('rfqUpdCheck').addEventListener('click', function () { checkForUpdate(true); });
    var whatsBtn = $('rfqUpdWhats');
    if (whatsBtn) whatsBtn.addEventListener('click', function () {
      var last = loadLastCheck();
      var nm = (updateState && updateState.remoteName) || (last && last.name) || '';
      var nt = (updateState && updateState.notes) || (last && last.notes) || '';
      if (!nt) { toast('مفيش تفاصيل محفوظة', 'اضغط «تحقق من وجود تحديث» الأول.'); return; }
      showWhatsNew(nt, nm);
    });
    var updGo = $('rfqUpdGo');
    if (updGo && updGo.tagName === 'BUTTON') updGo.addEventListener('click', function () { startUpdateFlow(); });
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
    Array.prototype.forEach.call(sec.querySelectorAll('.rfq-native-only'), function (b) { b.style.display = hasNative() ? '' : 'none'; });
    $('rfqDiagRun').addEventListener('click', runNotificationDiagnostics);
    $('rfqNotifTestNow').addEventListener('click', testNotificationNow);
    $('rfqNotifTestMin').addEventListener('click', testNotificationMinute);
    if ($('rfqOpenNotifSet')) $('rfqOpenNotifSet').addEventListener('click', function () { try { window.RafiqNative.openNotificationSettings(); } catch (_) {} });
    if ($('rfqOpenBattSet')) $('rfqOpenBattSet').addEventListener('click', function () { try { window.RafiqNative.openBatterySettings(); } catch (_) {} });
    if ($('rfqOpenAlarmSet')) $('rfqOpenAlarmSet').addEventListener('click', function () { try { window.RafiqNative.openExactAlarmSettings(); } catch (_) {} });
    window.__rfqPaintPush = function (msg) { var b = $('rfqPushBtn'), st = $('rfqPushStatus'); if (st) st.textContent = msg || (window.RafiqWebPush ? window.RafiqWebPush.statusText() : ''); if (b && window.RafiqWebPush) { var on = window.RafiqWebPush.isOn(); b.textContent = on ? '✅ إشعارات الخلفية مفعّلة — اضغط لإعادة المزامنة' : '🔔 تشغيل إشعارات الخلفية (Web Push)'; } };
    if ($('rfqPushBtn')) $('rfqPushBtn').addEventListener('click', function () { var self = this; try { self.disabled = true; } catch (_) {} window.__rfqPaintPush('جارٍ التشغيل…'); Promise.resolve(window.RafiqWebPush && window.RafiqWebPush.subscribe()).then(function (r) { try { self.disabled = false; } catch (_) {} if (r && r.ok) window.__rfqPaintPush('✅ تم تشغيل إشعارات الخلفية (' + (r.jobs || 0) + ' تنبيهًا مجدولًا).'); else window.__rfqPaintPush('تعذّر التشغيل: ' + ((r && r.reason) || 'حاول مرة أخرى')); }).catch(function () { try { self.disabled = false; } catch (_) {} window.__rfqPaintPush('تعذّر التشغيل — حاول مرة أخرى.'); }); });
    try { if (window.__rfqPaintPush) window.__rfqPaintPush(); } catch (_) {}
    $('rfqWeeklyRun').addEventListener('click', showWeeklySummary);
    $('rfqBkExport').addEventListener('click', exportEncryptedBackup);
    $('rfqBkImportBtn').addEventListener('click', function () { var f = $('rfqBkFile'); if (f) { f.value = ''; f.click(); } });
    $('rfqBkFile').addEventListener('change', function () { importEncryptedBackup(this.files && this.files[0]); });
    paintToggles();
    paintApkProgress();
    setTimeout(function () { try { runNotificationDiagnostics(); } catch (_) {} try { if (window.__rfqPaintPush) window.__rfqPaintPush(); } catch (_) {} }, 60);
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
    window.__rfqApkProgress = onApkProgress;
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
