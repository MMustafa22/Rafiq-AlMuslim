/* رفيق المسلم — «آية وحديث اليوم» في الزر العائم + إشعار يومي + واجهة إنجليزية */
(function () {
  "use strict";
  if (window.__rfqDaily) return;
  window.__rfqDaily = true;

  var AYAH_KEY = "rfq_daily_ayah_v1", HD_KEY = "rfq_daily_hadith_v1";
  var NOTIF_KEY = "rfq_daily_notify", TIME_KEY = "rfq_daily_time", LAST_KEY = "rfq_daily_last";
  var LANG_KEY = "rfq_ui_lang";

  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
    return null;
  }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function dayIndex() { return Math.floor(Date.now() / 86400000); }
  function isEn() { return ls(LANG_KEY) === "en"; }

  var TILES = {
    "أسماء الله الحسنى": "Allah's Names",
    "القرآن الكريم": "The Quran",
    "رياض الصالحين": "Riyad as-Salihin",
    "الأربعين النووية": "40 Hadith (Nawawi)",
    "الرفيق اليومي": "Daily Companion",
    "أذكار الصباح": "Morning Adhkar",
    "أذكار المساء": "Evening Adhkar",
    "أذكار النوم": "Sleep Adhkar",
    "حياة الصحابة": "The Companions",
    "السيرة النبوية": "The Prophet's Life",
    "الفقه الميسّر": "Simple Fiqh",
    "قصص الأنبياء": "Prophets' Stories",
    "خواطر الشعراوي": "El-Shaarawi Talks",
    "رفيق التطوير": "Self Development",
    "ابتهالات": "Chants",
    "كنز الأدعية": "Duas",
    "رفيق رمضان": "Ramadan",
    "المسلم الصغير": "Kids Section",
    "مواقيت الصلاة": "Prayer Times",
    "حاسبة الزكاة": "Zakat",
    "سجل صلواتي": "My Prayers",
    "بطاقة آية": "Ayah Card",
    "الإحصائيات": "Statistics",
    "تقرير الشهر": "Monthly Report",
    "الإنجازات": "Achievements",
    "التحدّي": "Challenge",
    "التقويم الهجري": "Hijri Calendar",
    "مجتمع واتساب": "WhatsApp",
    "الإعدادات": "Settings",
    "من نحن": "About",
    "المصادر": "Sources",
    "اسم اليوم": "Name of the day",
    "آية وحديث اليوم": "Verse & Hadith"
  };

  function applyLang() {
    var en = isEn();
    document.documentElement.setAttribute("data-rfq-lang", en ? "en" : "ar");
    document.querySelectorAll(".home-tile .ht-label,.hub-btn .hub-lbl>span:first-child").forEach(function (el) {
      var t = el.textContent.trim();
      if (en) {
        if (TILES[t]) { if (!el.getAttribute("data-ar")) el.setAttribute("data-ar", t); el.textContent = TILES[t]; }
      } else if (el.getAttribute("data-ar")) {
        el.textContent = el.getAttribute("data-ar");
        el.removeAttribute("data-ar");
      }
    });
    var lbl = document.getElementById("rfqLangBtn");
    if (lbl) lbl.textContent = en ? "ع" : "EN";
    var p = document.getElementById("rfqDailyPanel");
    if (p) {
      p.querySelector("[data-daily-title]").textContent = en ? "Verse & Hadith of the day" : "آية وحديث اليوم";
      p.querySelector("[data-copy]").textContent = en ? "📋 Copy" : "📋 نسخ";
      p.querySelector("[data-share]").textContent = en ? "📤 Share" : "📤 مشاركة";
      var nb = p.querySelector("[data-notif]");
      nb.textContent = ls(NOTIF_KEY) === "on" ? (en ? "🔔 Daily reminder: on" : "🔔 الإشعار اليومي: مفعّل") : (en ? "🔔 Enable daily reminder" : "🔔 تفعيل الإشعار اليومي");
      var sub = document.querySelector(".hub-btn-daily .hub-sub");
      if (sub) sub.textContent = en ? "Tap to read" : "اضغط للقراءة";
    }
  }

  function css() {
    if (document.getElementById("rfqDailyCss")) return;
    var st = document.createElement("style");
    st.id = "rfqDailyCss";
    st.textContent =
      ".hub-btn-daily .hub-ic{color:#f3cd71}" +
      "#rfqDailyPanel{position:fixed;inset:0;z-index:100002;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.78);backdrop-filter:blur(6px)}" +
      "#rfqDailyPanel.open{display:flex}" +
      "#rfqDailyPanel .box{width:100%;max-width:560px;max-height:86vh;overflow:auto;padding:16px;border-radius:20px;border:1px solid rgba(212,175,55,.45);" +
      "background:linear-gradient(150deg,#16233a,#0f1b2d);color:#f8fafc;font-family:Tajawal,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.5)}" +
      "#rfqDailyPanel .hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}" +
      "#rfqDailyPanel h3{margin:0;font-size:1rem;color:#d4af37}" +
      "#rfqDailyPanel .x{width:36px;height:36px;border-radius:50%;border:1px solid rgba(212,175,55,.45);background:rgba(255,255,255,.06);color:inherit;font-size:1.2rem;cursor:pointer}" +
      "#rfqDailyPanel .a{margin:0 0 6px;font-size:1.05rem;font-weight:700;line-height:2}" +
      "#rfqDailyPanel .r{font-size:.76rem;color:#d4af37;margin-bottom:10px}" +
      "#rfqDailyPanel .h{padding-top:10px;border-top:1px solid rgba(212,175,55,.25);font-size:.9rem;line-height:1.95;margin:0}" +
      "#rfqDailyPanel .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}" +
      "#rfqDailyPanel .row button{flex:1 1 auto;min-height:42px;border:1px solid rgba(212,175,55,.5);background:rgba(212,175,55,.16);color:inherit;" +
      "border-radius:11px;padding:8px 12px;font:800 .8rem Tajawal,sans-serif;cursor:pointer}" +
      "#rfqDailyPanel .row #rfqLangBtn{flex:0 0 auto;min-width:46px}" +
      "html[data-rafiq-theme=\"light\"] #rfqDailyPanel{background:rgba(251,247,239,.9)}" +
      "html[data-rafiq-theme=\"light\"] #rfqDailyPanel .box{background:linear-gradient(150deg,#fffdf8,#f7efdd);color:#2b2115;border-color:rgba(163,120,19,.4)}" +
      "html[data-rafiq-theme=\"light\"] #rfqDailyPanel h3,html[data-rafiq-theme=\"light\"] #rfqDailyPanel .r{color:#8a6408}" +
      "html[data-rafiq-theme=\"light\"] #rfqDailyPanel .row button{border-color:rgba(163,120,19,.45);background:rgba(201,162,39,.18);color:#3b2c05}" +
      "html[data-rafiq-theme=\"light\"] #rfqDailyPanel .x{border-color:rgba(163,120,19,.45);background:rgba(201,162,39,.14);color:#3b2c05}" +
      "html[data-rafiq-theme=\"light\"] .hub-btn-daily .hub-ic{color:#8a6408}";
    document.head.appendChild(st);
  }

  function buildPanel() {
    if (document.getElementById("rfqDailyPanel")) return true;
    css();
    var en = isEn();
    var d = document.createElement("div");
    d.id = "rfqDailyPanel";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-modal", "true");
    d.setAttribute("aria-label", "آية وحديث اليوم");
    d.innerHTML = '<div class="box">' +
      '<div class="hd"><h3 data-daily-title>' + (en ? "Verse & Hadith of the day" : "آية وحديث اليوم") + "</h3>" +
      '<button class="x" id="rfqDailyClose" aria-label="إغلاق">×</button></div>' +
      '<p class="a" id="rfqDailyAyah">…</p>' +
      '<div class="r" id="rfqDailyRef"></div>' +
      '<p class="h" id="rfqDailyHadith" hidden></p>' +
      '<div class="row">' +
      '<button data-copy>' + (en ? "📋 Copy" : "📋 نسخ") + "</button>" +
      '<button data-share>' + (en ? "📤 Share" : "📤 مشاركة") + "</button>" +
      '<button data-notif>' + (en ? "🔔 Enable daily reminder" : "🔔 تفعيل الإشعار اليومي") + "</button>" +
      '<button id="rfqLangBtn" title="Interface language">' + (en ? "ع" : "EN") + "</button>" +
      "</div></div>";
    document.body.appendChild(d);
    d.addEventListener("click", function (e) { if (e.target === d) close(); });
    document.getElementById("rfqDailyClose").onclick = close;
    d.querySelector("[data-copy]").onclick = function () { copy(textOf(), this, isEn() ? "✅ Copied" : "✅ تم النسخ"); };
    d.querySelector("[data-share]").onclick = function () { share(textOf()); };
    d.querySelector("[data-notif]").onclick = toggleNotify;
    document.getElementById("rfqLangBtn").onclick = function () { ls(LANG_KEY, isEn() ? "ar" : "en"); applyLang(); render(); };
    return true;
  }

  function buildHubButton() {
    if (document.querySelector(".hub-btn-daily")) return true;
    var anchor = document.querySelector(".hub-btn-names");
    if (!anchor || !anchor.parentNode) return false;
    css();
    var en = isEn();
    var b = document.createElement("button");
    b.type = "button";
    b.className = "hub-btn hub-btn-daily";
    b.innerHTML = '<div class="hub-ic">۞</div><div class="hub-lbl"><span>' +
      (en ? "Verse & Hadith" : "آية وحديث اليوم") + '</span><span class="hub-sub">' +
      (en ? "Tap to read" : "اضغط للقراءة") + "</span></div>";
    b.onclick = function (e) { e.preventDefault(); open(); };
    anchor.parentNode.insertBefore(b, anchor.nextSibling);
    return true;
  }

  var VERSES = [{"surah":"ٱلفاتحة","ayah":1,"text":"بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ"},{"surah":"البقرة","ayah":255,"text":"ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌۭ وَلَا نَوْمٌۭ ۚ لَّهُۥ مَا فِى ٱلسَّمَٰوَٰتِ وَمَا فِى ٱلْأَرْضِ ۗ مَن ذَا ٱلَّذِى يَشْفَعُ عِندَهُۥٓ إِلَّا بِإِذْنِهِۦ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَىْءٍۢ مِّنْ عِلْمِهِۦٓ إِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرْسِيُّهُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضَ ۖ وَلَا يَـُٔودُهُۥ حِفْظُهُمَا ۚ وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ"},{"surah":"البقرة","ayah":286,"text":"لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا ٱكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَآ إِن نَّسِينَآ أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَآ إِصْرًۭا كَمَا حَمَلْتَهُۥ عَلَى ٱلَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِۦ ۖ وَٱعْفُ عَنَّا وَٱغْفِرْ لَنَا وَٱرْحَمْنَآ ۚ أَنتَ مَوْلَىٰنَا فَٱنصُرْنَا عَلَى ٱلْقَوْمِ ٱلْكَٰفِرِينَ"},{"surah":"آل عمران","ayah":8,"text":"رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ ٱلْوَهَّابُ"},{"surah":"آل عمران","ayah":139,"text":"وَلَا تَهِنُوا۟ وَلَا تَحْزَنُوا۟ وَأَنتُمُ ٱلْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ"},{"surah":"آل عمران","ayah":200,"text":"يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱصْبِرُوا۟ وَصَابِرُوا۟ وَرَابِطُوا۟ وَٱتَّقُوا۟ ٱللَّهَ لَعَلَّكُمْ تُفْلِحُونَ"},{"surah":"النساء","ayah":103,"text":"فَإِذَا قَضَيْتُمُ ٱلصَّلَوٰةَ فَٱذْكُرُوا۟ ٱللَّهَ قِيَٰمًۭا وَقُعُودًۭا وَعَلَىٰ جُنُوبِكُمْ ۚ فَإِذَا ٱطْمَأْنَنتُمْ فَأَقِيمُوا۟ ٱلصَّلَوٰةَ ۚ إِنَّ ٱلصَّلَوٰةَ كَانَتْ عَلَى ٱلْمُؤْمِنِينَ كِتَٰبًۭا مَّوْقُوتًۭا"},{"surah":"الأنعام","ayah":17,"text":"وَإِن يَمْسَسْكَ ٱللَّهُ بِضُرٍّۢ فَلَا كَاشِفَ لَهُۥٓ إِلَّا هُوَ ۖ وَإِن يَمْسَسْكَ بِخَيْرٍۢ فَهُوَ عَلَىٰ كُلِّ شَىْءٍۢ قَدِيرٌۭ"},{"surah":"الأعراف","ayah":55,"text":"ٱدْعُوا۟ رَبَّكُمْ تَضَرُّعًۭا وَخُفْيَةً ۚ إِنَّهُۥ لَا يُحِبُّ ٱلْمُعْتَدِينَ"},{"surah":"التوبة","ayah":51,"text":"قُل لَّن يُصِيبَنَآ إِلَّا مَا كَتَبَ ٱللَّهُ لَنَا هُوَ مَوْلَىٰنَا ۚ وَعَلَى ٱللَّهِ فَلْيَتَوَكَّلِ ٱلْمُؤْمِنُونَ"},{"surah":"يونس","ayah":57,"text":"يَٰٓأَيُّهَا ٱلنَّاسُ قَدْ جَآءَتْكُم مَّوْعِظَةٌۭ مِّن رَّبِّكُمْ وَشِفَآءٌۭ لِّمَا فِى ٱلصُّدُورِ وَهُدًۭى وَرَحْمَةٌۭ لِّلْمُؤْمِنِينَ"},{"surah":"هود","ayah":114,"text":"وَأَقِمِ ٱلصَّلَوٰةَ طَرَفَىِ ٱلنَّهَارِ وَزُلَفًۭا مِّنَ ٱلَّيْلِ ۚ إِنَّ ٱلْحَسَنَٰتِ يُذْهِبْنَ ٱلسَّيِّـَٔاتِ ۚ ذَٰلِكَ ذِكْرَىٰ لِلذَّٰكِرِينَ"},{"surah":"الرعد","ayah":28,"text":"ٱلَّذِينَ ءَامَنُوا۟ وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ ۗ أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ"},{"surah":"إبراهيم","ayah":7,"text":"وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِى لَشَدِيدٌۭ"},{"surah":"النحل","ayah":97,"text":"مَنْ عَمِلَ صَٰلِحًۭا مِّن ذَكَرٍ أَوْ أُنثَىٰ وَهُوَ مُؤْمِنٌۭ فَلَنُحْيِيَنَّهُۥ حَيَوٰةًۭ طَيِّبَةًۭ ۖ وَلَنَجْزِيَنَّهُمْ أَجْرَهُم بِأَحْسَنِ مَا كَانُوا۟ يَعْمَلُونَ"},{"surah":"الإسراء","ayah":80,"text":"وَقُل رَّبِّ أَدْخِلْنِى مُدْخَلَ صِدْقٍۢ وَأَخْرِجْنِى مُخْرَجَ صِدْقٍۢ وَٱجْعَل لِّى مِن لَّدُنكَ سُلْطَٰنًۭا نَّصِيرًۭا"},{"surah":"الكهف","ayah":10,"text":"إِذْ أَوَى ٱلْفِتْيَةُ إِلَى ٱلْكَهْفِ فَقَالُوا۟ رَبَّنَآ ءَاتِنَا مِن لَّدُنكَ رَحْمَةًۭ وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًۭا"},{"surah":"طه","ayah":114,"text":"فَتَعَٰلَى ٱللَّهُ ٱلْمَلِكُ ٱلْحَقُّ ۗ وَلَا تَعْجَلْ بِٱلْقُرْءَانِ مِن قَبْلِ أَن يُقْضَىٰٓ إِلَيْكَ وَحْيُهُۥ ۖ وَقُل رَّبِّ زِدْنِى عِلْمًۭا"},{"surah":"النور","ayah":35,"text":"۞ ٱللَّهُ نُورُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضِ ۚ مَثَلُ نُورِهِۦ كَمِشْكَوٰةٍۢ فِيهَا مِصْبَاحٌ ۖ ٱلْمِصْبَاحُ فِى زُجَاجَةٍ ۖ ٱلزُّجَاجَةُ كَأَنَّهَا كَوْكَبٌۭ دُرِّىٌّۭ يُوقَدُ مِن شَجَرَةٍۢ مُّبَٰرَكَةٍۢ زَيْتُونَةٍۢ لَّا شَرْقِيَّةٍۢ وَلَا غَرْبِيَّةٍۢ يَكَادُ زَيْتُهَا يُضِىٓءُ وَلَوْ لَمْ تَمْسَسْهُ نَارٌۭ ۚ نُّورٌ عَلَىٰ نُورٍۢ ۗ يَهْدِى ٱللَّهُ لِنُورِهِۦ مَن يَشَآءُ ۚ وَيَضْرِبُ ٱللَّهُ ٱلْأَمْثَٰلَ لِلنَّاسِ ۗ وَٱللَّهُ بِكُلِّ شَىْءٍ عَلِيمٌۭ"},{"surah":"الفرقان","ayah":74,"text":"وَٱلَّذِينَ يَقُولُونَ رَبَّنَا هَبْ لَنَا مِنْ أَزْوَٰجِنَا وَذُرِّيَّٰتِنَا قُرَّةَ أَعْيُنٍۢ وَٱجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا"},{"surah":"العنكبوت","ayah":69,"text":"وَٱلَّذِينَ جَٰهَدُوا۟ فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا ۚ وَإِنَّ ٱللَّهَ لَمَعَ ٱلْمُحْسِنِينَ"},{"surah":"الأحزاب","ayah":41,"text":"يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱذْكُرُوا۟ ٱللَّهَ ذِكْرًۭا كَثِيرًۭا"},{"surah":"فاطر","ayah":29,"text":"إِنَّ ٱلَّذِينَ يَتْلُونَ كِتَٰبَ ٱللَّهِ وَأَقَامُوا۟ ٱلصَّلَوٰةَ وَأَنفَقُوا۟ مِمَّا رَزَقْنَٰهُمْ سِرًّۭا وَعَلَانِيَةًۭ يَرْجُونَ تِجَٰرَةًۭ لَّن تَبُورَ"},{"surah":"الزمر","ayah":53,"text":"۞ قُلْ يَٰعِبَادِىَ ٱلَّذِينَ أَسْرَفُوا۟ عَلَىٰٓ أَنفُسِهِمْ لَا تَقْنَطُوا۟ مِن رَّحْمَةِ ٱللَّهِ ۚ إِنَّ ٱللَّهَ يَغْفِرُ ٱلذُّنُوبَ جَمِيعًا ۚ إِنَّهُۥ هُوَ ٱلْغَفُورُ ٱلرَّحِيمُ"},{"surah":"غافر","ayah":60,"text":"وَقَالَ رَبُّكُمُ ٱدْعُونِىٓ أَسْتَجِبْ لَكُمْ ۚ إِنَّ ٱلَّذِينَ يَسْتَكْبِرُونَ عَنْ عِبَادَتِى سَيَدْخُلُونَ جَهَنَّمَ دَاخِرِينَ"},{"surah":"الرحمن","ayah":13,"text":"فَبِأَىِّ ءَالَآءِ رَبِّكُمَا تُكَذِّبَانِ"},{"surah":"الطلاق","ayah":2,"text":"فَإِذَا بَلَغْنَ أَجَلَهُنَّ فَأَمْسِكُوهُنَّ بِمَعْرُوفٍ أَوْ فَارِقُوهُنَّ بِمَعْرُوفٍۢ وَأَشْهِدُوا۟ ذَوَىْ عَدْلٍۢ مِّنكُمْ وَأَقِيمُوا۟ ٱلشَّهَٰدَةَ لِلَّهِ ۚ ذَٰلِكُمْ يُوعَظُ بِهِۦ مَن كَانَ يُؤْمِنُ بِٱللَّهِ وَٱلْيَوْمِ ٱلْءَاخِرِ ۚ وَمَن يَتَّقِ ٱللَّهَ يَجْعَل لَّهُۥ مَخْرَجًۭا"},{"surah":"الضحى","ayah":5,"text":"وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰٓ"},{"surah":"الشرح","ayah":5,"text":"فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا"},{"surah":"العصر","ayah":3,"text":"إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّٰلِحَٰتِ وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ"}];
  var verse = null, hadith = null;

  function textOf() {
    var out = "";
    if (verse) out += "﴿" + verse.text + "﴾\n" + verse.ref;
    if (hadith) out += (out ? "\n\n" : "") + hadith.text + "\n— الأربعين النووية، حديث " + ar(hadith.n);
    return out + "\n\n— رفيق المسلم";
  }

  async function copy(t, btn, okText) {
    try { await navigator.clipboard.writeText(t); var old = btn.textContent; btn.textContent = okText; setTimeout(function () { btn.textContent = old; }, 1500); }
    catch (e) { btn.textContent = isEn() ? "Copy failed" : "تعذّر النسخ"; }
  }
  async function share(t) {
    try { if (navigator.share) { await navigator.share({ title: "رفيق المسلم", text: t }); return; } } catch (e) {}
    try { await navigator.clipboard.writeText(t); } catch (e) {}
  }

  function render() {
    var a = document.getElementById("rfqDailyAyah"), r = document.getElementById("rfqDailyRef"), h = document.getElementById("rfqDailyHadith");
    if (!a) return;
    var en = isEn();
    if (verse) {
      a.textContent = "﴿" + verse.text + "﴾";
      r.textContent = en ? verse.surah + " — verse " + verse.ayah : verse.surah + " — الآية " + ar(verse.ayah);
    }
    if (hadith) {
      h.hidden = false;
      h.textContent = (en ? "Hadith " + hadith.n + ": " : "حديث " + ar(hadith.n) + ": ") + hadith.text;
    }
  }

  function cached(key) {
    try { var o = JSON.parse(ls(key) || "null"); if (o && o.d === today()) return o; } catch (e) {}
    return null;
  }
  function store(key, val) { try { ls(key, JSON.stringify({ d: today(), v: val })); } catch (e) {} }

  function loadContent() {
    var cv = cached(AYAH_KEY), ch = cached(HD_KEY);
    if (cv) verse = cv.v;
    if (ch) hadith = ch.v;
    render();
    if (!verse) loadVerse();
    if (!hadith) loadHadith();
  }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  function loadVerse() {
    var v = VERSES[dayIndex() % VERSES.length];
    verse = { text: v.text, surah: v.surah, ayah: v.ayah, ref: v.surah + " — الآية " + v.ayah };
    store(AYAH_KEY, verse);
    render();
  }

  async function loadHadith() {
    try {
      if (!window.RFQ_NAWAWI40) await loadScript("./data/nawawi40.js?v=1");
      var d = window.RFQ_NAWAWI40;
      if (!d || !d.length) return;
      var item = d[dayIndex() % d.length];
      hadith = { n: item[0], text: String(item[1]).replace(/\s+/g, " ").trim() };
      store(HD_KEY, hadith);
      render();
    } catch (e) {}
  }

  function open() {
    if (!buildPanel()) return;
    var p = document.getElementById("rfqDailyPanel");
    p.classList.add("open");
    document.body.style.overflow = "hidden";
    loadContent();
  }
  function close() {
    var p = document.getElementById("rfqDailyPanel");
    if (!p) return;
    p.classList.remove("open");
    document.body.style.overflow = "";
  }

  /* ---------- إشعار يومي ---------- */
  function notifyOn() { return ls(NOTIF_KEY) === "on"; }

  async function toggleNotify() {
    var btn = document.querySelector("#rfqDailyPanel [data-notif]");
    if (notifyOn()) {
      ls(NOTIF_KEY, "off");
      if (btn) btn.textContent = isEn() ? "🔔 Enable daily reminder" : "🔔 تفعيل الإشعار اليومي";
      return;
    }
    if (!("Notification" in window)) { if (btn) btn.textContent = isEn() ? "Notifications unavailable" : "الإشعارات غير متاحة"; return; }
    var p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (p !== "granted") { if (btn) btn.textContent = isEn() ? "Permission denied" : "الإذن مرفوض من النظام"; return; }
    ls(NOTIF_KEY, "on");
    if (!ls(TIME_KEY)) ls(TIME_KEY, "8:30");
    if (btn) btn.textContent = isEn() ? "🔔 Daily reminder: on" : "🔔 الإشعار اليومي: مفعّل";
    showDaily(true);
  }

  function showDaily(test) {
    var t = (ls(TIME_KEY) || "8:30").split(":").map(Number);
    var now = new Date();
    var due = now.getHours() > t[0] || (now.getHours() === t[0] && now.getMinutes() >= (t[1] || 0));
    if (!test && (!due || ls(LAST_KEY) === today())) return;
    ls(LAST_KEY, today());
    if (!verse) loadVerse();
    if (!hadith) loadHadith();
    var body = "";
    if (verse) body += "﴿" + verse.text.slice(0, 140) + "﴾";
    if (hadith) body += (body ? " — " : "") + "حديث: " + hadith.text.slice(0, 100);
    var title = isEn() ? "Verse of the day — Rafiq Al-Muslim" : "آية اليوم — رفيق المسلم";
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          if (reg.showNotification) reg.showNotification(title, { body: body, icon: "./icon-192.png", badge: "./icon-192.png", tag: "rfq-daily-ayah", data: { url: "./index.html" } });
          else new Notification(title, { body: body, icon: "./icon-192.png" });
        }).catch(function () { try { new Notification(title, { body: body, icon: "./icon-192.png" }); } catch (e) {} });
      } else new Notification(title, { body: body, icon: "./icon-192.png" });
    } catch (e) {}
  }

  setInterval(function () { if (notifyOn()) showDaily(false); }, 60000);
  setTimeout(function () { if (notifyOn()) showDaily(false); }, 4000);

  /* ---------- تشغيل ---------- */
  applyLang();
  var tries = 0;
  var t = setInterval(function () {
    tries++;
    if (buildHubButton() || tries > 60) { clearInterval(t); applyLang(); }
  }, 250);

  window.rfqDaily = { open: open, close: close, applyLang: applyLang, showNow: function () { showDaily(true); } };
})();
