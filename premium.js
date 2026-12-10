/* كنوز رفيق — منطق الصفحة: الرقية، الأربعون النووية، القضاء، وضع المسجد */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var qs = function (s, r) { return (r || document).querySelector(s); };
  var qsa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ================= tabs ================= */
  var TABS = ['ruqyah', 'hadith', 'qada', 'mosque'];
  function showTab(name, noScroll) {
    if (TABS.indexOf(name) < 0) name = 'ruqyah';
    qsa('.tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === name); });
    TABS.forEach(function (t) { $('p-' + t).classList.toggle('on', t === name); });
    try { history.replaceState(null, '', '#' + name); } catch (e) {}
    if (!noScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  qsa('.tab').forEach(function (b) {
    b.addEventListener('click', function () { showTab(b.getAttribute('data-tab')); });
  });
  window.addEventListener('hashchange', function () { showTab((location.hash || '').replace('#', ''), true); });

  /* ================= الرقية ================= */
  var RQ = window.RFQ_RUQYAH || [];
  var RQ_KEY = 'rfq_ruqyah_v1';
  var rqDone = load(RQ_KEY, []);
  if (!Array.isArray(rqDone)) rqDone = [];

  function rqRender() {
    var host = $('rqList'); if (!host) return;
    host.innerHTML = RQ.map(function (sec, i) {
      var done = rqDone.indexOf(i) > -1;
      var ayahCount = sec.parts.reduce(function (n, p) { return n + p.ayahs.length; }, 0);
      var body = sec.parts.map(function (p) {
        return '<div class="surah-tag">' + esc(p.su) + '</div>' + p.ayahs.map(function (a) {
          return '<div class="ayah">' + esc(a[1]) + ' <span class="num">' + Number(a[0]) + '</span></div>';
        }).join('');
      }).join('');
      return '<div class="rq-sec' + (done ? ' done' : '') + '" data-i="' + i + '">' +
        '<button class="rq-h" data-rq="toggle"><span class="n">' + Number(i + 1) + '</span>' +
        '<span>' + esc(sec.title) + '</span>' +
        '<span class="chk">' + (done ? '✓ مقروء' : Number(ayahCount) + ' آية') + '</span></button>' +
        '<div class="rq-b">' + body +
        '<button class="btn sm ' + (done ? 'ghost' : 'green') + '" data-rq="done" style="margin-top:8px">' +
        (done ? 'إلغاء علامة القراءة' : '✓ تمّت القراءة') + '</button></div></div>';
    }).join('');
  }
  function rqProgress() {
    var n = rqDone.length, pct = RQ.length ? Math.round(n / RQ.length * 100) : 0;
    var ring = $('rqRing'), p = $('rqPct');
    if (ring) ring.style.setProperty('--p', pct);
    if (p) p.textContent = pct + '%';
  }
  function rqToggleSection(el) {
    var sec = el.closest('.rq-sec'); if (!sec) return;
    var open = sec.classList.contains('open');
    sec.classList.toggle('open', !open);
    if (!open) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function rqMark(el) {
    var sec = el.closest('.rq-sec'); if (!sec) return;
    var i = Number(sec.getAttribute('data-i'));
    var at = rqDone.indexOf(i);
    if (at > -1) rqDone.splice(at, 1); else { rqDone.push(i); vibrate(20); }
    save(RQ_KEY, rqDone);
    rqRender(); rqProgress();
    var again = qs('.rq-sec[data-i="' + i + '"]');
    if (again) again.classList.add('open');
  }
  qs('#rqList').addEventListener('click', function (e) {
    var t = e.target.closest('[data-rq]'); if (!t) return;
    var act = t.getAttribute('data-rq');
    if (act === 'toggle') rqToggleSection(t);
    else if (act === 'done') rqMark(t);
  });
  $('rqStart').addEventListener('click', function () {
    var next = 0;
    for (var i = 0; i < RQ.length; i++) { if (rqDone.indexOf(i) < 0) { next = i; break; } }
    var sec = qs('.rq-sec[data-i="' + next + '"]');
    if (!sec) return;
    sec.classList.add('open');
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('تابع من القسم رقم ' + Number(next + 1));
  });
  $('rqReset').addEventListener('click', function () {
    if (!rqDone.length) { toast('لا توجد علامات بعد'); return; }
    if (!confirm('هل تريد إزالة كل علامات القراءة؟')) return;
    rqDone = []; save(RQ_KEY, rqDone); rqRender(); rqProgress(); toast('تمت إعادة الضبط');
  });

  /* ================= الأربعون النووية ================= */
  var NAW = window.RFQ_NAWAWI40 || [];
  var NAW_BM = 'rfq_nawawi_bm_v1', NAW_READ = 'rfq_nawawi_read_v1';
  var bm = load(NAW_BM, []); if (!Array.isArray(bm)) bm = [];
  var read = load(NAW_READ, []); if (!Array.isArray(read)) read = [];
  var hOpenIdx = 0, hFontStep = 1;

  function hCount() {
    var el = $('hCount');
    if (el) el.textContent = Number(read.length) + ' / ' + Number(NAW.length);
  }
  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function hRender(filter) {
    var host = $('hList'); if (!host) return;
    var raw = (filter || '').trim();
    var f = norm(raw);
    var rows = NAW.filter(function (h) {
      return !f || norm(h[1]).indexOf(f) > -1 || String(h[0]) === raw;
    });
    if (!rows.length) { host.innerHTML = '<div class="card"><p class="muted" style="margin:0">لا نتائج. جرّب كلمة أخرى.</p></div>'; return; }
    host.innerHTML = rows.map(function (h) {
      var idx = NAW.indexOf(h);
      return '<button class="h-card" data-h="' + idx + '">' +
        '<span class="n">' + Number(h[0]) + '</span>' +
        '<span class="t">' + esc(String(h[1]).slice(0, 170)) + '</span>' +
        (bm.indexOf(idx) > -1 ? '<span class="star">★</span>' : '') + '</button>';
    }).join('');
  }
  function hOpen(idx) {
    var h = NAW[idx]; if (!h) return;
    hOpenIdx = idx;
    $('mTitle').textContent = 'الحديث رقم ' + Number(h[0]);
    $('mTag').textContent = 'الأربعون النووية';
    var body = $('mBody');
    body.className = 'body' + (hFontStep > 1 ? ' big' : hFontStep < 1 ? ' small' : '');
    body.textContent = h[1];
    var star = $('mStar');
    star.textContent = bm.indexOf(idx) > -1 ? '★ محفوظ' : '☆ حفظ';
    $('modal').classList.add('show');
    $('modal').setAttribute('aria-hidden', 'false');
    if (read.indexOf(idx) < 0) { read.push(idx); save(NAW_READ, read); hCount(); }
  }
  function hClose() { $('modal').classList.remove('show'); $('modal').setAttribute('aria-hidden', 'true'); }

  qs('#hList').addEventListener('click', function (e) {
    var t = e.target.closest('[data-h]'); if (!t) return;
    hOpen(Number(t.getAttribute('data-h')));
  });
  $('hSearch').addEventListener('input', function (e) { hRender(e.target.value); });
  $('hFont').addEventListener('click', function () {
    hFontStep = hFontStep === 2 ? 0 : hFontStep + 1;
    $('mBody').className = 'body' + (hFontStep === 2 ? ' big' : hFontStep === 0 ? ' small' : '');
    toast(hFontStep === 2 ? 'خط أكبر' : hFontStep === 0 ? 'خط أصغر' : 'خط عادي');
  });
  $('mStar').addEventListener('click', function () {
    var at = bm.indexOf(hOpenIdx);
    if (at > -1) bm.splice(at, 1); else bm.push(hOpenIdx);
    save(NAW_BM, bm);
    this.textContent = at > -1 ? '☆ حفظ' : '★ محفوظ';
    toast(at > -1 ? 'أُزيل من المحفوظات' : 'حُفظ الحديث');
    hRender($('hSearch').value);
  });
  $('mShare').addEventListener('click', function () {
    var h = NAW[hOpenIdx];
    var text = 'قال رسول الله ﷺ:\n' + h[1] + '\n\n— الأربعون النووية، حديث ' + Number(h[0]) + '\nرفيق المسلم';
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('تم نسخ الحديث'); });
    else toast('المشاركة غير متاحة هنا');
  });
  $('mSize').addEventListener('click', function () { $('hFont').click(); });
  $('mClose').addEventListener('click', hClose);
  $('modal').addEventListener('click', function (e) { if (e.target === this) hClose(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { hClose(); if ($('mosque').classList.contains('show')) mosqueClose(); } });

  function hDaily() {
    if (!NAW.length) return;
    var d = new Date();
    var start = new Date(d.getFullYear(), 0, 0);
    var day = Math.floor((d - start) / 86400000);
    var idx = day % NAW.length;
    var h = NAW[idx];
    $('hDaily').textContent = String(h[1]).slice(0, 230) + '…';
    $('hDayNum').textContent = 'رقم ' + Number(h[0]);
    $('hDailyOpen').onclick = function () { hOpen(idx); };
  }

  /* ================= القضاء ================= */
  var QKEY = 'rfq_qada_v1';
  var PRAYERS = [
    { k: 'fajr', n: 'الفجر', s: 'ركعتان' },
    { k: 'dhuhr', n: 'الظهر', s: 'أربع ركعات' },
    { k: 'asr', n: 'العصر', s: 'أربع ركعات' },
    { k: 'maghrib', n: 'المغرب', s: 'ثلاث ركعات' },
    { k: 'isha', n: 'العشاء', s: 'أربع ركعات' }
  ];
  var q = load(QKEY, null);
  if (!q || typeof q !== 'object') q = {};
  PRAYERS.forEach(function (p) { q[p.k] = Math.max(0, parseInt(q[p.k], 10) || 0); });
  q.fast = Math.max(0, parseInt(q.fast, 10) || 0);
  q.done = Math.max(0, parseInt(q.done, 10) || 0);
  q.plan = Math.min(40, Math.max(1, parseInt(q.plan, 10) || 10));

  function qTotal() {
    return PRAYERS.reduce(function (n, p) { return n + q[p.k]; }, 0) + q.fast;
  }
  function qSave() { save(QKEY, q); }
  function qRender() {
    var host = $('qList'); if (!host) return;
    host.innerHTML = PRAYERS.map(function (p) {
      return '<div class="q-row"><div class="q-name">' + p.n + '<small>' + p.s + '</small></div>' +
        '<div class="stepper"><button data-q="' + p.k + '" data-d="-1">−</button><b>' + Number(q[p.k]) + '</b>' +
        '<button data-q="' + p.k + '" data-d="1">+</button></div></div>';
    }).join('');
    $('qFast').textContent = Number(q.fast);
    $('qPlanN').textContent = Number(q.plan);
    $('qDone').textContent = Number(q.done);
    var total = qTotal();
    $('qTotal').textContent = Number(total);
    var all = total + q.done;
    var pct = all ? Math.round(q.done / all * 100) : 0;
    $('qRing').style.setProperty('--p', pct);
    $('qPct').textContent = pct + '%';
    var days = total ? Math.ceil(total / q.plan) : 0;
    $('qDays').textContent = total ? Number(days) : '—';
    var eta = $('qEta');
    if (!total) { eta.textContent = 'لا متبقي — تقبّل الله منك.'; }
    else {
      var end = new Date(Date.now() + days * 86400000);
      var ds = end.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
      eta.textContent = 'بمعدل ' + Number(q.plan) + ' في اليوم تنتهي في ' + ds + ' (حوالي ' + Number(days) + ' يومًا).';
    }
  }
  qs('#qList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-q]'); if (!b) return;
    var k = b.getAttribute('data-q'), d = Number(b.getAttribute('data-d'));
    q[k] = Math.max(0, q[k] + d);
    qSave(); qRender();
    if (d > 0) vibrate(12);
  });
  qsa('[data-fast]').forEach(function (b) {
    b.addEventListener('click', function () {
      q.fast = Math.max(0, q.fast + Number(b.getAttribute('data-fast')));
      qSave(); qRender();
    });
  });
  qsa('[data-plan]').forEach(function (b) {
    b.addEventListener('click', function () {
      q.plan = Math.min(40, Math.max(1, q.plan + Number(b.getAttribute('data-plan'))));
      qSave(); qRender();
    });
  });
  $('qPay').addEventListener('click', function () {
    var left = q.plan;
    var total = qTotal();
    if (!total) { toast('لا متبقي — الحمد لله'); return; }
    var paid = 0;
    PRAYERS.forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(q[p.k], left);
      q[p.k] -= take; left -= take; paid += take;
    });
    if (left > 0 && q.fast > 0) {
      var take2 = Math.min(q.fast, left);
      q.fast -= take2; left -= take2; paid += take2;
    }
    q.done += paid;
    qSave(); qRender(); vibrate(30);
    toast(paid ? 'قضيت ' + Number(paid) + ' — تقبّل الله منك' : 'لا شيء لقضائه اليوم');
  });
  $('qAdd').addEventListener('click', function () {
    PRAYERS.forEach(function (p) { q[p.k] += 1; });
    qSave(); qRender(); toast('أُضيفت صلاة فائتة لكل وقت');
  });
  $('qClear').addEventListener('click', function () {
    if (!confirm('تصفير العدّاد بالكامل؟')) return;
    PRAYERS.forEach(function (p) { q[p.k] = 0; });
    q.fast = 0; q.done = 0;
    qSave(); qRender(); toast('تم التصفير');
  });

  /* ================= وضع المسجد ================= */
  var tapCount = 0, tapTarget = 33, clockTimer = null, nextTimer = null;
  var SB_KEY = 'rfq_mosque_count';
  tapCount = Math.max(0, parseInt(load(SB_KEY, 0), 10) || 0);

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function clockText() {
    var d = new Date();
    return two(d.getHours()) + ':' + two(d.getMinutes());
  }
  function hijriText(d) {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
        day: 'numeric', month: 'long', year: 'numeric'
      }).format(d);
    } catch (e) { return ''; }
  }
  function gregText(d) {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return d.toDateString(); }
  }
  function nextPrayer() {
    var order = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    var names = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
    var cache = null;
    try { cache = JSON.parse(localStorage.getItem('rm_pq_times_cache') || 'null'); } catch (e) {}
    var t = cache && cache.t; if (!t) return null;
    var now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
    for (var i = 0; i < order.length; i++) {
      var hm = String(t[order[i]] || '').split(':'); if (hm.length < 2) continue;
      var m = Number(hm[0]) * 60 + Number(hm[1]);
      if (m > mins) return { name: names[order[i]], inMin: m - mins, at: String(t[order[i]]) };
    }
    var f = String(t.fajr || '05:00').split(':');
    var fm = (Number(f[0]) * 60 + Number(f[1])) + 1440;
    return { name: 'الفجر', inMin: fm - mins, at: String(t.fajr), tomorrow: true };
  }
  function mosqueTick() {
    var now = new Date();
    $('mClock').textContent = clockText();
    $('mDate').textContent = gregText(now) + ' • ' + hijriText(now);
    var n = nextPrayer();
    if (n) {
      var h = Math.floor(n.inMin / 60), m = n.inMin % 60;
      $('mNext').innerHTML = 'الصلاة القادمة: <b>' + n.name + '</b> — بعد ' +
        (h > 0 ? Number(h) + ' س ' : '') + Number(m) + ' د' + (n.tomorrow ? ' (غدًا)' : '') +
        ' <span style="opacity:.6">· ' + n.at + '</span>';
    } else {
      $('mNext').textContent = 'افتح صفحة المواقيت مرة واحدة ليظهر العدّاد التنازلي.';
    }
  }
  function mosqueOpen() {
    $('mosque').classList.add('show');
    document.body.style.overflow = 'hidden';
    mosqueTick();
    clockTimer = setInterval(mosqueTick, 1000);
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { window.__rfqWake = l; }).catch(function () {}); } catch (e) {}
  }
  function mosqueClose() {
    $('mosque').classList.remove('show');
    document.body.style.overflow = '';
    clearInterval(clockTimer);
    try { if (window.__rfqWake) { window.__rfqWake.release(); window.__rfqWake = null; } } catch (e) {}
  }
  $('mOpen').addEventListener('click', mosqueOpen);
  $('mExit').addEventListener('click', mosqueClose);
  $('mSilent').addEventListener('click', function () {
    toast('اضبط هاتفك على الصامت — وضع المسجد يذكّرك فقط.');
  });
  function renderCount() {
    $('mCount').textContent = Number(tapCount) + (tapTarget ? ' / ' + Number(tapTarget) : '');
  }
  $('mTap').addEventListener('click', function () {
    tapCount++;
    save(SB_KEY, tapCount);
    renderCount();
    vibrate(tapCount % 33 === 0 ? 60 : 10);
    if (tapTarget && tapCount % tapTarget === 0) {
      vibrate([60, 40, 60]);
      toast(tapTarget === 99 ? 'أتممت 99 — تقبّل الله' : 'أتممت 33 — تقبّل الله');
    }
  });
  qsa('#mPresets button').forEach(function (b) {
    b.addEventListener('click', function () {
      qsa('#mPresets button').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      tapTarget = Number(b.getAttribute('data-p')) || 0;
      renderCount();
    });
  });
  qsa('[data-preset]').forEach(function (b) {
    b.addEventListener('click', function () {
      tapCount = 0; save(SB_KEY, 0);
      tapTarget = Number(b.getAttribute('data-preset')) || 0;
      renderCount(); toast('العدّاد جاهز — افتح وضع المسجد');
    });
  });

  /* ================= init ================= */
  rqRender(); rqProgress();
  hRender(''); hCount(); hDaily();
  qRender();
  renderCount();
  showTab((location.hash || '').replace('#', ''), true);
})();
