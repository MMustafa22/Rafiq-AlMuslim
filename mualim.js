/* رفيق المسلم — المصحف المعلّم للأطفال
   - نص القرآن من data/quran-text.js (يعمل بدون إنترنت).
   - صوت آية بآية: الشيخ محمود خليل الحصري ثم ترديد الأطفال لنفس الآية (ملف واحد لكل آية).
   - المصدر الأول: «الحصري المعلّم مع ترديد الأطفال» مقسّم آيات، ثم احتياطي raw.githubusercontent، ثم everyayah (الشيخ فقط).
   - يستمع الطفل للآية، يردّدها في وقت الردّ، ثم تُعاد أو ينتقل للآية التالية. */
(function () {
  "use strict";
  var AUDIO_BASES = [
    "https://cdn.jsdelivr.net/gh/mahmoud01090723076-max/al-husary-muallim-children@main/",
    "https://raw.githubusercontent.com/mahmoud01090723076-max/al-husary-muallim-children/main/",
    "https://everyayah.com/data/Husary_Muallim_128kbps/"
  ];
  var NAMES = ["","الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
  var Q = window.RFQ_QURAN_TEXT || [];
  var $ = function (id) { return document.getElementById(id); };
  var audio = $("mlAudio");
  var st = { s: 1, a: 1, repeats: 2, gap: 5, auto: true, runId: 0, playing: false, gapTimer: 0, base: 0 };

  function fontDigits(n) { return String(n); }
  function pad3(n) { n = Number(n); return (n < 100 ? (n < 10 ? "00" : "0") : "") + n; }
  function ayahList(s) { var x = Q[s - 1]; return x && x.ayahs ? x.ayahs : []; }
  function surahName(s) { return NAMES[s] || ("سورة " + s); }
  function audioUrl(s, a, which) { return AUDIO_BASES[which || 0] + pad3(s) + pad3(a) + ".mp3"; }

  function saveLast() {
    try { localStorage.setItem("rfq_mualim_last", JSON.stringify({ s: st.s, a: st.a, repeats: st.repeats, gap: st.gap, auto: st.auto })); } catch (e) {}
  }
  function loadLast() {
    try {
      var x = JSON.parse(localStorage.getItem("rfq_mualim_last") || "null");
      if (x && x.s >= 1 && x.s <= 114) {
        st.s = Number(x.s) || 1;
        st.a = Math.max(1, Number(x.a) || 1);
        if (x.repeats) st.repeats = Number(x.repeats) || 2;
        if (x.gap) st.gap = Number(x.gap) || 5;
        if (typeof x.auto === "boolean") st.auto = x.auto;
      }
    } catch (e) {}
  }

  function fillSurahs() {
    var sel = $("mlSurah"), h = "";
    for (var i = 1; i <= 114; i++) h += '<option value="' + i + '">' + i + " — " + surahName(i) + "</option>";
    sel.innerHTML = h;
    sel.value = String(st.s);
  }
  function fillAyahs() {
    var list = ayahList(st.s), sel = $("mlAyah"), h = "";
    for (var i = 0; i < list.length; i++) h += '<option value="' + (i + 1) + '">الآية ' + (i + 1) + "</option>";
    sel.innerHTML = h;
    if (st.a > list.length) st.a = list.length || 1;
    sel.value = String(st.a);
  }
  function setStatus(text, cls) {
    var el = $("mlStatus");
    el.textContent = text;
    el.className = "ml-status" + (cls ? " " + cls : "");
  }
  function renderAyah() {
    var list = ayahList(st.s);
    var txt = list[st.a - 1] || "";
    $("mlSurahName").textContent = "سورة " + surahName(st.s) + " — الآية " + st.a;
    $("mlText").textContent = txt || "—";
    $("mlProgress").textContent = "الآية " + st.a + " من " + list.length + " • " + surahName(st.s);
    $("mlAyah").value = String(st.a);
    var hasPrev = st.a > 1 || st.s > 1;
    var hasNext = st.a < list.length || st.s < 114;
    $("mlPrev").disabled = !hasPrev;
    $("mlNext").disabled = !hasNext;
    saveLast();
  }

  function clearGap() {
    if (st.gapTimer) { clearTimeout(st.gapTimer); st.gapTimer = 0; }
  }
  function stopAll(msg) {
    st.runId++;
    st.base = 0;
    st.playing = false;
    clearGap();
    try { audio.pause(); audio.removeAttribute("src"); audio.load(); } catch (e) {}
    audio.onended = null; audio.onerror = null;
    updatePlayBtn();
    if (msg) setStatus(msg, "");
  }
  function waitGap(ms, id, onTick, done) {
    var left = Math.ceil(ms / 1000);
    onTick(left);
    function step() {
      if (id !== st.runId) return;
      left--;
      if (left <= 0) { done(); return; }
      onTick(left);
      st.gapTimer = setTimeout(step, 1000);
    }
    clearGap();
    st.gapTimer = setTimeout(step, 1000);
  }
  function updatePlayBtn() {
    var b = $("mlPlay");
    b.textContent = st.playing ? "⏸ إيقاف" : "▶️ استمع";
    b.classList.toggle("primary", !st.playing);
    b.classList.toggle("stop", st.playing);
  }

  function playRound(id, round) {
    if (id !== st.runId) return;
    if (round >= st.repeats) {
      // انتهت مرات الاستماع لهذه الآية
      if (st.auto && nextAyah(false)) {
        playFromStart();
      } else {
        st.playing = false; updatePlayBtn();
        setStatus("✅ أحسنت! انتهت الآية", "ok");
      }
      return;
    }
    var base = st.base;
    audio.onended = null; audio.onerror = null;
    audio.src = audioUrl(st.s, st.a, base);
    try { audio.currentTime = 0; } catch (e) {}
    var isRepeat = round > 0;
    setStatus(isRepeat ? "🎧 اسمع مرة أخرى…" : "🎧 اسمع الشيخ الحصري ثم ترديد الأطفال…", "rec");
    var pr;
    try { pr = audio.play(); } catch (e) { pr = null; }
    if (pr && typeof pr.catch === "function") {
      pr.catch(function () {
        if (id !== st.runId || st.base !== base) return;
        st.playing = false; updatePlayBtn();
        setStatus("⚠️ تعذّر تشغيل الصوت — تأكد من الإنترنت وحاول مرة أخرى", "warn");
      });
    }
    audio.onended = function () {
      if (id !== st.runId) return;
      if (round + 1 < st.repeats) {
        setStatus("🎤 ردّد الآية بصوتك الآن…", "rec");
        waitGap(st.gap * 1000, id, function (sec) {
          if (id !== st.runId) return;
          setStatus("🎤 ردّد الآية بصوتك… باقي " + sec + " ثانية", "rec");
        }, function () { playRound(id, round + 1); });
      } else {
        playRound(id, round + 1);
      }
    };
    audio.onerror = function () {
      if (id !== st.runId || st.base !== base) return;
      /* لو فشل المصدر الحالي نجرّب المصدر الاحتياطي التالي */
      if (st.base + 1 < AUDIO_BASES.length) {
        st.base++;
        playRound(id, round);
        return;
      }
      st.playing = false; updatePlayBtn();
      setStatus("⚠️ تعذّر تشغيل الصوت — تأكد من الإنترنت وحاول مرة أخرى", "warn");
    };
  }
  function playFromStart() {
    stopAll("");
    var id = ++st.runId;
    st.playing = true;
    updatePlayBtn();
    playRound(id, 0);
  }
  function nextAyah(silent) {
    var list = ayahList(st.s);
    if (st.a < list.length) { st.a++; renderAyah(); return true; }
    if (st.s < 114) { st.s++; st.a = 1; $("mlSurah").value = String(st.s); fillAyahs(); renderAyah(); return true; }
    if (!silent) setStatus("🎉 وصلت لآخر آية في المصحف", "ok");
    return false;
  }
  function prevAyah() {
    if (st.a > 1) st.a--;
    else if (st.s > 1) { st.s--; $("mlSurah").value = String(st.s); fillAyahs(); st.a = ayahList(st.s).length; }
    renderAyah();
  }

  /* صوت واحد فقط في التطبيق كله: لو بدأ صوت آخر (قرآن/خادم/خواطر الشعراوي/رفيق التطوير...)
     يوقف مشغّل الصوت الآخر هذا المصحف المعلم فورًا (حتى لو كان في انتظار الردّ). */
  document.addEventListener("rfq-audio-paused", function (ev) {
    if (!st.playing) return;
    var el = ev && ev.detail && ev.detail.el;
    /* el===audio يعني إن التشغيل الجديد هو صوت المصحف نفسه، فنتجاهله. */
    if (el === audio) return;
    stopAll("⏹ توقف الصوت — صوت آخر بدأ");
  });

  function init() {
    if (!Q.length) {
      $("mlText").textContent = "تعذّر تحميل نص القرآن.";
      setStatus("⚠️ أعد فتح الصفحة مرة أخرى", "warn");
      return;
    }
    audio.preload = "none";
    loadLast();
    if (st.s > 114) st.s = 1;
    fillSurahs();
    fillAyahs();
    $("mlRepeat").value = String(st.repeats);
    if (!$("mlRepeat").value) { st.repeats = 2; $("mlRepeat").value = "2"; }
    $("mlGap").value = String(st.gap);
    if (!$("mlGap").value) { st.gap = 5; $("mlGap").value = "5"; }
    $("mlAuto").checked = !!st.auto;
    renderAyah();
    updatePlayBtn();

    $("mlSurah").addEventListener("change", function () {
      stopAll("");
      st.s = Number(this.value) || 1; st.a = 1;
      fillAyahs(); renderAyah();
      setStatus("اضغط «استمع» لسماع الآية", "");
    });
    $("mlAyah").addEventListener("change", function () {
      stopAll("");
      st.a = Number(this.value) || 1;
      renderAyah();
      setStatus("اضغط «استمع» لسماع الآية", "");
    });
    $("mlRepeat").addEventListener("change", function () { st.repeats = Number(this.value) || 2; saveLast(); });
    $("mlGap").addEventListener("change", function () { st.gap = Number(this.value) || 5; saveLast(); });
    $("mlAuto").addEventListener("change", function () { st.auto = !!this.checked; saveLast(); });
    $("mlPlay").addEventListener("click", function () {
      if (st.playing) { stopAll("⏹ تم الإيقاف"); return; }
      playFromStart();
    });
    $("mlAgain").addEventListener("click", function () { playFromStart(); });
    $("mlStop").addEventListener("click", function () { stopAll("⏹ تم الإيقاف"); });
    $("mlPrev").addEventListener("click", function () { stopAll(""); prevAyah(); st.gap ? setStatus("اضغط «استمع» لسماع الآية", "") : 0; });
    $("mlNext").addEventListener("click", function () { stopAll(""); if (nextAyah()) setStatus("اضغط «استمع» لسماع الآية", ""); });

    function closeBack() {
      if (window.parent && window.parent !== window) {
        try { window.parent.postMessage({ type: "rfq:close" }, location.origin); return; } catch (e) {}
      }
      location.href = "./quran.html";
    }
    function goHome() {
      if (window.parent && window.parent !== window) {
        try { window.parent.postMessage({ type: "rfq:home" }, location.origin); return; } catch (e) {}
      }
      location.href = "./index.html";
    }
    $("mlBack").addEventListener("click", closeBack);
    $("mlHome").addEventListener("click", goHome);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && st.playing) stopAll("");
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
