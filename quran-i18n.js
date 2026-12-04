/* Rafiq Quran: interface direction + page-by-page meaning translations.
   Qur'an translations are fetched from named editions; no AI-generated scripture text. */
(function () {
  'use strict';
  const LANGS = {
    ar: { dir: 'rtl', edition: '', pick: 'اختر لغة لعرض ترجمة معاني آيات الصفحة.', title: 'ترجمة معاني الآيات', subtitle: 'تُعرض بجانب صفحة المصحف', label: 'لغة الترجمة', loading: 'جارٍ تحميل ترجمة الصفحة…', error: 'تعذر تحميل الترجمة. تحقق من الاتصال ثم أعد المحاولة.', retry: 'إعادة المحاولة', toolbar: ['🎯 ختمة', '💎 حفظ القرآن', '🔍 بحث الآيات', '🔖 علاماتي', '📊 إحصائياتي', '📖 المصحف', '⬇ تحميل'], source: 'الترجمة لمعاني الآيات وليست بديلًا عن النص العربي.', prev: '◀ السابقة', next: 'التالية ▶', save: '🔖 حفظ علامة', marks: '📚 علاماتي', surahs: 'السور (114)', juzs: 'الأجزاء (30)', search: 'بحث' },
    en: { dir: 'ltr', edition: 'en.sahih', title: 'Verse meanings', subtitle: 'Shown beside the Mushaf page', label: 'Translation language', loading: 'Loading page translation…', error: 'Could not load the translation. Check your connection and retry.', retry: 'Retry', toolbar: ['🎯 Khatma plan', '💎 Memorization', '🔍 Search verses', '🔖 Bookmarks', '📊 Reading stats', '📖 Mushaf', '⬇ Download'], source: 'This is a translation of the meanings and does not replace the Arabic Qur’anic text.', prev: '◀ Previous', next: 'Next ▶', save: '🔖 Save bookmark', marks: '📚 Bookmarks', surahs: 'Surahs (114)', juzs: 'Juz (30)', search: 'Search' },
    ur: { dir: 'rtl', edition: 'ur.jalandhry', title: 'آیات کا ترجمہ', subtitle: 'مصحف کے صفحے کے ساتھ', label: 'ترجمے کی زبان', loading: 'صفحے کا ترجمہ لوڈ ہو رہا ہے…', error: 'ترجمہ نہیں مل سکا۔ انٹرنیٹ دیکھ کر دوبارہ کوشش کریں۔', retry: 'دوبارہ کوشش', toolbar: ['🎯 ختم قرآن', '💎 حفظ قرآن', '🔍 آیات تلاش', '🔖 میرے نشانات', '📊 مطالعہ اعداد', '📖 مصحف', '⬇ ڈاؤن لوڈ'], source: 'یہ آیات کے مفہوم کا ترجمہ ہے، عربی قرآنی متن کا متبادل نہیں۔', prev: '◀ پچھلا', next: 'اگلا ▶', save: '🔖 نشان محفوظ کریں', marks: '📚 میرے نشانات', surahs: 'سورتیں (114)', juzs: 'پارے (30)', search: 'تلاش' },
    fr: { dir: 'ltr', edition: 'fr.hamidullah', title: 'Sens des versets', subtitle: 'Affiché à côté de la page du Mushaf', label: 'Langue de traduction', loading: 'Chargement de la traduction…', error: 'Impossible de charger la traduction. Vérifiez la connexion puis réessayez.', retry: 'Réessayer', toolbar: ['🎯 Programme de lecture', '💎 Mémorisation', '🔍 Chercher un verset', '🔖 Signets', '📊 Statistiques', '📖 Mushaf', '⬇ Télécharger'], source: 'Cette traduction des sens ne remplace pas le texte coranique arabe.', prev: '◀ Précédent', next: 'Suivant ▶', save: '🔖 Enregistrer', marks: '📚 Signets', surahs: 'Sourates (114)', juzs: 'Juz (30)', search: 'Recherche' },
    hi: { dir: 'ltr', edition: 'hi.hindi', title: 'आयतों के अर्थ', subtitle: 'मुसहफ़ पृष्ठ के साथ दिखाया गया', label: 'अनुवाद की भाषा', loading: 'पृष्ठ का अनुवाद लोड हो रहा है…', error: 'अनुवाद लोड नहीं हो सका। इंटरनेट कनेक्शन जाँचकर फिर कोशिश करें।', retry: 'फिर कोशिश करें', toolbar: ['🎯 पाठ योजना', '💎 याद करना', '🔍 आयत खोजें', '🔖 बुकमार्क', '📊 पढ़ने के आँकड़े', '📖 मुसहफ़', '⬇ डाउनलोड'], source: 'यह आयतों के अर्थ का अनुवाद है, अरबी क़ुरआन के मूल पाठ का विकल्प नहीं।', prev: '◀ पिछला', next: 'अगला ▶', save: '🔖 बुकमार्क सहेजें', marks: '📚 बुकमार्क', surahs: 'सूरह (114)', juzs: 'पारे (30)', search: 'खोजें' },
    ru: { dir: 'ltr', edition: 'ru.kuliev', title: 'Смысл аятов', subtitle: 'Показано рядом со страницей мусхафа', label: 'Язык перевода', loading: 'Загрузка перевода страницы…', error: 'Не удалось загрузить перевод. Проверьте подключение и попробуйте снова.', retry: 'Повторить', toolbar: ['🎯 План чтения', '💎 Запоминание', '🔍 Поиск аятов', '🔖 Закладки', '📊 Статистика чтения', '📖 Мусхаф', '⬇ Скачать'], source: 'Это перевод смыслов аятов, а не замена арабскому тексту Корана.', prev: '◀ Назад', next: 'Далее ▶', save: '🔖 Сохранить закладку', marks: '📚 Закладки', surahs: 'Суры (114)', juzs: 'Джуз (30)', search: 'Поиск' },
    it: { dir: 'ltr', edition: 'it.piccardo', title: 'Significato dei versetti', subtitle: 'Visualizzato accanto alla pagina del Mushaf', label: 'Lingua della traduzione', loading: 'Caricamento della traduzione della pagina…', error: 'Impossibile caricare la traduzione. Controlla la connessione e riprova.', retry: 'Riprova', toolbar: ['🎯 Piano di lettura', '💎 Memorizzazione', '🔍 Cerca versetti', '🔖 Segnalibri', '📊 Statistiche', '📖 Mushaf', '⬇ Scarica'], source: 'Questa è una traduzione dei significati e non sostituisce il testo coranico arabo.', prev: '◀ Precedente', next: 'Successiva ▶', save: '🔖 Salva segnalibro', marks: '📚 Segnalibri', surahs: 'Sure (114)', juzs: 'Juz (30)', search: 'Cerca' },
    ja: { dir: 'ltr', edition: 'ja.japanese', title: 'クルアーンの意味', subtitle: 'ムスハフのページの横に表示', label: '翻訳の言語', loading: 'ページの翻訳を読み込み中…', error: '翻訳を読み込めませんでした。接続を確認して再試行してください。', retry: '再試行', toolbar: ['🎯 読書計画', '💎 暗記', '🔍 節を検索', '🔖 ブックマーク', '📊 読書統計', '📖 ムスハフ', '⬇ ダウンロード'], source: 'これは意味の翻訳であり、アラビア語のクルアーン本文に代わるものではありません。', prev: '◀ 前へ', next: '次へ ▶', save: '🔖 ブックマークを保存', marks: '📚 ブックマーク', surahs: 'スーラ (114)', juzs: 'ジュズ (30)', search: '検索' },
    zh: { dir: 'ltr', edition: 'zh.jian', title: '经文含义', subtitle: '显示在古兰经页面旁边', label: '翻译语言', loading: '正在加载本页译文…', error: '无法加载译文。请检查网络连接后重试。', retry: '重试', toolbar: ['🎯 诵读计划', '💎 背诵', '🔍 搜索经文', '🔖 书签', '📊 阅读统计', '📖 穆斯哈夫', '⬇ 下载'], source: '这是经文含义的翻译，不替代阿拉伯语《古兰经》原文。', prev: '◀ 上一页', next: '下一页 ▶', save: '🔖 保存书签', marks: '📚 书签', surahs: '章 (114)', juzs: '卷 (30)', search: '搜索' },
    es: { dir: 'ltr', edition: 'es.cortes', title: 'Significado de los versículos', subtitle: 'Se muestra junto a la página del Mushaf', label: 'Idioma de la traducción', loading: 'Cargando la traducción de la página…', error: 'No se pudo cargar la traducción. Compruebe su conexión e inténtelo de nuevo.', retry: 'Reintentar', toolbar: ['🎯 Plan de lectura', '💎 Memorizar', '🔍 Buscar versículos', '🔖 Marcadores', '📊 Estadísticas', '📖 Mushaf', '⬇ Descargar'], source: 'Esta es una traducción del significado y no sustituye el texto árabe del Corán.', prev: '◀ Anterior', next: 'Siguiente ▶', save: '🔖 Guardar marcador', marks: '📚 Marcadores', surahs: 'Suras (114)', juzs: 'Yuz (30)', search: 'Buscar' },
    de: { dir: 'ltr', edition: 'de.bubenheim', title: 'Bedeutung der Verse', subtitle: 'Neben der Mushaf-Seite angezeigt', label: 'Übersetzungssprache', loading: 'Seitenübersetzung wird geladen…', error: 'Die Übersetzung konnte nicht geladen werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.', retry: 'Erneut versuchen', toolbar: ['🎯 Leseplan', '💎 Auswendiglernen', '🔍 Verse suchen', '🔖 Lesezeichen', '📊 Lesestatistik', '📖 Mushaf', '⬇ Herunterladen'], source: 'Diese Übersetzung der Bedeutungen ersetzt nicht den arabischen Qur’an-Text.', prev: '◀ Zurück', next: 'Weiter ▶', save: '🔖 Lesezeichen speichern', marks: '📚 Lesezeichen', surahs: 'Suren (114)', juzs: 'Dschuz (30)', search: 'Suchen' },
    id: { dir: 'ltr', edition: 'id.indonesian', title: 'Makna Ayat', subtitle: 'Ditampilkan di samping halaman mushaf', label: 'Bahasa terjemahan', loading: 'Memuat terjemahan halaman…', error: 'Terjemahan tidak dapat dimuat. Periksa koneksi lalu coba lagi.', retry: 'Coba lagi', toolbar: ['🎯 Rencana khatam', '💎 Hafalan', '🔍 Cari ayat', '🔖 Penanda', '📊 Statistik', '📖 Mushaf', '⬇ Unduh'], source: 'Terjemahan makna ayat; tidak menggantikan teks Al-Qur’an berbahasa Arab.', prev: '◀ Sebelumnya', next: 'Berikutnya ▶', save: '🔖 Simpan penanda', marks: '📚 Penanda', surahs: 'Surah (114)', juzs: 'Juz (30)', search: 'Cari' },
    tr: { dir: 'ltr', edition: 'tr.diyanet', title: 'Ayetlerin Anlamı', subtitle: 'Mushaf sayfasının yanında gösterilir', label: 'Meal dili', loading: 'Sayfa meali yükleniyor…', error: 'Meal yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.', retry: 'Yeniden dene', toolbar: ['🎯 Hatim planı', '💎 Ezber', '🔍 Ayet ara', '🔖 Yer imleri', '📊 Okuma istatistikleri', '📖 Mushaf', '⬇ İndir'], source: 'Bu, ayetlerin anlamına dair bir mealdir; Arapça Kur’an metninin yerine geçmez.', prev: '◀ Önceki', next: 'Sonraki ▶', save: '🔖 Yer imi ekle', marks: '📚 Yer imleri', surahs: 'Sureler (114)', juzs: 'Cüzler (30)', search: 'Ara' },
    ko: { dir: 'ltr', edition: 'ko.korean', title: '구절의 의미', subtitle: '무스하프 페이지 옆에 표시됩니다', label: '번역 언어', loading: '페이지 번역을 불러오는 중…', error: '번역을 불러오지 못했습니다. 연결을 확인한 뒤 다시 시도하세요.', retry: '다시 시도', toolbar: ['🎯 완독 계획', '💎 암기', '🔍 구절 검색', '🔖 즐겨찾기', '📊 읽기 통계', '📖 무스하프', '⬇ 다운로드'], source: '이 번역은 구절의 의미를 옮긴 것으로 아랍어 꾸란 본문을 대신하지 않습니다.', prev: '◀ 이전', next: '다음 ▶', save: '🔖 즐겨찾기 저장', marks: '📚 즐겨찾기', surahs: '수라 (114)', juzs: '주즈 (30)', search: '검색' },
  };
  const $ = (id) => document.getElementById(id);
  const safe = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  let selectedLang = 'ar';
  let requestId = 0;
  let highlightedAyah = null;
  let userPickedEdition = false;

  function showUxToast(message) {
    const old = document.querySelector('.rfq-ux-toast');
    if (old) old.remove();
    const toast = document.createElement('div');
    toast.className = 'rfq-ux-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = message;
    document.body.appendChild(toast);
    window.setTimeout(() => toast.classList.add('show'), 10);
    window.setTimeout(() => { toast.classList.remove('show'); window.setTimeout(() => toast.remove(), 250); }, 3200);
  }

  function markAyahOnMushaf(globalNumber, label) {
    const area = $('pageImageArea');
    if (!area) return;
    let marker = $('rfqAyahFocus');
    if (!marker) {
      marker = document.createElement('div');
      marker.id = 'rfqAyahFocus';
      marker.className = 'rfq-ayah-focus';
      area.appendChild(marker);
    }
    marker.textContent = '📌 ' + (label || 'تم تحديد الآية') + ' — اضغط مرة أخرى لإخفاء التحديد';
    marker.classList.add('show');
    marker.onclick = () => marker.classList.remove('show');
    area.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function toggleTranslation() {
    const panel = $('quranTranslationPanel');
    if (!panel) return;
    const hidden = panel.classList.toggle('is-hidden');
    const button = $('qtToggleBtn');
    if (button) {
      button.textContent = hidden ? '📖 عرض الترجمة' : 'إخفاء الترجمة';
      button.setAttribute('aria-expanded', String(!hidden));
    }
  }

  function toggleComfortMode() {
    if (typeof window._toggleImmersive === 'function') window._toggleImmersive();
    else document.getElementById('readerView')?.classList.toggle('immersive');
  }

  function currentPageNumber() {
    const page = (typeof currentPage !== "undefined" ? currentPage : window.currentPage) || 1;
    return Math.max(1, Math.min(604, Number(page)));
  }
  function applyInterfaceLanguage(code, remember) {
    selectedLang = LANGS[code] ? code : 'ar';
    const cfg = LANGS[selectedLang];
    document.documentElement.lang = selectedLang;
    document.documentElement.dir = cfg.dir;
    document.body.dir = cfg.dir;
    ['rfqLanguage','rfqLanguageReader'].forEach(id => { const picker = $(id); if (picker && picker.value !== selectedLang) picker.value = selectedLang; });
    const panel = $('quranTranslationPanel');
    if (panel) { panel.lang = selectedLang; panel.dir = cfg.dir; }
    document.title = ({ar:'القرآن الكريم — المصحف الشريف', en:'The Holy Quran — Mushaf', ur:'قرآن کریم — مصحف', fr:'Le Saint Coran — Mushaf', de:'Der Heilige Koran — Mushaf', es:'El Sagrado Corán — Mushaf', it:'Il Sacro Corano — Mushaf', ja:'聖クルアーン — ムスハフ', zh:'古兰经 — 穆斯哈夫', hi:'पवित्र क़ुरआन — मुसहफ़', ru:'Священный Коран — Мусхаф', id:'Al-Qur’an — Mushaf', tr:'Kur’an-ı Kerim — Mushaf'})[selectedLang];
    const edition = $('qtEdition');
    if (edition && !userPickedEdition) edition.value = cfg.edition;
    const set = (id, text) => { const el = $(id); if (el) el.textContent = text; };
    set('qtTitle', cfg.title); set('qtSubtitle', cfg.subtitle); set('qtLangLabel', cfg.label); set('qtAttribution', cfg.source); set('qtInterfaceLabel', ({ar:'لغة الواجهة',en:'Interface language',ur:'انٹرفیس کی زبان',fr:'Langue de l’interface',de:'Sprache der Oberfläche',es:'Idioma de la interfaz',it:'Lingua dell’interfaccia',ja:'表示言語',zh:'界面语言',hi:'इंटरफ़ेस की भाषा',ru:'Язык интерфейса',id:'Bahasa antarmuka',tr:'Arayüz dili'})[selectedLang]);
    const toolbar = document.querySelector('.index-toolbar');
    if (toolbar) { const actions = ['openKhatmaPanel()','openHifzPanel()','openAyahSearch()','openBookmarksPanel()','openStatsPanel()','openMushafPicker()','openDownloadPanel()']; const buttons = Array.from(toolbar.querySelectorAll('button')); actions.forEach((action,i) => { const b = buttons.find(x => (x.getAttribute('onclick')||'').includes(action)); if (b && cfg.toolbar[i]) b.textContent = cfg.toolbar[i]; }); }
    const mushafTitle = document.querySelector('#mushafPickerOverlay .dl-title'); if (mushafTitle) mushafTitle.textContent = ({ar:'📖 اختار المصحف',en:'📖 Choose Mushaf',ur:'📖 مصحف منتخب کریں',fr:'📖 Choisir le Mushaf',de:'📖 Mushaf auswählen',es:'📖 Elegir Mushaf',it:'📖 Scegli Mushaf',ja:'📖 ムスハフを選択',zh:'📖 选择古兰经版本',hi:'📖 मुसहफ़ चुनें',ru:'📖 Выбрать мусхаф'})[selectedLang];
    const nav = $('navBar');
    if (nav) {
      const setNav = (h, text) => { const b = nav.querySelector('.nav-btn[data-rfq-h="' + h + '"]'); if (b) b.textContent = text; };
      setNav('h29', cfg.prev);
      setNav('h30', cfg.next);
      setNav('h33', cfg.save);
      setNav('h34', cfg.marks);
    }
    set('tabSurahs', cfg.surahs); set('tabJuzs', cfg.juzs);
    const search = $('tabSearch'); if (search) search.innerHTML = '<svg class=\"rfq-ico-search\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" aria-hidden=\"true\" style=\"vertical-align:-.125em\"><circle cx=\"11\" cy=\"11\" r=\"7\"/><line x1=\"16.5\" y1=\"16.5\" x2=\"21\" y2=\"21\"/></svg> ' + safe(cfg.search);
    if (remember) { try { localStorage.setItem('rm_quran_lang', selectedLang); } catch (_) {} }
    loadPageTranslation(currentPageNumber());
  }

  async function loadPageTranslation(page) {
    const out = $('qtContent'); const editionSelect = $('qtEdition');
    if (!out || !editionSelect) return;
    const cfg = LANGS[selectedLang] || LANGS.ar;
    const edition = editionSelect.value || cfg.edition;
    const id = ++requestId;
    if (!edition) { out.dir = cfg.dir; out.innerHTML = '<p class="qt-empty" dir="auto">' + safe(cfg.pick || '') + '</p>'; return; } /* لا ترجمة حتى يختار المستخدم لغة */
    out.innerHTML = '<p class="qt-status" dir="auto">' + safe(cfg.loading) + '</p>';
    const url = 'https://api.alquran.cloud/v1/page/' + encodeURIComponent(page) + '/' + encodeURIComponent(edition);
    try {
      let response = null;
      try { if (window.caches) { const cache = await caches.open('rfq-translations-v1'); response = await cache.match(url); } } catch (_) {}
      if (!response) {
        response = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        try { if (window.caches) { const cache = await caches.open('rfq-translations-v1'); await cache.put(url, response.clone()); } } catch (_) {}
      }
      const payload = await response.json();
      const ayahs = payload && payload.data && payload.data.ayahs;
      if (id !== requestId) return;
      if (!Array.isArray(ayahs) || !ayahs.length) throw new Error('No ayahs');
      const editionDirection = { 'en.sahih':'ltr', 'fr.hamidullah':'ltr', 'de.bubenheim':'ltr', 'es.cortes':'ltr', 'it.piccardo':'ltr', 'ja.japanese':'ltr', 'zh.jian':'ltr', 'hi.hindi':'ltr', 'ru.kuliev':'ltr', 'id.indonesian':'ltr', 'tr.diyanet':'ltr', 'ko.korean':'ltr' };
      out.dir = editionDirection[edition] || 'rtl';
      out.lang = selectedLang;
      out.innerHTML = ayahs.map(a => '<div class="qt-ayah" data-ayah-global="' + safe(a.number) + '" tabindex="0" role="button" dir="auto"><span class="qt-num" aria-label="' + safe(a.numberInSurah) + '">' + safe(a.numberInSurah) + '</span>' + safe(a.text) + '</div>').join('');
      out.querySelectorAll('.qt-ayah').forEach((ayah) => {
        const selectAyah = () => {
          highlightedAyah = Number(ayah.dataset.ayahGlobal);
          applyHighlight();
          markAyahOnMushaf(highlightedAyah, 'الآية ' + (ayah.querySelector('.qt-num')?.textContent || ''));
        };
        ayah.addEventListener('click', selectAyah);
        ayah.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectAyah(); } });
      });
      applyHighlight();
    } catch (err) {
      if (id !== requestId) return;
      out.innerHTML = '<div class="qt-status" dir="auto">' + safe(cfg.error) + '<br><button class="qt-retry" type="button">' + safe(cfg.retry) + '</button></div>';
      const retry = out.querySelector('.qt-retry'); if (retry) retry.addEventListener('click', () => loadPageTranslation(page));
    }
  }

  function boot() {
    try { selectedLang = localStorage.getItem('rm_quran_lang') || 'ar'; } catch (_) {}
    const langPicker = $('rfqLanguage');
    if (langPicker) langPicker.addEventListener('change', () => { userPickedEdition = false; applyInterfaceLanguage(langPicker.value, true); showUxToast('✅ تم تغيير لغة الواجهة'); });
    const languageControl = document.querySelector('.rfq-language-control');
    if (languageControl && langPicker) {
      languageControl.addEventListener('click', (event) => {
        if (event.target === langPicker) return;
        event.preventDefault();
        try {
          if (typeof langPicker.showPicker === 'function') langPicker.showPicker();
          else { langPicker.focus(); langPicker.click(); }
        } catch (_) {
          langPicker.focus();
          langPicker.click();
        }
      });
    }
    const readerLangPicker = $('rfqLanguageReader');
    if (readerLangPicker) readerLangPicker.addEventListener('change', () => { userPickedEdition = false; applyInterfaceLanguage(readerLangPicker.value, true); showUxToast('✅ تم تغيير لغة الواجهة'); });
    const editionPicker = $('qtEdition');
    if (editionPicker) editionPicker.addEventListener('change', () => { userPickedEdition = true; loadPageTranslation(currentPageNumber()); });
    const header = document.querySelector('.qt-header');
    if (header && !$('qtToggleBtn')) {
      const actions = document.createElement('div');
      actions.className = 'qt-actions';
      actions.innerHTML = '<button type="button" id="qtToggleBtn" class="qt-action-btn" aria-expanded="true">إخفاء الترجمة</button><button type="button" class="qt-action-btn" id="qtComfortBtn">📖 وضع قراءة مريح</button>';
      header.appendChild(actions);
      $('qtToggleBtn').addEventListener('click', toggleTranslation);
      $('qtComfortBtn').addEventListener('click', () => { if (typeof window.rmcToggle === 'function') window.rmcToggle(); else toggleComfortMode(); });
    }
    function getLastQuranPage() {
      let p = 0;
      // rm_quran_last يُحدَّث من كل صفحة تُفتح (حتى عند الانتقال لسورة) فهو الأحدث دائمًا؛
      // rm_quran_resume احتياطي فقط لأنه لا يُكتب عند القفز المباشر للسور.
      try { p = Number(localStorage.getItem('rm_quran_last') || 0); } catch (_) {}
      if (!p || p < 1 || p > 604) { try { p = Number(localStorage.getItem('rm_quran_resume') || 0); } catch (_) {} }
      if (!p || p < 1 || p > 604) {
        try {
          if (typeof currentPage === 'number' && currentPage >= 1 && currentPage <= 604) {
            p = currentPage;
          } else if (typeof window.currentPage === 'number' && window.currentPage >= 1 && window.currentPage <= 604) {
            p = window.currentPage;
          }
        } catch (_) {}
      }
      if (!p || p < 1 || p > 604) {
        try {
          const kp = JSON.parse(localStorage.getItem('khatmaPlan') || '{}');
          if (kp && kp.lastPage >= 1 && kp.lastPage <= 604) p = Number(kp.lastPage);
          else if (kp && kp.bookmark && kp.bookmark.page >= 1 && kp.bookmark.page <= 604) p = Number(kp.bookmark.page);
        } catch (_) {}
      }
      if (!p || p < 1 || p > 604) {
        try {
          const st = JSON.parse(localStorage.getItem('quran_reading_stats') || '{}');
          if (st && st.lastPage >= 1 && st.lastPage <= 604) p = Number(st.lastPage);
        } catch (_) {}
      }
      return (p >= 1 && p <= 604) ? p : 1;
    }
    function saveCurrentQuranPage(p) {
      try {
        if (p == null) { /* لا نكتب فوق مكان القراءة المحفوظ إلا لو المستخدم فعلاً داخل شاشة القراءة */
          const ic = document.getElementById('indexContainer');
          if (!ic || ic.offsetHeight > 0) return; /* الفهرس ظاهر = لا قراءة جارية */
        }
        const page = Number(p != null ? p : currentPageNumber());
        if (Number.isInteger(page) && page >= 1 && page <= 604) {
          localStorage.setItem('rm_quran_last', String(page));
          localStorage.setItem('rm_quran_resume', String(page));
          const surah = (typeof PAGE_TO_SURAH !== 'undefined' && PAGE_TO_SURAH[page]) ? PAGE_TO_SURAH[page] : null;
          if (surah) localStorage.setItem('rm_surah_last_' + surah, String(page));
        }
      } catch (_) {}
    }
    function ensureFinderTools() {
      let tools = $('quranFinderTools');
      if (!tools) {
        const host = $('surahList') || $('searchResultCount');
        if (!host || !host.parentNode) return null;
        tools = document.createElement('div');
        tools.id = 'quranFinderTools';
        const row = document.createElement('div');
        row.className = 'qf-filter-row';
        tools.appendChild(row);
        host.parentNode.insertBefore(tools, host);
      }
      if (!$('rfqFinderToolsStyle')) {
        const st = document.createElement('style');
        st.id = 'rfqFinderToolsStyle';
        st.textContent = '#quranFinderTools{margin:0 0 12px}' +
          '#quranFinderTools .qf-filter-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
          '#quranFinderTools .qf-chip{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:38px;padding:7px 14px;border:1px solid rgba(212,175,55,.45);border-radius:999px;background:rgba(212,175,55,.12);color:var(--gold-l,#f0d060);font:700 .88rem Tajawal,sans-serif;cursor:pointer;transition:background .18s,border-color .18s}' +
          '#quranFinderTools .qf-chip:hover{background:rgba(212,175,55,.22);border-color:var(--gold,#d4af37)}' +
          '#quranFinderTools .qf-chip:active{transform:scale(.98)}' +
          'body:not(.dark-mode) #quranFinderTools .qf-chip,html[data-rafiq-theme="light"] #quranFinderTools .qf-chip{background:#fffdf7;color:#6b4a10;border-color:rgba(160,120,32,.45)}';
        document.head.appendChild(st);
      }
      return tools.querySelector('.qf-filter-row');
    }
    /* آخر آية سُمعت فعليًا — يحفظها محرّك المزامنة مع أي قارئ */
    function heardAyahGlobal() {
      try { return Math.max(0, Number(localStorage.getItem('rm_quran_last_ayah') || 0) || 0); } catch (_) { return 0; }
    }
    function restoreLastAyahOnPage(page) {
      try {
        const g = heardAyahGlobal();
        if (!g) return false;
        const info = (window.__rmAudioSync && typeof window.__rmAudioSync.ayahInfo === 'function') ? window.__rmAudioSync.ayahInfo(g) : null;
        if (!info) return false;
        const keys = (window.RFQ_PAGE_KEYS || [])[page - 1];
        if (keys && keys.length) {
          const onPage = keys.some(function (k) { return k[0] === info.surah && k[1] === info.ayah; });
          if (!onPage) return false;
        }
        highlightAyah(g);
        const surahName = (typeof SURAH_NAMES !== 'undefined' && SURAH_NAMES[info.surah]) ? SURAH_NAMES[info.surah] : ('سورة ' + info.surah);
        showUxToast('📖 استُكملت من الآية ' + info.ayah + ' — سورة ' + surahName + ' (صفحة ' + page + ')');
        return true;
      } catch (_) { return false; }
    }
    window.rfqRestoreLastAyah = restoreLastAyahOnPage;
    window.rfqLastHeardAyah = heardAyahGlobal;
    function markResumePage(p) {
      try {
        const page = Number(p != null ? p : currentPageNumber());
        if (Number.isInteger(page) && page >= 1 && page <= 604) localStorage.setItem('rm_quran_resume', String(page));
      } catch (_) {}
    }
    function ensurePageResumeButton() {
      try {
        const indexContainer = $('indexContainer');
        const readerView = $('readerView');
        if (!indexContainer || (readerView && readerView.style.display === 'flex')) return;
        const row = ensureFinderTools();
        if (!row) return;

        // 1. زر استكمال القراءة
        let resume = $('rfqResumePageInline');
        const last = getLastQuranPage();
        if (!resume) {
          resume = document.createElement('button');
          resume.type = 'button';
          resume.id = 'rfqResumePageInline';
          resume.className = 'qf-chip';
          resume.textContent = '▶ استكمال القراءة';
          row.appendChild(resume);
        }
        resume.title = 'الانتقال إلى آخر صفحة فتحتها في المصحف (صفحة ' + last + ')';
        resume.onclick = function () {
          const page = getLastQuranPage();
          if (page >= 1 && page <= 604 && typeof window.loadPage === 'function') {
            window.loadPage(page);
            window.setTimeout(function () { restoreLastAyahOnPage(page); }, 900);
          }
        };
        resume.style.display = 'inline-flex';

        // 2. زر استكمال من آخر آية مسموعة — يبقى دائمًا موجودًا وظاهرًا في مكانه بجوار زر استكمال القراءة
        let audioResume = $('rfqResumeInline');
        if (!audioResume) {
          audioResume = document.createElement('button');
          audioResume.type = 'button';
          audioResume.id = 'rfqResumeInline';
          audioResume.className = 'qf-chip';
          audioResume.textContent = '▶ استكمال من آخر آية مسموعة';
          if (resume.nextSibling) {
            row.insertBefore(audioResume, resume.nextSibling);
          } else {
            row.appendChild(audioResume);
          }
        }
        audioResume.style.display = 'inline-flex';
        if (typeof window.rfqOfferAudioResume === 'function') {
          window.rfqOfferAudioResume();
        } else {
          audioResume.onclick = function () {
            if (typeof window.rfqResumeAudio === 'function') {
              window.rfqResumeAudio();
            }
          };
        }
      } catch (_) {}
    }
    window.ensurePageResumeButton = ensurePageResumeButton;
    function scheduleEnsureResumeButton() {
      ensurePageResumeButton();
      window.setTimeout(ensurePageResumeButton, 80);
      window.setTimeout(ensurePageResumeButton, 350);
      window.setTimeout(ensurePageResumeButton, 1000);
    }
    scheduleEnsureResumeButton();
    applyInterfaceLanguage(selectedLang, false);
    const original = window.loadPage;
    if (typeof original === 'function') {
      window.loadPage = function (page) {
        const requestedPage = Number(page);
        const valid = Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 604;
        if (valid && !window.__rfqSurahJump) {
          saveCurrentQuranPage(requestedPage);
          markResumePage(requestedPage);
        }
        const result = original.apply(this, arguments);
        window.setTimeout(() => {
          loadPageTranslation(Number(page) || currentPageNumber());
        }, 80);
        if (valid) {
          window.setTimeout(() => {
            if (currentPageNumber() === requestedPage) { markResumePage(requestedPage); ensurePageResumeButton(); }
          }, 12000);
        }
        return result;
      };
    }
    const origBackToIndex = window.backToIndex;
    window.backToIndex = function () {
      saveCurrentQuranPage();
      if (typeof origBackToIndex === 'function') origBackToIndex.apply(this, arguments);
      scheduleEnsureResumeButton();
    };
    window.goToIndex = window.backToIndex;
    window.addEventListener('beforeunload', () => saveCurrentQuranPage());
    window.addEventListener('pagehide', () => saveCurrentQuranPage());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveCurrentQuranPage();
    });
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin) return;
      const d = e && e.data;
      if (d === 'quran:close' || (d && (d.type === 'rm-home' || d.type === 'quran:close'))) {
        saveCurrentQuranPage();
      }
    });
    const searchWrap = $('searchBarWrapper');
    if (searchWrap && searchWrap.parentNode && window.MutationObserver) {
      new MutationObserver(() => {
        ensurePageResumeButton();
      }).observe(searchWrap.parentNode, { childList: true });
    }
    const rv = $('readerView');
    if (rv && window.MutationObserver) {
      new MutationObserver(() => {
        if (rv.style.display === 'none' || rv.style.display === '') {
          scheduleEnsureResumeButton();
        }
      }).observe(rv, { attributes: true, attributeFilter: ['style', 'class'] });
    }
    const wrapper = $('imgWrapper');
    if (wrapper && window.MutationObserver) new MutationObserver(() => {
      const page = currentPageNumber();
      if (page !== Number(wrapper.dataset.translationPage || 0)) {
        wrapper.dataset.translationPage = String(page);
        loadPageTranslation(page);
      }
    }).observe(wrapper, { childList: true });
  }
  function applyHighlight() {
    const out = $('qtContent'); if (!out) return;
    out.querySelectorAll('.qt-ayah.is-playing').forEach(el => el.classList.remove('is-playing'));
    if (highlightedAyah == null) return;
    const el = out.querySelector('[data-ayah-global="' + CSS.escape(String(highlightedAyah)) + '"]');
    if (el) { el.classList.add('is-playing'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }
  function highlightAyah(globalNumber) { highlightedAyah = Number(globalNumber); applyHighlight(); }
  function clearHighlight() { highlightedAyah = null; applyHighlight(); }
  window.RafiqQuranI18n = { setLanguage: applyInterfaceLanguage, loadTranslation: loadPageTranslation, highlightAyah, clearHighlight, toggleTranslation };
  window.showQuranUxToast = showUxToast;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
