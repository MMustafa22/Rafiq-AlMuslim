(function () {
  'use strict';
  if (window.__RFQ_QURAN_HOME) return;
  window.__RFQ_QURAN_HOME = true;

  var CSS = '' +
    '#quranHome{display:flex;flex-direction:column;gap:10px;margin:2px 0 14px;font-family:Tajawal,sans-serif}' +
    '#quranHome .qh-card{position:relative;border-radius:22px;padding:16px 18px;background:linear-gradient(135deg,rgba(212,175,55,.16),rgba(16,185,129,.05));border:1px solid rgba(212,175,55,.45);box-shadow:0 8px 26px rgba(0,0,0,.28)}' +
    '#quranHome .qh-live{position:absolute;top:12px;left:14px;width:9px;height:9px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 4px rgba(34,197,94,.16)}' +
    '#quranHome .qh-eyebrow{font-size:.72rem;font-weight:800;color:#c9b079;letter-spacing:.2px}' +
    '#quranHome .qh-surah{font-family:Amiri,serif;font-size:1.5rem;font-weight:700;color:#f4c95d;margin:4px 0 2px;line-height:1.5}' +
    '#quranHome .qh-meta{font-size:.76rem;color:#c9d6e6;line-height:1.7}' +
    '#quranHome .qh-go{margin-top:12px;display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 22px;border:0;border-radius:14px;background:linear-gradient(135deg,#e8c37a,#c9a227);color:#231503;font-family:Tajawal,sans-serif;font-weight:900;font-size:.95rem;cursor:pointer;box-shadow:0 6px 16px rgba(201,162,39,.28)}' +
    '#quranHome .qh-go:active{transform:scale(.98)}' +
    '#quranHome .qh-two{display:flex;gap:10px}' +
    '#quranHome .qh-big{flex:1;min-height:52px;border-radius:16px;border:1px solid rgba(212,175,55,.5);background:rgba(212,175,55,.1);color:#f4c95d;font-family:Tajawal,sans-serif;font-weight:900;font-size:.95rem;cursor:pointer}' +
    '#quranHome .qh-big:active{transform:scale(.985)}' +
    '#quranHome .qh-chips{display:flex;gap:8px;flex-wrap:wrap}' +
    '#quranHome .qh-chip{flex:1 1 auto;min-width:calc(25% - 8px);min-height:44px;padding:6px 10px;border-radius:14px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:#e7eefb;font-family:Tajawal,sans-serif;font-weight:800;font-size:.78rem;cursor:pointer}' +
    '#quranHome .qh-chip:active{background:rgba(212,175,55,.18)}' +
    '#quranHome .qh-more{display:none;flex-direction:column;gap:8px;padding:10px;border-radius:16px;border:1px solid rgba(212,175,55,.32);background:rgba(8,18,28,.96)}' +
    '#quranHome .qh-more.open{display:flex}' +
    '#quranHome .qh-more button{min-height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.04);color:#f4c95d;font-family:Tajawal,sans-serif;font-weight:800;font-size:.85rem;text-align:right;padding:0 14px;cursor:pointer}' +
    '#quranHome .qh-row{display:flex;gap:10px}' +
    '#quranHome .qh-soft{flex:1;min-height:46px;border-radius:14px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.04);color:#dbe7f5;font-family:Tajawal,sans-serif;font-weight:800;font-size:.8rem;cursor:pointer}' +
    '#quranHome .qh-soft b{color:#f4c95d}' +
    'body:not(.dark-mode) #quranHome .qh-surah,html[data-rafiq-theme="light"] #quranHome .qh-surah{color:#8a6408}' +
    'body:not(.dark-mode) #quranHome .qh-card,html[data-rafiq-theme="light"] #quranHome .qh-card{background:linear-gradient(135deg,#fffdf7,#f7efd8);border-color:rgba(160,120,32,.4)}' +
    'body:not(.dark-mode) #quranHome .qh-eyebrow,html[data-rafiq-theme="light"] #quranHome .qh-eyebrow{color:#8a6408}' +
    'body:not(.dark-mode) #quranHome .qh-meta,html[data-rafiq-theme="light"] #quranHome .qh-meta{color:#4a3a12}';

  function style() {
    if (document.getElementById('rfqQuranHomeCss')) return;
    var st = document.createElement('style');
    st.id = 'rfqQuranHomeCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function $(id) { return document.getElementById(id); }
  function num(v) { var n = parseInt(v, 10); return isFinite(n) ? n : 0; }

  function lastPage() {
    try {
      var p = num(localStorage.getItem('rm_quran_last'));
      if (p >= 1 && p <= 604) return p;
      p = num(localStorage.getItem('rm_quran_resume'));
      if (p >= 1 && p <= 604) return p;
    } catch (e) {}
    try { if (typeof currentPage === 'number' && currentPage >= 1 && currentPage <= 604) return currentPage; } catch (e) {}
    return 1;
  }

  function surahOf(page) {
    try { if (window.PAGE_TO_SURAH && PAGE_TO_SURAH[page]) return PAGE_TO_SURAH[page]; } catch (e) {}
    try { if (typeof PAGE_TO_SURAH !== 'undefined' && PAGE_TO_SURAH[page]) return PAGE_TO_SURAH[page]; } catch (e) {}
    return 1;
  }

  function surahName(n) {
    try { if (typeof SURAH_NAMES !== 'undefined' && SURAH_NAMES[n]) return SURAH_NAMES[n]; } catch (e) {}
    return 'سورة ' + n;
  }

  function favoritesCount() {
    var keys = ['rafiq_quran_surah_favorites_v1', 'rm_quran_favorites', 'quran_favorites', 'quranFavorites'];
    for (var i = 0; i < keys.length; i++) {
      try {
        var v = JSON.parse(localStorage.getItem(keys[i]) || '[]');
        if (Array.isArray(v)) return v.length;
      } catch (e) {}
    }
    return 0;
  }

  function lastReadCount() {
    var keys = ['rafiq_quran_surah_recent_v1', 'rm_quran_recent', 'quran_recent', 'rm_recent_surahs'];
    for (var i = 0; i < keys.length; i++) {
      try {
        var v = JSON.parse(localStorage.getItem(keys[i]) || '[]');
        if (Array.isArray(v)) return v.length;
      } catch (e) {}
    }
    return 0;
  }

  function click(selector) {
    var el = document.querySelector(selector);
    if (el) el.click();
  }

  function openResume() {
    var page = lastPage();
    try {
      if (typeof window.loadPage === 'function') { window.loadPage(page); return; }
    } catch (e) {}
    click('#rfqResumePageInline');
  }

  function build() {
    var host = $('indexContainer');
    if (!host || $('quranHome')) return;
    var page = lastPage();
    var surah = surahName(surahOf(page));
    var favs = favoritesCount();
    var recent = lastReadCount();

    var wrap = document.createElement('div');
    wrap.id = 'quranHome';
    wrap.innerHTML =
      '<div class="qh-card">' +
        '<span class="qh-live"></span>' +
        '<div class="qh-eyebrow">أكمل القراءة</div>' +
        '<div class="qh-surah" id="qhSurah">' + surah + '</div>' +
        '<div class="qh-meta" id="qhMeta">صفحة ' + page + ' من 604 · المصحف الشريف</div>' +
        '<button type="button" class="qh-go" id="qhGo">أكمل ←</button>' +
      '</div>' +
      '<div class="qh-two">' +
        '<button type="button" class="qh-big" data-qh="surahs">السور (114)</button>' +
        '<button type="button" class="qh-big" data-qh="juzs">الأجزاء (30)</button>' +
      '</div>' +
      '<div class="qh-chips">' +
        '<button type="button" class="qh-chip" data-qh="khatma">🎯 ختمة</button>' +
        '<button type="button" class="qh-chip" data-qh="ayat">🔍 بحث الآيات</button>' +
        '<button type="button" class="qh-chip" data-qh="marks">🔖 علاماتي</button>' +
        '<button type="button" class="qh-chip" data-qh="more">⋯ المزيد</button>' +
      '</div>' +
      '<div class="qh-more" id="qhMore">' +
        '<button type="button" data-qh="hifz">💎 حفظ القرآن</button>' +
        '<button type="button" data-qh="stats">📊 إحصائياتي</button>' +
        '<button type="button" data-qh="mushaf">📖 اختيار المصحف</button>' +
        '<button type="button" data-qh="download">⬇ تحميل للقراءة بدون إنترنت</button>' +
      '</div>' +
      '<div class="qh-row">' +
        '<button type="button" class="qh-soft" data-qh="recent">آخر قراءة <b>' + recent + '</b></button>' +
        '<button type="button" class="qh-soft" data-qh="fav">المفضلة <b>' + favs + '</b></button>' +
      '</div>';

    host.insertBefore(wrap, host.firstChild);

    wrap.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-qh]') : null;
      var id = b ? b.getAttribute('data-qh') : '';
      if (id === 'surahs') { click('#tabSurahs'); }
      else if (id === 'juzs') { click('#tabJuzs'); }
      else if (id === 'khatma') { click('[data-rfq-h="h4"]'); }
      else if (id === 'ayat') { click('[data-rfq-h="h6"]'); }
      else if (id === 'marks') { click('[data-rfq-h="h7"]'); }
      else if (id === 'more') { var m = $('qhMore'); if (m) m.classList.toggle('open'); }
      else if (id === 'hifz') { click('[data-rfq-h="h5"]'); }
      else if (id === 'stats') { click('[data-rfq-h="h8"]'); }
      else if (id === 'mushaf') { click('#mushafPickerBtn'); }
      else if (id === 'download') { click('[data-rfq-h="h10"]'); }
      else if (id === 'search') { click('#tabSearch'); setTimeout(function () { var i = $('searchInput'); if (i) { i.focus(); i.click(); } }, 220); }
      else if (id === 'recent' || id === 'fav') { click('#tabSurahs'); }
    });

    var go = $('qhGo');
    if (go) go.addEventListener('click', openResume);
  }

  function refresh() {
    var page = lastPage();
    var s = $('qhSurah');
    var m = $('qhMeta');
    if (s) s.textContent = surahName(surahOf(page));
    if (m) m.textContent = 'صفحة ' + page + ' من 604 · المصحف الشريف';
  }

  function boot() {
    style();
    build();
    refresh();
    var host = $('indexContainer');
    if (host && window.MutationObserver) {
      new MutationObserver(function () {
        if (host.style.display !== 'none') refresh();
      }).observe(host, { attributes: true, attributeFilter: ['style'] });
    }
    window.addEventListener('rfq:quran-index', refresh);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.setTimeout(boot, 600);
  window.setTimeout(build, 1600);
})();
