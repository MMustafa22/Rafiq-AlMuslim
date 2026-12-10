/* رفيق بلس — سبع أدوات تعمل محليًا */
(function () {
  'use strict';

  var Q = window.RFQ_QURAN_TEXT || [];
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var tT;
  function toast(m) {
    var t = $('toast'); if (!t) return;
    t.textContent = m; t.classList.add('show');
    clearTimeout(tT); tT = setTimeout(function () { t.classList.remove('show'); }, 2300);
  }
  function vib(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function dk(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function parseKey(k) { var p = String(k).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function fmtDate(d) {
    try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'short', day: 'numeric', month: 'short' }).format(d); }
    catch (e) { return dk(d); }
  }
  var HIJ_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  function hm(m) { return HIJ_MONTHS[m - 1] || ''; }
  var HIJ = null;
  function hijri(d) {
    try {
      if (!HIJ) HIJ = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
      var o = {}; HIJ.formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
      return { d: +o.day, m: +o.month, y: +o.year };
    } catch (e) { return null; }
  }
  function share(text) {
    if (navigator.share) return navigator.share({ text: text }).catch(function () {});
    if (navigator.clipboard) return navigator.clipboard.writeText(text).then(function () { toast('تم النسخ'); });
    toast('المشاركة غير متاحة هنا');
  }
  function fillSurahs(sel) {
    if (!sel) return;
    sel.innerHTML = Q.map(function (s, i) { return '<option value="' + i + '">' + Number(s.n) + '. ' + esc(s.name) + '</option>'; }).join('');
  }
  function clampAyah(sIdx, val) {
    var max = Q[sIdx] ? Q[sIdx].ayahs.length : 1;
    return Math.min(Math.max(1, parseInt(val, 10) || 1), max);
  }

  /* ================= 1) خواطري ================= */
  var KH = 'rfq_khawatir_v1';
  var kh = load(KH, []); if (!Array.isArray(kh)) kh = [];

  function khPreview() {
    var i = +$('khSurah').value, a = clampAyah(i, $('khAyah').value);
    $('khAyah').value = a;
    $('khPreview').textContent = Q[i] ? Q[i].ayahs[a - 1] : '—';
  }
  function khRender() {
    $('khCount').textContent = Number(kh.length) + ' خاطرة';
    var host = $('khList'); if (!host) return;
    if (!kh.length) { host.innerHTML = '<p class="muted" style="margin:0">لا خواطر بعد. أول خاطرة يمكن تكون بداية تدبّر جميل.</p>'; return; }
    host.innerHTML = kh.slice().reverse().map(function (it) {
      var s = Q[it.s] || { name: '—' };
      return '<div class="item"><div class="head"><span>' + esc(s.name) + ' • آية ' + Number(it.a) + '</span>' +
        '<span class="meta">' + esc(fmtDate(new Date(it.at))) + '</span></div>' +
        '<div class="body">' + esc(it.text) + '</div>' +
        '<div class="acts"><button class="mini gold" data-kh-share="' + it.id + '">مشاركة</button>' +
        '<button class="mini red" data-kh-del="' + it.id + '">حذف</button></div></div>';
    }).join('');
  }
  $('khSurah').addEventListener('change', khPreview);
  $('khAyah').addEventListener('change', khPreview);
  $('khSave').addEventListener('click', function () {
    var text = $('khText').value.trim();
    if (!text) { toast('اكتب خاطرك أولًا'); $('khText').focus(); return; }
    var i = +$('khSurah').value, a = clampAyah(i, $('khAyah').value);
    kh.push({ id: Date.now(), s: i, a: a, text: text, at: new Date().toISOString() });
    save(KH, kh);
    $('khText').value = '';
    khRender(); vib(20); toast('حُفظت خاطرتك 💚');
  });
  $('khList').addEventListener('click', function (e) {
    var del = e.target.closest('[data-kh-del]'), sh = e.target.closest('[data-kh-share]');
    if (del) {
      var id = +del.getAttribute('data-kh-del');
      if (!confirm('حذف هذه الخاطرة؟')) return;
      kh = kh.filter(function (x) { return x.id !== id; });
      save(KH, kh); khRender(); toast('حُذفت');
    } else if (sh) {
      var id2 = +sh.getAttribute('data-kh-share');
      var it = kh.filter(function (x) { return x.id === id2; })[0]; if (!it) return;
      var s = Q[it.s] || { name: '' };
      share('📝 خاطرة مع ' + s.name + ' (آية ' + Number(it.a) + ')\n\n' + it.text + '\n\n— رفيق المسلم');
    }
  });

  /* ================= 2) مراجعة الحفظ ================= */
  var HF = 'rfq_hifz_plan_v1';
  var OFFSETS = [1, 3, 7, 14, 30, 60];
  var hf = load(HF, []); if (!Array.isArray(hf)) hf = [];

  function hfDue(item) {
    if (item.idx >= OFFSETS.length) return null;
    return addDays(parseKey(item.added), OFFSETS[item.idx]);
  }
  function hfRender() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var due = hf.filter(function (it) {
      var d = hfDue(it); return d && d <= today;
    });
    var box = $('hfDue');
    if (!due.length) {
      box.className = 'due-box empty';
      box.textContent = 'لا يوجد حفظ مستحق اليوم. أنت متابع بانتظام ✅';
    } else {
      box.className = 'due-box';
      box.innerHTML = '<div style="margin-bottom:6px">📌 مستحق اليوم: ' + Number(due.length) + ' — راجعها الآن</div>' +
        due.map(function (it) {
          var s = Q[it.s] || { name: '' };
          return '<div class="item-row" style="border-color:rgba(37,197,138,.25)"><span class="r">' + esc(s.name) + ' • ' +
            Number(it.from) + '–' + Number(it.to) + '</span>' +
            '<button class="mini gold" data-hf-done="' + it.id + '">✓ راجعتها</button></div>';
        }).join('');
    }
    var host = $('hfList'); if (!host) return;
    if (!hf.length) { host.innerHTML = '<p class="muted" style="margin:0">لم تضف حفظًا بعد.</p>'; return; }
    host.innerHTML = hf.map(function (it) {
      var s = Q[it.s] || { name: '' };
      var d = hfDue(it);
      var steps = OFFSETS.map(function (o, i) {
        var on = i < it.idx ? 'background:rgba(37,197,138,.5)' : (i === it.idx ? 'background:rgba(231,193,74,.7)' : '');
        return '<i style="display:inline-block;width:16px;height:5px;border-radius:3px;margin-inline-end:3px;background:rgba(255,255,255,.12);' + on + '"></i>';
      }).join('');
      return '<div class="item"><div class="head"><span>' + esc(s.name) + ' • ' + Number(it.from) + '–' + Number(it.to) + '</span>' +
        '<span class="meta">' + (d ? 'الميعاد: ' + esc(fmtDate(d)) : 'اكتملت المراجعات 🎉') + '</span></div>' +
        '<div style="margin-top:6px">' + steps + '</div>' +
        '<div class="acts">' + (d ? '<button class="mini gold" data-hf-done="' + it.id + '">✓ راجعتها الآن</button>' : '') +
        '<button class="mini red" data-hf-del="' + it.id + '">حذف</button></div></div>';
    }).join('');
  }
  $('hfAdd').addEventListener('click', function () {
    var s = +$('hfSurah').value;
    var from = clampAyah(s, $('hfFrom').value);
    var to = Math.min(clampAyah(s, $('hfTo').value), Q[s].ayahs.length);
    if (to < from) { var t = from; from = to; to = t; }
    hf.push({ id: Date.now(), s: s, from: from, to: to, added: dk(), idx: 0 });
    save(HF, hf); hfRender(); vib(20);
    toast('أُضيف — أول مراجعة بعد يوم');
  });
  $('hfList').addEventListener('click', function (e) {
    var done = e.target.closest('[data-hf-done]'), del = e.target.closest('[data-hf-del]');
    if (done) {
      var id = +done.getAttribute('data-hf-done');
      var it = hf.filter(function (x) { return x.id === id; })[0]; if (!it) return;
      it.idx = Math.min(OFFSETS.length, it.idx + 1);
      save(HF, hf); hfRender(); vib(25);
      toast(it.idx >= OFFSETS.length ? 'ما شاء الله — أتممت مراجعات هذا الحفظ 🎉' : 'سُجّلت المراجعة، القادمة بعد ' + Number(OFFSETS[it.idx] - OFFSETS[it.idx - 1]) + ' يوم');
    } else if (del) {
      var id2 = +del.getAttribute('data-hf-del');
      if (!confirm('حذف هذا الحفظ من الخطة؟')) return;
      hf = hf.filter(function (x) { return x.id !== id2; });
      save(HF, hf); hfRender(); toast('حُذف');
    }
  });
  $('hfDue').addEventListener('click', function (e) {
    var b = e.target.closest('[data-hf-done]'); if (!b) return;
    var id = +b.getAttribute('data-hf-done');
    var it = hf.filter(function (x) { return x.id === id; })[0];
    if (it) { it.idx = Math.min(OFFSETS.length, it.idx + 1); save(HF, hf); hfRender(); vib(25); toast('تمّت المراجعة'); }
  });

  /* ================= 3) تحدي اليوم ================= */
  var CH_KEY = 'rfq_stars_v1';
  var TASKS = [
    { id: 'morning', ic: '🌅', n: 'أذكار الصباح', s: 'حصنك لبداية اليوم' },
    { id: 'evening', ic: '🌆', n: 'أذكار المساء', s: 'طمأنينة المساء' },
    { id: 'duha', ic: '☀️', n: 'صلاة الضحى', s: 'صدقة عن كل مفصل' },
    { id: 'sadaqa', ic: '🤲', n: 'صدقة', s: 'وَلَوْ بِكَلِمَةٍ طيبة' },
    { id: 'sila', ic: '📞', n: 'صلة الرحم', s: 'مكالمة تسعد قلبًا' },
    { id: 'witr', ic: '🌙', n: 'صلاة الوتر', s: 'خِتام اليوم' }
  ];
  var ch = load(CH_KEY, null);
  if (!ch || typeof ch !== 'object' || !ch.log) ch = { log: {} };
  function chTotal() {
    return Object.keys(ch.log).reduce(function (n, k) { return n + (ch.log[k] || []).length; }, 0);
  }
  function chStreak() {
    var set = Object.keys(ch.log).filter(function (k) { return ch.log[k].length; });
    if (!set.length) return 0;
    var n = 0, d = new Date();
    if (set.indexOf(dk(d)) < 0) d = addDays(d, -1);
    while (set.indexOf(dk(d)) > -1) { n++; d = addDays(d, -1); }
    return n;
  }
  function chRender() {
    var today = ch.log[dk()] || [];
    $('chStars').textContent = Number(chTotal()) + ' نجمة';
    $('chToday').textContent = Number(today.length) + ' / 6';
    $('chTotal').textContent = Number(chTotal());
    $('chStreak').textContent = Number(chStreak());
    $('chList').innerHTML = TASKS.map(function (t) {
      var on = today.indexOf(t.id) > -1;
      return '<button class="ch-item' + (on ? ' done' : '') + '" data-ch="' + t.id + '">' +
        '<span class="ic">' + t.ic + '</span><span class="nm">' + t.n + '<small>' + t.s + '</small></span>' +
        '<span class="st">' + (on ? '⭐ تم' : '+ نجمة') + '</span></button>';
    }).join('');
  }
  $('chList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ch]'); if (!b) return;
    var id = b.getAttribute('data-ch'), k = dk();
    if (!ch.log[k]) ch.log[k] = [];
    var at = ch.log[k].indexOf(id);
    if (at > -1) ch.log[k].splice(at, 1); else { ch.log[k].push(id); vib(20); }
    if (!ch.log[k].length) delete ch.log[k];
    save(CH_KEY, ch); chRender();
    if (at < 0) toast('+1 نجمة ⭐ — أحسنت');
  });

  /* ================= 4) صيام السنة ================= */
  var FS_KEY = 'rfq_fasting_v1';
  var fsDone = load(FS_KEY, []); if (!Array.isArray(fsDone)) fsDone = [];
  function fasts() {
    var out = [], today = new Date(); today.setHours(0, 0, 0, 0);
    for (var i = 1; i <= 120; i++) {
      var d = addDays(today, i), h = hijri(d);
      if (!h) continue;
      var n = d.getDay();
      var tag = '', why = '';
      var isEid = (h.m === 10 && h.d === 1) || (h.m === 12 && h.d === 10);
      var isTashreeq = h.m === 12 && h.d >= 11 && h.d <= 13;
      if (isEid || isTashreeq) continue;
      if (h.m === 12 && h.d === 9) { tag = 'عرفة'; why = 'يكفّر سنة ماضية وسنة باقية'; }
      else if (h.m === 1 && h.d === 9) { tag = 'تاسوعاء'; why = 'مع عاشوراء'; }
      else if (h.m === 1 && h.d === 10) { tag = 'عاشوراء'; why = 'يكفّر سنة ماضية'; }
      else if (h.d >= 13 && h.d <= 15) { tag = 'الأيام البيض'; why = '13–15 من الشهر الهجري'; }
      else if (n === 1) { tag = 'الاثنين'; why = 'تُعرض فيه الأعمال'; }
      else if (n === 4) { tag = 'الخميس'; why = 'تُعرض فيه الأعمال'; }
      if (!tag) continue;
      out.push({ key: dk(d), date: d, tag: tag, why: why, hijri: h });
      if (out.length >= 16) break;
    }
    return out;
  }
  function fsRender() {
    var list = fasts();
    var next = list.filter(function (f) { return fsDone.indexOf(f.key) < 0; })[0] || list[0];
    $('fsNext').innerHTML = next
      ? '⏳ أقرب صيام: <b>' + esc(fmtDate(next.date)) + '</b> — ' + next.tag + ' (' + Number(next.hijri.d) + ' ' + esc(hm(next.hijri.m)) + ')'
      : '—';
    $('fsList').innerHTML = list.map(function (f) {
      var on = fsDone.indexOf(f.key) > -1;
      return '<div class="item-row"><button class="cb' + (on ? ' on' : '') + '" data-fs="' + f.key + '">✓</button>' +
        '<span class="d">' + esc(fmtDate(f.date)) + '</span>' +
        '<span class="r">' + esc(f.tag) + ' <span class="tag' + (f.tag === 'الاثنين' || f.tag === 'الخميس' ? '' : ' w') + '">' + Number(f.hijri.d) + ' ' + esc(hm(f.hijri.m)) + '</span>' +
        '<small style="display:block;color:var(--ink2);font-weight:600;font-size:.66rem">' + esc(f.why) + '</small></span></div>';
    }).join('');
  }
  $('fsList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-fs]'); if (!b) return;
    var k = b.getAttribute('data-fs'), at = fsDone.indexOf(k);
    if (at > -1) fsDone.splice(at, 1); else { fsDone.push(k); vib(20); }
    save(FS_KEY, fsDone); fsRender();
    toast(at < 0 ? 'سُجّل صيامك — تقبّل الله' : 'أُزيل التسجيل');
  });

  /* ================= 5) ختمة جماعية ================= */
  var KT_KEY = 'rfq_khatma_v1';
  var ktMsg = '';
  function ktBuild() {
    var raw = $('ktNames').value.split(/[\n,،;]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var names = [];
    raw.forEach(function (n) { if (names.indexOf(n) < 0 && n.length <= 40) names.push(n); });
    if (names.length < 1) { toast('اكتب اسمًا واحدًا على الأقل'); return; }
    if (names.length > 40) names = names.slice(0, 40);
    var buckets = names.map(function () { return []; });
    for (var j = 1; j <= 30; j++) buckets[(j - 1) % names.length].push(j);
    ktMsg = '🌙 ختمة جماعية — رفيق المسلم\n\nبإذن الله نقرأ القرآن كاملًا معًا، وكل واحد عليه الأجزاء دي:\n\n' +
      names.map(function (n, i) {
        return '• ' + n + ': الجزء ' + buckets[i].join('، ');
      }).join('\n') +
      '\n\n📖 المجموع: 30 جزءًا على ' + Number(names.length) + ' أشخاص.\n⏱ الموعد المقترح: 30 يومًا، ولو أسرعتم فخير.\n🤲 اللهم اجعله في ميزان حسناتنا.\n\nانضم من: رفيق المسلم';
    $('ktOut').innerHTML = '<table class="kt-table"><thead><tr><th>الاسم</th><th>الأجزاء</th><th>العدد</th></tr></thead><tbody>' +
      names.map(function (n, i) {
        return '<tr><td><b>' + esc(n) + '</b></td><td>' + buckets[i].join('، ') + '</td><td>' + Number(buckets[i].length) + '</td></tr>';
      }).join('') + '</tbody></table><div class="kt-msg">' + esc(ktMsg) + '</div>';
    save(KT_KEY, { names: names, at: new Date().toISOString() });
    $('ktShare').disabled = false; $('ktCopy').disabled = false;
    toast('وُزّعت الأجزاء — الرسالة جاهزة');
  }
  $('ktGo').addEventListener('click', ktBuild);
  $('ktShare').addEventListener('click', function () {
    if (!ktMsg) ktBuild();
    if (!ktMsg) return;
    window.open('https://wa.me/?text=' + encodeURIComponent(ktMsg), '_blank', 'noopener');
  });
  $('ktCopy').addEventListener('click', function () {
    if (!ktMsg) return;
    if (navigator.clipboard) navigator.clipboard.writeText(ktMsg).then(function () { toast('نُسخت الرسالة'); });
    else toast('النسخ غير متاح');
  });

  /* ================= 6) تقرير أسبوعي ================= */
  var report = { prayers: 0, pages: 0, days: 0, per: [] };
  function rpShareText() {
    var head = '📊 تقريري الأسبوعي — رفيق المسلم\n';
    var body = '🕌 الصلوات: ' + Number(report.prayers) + '\n📖 صفحات القرآن: ' + Number(report.pages) +
      '\n🗓 أيام النشاط: ' + Number(report.days) + ' من 7\n';
    var tail = '\nاستمر — «أحب الأعمال إلى الله أدومها وإن قل»';
    return head + body + tail;
  }
  function rpRender() {
    $('rpPrayers').textContent = Number(report.prayers);
    $('rpPages').textContent = Number(report.pages);
    $('rpDays').textContent = Number(report.days);
    var max = Math.max.apply(null, report.per.map(function (x) { return x.p; }).concat([5]));
    $('rpBars').innerHTML = report.per.map(function (x) {
      var h = Math.max(3, Math.round(x.p / max * 100));
      return '<div class="bar"><b>' + Number(x.p) + '</b><i style="height:' + h + '%"></i><span>' + esc(x.label) + '</span></div>';
    }).join('');
  }
  function rpLoad() {
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d = addDays(new Date(), -i);
      days.push({ key: dk(d), date: d, label: new Intl.DateTimeFormat('ar-EG', { weekday: 'narrow' }).format(d), p: 0, q: 0 });
    }
    report = { prayers: 0, pages: 0, days: 0, per: days };
    if (!window.indexedDB) { rpRender(); $('rpNote').textContent = 'سجل الأيام غير متاح على هذا المتصفح.'; return; }
    var req;
    try { req = indexedDB.open('rafiq-day-history-v1'); } catch (e) { rpRender(); return; }
    req.onerror = function () { rpRender(); };
    req.onupgradeneeded = function () { try { req.result.close(); } catch (e) {} };
    req.onsuccess = function () {
      var db = req.result;
      if (!db.objectStoreNames.contains('days')) { db.close(); rpRender(); return; }
      try {
        var tx = db.transaction('days', 'readonly').objectStore('days');
        var all = tx.getAll();
        all.onsuccess = function () {
          var map = {};
          (all.result || []).forEach(function (row) { if (row && row.date) map[row.date] = row.record || {}; });
          days.forEach(function (day) {
            var rec = map[day.key]; if (!rec) return;
            ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (k) {
              if (rec[k] && Number(rec[k].v) > 0) day.p++;
            });
            if (rec.quran && Number(rec.quran.v) > 0) day.q = Number(rec.quran.v);
            report.prayers += day.p;
            report.pages += day.q;
            if (day.p || day.q) report.days++;
          });
          rpRender();
          $('rpNote').textContent = report.prayers || report.pages
            ? 'المصدر: سجل «الرفيق اليومي» في التطبيق — آخر 7 أيام.'
            : 'لا يوجد سجل كافٍ بعد. سجّل صلواتك وقراءتك في «الرفيق اليومي» وستجد تقريرك هنا.';
          db.close();
        };
        all.onerror = function () { rpRender(); db.close(); };
      } catch (e) { rpRender(); }
    };
  }
  $('rpShare').addEventListener('click', function () { share(rpShareText()); });
  $('rpCopy').addEventListener('click', function () {
    if (navigator.clipboard) navigator.clipboard.writeText(rpShareText()).then(function () { toast('نُسخ التقرير'); });
    else toast('النسخ غير متاح');
  });

  /* ================= 7) المناسبات ================= */
  var EVENTS = [
    { key: 'ramadan', m: 9, d: 1, ic: '🌙', n: 'رمضان' },
    { key: 'fitr', m: 10, d: 1, ic: '🎉', n: 'عيد الفطر' },
    { key: 'arafah', m: 12, d: 9, ic: '🕋', n: 'يوم عرفة' },
    { key: 'adha', m: 12, d: 10, ic: '🐑', n: 'عيد الأضحى' },
    { key: 'newyear', m: 1, d: 1, ic: '🗓️', n: 'رأس السنة الهجرية' }
  ];
  function evFind() {
    var found = {}, today = new Date(); today.setHours(0, 0, 0, 0);
    for (var i = 0; i <= 420; i++) {
      var d = addDays(today, i), h = hijri(d);
      if (!h) continue;
      EVENTS.forEach(function (e) {
        if (!found[e.key] && h.m === e.m && h.d === e.d) found[e.key] = { e: e, date: d, h: h, left: i };
      });
      if (Object.keys(found).length === EVENTS.length) break;
    }
    return EVENTS.map(function (e) { return found[e.key]; }).filter(Boolean).sort(function (a, b) { return a.left - b.left; });
  }
  function evRender() {
    var list = evFind();
    if (!list.length) { $('evList').innerHTML = '<p class="muted">تعذّر حساب التواريخ على هذا الجهاز.</p>'; return; }
    $('evList').innerHTML = list.map(function (x, i) {
      var show = x.left === 0 ? 'اليوم' : (x.left === 1 ? 'غدًا' : Number(x.left) + ' يومًا');
      return '<div class="ev' + (i === 0 ? ' next' : '') + '"><span class="ic">' + x.e.ic + '</span>' +
        '<span class="nm">' + x.e.n + '<small>' + esc(fmtDate(x.date)) + ' • ' + Number(x.h.d) + ' ' + esc(hm(x.h.m)) + ' ' + Number(x.h.y) + ' هـ</small></span>' +
        '<span class="cd"><b>' + Number(x.left) + '</b><span>' + esc(show === 'اليوم' || show === 'غدًا' ? show : 'يومًا') + '</span></span></div>';
    }).join('');
  }

  /* ================= بدء ================= */
  fillSurahs($('khSurah'));
  fillSurahs($('hfSurah'));
  khPreview(); khRender(); hfRender(); chRender(); fsRender(); evRender(); rpLoad();

  if (location.hash) {
    var target = document.querySelector(location.hash);
    if (target) setTimeout(function () { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
  }
  window.addEventListener('hashchange', function () {
    var t = document.querySelector(location.hash);
    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  window.RFQ_PLUS = { report: report, fasts: fasts, events: evFind };
})();
