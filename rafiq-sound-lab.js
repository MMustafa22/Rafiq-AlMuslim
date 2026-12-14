/* رفيق المسلم — معمل الأصوات
   يسمعك كل صوت (الأذان، الإقامة، التسبيحة) قبل ما تعتمد عليه،
   ويعرض مدة الملف ونقطة بداية الإقامة مع مقارنة «قبل / بعد». */
(function () {
  'use strict';

  var IKEY = 'rfq_iqama_start_sec';
  var TASBIH = 'audio/tasbih/subhanallah.mp3';
  var IQAMA = 'audio/iqama/iqama.mp3';
  var cur = null;
  var curId = '';
  var durations = {};

  function num(v, d) { v = parseFloat(v); return isFinite(v) ? v : d; }

  function getStart() {
    var v = num(localStorage.getItem(IKEY), 0);
    if (v < 0 || v > 30) v = 0;
    return Math.round(v * 10) / 10;
  }

  function setStart(v) {
    v = Math.max(0, Math.min(30, Math.round(v * 10) / 10));
    try { localStorage.setItem(IKEY, String(v)); } catch (e) {}
    return v;
  }

  function adhanUrl() {
    try {
      if (window.rfqAdhanVoice && typeof window.rfqAdhanVoice.url === 'function') return window.rfqAdhanVoice.url(false);
    } catch (e) {}
    return null;
  }

  function adhanName() {
    try {
      if (window.rfqAdhanVoice && typeof window.rfqAdhanVoice.name === 'function') return window.rfqAdhanVoice.name(false);
    } catch (e) {}
    return 'المؤذن المختار';
  }

  function srcOf(kind) {
    if (kind === 'adhan') return adhanUrl();
    if (kind === 'iqama') return IQAMA;
    if (kind === 'tasbih') return TASBIH;
    return null;
  }

  function fmtDur(s) {
    if (!isFinite(s) || s <= 0) return '—';
    var m = Math.floor(s / 60);
    var r = Math.round(s - m * 60);
    if (r === 60) { m++; r = 0; }
    return m + ':' + String(r).padStart(2, '0');
  }

  function mark(kind) {
    var box = document.getElementById('rsSoundLab');
    if (!box) return;
    box.querySelectorAll('[data-lab-play]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-lab-play') === kind);
      b.textContent = b.getAttribute('data-lab-play') === kind ? '⏹ إيقاف' : '▶ تشغيل';
    });
  }

  function stop() {
    if (cur) {
      try { cur.pause(); } catch (e) {}
      try { cur.src = ''; } catch (e) {}
    }
    cur = null;
    curId = '';
    mark('');
  }

  function play(kind, fromSec) {
    var src = srcOf(kind);
    if (!src) {
      if (window.showInAppToast) window.showInAppToast('⚠️ لا يوجد ملف', 'اختر مؤذنًا من إعدادات الصوت أولًا', '🔊');
      return;
    }
    var wasOpen = curId === kind;
    stop();
    if (wasOpen && fromSec == null) return;

    var a = new Audio(src);
    a.preload = 'auto';
    a.volume = 0.95;
    cur = a;
    curId = kind;
    mark(kind);

    var start = Math.max(0, num(fromSec, 0));
    a.addEventListener('loadedmetadata', function () {
      durations[kind] = a.duration;
      paintDur(kind, a.duration);
      try {
        if (start > 0 && start < a.duration - 1) a.currentTime = start;
      } catch (e) {}
      a.play().catch(function () {
        stop();
        if (window.showInAppToast) window.showInAppToast('⚠️ تعذّر التشغيل', 'اضغط زر التشغيل مرة أخرى', '🔊');
      });
    }, { once: true });
    a.addEventListener('error', function () {
      stop();
      paintDur(kind, 0);
      if (window.showInAppToast) window.showInAppToast('⚠️ الملف غير متاح', 'حمّل الصوت من إعدادات الصوت أو تأكد من الإنترنت', '🔊');
    }, { once: true });
    a.addEventListener('ended', function () { stop(); }, { once: true });
  }

  function paintDur(kind, d) {
    var el = document.getElementById('rslDur_' + kind);
    if (el) el.textContent = fmtDur(d);
  }

  function scan() {
    ['adhan', 'iqama', 'tasbih'].forEach(function (kind) {
      if (durations[kind]) { paintDur(kind, durations[kind]); return; }
      var src = srcOf(kind);
      if (!src) return;
      var a = new Audio();
      a.preload = 'metadata';
      a.addEventListener('loadedmetadata', function () {
        durations[kind] = a.duration;
        paintDur(kind, a.duration);
        try { a.src = ''; } catch (e) {}
      }, { once: true });
      a.src = src;
    });
    var s = document.getElementById('rslStart');
    if (s) s.textContent = getStart().toFixed(1) + ' ث';
  }

  function row(kind, icon, title, sub) {
    return '<div class="rs-lab-row"><div><b>' + icon + ' ' + title + '</b><small id="rslSub_' + kind + '">' + sub + '</small></div>' +
      '<div class="rs-lab-side"><b class="rs-lab-dur" id="rslDur_' + kind + '">—</b>' +
      '<button type="button" class="rs-lab-play" data-rs="click" data-rs-a="lab" data-lab="play" data-lab-play="' + kind + '">▶ تشغيل</button></div></div>';
  }

  window.rfqSoundLabHtml = function () {
    var start = getStart().toFixed(1);
    return '<div class="rs-lab" id="rsSoundLab">' +
      '<div class="rs-sub">اسمع كل صوت هنا قبل النشر. المدة بتظهر بعد تحميل الملف. أي تعديل للبداية بيتحفظ على الجهاز وبيتطبق على الإقامة الحقيقية.</div>' +
      row('adhan', '🕌', 'الأذان', adhanName()) +
      row('iqama', '📢', 'الإقامة', 'قد قامت الصلاة — ملف ٢٥ ثانية') +
      row('tasbih', '📿', 'التسبيحة', 'سبحان الله قبل الصلاة') +
      '<div class="rs-lab-trim"><div class="rs-row"><span>✂️ بداية الإقامة من الثانية</span>' +
      '<div class="rs-step"><button type="button" data-rs="click" data-rs-a="lab" data-lab="dec">−</button>' +
      '<b id="rslStart">' + start + ' ث</b>' +
      '<button type="button" data-rs="click" data-rs-a="lab" data-lab="inc">+</button></div></div>' +
      '<div class="rs-grid"><button type="button" class="rs-btn" data-rs="click" data-rs-a="lab" data-lab="before">▶ من الأول (0)</button>' +
      '<button type="button" class="rs-btn" data-rs="click" data-rs-a="lab" data-lab="after">▶ من البداية المحفوظة</button></div>' +
      '<div class="rs-sub" style="margin:8px 0 0">«قبل» = من أول الملف. «بعد» = من نقطة البداية اللي ظبطتها. لو بداية «قد قامت الصلاة» مقطوعة، زوّد الفرق ٠٫٢ ثانية وجرّب تاني.</div></div></div>';
  };

  window.rfqSoundLabScan = function () { setTimeout(scan, 120); };

  window.rfqSoundLab = function (el) {
    var a = el.getAttribute('data-lab');
    if (a === 'play') play(el.getAttribute('data-lab-play'), null);
    else if (a === 'dec' || a === 'inc') {
      var v = setStart(getStart() + (a === 'inc' ? 0.2 : -0.2));
      var s = document.getElementById('rslStart');
      if (s) s.textContent = v.toFixed(1) + ' ث';
    } else if (a === 'before') play('iqama', 0);
    else if (a === 'after') play('iqama', getStart());
  };

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
  });
})();
