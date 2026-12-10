/* تصحيح التلاوة — يسمع قراءتك ويقارنها بنص المصحف كلمة بكلمة */
(function () {
  'use strict';

  var Q = window.RFQ_QURAN_TEXT || [];
  var $ = function (id) { return document.getElementById(id); };
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var statsKey = 'rfq_tilawa_v1';

  var st = {
    s: 0, a: 1, count: 1, hidden: false, listening: false,
    manualStop: false, selfMode: !SR, marked: {}, rec: null, finalText: '', restarts: 0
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

  /* ===== عرض الآيات ===== */
  function ayahList() {
    var out = [];
    var s = Q[st.s]; if (!s) return out;
    for (var k = 0; k < st.count; k++) {
      var idx = st.a - 1 + k;
      if (idx < s.ayahs.length) out.push({ text: s.ayahs[idx], n: idx + 1 });
    }
    return out;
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
    $('swRange').textContent = 'سورة ' + Q[st.s].name + ' — الآية ' + Number(st.a) +
      (st.count > 1 ? ' إلى ' + Number(st.a + list.length - 1) : '') +
      ' • ' + Number(e) + ' كلمة';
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
  function startListen() {
    if (!SR || st.listening) return;
    st.manualStop = false;
    st.restarts = 0;
    var rec = new SR();
    st.rec = rec;
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    st.finalText = '';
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
        if (r.isFinal) st.finalText += ' ' + r[0].transcript;
        else interim += r[0].transcript;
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
      if (map[ev.error]) toast(map[ev.error]);
    };
    rec.onend = function () {
      if (!st.listening) return;
      if (!st.manualStop && st.restarts < 4) {
        st.restarts++;
        try { rec.start(); return; } catch (e) {}
      }
      finishListen();
    };
    try { rec.start(); } catch (e) { toast('تعذّر تشغيل الميكروفون'); finishListen(); }
  }
  function stopListen() {
    st.manualStop = true;
    st.listening = false;
    try { st.rec && st.rec.stop(); } catch (e) {}
    finishListen();
  }
  function finishListen() {
    st.listening = false;
    var mic = $('swMic');
    if (!mic) return;
    mic.classList.remove('on');
    $('swMicIcon').textContent = '🎙️';
    $('swMicLbl').textContent = 'ابدأ';
    $('swListen').textContent = 'انتهى التسميع. النتيجة بالأسفل.';
    var text = st.finalText.trim();
    if (!text) { toast('لم أسمع كلامًا — جرّب مرة أخرى'); return; }
    var res = evaluate(text);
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
    st.a = Math.min(Math.max(1, parseInt($('swAyah').value, 10) || 1), Math.max(1, max - st.count + 1));
    $('swAyah').value = st.a;
  }
  function bind() {
    $('swSurah').addEventListener('change', function () {
      st.s = parseInt(this.value, 10) || 0;
      $('swAyah').value = 1; st.a = 1;
      clampAyah(); renderText(); paint(null); $('swResult').style.display = 'none';
    });
    $('swAyah').addEventListener('change', function () {
      clampAyah(); renderText(); paint(null); $('swResult').style.display = 'none';
    });
    $('swCount').addEventListener('change', function () {
      st.count = parseInt(this.value, 10) || 1;
      clampAyah(); renderText(); paint(null); $('swResult').style.display = 'none';
    });
    $('swHide').addEventListener('click', function () {
      st.hidden = !st.hidden;
      document.querySelectorAll('#swText .w').forEach(function (w) { w.classList.toggle('hidden', st.hidden); });
      this.textContent = st.hidden ? 'إظهار النص 👁' : 'إخفاء النص 👁';
    });
    $('swText').addEventListener('click', function (e) {
      var w = e.target.closest('.w'); if (!w) return;
      if (!st.selfMode) return;
      w.classList.toggle('bad');
      if (w.classList.contains('bad')) vibrate(12);
    });
    $('swMic').addEventListener('click', function () {
      if (st.selfMode) { computeSelf(); return; }
      if (st.listening) stopListen(); else startListen();
    });
    $('swAgain').addEventListener('click', function () {
      $('swResult').style.display = 'none';
      paint(null);
      document.querySelectorAll('#swText .w').forEach(function (w) { w.classList.remove('bad'); });
      if (st.selfMode) toast('علّم الكلمات الخطأ ثم اضغط احسب'); else startListen();
    });
    $('swNext').addEventListener('click', function () {
      var s = Q[st.s];
      st.a = Math.min(st.a + st.count, Math.max(1, s.ayahs.length - st.count + 1));
      $('swAyah').value = st.a;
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
  renderText();
  renderStats();

  window.RFQ_TILAWA = {
    check: function (text) { return evaluate(text); },
    state: st
  };
})();
