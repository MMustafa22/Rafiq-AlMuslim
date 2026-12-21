/* تصحيح التلاوة — يسمع قراءتك ويقارنها بنص المصحف كلمة بكلمة */
(function () {
  'use strict';

  var Q = window.RFQ_QURAN_TEXT || [];
  var $ = function (id) { return document.getElementById(id); };

  /* ===== الوضع النهاري / الليلي: نفس قرار المستخدم من الإعدادات ===== */
  function applyTheme(mode) {
    try { document.documentElement.setAttribute('data-rafiq-theme', mode === 'light' ? 'light' : 'dark'); } catch (e) {}
  }
  try { applyTheme(localStorage.getItem('rm_theme') === 'light' ? 'light' : 'dark'); } catch (e) { applyTheme('dark'); }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin) return;
    var d = e.data;
    if (d && d.type === 'rafiq:theme' && d.mode) applyTheme(d.mode);
  });
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  /* أندرويد WebView (نسخة APK) ما بيدعمش Web Speech، فبنستخدم محرّك النظام عبر RafiqNative */
  var NATIVE = !!(window.RafiqNative && typeof window.RafiqNative.startVoice === 'function');
  /* تطبيق iPhone المثبّت على الشاشة الرئيسية لا يدعم SpeechRecognition — نستخدم التسميع الذاتي ونوضّح السبب */
  var IOS_NO_VOICE = !!(window.RFQ_IOS_PWA && !NATIVE);
  var CAN_VOICE = !!(SR || NATIVE) && !IOS_NO_VOICE;
  var statsKey = 'rfq_tilawa_v1';

  var st = {
    s: 0, a: 1, mode: '5', hidden: false, listening: false, one: null,
    manualStop: false, selfMode: !CAN_VOICE, marked: {}, rec: null, finalText: '', chunks: [], restarts: 0, startFails: 0, lastPartial: ''
  };

  function toast(msg) {
    var t = $('swToast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2300);
  }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ===== تطبيع النص العربي: تجاهل التشكيل وأشكال الحروف ===== */
  var DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  function normWord(w) {
    return String(w || '')
      .replace(DIAC, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0626/g, '\u064A')
      .replace(/[^\u0621-\u064A]/g, '');
  }
  function lev(a, b) {
    var n = a.length, m = b.length;
    if (!n) return m;
    if (!m) return n;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= m; j++) prev[j] = j;
    for (i = 1; i <= n; i++) {
      cur[0] = i;
      for (j = 1; j <= m; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      prev = cur; cur = [];
    }
    return prev[m];
  }
  function sim(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    var d = lev(a, b), len = Math.max(a.length, b.length);
    return Math.max(0, 1 - d / len);
  }

  /* ===== محاذاة كلمات المتوقع مع كلمات المسموع ===== */
  function align(exp, got) {
    var n = exp.length, m = got.length, GAP = 0.85;
    var dp = [], i, j;
    for (i = 0; i <= n; i++) { dp[i] = []; for (j = 0; j <= m; j++) dp[i][j] = 0; }
    for (i = 1; i <= n; i++) dp[i][0] = i * GAP;
    for (j = 1; j <= m; j++) dp[0][j] = j * GAP;
    for (i = 1; i <= n; i++) {
      for (j = 1; j <= m; j++) {
        var s = sim(exp[i - 1], got[j - 1]);
        var sub = dp[i - 1][j - 1] + (1 - s);
        var del = dp[i - 1][j] + GAP;
        var ins = dp[i][j - 1] + GAP;
        dp[i][j] = Math.min(sub, del, ins);
      }
    }
    var map = new Array(n); for (i = 0; i < n; i++) map[i] = null;
    i = n; j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0) {
        var s2 = sim(exp[i - 1], got[j - 1]);
        if (Math.abs(dp[i][j] - (dp[i - 1][j - 1] + (1 - s2))) < 1e-9) {
          map[i - 1] = { j: j - 1, sim: s2, spoken: got[j - 1] };
          i--; j--; continue;
        }
      }
      if (i > 0 && Math.abs(dp[i][j] - (dp[i - 1][j] + GAP)) < 1e-9) { i--; continue; }
      j--;
    }
    return map;
  }

  /* ===== نطاق التلاوة: 5 آيات / صفحة / صفحتان / ربع حزب ===== */
  var PK = window.RFQ_PAGE_KEYS || [];
  var ORD = [], POS = {}, PAGE_OF = {}, built = false;
  var JUZ_START = [1, 22, 42, 62, 82, 102, 121, 142, 161, 181, 201, 221, 241, 261, 281, 301, 321, 341, 361, 381, 401, 421, 441, 461, 481, 501, 521, 541, 561, 581];
  function buildOrd() {
    if (built || !PK.length) return;
    built = true;
    for (var p = 0; p < PK.length; p++) {
      for (var i = 0; i < PK[p].length; i++) {
        var k = PK[p][i][0] + ':' + PK[p][i][1];
        if (POS[k] == null) { POS[k] = ORD.length; ORD.push([PK[p][i][0], PK[p][i][1]]); PAGE_OF[k] = p + 1; }
      }
    }
  }
  /* آخر صفحة في ربع الحزب الذي تقع فيه هذه الصفحة (حدود تقريبية على أجزاء المصحف) */
  function quarterEndPage(page) {
    var j = 0;
    for (var i = JUZ_START.length - 1; i >= 0; i--) { if (page >= JUZ_START[i]) { j = i; break; } }
    var start = JUZ_START[j], end = JUZ_START[j + 1] || (PK.length + 1);
    var step = (end - start) / 4;
    var qi = Math.min(3, Math.max(0, Math.floor((page - start) / step)));
    return Math.min(PK.length, Math.max(page, Math.round(start + step * (qi + 1)) - 1));
  }
  function endKeyPos(page) {
    var row = PK[page - 1]; if (!row || !row.length) return null;
    var k = row[row.length - 1];
    return POS[k[0] + ':' + k[1]];
  }
  function rangePos() {
    buildOrd();
    if (!ORD.length) return null;
    var sn = st.s + 1;
    var key = sn + ':' + st.a, pos = POS[key];
    if (pos == null) {
      for (var i = st.a; i >= 1; i--) { if (POS[sn + ':' + i] != null) { pos = POS[sn + ':' + i]; break; } }
    }
    if (pos == null) return null;
    if (st.mode === '5') return { from: pos, to: Math.min(ORD.length - 1, pos + 4) };
    var page = PAGE_OF[key] || PAGE_OF[ORD[pos][0] + ':' + ORD[pos][1]] || 1;
    var endPage = st.mode === 'page' ? page : st.mode === '2pages' ? page + 1 : quarterEndPage(page);
    endPage = Math.min(PK.length, Math.max(page, endPage));
    var last = endKeyPos(endPage);
    if (last == null || last < pos) last = pos;
    return { from: pos, to: last };
  }

  /* ===== عرض الآيات ===== */
  function baseList() {
    var out = [];
    var r = rangePos();
    if (!r) {
      var s0 = Q[st.s]; if (!s0) return out;
      for (var k = 0; k < 5; k++) {
        var idx = st.a - 1 + k; if (idx >= s0.ayahs.length) break;
        out.push({ text: s0.ayahs[idx], n: idx + 1, s: st.s + 1, name: s0.name });
      }
      return out;
    }
    for (var i = r.from; i <= r.to; i++) {
      var kk = ORD[i], ss = Q[kk[0] - 1]; if (!ss) continue;
      var t = ss.ayahs[kk[1] - 1]; if (t == null) continue;
      out.push({ text: t, n: kk[1], s: kk[0], name: ss.name });
    }
    return out;
  }
  /* اختيار آية واحدة للتدريب المتكرر عليها */
  function ayahList() {
    var all = baseList();
    if (!st.one) return all;
    return all.filter(function (a) { return a.s === st.one.s && Number(a.n) === Number(st.one.n); });
  }
  function renderPicker() {
    var host = $('swAyahPick'); if (!host) return;
    var all = baseList();
    if (all.length < 2) { host.innerHTML = ''; return; }
    var h = '<button type="button" class="apick' + (st.one ? '' : ' on') + '" data-one="1">كل النطاق</button>';
    all.forEach(function (a) {
      var on = st.one && st.one.s === a.s && Number(st.one.n) === Number(a.n);
      h += '<button type="button" class="apick' + (on ? ' on' : '') + '" data-s="' + a.s + '" data-n="' + a.n + '" title="تدرب على هذه الآية فقط">آية ' + Number(a.n) + '</button>';
    });
    host.innerHTML = h;
  }
  function renderText() {
    var host = $('swText'); if (!host) return;
    var list = ayahList();
    var e = 0;
    host.innerHTML = list.map(function (a) {
      var words = a.text.split(/\s+/).filter(Boolean);
      var inner = words.map(function (w) {
        var html = '<span class="w' + (st.hidden ? ' hidden' : '') + '" data-e="' + (e++) + '">' + w + '</span>';
        return html;
      }).join(' ');
      return '<div class="ayah">' + inner + ' <span class="num">' + Number(a.n) + '</span></div>';
    }).join('');
    var f = list[0], l = list[list.length - 1];
    var label = '—';
    if (f && l) {
      label = f.s === l.s
        ? 'سورة ' + f.name + ' — الآية ' + Number(f.n) + (list.length > 1 ? ' إلى ' + Number(l.n) : '')
        : 'من ' + f.name + ' ' + Number(f.n) + ' إلى ' + l.name + ' ' + Number(l.n);
    }
    $('swRange').textContent = label + ' • ' + Number(e) + ' كلمة';
    renderPicker();
  }
  function expectedWords() {
    var out = [];
    ayahList().forEach(function (a) {
      a.text.split(/\s+/).filter(Boolean).forEach(function (w) {
        out.push({ raw: w, norm: normWord(w) });
      });
    });
    return out;
  }

  /* ===== الإحصاء ===== */
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function getStats() {
    var s = load(statsKey, null);
    if (!s || typeof s !== 'object') s = { tries: 0, best: 0, days: [] };
    if (!Array.isArray(s.days)) s.days = [];
    return s;
  }
  function streakOf(days) {
    var set = {}, d = new Date(), n = 0;
    days.forEach(function (x) { set[x] = 1; });
    if (!set[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (set[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function renderStats() {
    var s = getStats();
    $('swTries').textContent = Number(s.tries);
    $('swBest').textContent = Number(Math.round(s.best)) + '%';
    $('swStreak').textContent = Number(streakOf(s.days));
  }
  function record(acc) {
    var s = getStats();
    s.tries += 1;
    if (acc > s.best) s.best = acc;
    var k = dayKey();
    if (s.days.indexOf(k) < 0) { s.days.push(k); if (s.days.length > 400) s.days = s.days.slice(-400); }
    save(statsKey, s);
    renderStats();
  }

  /* ===== تقييم ===== */
  function evaluate(transcript) {
    var exp = expectedWords();
    var got = String(transcript || '').split(/\s+/).map(normWord).filter(Boolean);
    var map = got.length ? align(exp.map(function (w) { return w.norm; }), got) : new Array(exp.length).fill(null);
    var total = 0, good = 0, close = 0, miss = [];
    var status = exp.map(function (w, i) {
      var hit = map[i];
      if (!hit || hit.sim < 0.55) { miss.push(w.raw); total += 0; return 'miss'; }
      if (hit.sim >= 0.8) { good++; total += 1; return 'good'; }
      close++; total += hit.sim; return 'close';
    });
    var acc = exp.length ? Math.round(total / exp.length * 100) : 0;
    return { acc: acc, status: status, good: good, close: close, miss: miss, heard: got.join(' ') };
  }
  function paint(res) {
    var nodes = document.querySelectorAll('#swText .w');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].classList.remove('good', 'close', 'miss', 'bad');
      if (res && res.status[i]) nodes[i].classList.add(res.status[i]);
    }
  }
  function showResult(res) {
    $('swResult').style.display = 'block';
    var ring = $('swRing');
    ring.style.setProperty('--p', res.acc);
    $('swPct').innerHTML = Number(res.acc) + '%<small>الدقة</small>';
    var v = $('swVerdict');
    v.className = 'verdict ' + (res.acc >= 90 ? 'good' : res.acc >= 70 ? 'close' : 'miss');
    v.textContent = res.acc >= 95 ? 'ما شاء الله — تلاوة متقنة ✨'
      : res.acc >= 85 ? 'تلاوة جيدة جدًا، باقي لمسات'
      : res.acc >= 70 ? 'جيد، راجع الكلمات الملوّنة'
      : 'أعد المحاولة بهدوء — أنت تتحسن';
    $('swDetail').textContent = 'صحيح: ' + Number(res.good) + ' • قريب: ' + Number(res.close) +
      ' • منسي: ' + Number(res.miss.length) + ' من ' + Number(res.status.length) + ' كلمة.';
    var chips = res.miss.slice(0, 10).map(function (w) { return '<span class="chip">' + w + '</span>'; }).join('');
    $('swChips').innerHTML = chips;
    record(res.acc);
  }

  /* ===== الصوت ===== */
  function supportNote() {
    var el = $('swSupport');
    if (NATIVE) {
      el.className = 'note ok';
      el.style.display = 'block';
      el.textContent = '✅ محرّك التعرف على الصوت داخل التطبيق جاهز. اضغط الميكروفون واسمح بالوصول للميكروفون.';
      return;
    }
    if (IOS_NO_VOICE) {
      el.className = 'note';
      el.style.display = 'block';
      el.innerHTML = '🎙️ <b>التصحيح بالصوت لا يعمل في التطبيق المثبّت على iPhone.</b> افتح الموقع من <b>Safari</b> ليعمل التصحيح الصوتي، أو استخدم <b>التسميع الذاتي</b>: اضغط على أي كلمة أخطأت فيها ثم اضغط «احسب».';
      $('swMicIcon').textContent = '✓';
      $('swMicLbl').textContent = 'احسب';
      $('swListen').textContent = 'وضع التسميع الذاتي: علّم الكلمات التي أخطأت فيها.';
      return;
    }
    if (SR) {
      el.className = 'note ok';
      el.style.display = 'block';
      el.textContent = '✅ محرّك التعرف على الصوت العربي متاح. اضغط الميكروفون واسمح بالوصول للميكروفون.';
      return;
    }
    el.className = 'note';
    el.style.display = 'block';
    el.innerHTML = '⚠️ هذا المتصفح لا يوفر محرّك التعرف على الصوت. ' +
      'افتح التطبيق في <b>Chrome على أندرويد</b> أو Chrome على الكمبيوتر ليعمل التصحيح الصوتي. ' +
      'وهنا يمكنك <b>التسميع الذاتي</b>: اضغط على أي كلمة أخطأت فيها ثم اضغط «احسب».';
    $('swMicIcon').textContent = '✓';
    $('swMicLbl').textContent = 'احسب';
    $('swListen').textContent = 'وضع التسميع الذاتي: علّم الكلمات التي أخطأت فيها.';
  }
  /* ===== فحص الميكروفون: يقول للمستخدم إن كان مقفولًا وكيف يفتحه ===== */
  function micGuide(kind) {
    var el = $('swMicGuide');
    if (!el) {
      el = document.createElement('div');
      el.id = 'swMicGuide'; el.className = 'note';
      var anchor = $('swListen');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor.nextSibling);
    }
    if (!el) return;
    el.style.display = 'block';
    if (kind === 'ok') {
      el.className = 'note ok';
      el.textContent = '✅ الميكروفون متاح وجاهز للتسميع.';
    } else if (kind === 'denied' || kind === 'NotAllowedError' || kind === 'PermissionDeniedError' || kind === 'SecurityError') {
      el.className = 'note';
      el.innerHTML = '🔒 <b>الميكروفون مقفول.</b> افتحه كده:<br>' +
        '• <b>على أندرويد:</b> الإعدادات ← التطبيقات ← رفيق المسلم ← الأذونات ← الميكروفون ← السماح.<br>' +
        '• <b>في المتصفح:</b> اضغط أيقونة القفل 🔒 بجوار العنوان ← الميكروفون ← السماح، ثم أعِد تحميل الصفحة.<br>' +
        'لو الميكروفون مقفول من إعدادات الجهاز، التصحيح الصوتي مش هيشتغل.';
    } else if (kind === 'NotFoundError' || kind === 'DevicesNotFoundError') {
      el.innerHTML = '🎙️ <b>لا يوجد ميكروفون متصل.</b> وصّل ميكروفون أو استخدم التسميع الذاتي بالضغط على الكلمات.';
    } else if (kind === 'no-api') {
      el.innerHTML = '⚠️ هذا المتصفح لا يسمح بفتح الميكروفون. استخدم <b>Chrome</b> على أندرويد أو الكمبيوتر.';
    } else {
      el.innerHTML = '⚠️ تعذّر فتح الميكروفون. تأكد من إذن الميكروفون وأنه غير مستخدم في تطبيق آخر، ثم جرّب تاني.';
    }
  }

  function micStatusCheck() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { micGuide('no-api'); return; }
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'microphone' }).then(function (p) {
          if (p.state === 'denied') micGuide('denied');
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function startListen() {
    if (st.listening) return;
    if (IOS_NO_VOICE) { supportNote(); toast('التصحيح بالصوت لا يعمل في التطبيق المثبّت على iPhone — افتحه من Safari'); return; }
    if (meterBusy) { stopMeter(); meterBusy = false; }
    if (NATIVE) { startNative(); return; }
    if (!SR) return;
    startListenCore();
  }

  /* ===== فحص مستوى الصوت: يعمل فقط قبل/بعد التسميع، ولا يلمس الميكروفون أثناء التعرف ===== */
  var METER = { ctx: null, stream: null, raf: 0, timer: 0 };
  function meterEl() { return $('swMeter'); }
  function stopMeter() {
    if (METER.raf) { cancelAnimationFrame(METER.raf); METER.raf = 0; }
    if (METER.timer) { clearTimeout(METER.timer); METER.timer = 0; }
    try { if (METER.stream) METER.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    METER.stream = null;
    try { if (METER.ctx) METER.ctx.close(); } catch (e) {}
    METER.ctx = null;
    var el = meterEl(); if (el) el.classList.remove('on', 'low');
    var bar = $('swMeterBar'); if (bar) bar.style.width = '3%';
    var lbl = $('swMeterLbl'); if (lbl) lbl.textContent = 'مستوى الصوت';
  }
  var meterBusy = false;
  function testMic() {
    if (st.listening) { toast('أوقف التسميع الأول — المؤشر مش هيلمس الميكروفون أثناء السماع'); return; }
    if (meterBusy) { stopMeter(); meterBusy = false; toast('تم إيقاف فحص الميكروفون'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { micGuide('no-api'); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    var el = meterEl(); if (el) el.classList.add('on');
    meterBusy = true;
    var b = $('swMicTest'); if (b) b.textContent = '⏹ إيقاف الفحص';
    var lbl0 = $('swMeterLbl'); if (lbl0) lbl0.textContent = 'اتكلم ٨ ثوانٍ…';
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      if (st.listening) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} stopMeter(); meterBusy = false; return; }
      METER.stream = stream;
      if (!AC) { micGuide('ok'); }
      if (AC) {
        try {
          var ctx = new AC(); METER.ctx = ctx;
          var src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
          an.fftSize = 1024; src.connect(an);
          var buf = new Uint8Array(an.fftSize);
          var tick = function () {
            if (!METER.ctx) return;
            an.getByteTimeDomainData(buf);
            var sum = 0;
            for (var i = 0; i < buf.length; i++) { var v = (buf[i] - 128) / 128; sum += v * v; }
            var rms = Math.sqrt(sum / buf.length);
            var pct = Math.min(100, Math.round(rms * 420));
            var bar = $('swMeterBar'); if (bar) bar.style.width = Math.max(3, pct) + '%';
            var lbl = $('swMeterLbl');
            if (lbl) lbl.textContent = pct < 6 ? 'الصوت منخفض جدًا — اقترب من الميكروفون' : pct > 92 ? 'الصوت عالٍ — ابعد قليلًا' : 'مستوى صوتك واضح';
            if (el) el.classList.toggle('low', pct < 6);
            METER.raf = requestAnimationFrame(tick);
          };
          tick();
        } catch (e) {}
      }
      micGuide('ok');
      METER.timer = setTimeout(function () {
        stopMeter(); meterBusy = false;
        var b2 = $('swMicTest'); if (b2) b2.textContent = '🎚️ اختبر الميكروفون';
      }, 8000);
    }).catch(function (err) {
      stopMeter(); meterBusy = false;
      var b3 = $('swMicTest'); if (b3) b3.textContent = '🎚️ اختبر الميكروفون';
      micGuide(err && err.name ? err.name : 'error');
    });
  }
  function speakRef() {
    var list = ayahList();
    if (!list.length) return;
    var txt = list.map(function (a) { return a.text; }).join(' ');
    if (!window.speechSynthesis) { toast('صوت القارئ غير متاح على هذا الجهاز'); return; }
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(txt);
      u.lang = 'ar-SA'; u.rate = 0.85;
      speechSynthesis.speak(u);
    } catch (e) { toast('تعذّر تشغيل الصوت'); }
  }

  /* ===== التعرف على الصوت من نظام أندرويد (APK) ===== */
  function startNative() {
    st.manualStop = false;
    st.restarts = 0;
    st.startFails = 0;
    st.finalText = '';
    st.chunks = [];
    st.listening = true;
    $('swMic').classList.add('on');
    $('swMicIcon').textContent = '⏹';
    $('swMicLbl').textContent = 'إيقاف';
    $('swListen').textContent = 'أسمعك… اقرأ الآية.';
    $('swLive').textContent = '';
    $('swResult').style.display = 'none';
    paint(null);
    try { window.RafiqNative.startVoice(); }
    catch (e) { toast('تعذّر تشغيل الميكروفون — جرّب مرة أخرى'); resetMicUI(); }
  }

  var _nrTimer = 0;
  function nativeRestart(delay) {
    if (!st.listening || st.manualStop) return;
    if (_nrTimer) clearTimeout(_nrTimer);
    _nrTimer = setTimeout(function () {
      _nrTimer = 0;
      if (!st.listening || st.manualStop) return;
      try { window.RafiqNative.startVoice(); } catch (e) {}
    }, delay || 150);
  }

  function nativeEmit(d) {
    if (!d || !st.listening) return;
    if (d.ev === 'partial') {
      var pt = String(d.text || '').trim();
      if (pt) { st.lastPartial = pt; st.startFails = 0; }
      $('swLive').textContent = (st.finalText + ' ' + pt).trim().slice(-180);
      return;
    }
    if (d.ev === 'result') {
      st.restarts = 0;
      st.startFails = 0;
      var t = String(d.text || '').trim();
      var alts = [];
      if (Array.isArray(d.alts)) alts = d.alts.map(function (x) { return String(x || '').trim(); }).filter(Boolean).slice(0, 3);
      if (!alts.length && t) alts = [t];
      if (alts.length) {
        st.chunks.push(alts);
        st.finalText += ' ' + (t || alts[0]);
        st.lastPartial = '';
      }
      $('swLive').textContent = st.finalText.trim().slice(-180);
      if (st.manualStop) {
        if (_stopTimer) { clearTimeout(_stopTimer); _stopTimer = 0; }
        st.listening = false;
        finishListen();
        return;
      }
      /* محرّك أندرويد يبدأ الجلسة التالية بنفسه مباشرة من onResults */
      return;
    }
    if (d.ev === 'error') {
      var e = d.error || '';
      /* السكوت أو انشغال المحرك مش نهاية: نعيد السماع فورًا من غير ما نقفل الجلسة */
      if (e === 'no-speech' || e === 'busy' || e === 'start-failed' || e === 'client') {
        st.restarts++;
        if (e === 'no-speech' && st.lastPartial && st.lastPartial.trim()) { st.chunks.push([st.lastPartial.trim()]); st.finalText = (st.finalText + ' ' + st.lastPartial.trim()).trim(); st.lastPartial = ''; }
        if (st.restarts === 1 && e === 'no-speech') toast('أنا سامعك — اقرأ بصوت أوضح شوية');
        /* لو المحرك فشل في البدء أكثر من 5 مرات، اقفل الجلسة بدل إعادة المحاولة للأبد */
        if (e === 'start-failed') {
          st.startFails++;
          if (st.startFails > 5) {
            resetMicUI();
            if ($('swListen')) $('swListen').textContent = 'تعذّر تشغيل الميكروفون — جرّب مرة أخرى.';
            toast('تعذّر تشغيل الميكروفون');
            return;
          }
          nativeRestart(250);
        }
        return;
      }
      /* لو المحرك سمع كلام قبل خطأ غير قابل للإصلاح، نحسب النتيجة بالمسموع */
      if (st.finalText.trim() || (st.lastPartial && st.lastPartial.trim())) { finishListen(); return; }
      /* أي خطأ آخر (error / not-allowed / network / audio-capture / unavailable) يقفل الجلسة ويظهر السبب */
      resetMicUI();
      if ($('swListen')) $('swListen').textContent = 'تعذّر السمع — جرّب مرة أخرى.';
      toast(e === 'error' ? 'تعذّر السمع — جرّب مرة أخرى'
        : e === 'not-allowed' ? 'لم تسمح بالوصول للميكروفون من إعدادات التطبيق'
        : e === 'network' ? 'التعرف على الصوت يحتاج إنترنت — تحقق من الاتصال'
        : e === 'audio-capture' ? 'لا يوجد ميكروفون متاح'
        : e === 'unavailable' ? 'محرّك التعرف على الصوت غير متاح على الجهاز'
        : 'تعذّر السمع — جرّب مرة أخرى');
    }
  }
  window.__rfqVoice = function (data) {
    var d = null;
    try { d = typeof data === 'string' ? JSON.parse(data) : data; } catch (e) { return; }
    nativeEmit(d);
  };
  /* الصفحة بتتفتح أحيانًا في إطار جوه التطبيق: نحول النتيجة من الصفحة الأم للإطار */
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin) return;
    var d = e.data;
    if (d && d.type === 'rfq:voice') window.__rfqVoice(d.payload);
  });
  try {
    if (window.parent && window.parent !== window && !window.parent.__rfqVoice) {
      /* الدالة تُستدعى من الصفحة الأم بعد evaluateJavascript، لكن window هنا هي نافذة الإطار
         فبننادي المعالج بتاع الإطار مباشرة (قبل كده كان بيبعت رسالة للصفحة الأم ومحدش كان بيستقبلها) */
      window.parent.__rfqVoice = function (data) {
        try { window.__rfqVoice(data); } catch (e) {}
      };
    }
  } catch (e) {}

  function startListenCore() {
    if (!SR || st.listening) return;
    st.manualStop = false;
    st.restarts = 0;
    st.startFails = 0;
    var rec = new SR();
    st.rec = rec;
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    st.finalText = '';
    st.chunks = [];
    st.listening = true;
    $('swMic').classList.add('on');
    $('swMicIcon').textContent = '⏹';
    $('swMicLbl').textContent = 'إيقاف';
    $('swListen').textContent = 'أسمعك… اقرأ الآية.';
    $('swLive').textContent = '';
    $('swResult').style.display = 'none';
    paint(null);
    rec.onresult = function (ev) {
      var interim = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var r = ev.results[i];
        if (r.isFinal) {
          st.restarts = 0;
          var alts = [];
          for (var j = 0; j < r.length && j < 3; j++) alts.push(r[j].transcript);
          if (alts.length) { st.chunks.push(alts); st.finalText += ' ' + alts[0]; }
        } else interim += r[0].transcript;
      }
      $('swLive').textContent = (st.finalText + ' ' + interim).trim().slice(-180);
    };
    rec.onerror = function (ev) {
      var map = {
        'not-allowed': 'لم تسمح بالوصول للميكروفون. افتح الإذن من إعدادات المتصفح.',
        'service-not-allowed': 'خدمة الصوت غير مسموحة على هذا الجهاز.',
        'no-speech': 'لم أسمع صوتًا. اقترب من الميكروفون واقرأ بصوت أوضح.',
        'audio-capture': 'لا يوجد ميكروفون متاح.',
        'network': 'التعرف على الصوت يحتاج اتصالًا بالإنترنت في هذا المتصفح.',
        'aborted': ''
      };
      if (ev.error === 'no-speech') {
        if (!st.finalText.trim()) toast('لم أسمع صوتًا بعد — اقرأ بصوت أوضح');
        return;
      }
      if (map[ev.error]) toast(map[ev.error]);
    };
    rec.onend = function () {
      if (!st.listening) return;
      if (!st.manualStop) {
        st.restarts++;
        try { rec.start(); return; } catch (e) {}
      }
      finishListen();
    };
    try { rec.start(); } catch (e) { toast('تعذّر تشغيل الميكروفون'); finishListen(); }
  }
  var _stopTimer = 0;
  function stopListen() {
    st.manualStop = true;
    if (_nrTimer) { clearTimeout(_nrTimer); _nrTimer = 0; }
    try { st.rec && st.rec.stop(); } catch (e) {}
    if (NATIVE) {
      try { window.RafiqNative.stopVoice(); } catch (e) {}
      /* ننتظر النتيجة الأخيرة من محرّك أندرويد (أقصى ١٫٢ ثانية) بدل ما نضيّع آخر جملة */
      if (_stopTimer) clearTimeout(_stopTimer);
      _stopTimer = setTimeout(function () { _stopTimer = 0; if (st.listening) { st.listening = false; finishListen(); } }, 1200);
      return;
    }
    st.listening = false;
    finishListen();
  }
  function resetMicUI() {
    st.listening = false;
    if (_nrTimer) { clearTimeout(_nrTimer); _nrTimer = 0; }
    if (_stopTimer) { clearTimeout(_stopTimer); _stopTimer = 0; }
    stopMeter();
    var mic = $('swMic');
    if (!mic) return;
    mic.classList.remove('on');
    $('swMicIcon').textContent = '🎙️';
    $('swMicLbl').textContent = 'ابدأ';
  }
  function finishListen() {
    resetMicUI();
    if (!$('swMic')) return;
    $('swListen').textContent = 'انتهى التسميع. النتيجة بالأسفل.';
    if (st.lastPartial && st.lastPartial.trim()) { st.chunks.push([st.lastPartial.trim()]); st.finalText = (st.finalText + ' ' + st.lastPartial.trim()).trim(); }
    st.lastPartial = '';
    var text = st.finalText.trim();
    if (!text && !st.chunks.length) { toast('لم أسمع كلامًا — جرّب مرة أخرى'); return; }
    /* نجرّب كل بدائل المحرك ونأخذ أعلى دقة — يفهم التلاوة أفضل */
    var cands = [], maxAlt = 1;
    st.chunks.forEach(function (c) { if (c.length > maxAlt) maxAlt = c.length; });
    for (var ai = 0; ai < maxAlt; ai++) {
      var t = st.chunks.map(function (c) { return c[ai] || c[0]; }).join(' ');
      if (t.trim()) cands.push(t);
    }
    if (!cands.length) cands.push(text);
    var res = evaluate(cands[0]);
    for (var ci = 1; ci < cands.length; ci++) {
      var r2 = evaluate(cands[ci]);
      if (r2.acc > res.acc) res = r2;
    }
    paint(res);
    showResult(res);
    vibrate(res.acc >= 85 ? 40 : 15);
  }

  /* ===== التسميع الذاتي ===== */
  function computeSelf() {
    var nodes = document.querySelectorAll('#swText .w');
    var total = nodes.length, wrong = 0;
    for (var i = 0; i < total; i++) if (nodes[i].classList.contains('bad')) wrong++;
    var acc = total ? Math.round((total - wrong) / total * 100) : 0;
    var status = [];
    for (var k = 0; k < total; k++) status.push(nodes[k].classList.contains('bad') ? 'miss' : 'good');
    var res = { acc: acc, status: status, good: total - wrong, close: 0, miss: [], heard: '' };
    showResult(res);
    vibrate(20);
  }

  /* ===== الأحداث ===== */
  function fillSurahs() {
    $('swSurah').innerHTML = Q.map(function (s) {
      return '<option value="' + (s.n - 1) + '">' + Number(s.n) + '. ' + s.name + '</option>';
    }).join('');
  }
  function clampAyah() {
    var s = Q[st.s];
    var max = s.ayahs.length;
    st.a = Math.min(Math.max(1, parseInt($('swAyah').value, 10) || 1), max);
    $('swAyah').value = st.a;
  }
  function bind() {
    $('swSurah').addEventListener('change', function () {
      st.one = null;
      st.s = parseInt(this.value, 10) || 0;
      $('swAyah').value = 1; st.a = 1;
      clampAyah(); renderText(); paint(null); $('swResult').style.display = 'none';
    });
    $('swAyah').addEventListener('change', function () {
      st.one = null;
      clampAyah(); renderText(); paint(null); $('swResult').style.display = 'none';
    });
    $('swCount').addEventListener('change', function () {
      st.one = null;
      st.mode = this.value;
      renderText(); paint(null); $('swResult').style.display = 'none';
    });
    $('swHide').addEventListener('click', function () {
      st.hidden = !st.hidden;
      document.querySelectorAll('#swText .w').forEach(function (w) { w.classList.toggle('hidden', st.hidden); });
      this.textContent = st.hidden ? 'إظهار النص 👁' : 'إخفاء النص 👁';
    });
    $('swAyahPick').addEventListener('click', function (e) {
      var b = e.target.closest('.apick'); if (!b) return;
      if (b.hasAttribute('data-one')) st.one = null;
      else st.one = { s: parseInt(b.getAttribute('data-s'), 10), n: parseInt(b.getAttribute('data-n'), 10) };
      renderText(); paint(null); $('swResult').style.display = 'none';
      if (st.one) toast('تدريب على آية واحدة — اقرأها ثم كررها');
    });
    $('swPlayRef').addEventListener('click', speakRef);
    $('swMicTest').addEventListener('click', testMic);
    $('swText').addEventListener('click', function (e) {
      var w = e.target.closest('.w'); if (!w) return;
      if (!st.selfMode) return;
      w.classList.toggle('bad');
      if (w.classList.contains('bad')) vibrate(12);
    });
    $('swMic').addEventListener('click', function () {
      if (st.selfMode) { computeSelf(); return; }
      if (meterBusy) { stopMeter(); meterBusy = false; toast('تم إيقاف فحص الميكروفون'); }
      if (st.listening) stopListen(); else startListen();
    });
    $('swAgain').addEventListener('click', function () {
      $('swResult').style.display = 'none';
      paint(null);
      document.querySelectorAll('#swText .w').forEach(function (w) { w.classList.remove('bad'); });
      if (st.selfMode) toast('علّم الكلمات الخطأ ثم اضغط احسب'); else startListen();
    });
    $('swNext').addEventListener('click', function () {
      var wasOne = st.one;
      st.one = null;
      var r = rangePos();
      if (wasOne) {
        var all = baseList();
        var cur = -1;
        for (var q = 0; q < all.length; q++) if (all[q].s === wasOne.s && Number(all[q].n) === Number(wasOne.n)) { cur = q; break; }
        var nx = all[cur + 1];
        if (nx) { st.s = nx.s - 1; st.a = Number(nx.n); $('swSurah').value = st.s; $('swAyah').value = st.a; }
        renderText(); paint(null); $('swResult').style.display = 'none';
        document.querySelectorAll('#swText .w').forEach(function (w) { w.classList.remove('bad'); });
        if (!st.selfMode) startListen();
        return;
      }
      if (r) {
        buildOrd();
        var next = Math.min(r.to + 1, ORD.length - 1);
        st.s = ORD[next][0] - 1; st.a = ORD[next][1];
        $('swSurah').value = st.s; $('swAyah').value = st.a;
      }
      renderText(); paint(null); $('swResult').style.display = 'none';
      document.querySelectorAll('#swText .w').forEach(function (w) { w.classList.remove('bad'); });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (!st.selfMode) startListen();
    });
    $('swCopy').addEventListener('click', function () {
      var pct = $('swPct').textContent;
      var txt = 'تصحيح التلاوة — ' + Q[st.s].name + ' (' + Number(st.a) + ')\nالدقة: ' + pct + '\n' + $('swDetail').textContent + '\n— رفيق المسلم';
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('تم نسخ النتيجة'); });
      else toast('النسخ غير متاح هنا');
    });
  }

  /* ===== بدء ===== */
  if (!Q.length) {
    $('swText').textContent = 'تعذّر تحميل نص المصحف.';
    return;
  }
  fillSurahs();
  bind();
  supportNote();
  micStatusCheck();
  renderText();
  renderStats();

  window.RFQ_TILAWA = {
    check: function (text) { return evaluate(text); },
    state: st
  };
})();
