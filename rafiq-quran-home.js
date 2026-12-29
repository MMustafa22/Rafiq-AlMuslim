/* رفيق المسلم — شاشة فهرس المصحف المبسّطة
   1) بطاقة «أكمل القراءة»  2) خانة «اذهب إلى» (صفحة / سورة وآية / جزء)
   3) صف «الأخيرة والمفضلة»  4) أزرار يومية ظاهرة والباقي في «المزيد» */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function ar(n) { try { return typeof toArabicNum === "function" ? toArabicNum(n) : String(n); } catch (e) { return String(n); } }
  /* ---------- بيانات مشتقة من خريطة الصفحات ---------- */
  var surahAyat = null;      // عدد آيات كل سورة
  var ayahPage = null;       // "s:a" -> رقم الصفحة
  function buildMaps() {
    if (surahAyat) return true;
    var K = window.RFQ_PAGE_KEYS;
    if (!K || !K.length) return false;
    surahAyat = {}; ayahPage = {};
    for (var p = 0; p < K.length; p++) {
      for (var i = 0; i < K[p].length; i++) {
        var s = K[p][i][0], a = K[p][i][1];
        ayahPage[s + ":" + a] = p + 1;
        if (!surahAyat[s] || a > surahAyat[s]) surahAyat[s] = a;
      }
    }
    return true;
  }
  function firstKeyOnPage(p) {
    var K = window.RFQ_PAGE_KEYS;
    return K && K[p - 1] && K[p - 1][0] ? K[p - 1][0] : null;
  }
  function surahOfPage(p) {
    try { return PAGE_TO_SURAH[p] || 1; } catch (e) { return 1; }
  }
  function nameOf(n) { try { return SURAH_NAMES[n] || ""; } catch (e) { return ""; } }
  function lastPage() {
    var p = parseInt(lsGet("rm_quran_last") || "0", 10) || 0;
    return p >= 1 && p <= 604 ? p : 0;
  }

  function openPage(p) { if (p >= 1 && p <= 604) loadPage(p); }

  /* ---------- الواجهة ---------- */
  var CSS =
    "#rfqResumePageInline{display:none!important}" +
    "#rfqHome{margin:0 0 14px;display:flex;flex-direction:column;gap:10px}" +
    ".rfq-cont{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px;border-radius:18px;" +
    "background:linear-gradient(135deg,rgba(212,175,55,.22),rgba(212,175,55,.08));border:1px solid rgba(212,175,55,.5)}" +
    ".rfq-cont-t{min-width:0}.rfq-cont-k{font-size:.74rem;opacity:.75;margin-bottom:2px}" +
    ".rfq-cont-n{font-size:1.25rem;font-weight:800;color:var(--gold,#d4af37);line-height:1.4}" +
    ".rfq-cont-s{font-size:.8rem;opacity:.85;margin-top:2px}" +
    ".rfq-cont-b{flex:0 0 auto;min-height:48px;padding:0 20px;border-radius:14px;border:0;cursor:pointer;font:800 1rem Tajawal,sans-serif;" +
    "background:var(--gold,#d4af37);color:#1a1405}" +
    "#indexContainer .index-top-row{display:flex;flex-direction:column;align-items:stretch;gap:10px}" +
    "#indexContainer .index-top-row .tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}" +
    "#indexContainer .index-top-row .tabs button{width:100%;min-height:44px;margin:0}" +
    "#indexContainer .index-toolbar{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:100%}" +
    "#indexContainer .index-toolbar>.btn-icon,#rfqMoreBtn{width:100%;min-height:44px;margin:0;padding:0 4px;justify-content:center;text-align:center;font-size:.8rem;white-space:nowrap}" +
    "#indexContainer .index-toolbar>#cacheStatus{grid-column:1/-1;order:9;text-align:center;font-size:.7rem;opacity:.75;min-height:0;padding:0;background:none;border:0}" +
    "#rfqMoreWrap{width:100%}" +
    "#indexContainer .qf-filter-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}" +
    "#indexContainer .qf-filter-row>*{width:100%;min-height:42px;margin:0;justify-content:center;text-align:center}" +
    "#indexContainer .qf-filter-row #rfqResumeInline{grid-column:1/-1}" +
    ".rfq-more{position:relative;display:inline-block}" +
    "#rfqMorePanel{display:none;position:absolute;top:calc(100% + 6px);inset-inline-end:0;z-index:50;min-width:250px;max-width:min(92vw,330px);flex-direction:column;gap:6px;" +
    "padding:10px;border-radius:14px;background:var(--panel-bg,#0f1b2d);border:1px solid rgba(212,175,55,.4);box-shadow:0 12px 30px rgba(0,0,0,.5)}" +
    "#rfqMorePanel.open{display:flex}#rfqMorePanel .btn-icon,#rfqMorePanel label{width:100%;text-align:right;justify-content:flex-start;display:flex;align-items:center;gap:6px;text-decoration:none;color:inherit}" +
    "#rfqMorePanel .rfq-tilawa-item{margin:2px 0;padding:9px 11px;flex-direction:column;align-items:flex-start;gap:1px;line-height:1.4}" +
    "#rfqMorePanel .rfq-tilawa-item b{font-size:.92rem;font-weight:900;color:inherit}" +
    "#rfqMorePanel .rfq-tilawa-item small{font-size:.68rem;font-weight:700;color:inherit;opacity:.85}" +
    "#rfqMorePanel .rfq-lang-item select{margin-top:6px;width:100%;padding:7px 9px;border-radius:9px;background:rgba(255,255,255,.08);color:inherit;border:1px solid rgba(212,175,55,.35);font:700 .82rem Tajawal,sans-serif}" +
    "#rfqMorePanel .rfq-mualim-item b{color:inherit}" +
    /* الوضع النهاري: زر «تصحيح التلاوة» ياخد نفس ألوان الأزرار اللي جنبه */
    "body:not(.dark-mode) #rfqMorePanel,html[data-rafiq-theme=\"light\"] #rfqMorePanel{background:#fffdf8;border-color:rgba(163,120,19,.32);box-shadow:0 12px 30px rgba(120,88,23,.16)}" +
    "body:not(.dark-mode) #rfqMorePanel .btn-icon,body:not(.dark-mode) #rfqMorePanel label,body:not(.dark-mode) #rfqMorePanel .rfq-tilawa-item," +
    "html[data-rafiq-theme=\"light\"] #rfqMorePanel .btn-icon,html[data-rafiq-theme=\"light\"] #rfqMorePanel label,html[data-rafiq-theme=\"light\"] #rfqMorePanel .rfq-tilawa-item{color:#7a5010!important}" +
    "body:not(.dark-mode) #rfqMorePanel .rfq-tilawa-item,html[data-rafiq-theme=\"light\"] #rfqMorePanel .rfq-tilawa-item{background:#fffdf8;border-color:rgba(163,120,19,.28)}" +
    "body:not(.dark-mode) #rfqMorePanel .rfq-lang-item select,html[data-rafiq-theme=\"light\"] #rfqMorePanel .rfq-lang-item select{background:#fffdf8;color:#3a2800;border-color:rgba(163,120,19,.35)}";

  function injectCss() {
    if ($("rfqHomeCss")) return;
    var st = document.createElement("style");
    st.id = "rfqHomeCss"; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function renderCard() {
    var box = $("rfqContBox");
    if (!box) return;
    var p = lastPage();
    var html;
    if (!p) {
      html = '<div class="rfq-cont-t"><div class="rfq-cont-k">ابدأ رحلتك</div><div class="rfq-cont-n">سورة الفاتحة</div>' +
        '<div class="rfq-cont-s">أول صفحة في المصحف</div></div><button class="rfq-cont-b" id="rfqContGo" data-p="1">ابدأ القراءة</button>';
    } else {
      var s = surahOfPage(p), sub = "صفحة " + ar(p) + " من ٦٠٤";
      if (buildMaps()) {
        var fk = firstKeyOnPage(p);
        if (fk && surahAyat[fk[0]]) {
          var left = surahAyat[fk[0]] - fk[1] + 1;
          sub += " • باقي " + ar(left) + " آية في السورة";
          s = fk[0];
        }
      }
      html = '<div class="rfq-cont-t"><div class="rfq-cont-k">أكمل القراءة</div><div class="rfq-cont-n">سورة ' + nameOf(s) + '</div>' +
        '<div class="rfq-cont-s">' + sub + '</div></div><button class="rfq-cont-b" id="rfqContGo" data-p="' + p + '">أكمل ←</button>';
    }
    box.innerHTML = html;
    var b = $("rfqContGo");
    if (b) b.onclick = function () { openPage(parseInt(b.getAttribute("data-p"), 10)); };
  }

  function moreRank(el) {
    if (!el || el.nodeType !== 1) return 999;
    var id = el.id || "";
    if (id === "mushafPickerBtn") return 10;
    if (el.tagName === "LABEL" || el.classList.contains("rfq-language-control")) return 20;
    if (id === "rfqAdlOpen") return 40;
    if (id === "rfqMualimItem") return 50;
    if (id === "rfqTilawaItem") return 60;
    if (id === "rfqAsbabItem") return 80;
    var t = el.getAttribute("title") || "";
    if (t.indexOf("تحميل للاستخدام") > -1) return 30;
    if (t.indexOf("حفظ القرآن") > -1) return 70;
    if (t.indexOf("إحصائيات القراءة") > -1) return 85;
    if (id === "pwaInstallBtn") return 90;
    return 100;
  }
  function reorderMore(panel) {
    if (!panel) return;
    var cur = Array.prototype.slice.call(panel.children);
    var want = cur.slice().sort(function (a, b) {
      var ra = moreRank(a), rb = moreRank(b);
      if (ra !== rb) return ra - rb;
      return cur.indexOf(a) - cur.indexOf(b);
    });
    var differs = false;
    for (var i = 0; i < want.length; i++) { if (want[i] !== cur[i]) { differs = true; break; } }
    if (!differs) return;
    want.forEach(function (el) { panel.appendChild(el); });
  }
  function labelMore(el, html) {
    if (!el) return;
    el.classList.add("rfq-tilawa-item");
    el.innerHTML = html;
  }

  function buildMore() {
    var tb = document.querySelector("#indexContainer .index-toolbar");
    if (!tb || $("rfqMoreWrap")) return;
    var daily = ["ختمة مخصصة", "بحث في الآيات", "العلامات المرجعية"];
    var wrap = document.createElement("div");
    wrap.className = "rfq-more"; wrap.id = "rfqMoreWrap";
    var btn = document.createElement("button");
    btn.className = "btn-icon"; btn.id = "rfqMoreBtn"; btn.textContent = "⋯ المزيد";
    btn.setAttribute("aria-expanded", "false");
    var panel = document.createElement("div");
    panel.id = "rfqMorePanel";
    wrap.appendChild(btn); wrap.appendChild(panel);

    var kids = Array.prototype.slice.call(tb.children);
    kids.forEach(function (el) {
      if (el.id === "cacheStatus") return;
      if (el.classList.contains("btn-icon") || el.tagName === "LABEL") {
        var t = el.getAttribute("title") || "";
        if (daily.indexOf(t) === -1) panel.appendChild(el); // يحتفظ بمستمعاته (تفويض الأحداث)
      }
    });
    /* صياغة موحّدة لكل عناصر القائمة: عنوان قصير + سطر توضيحي */
    Array.prototype.forEach.call(panel.children, function (el) {
      if (el.tagName === "LABEL" || el.id === "pwaInstallBtn") return;
      var t = el.getAttribute("title") || "";
      if (el.id === "mushafPickerBtn") labelMore(el, "<b>📖 المصحف</b><small>اختر شكل عرض المصحف</small>");
      else if (t.indexOf("تحميل للاستخدام") > -1) labelMore(el, "<b>⬇️ تحميل التطبيق</b><small>احفظ التطبيق للعمل بدون إنترنت</small>");
      else if (t.indexOf("خطة حفظ القرآن") > -1) labelMore(el, "<b>💎 حفظ القرآن</b><small>خطة حفظ يومية</small>");
      else if (t.indexOf("إحصائيات القراءة") > -1) labelMore(el, "<b>📊 إحصائياتي</b><small>تقدمك في القراءة</small>");
    });
    var pw = $("pwaInstallBtn");
    if (pw) labelMore(pw, "<b>📲 تثبيت</b><small>أضف التطبيق على شاشتك</small>");
    var lg = panel.querySelector(".rfq-language-control");
    if (lg && !lg._rfqLangStyled) {
      var sel = lg.querySelector("#rfqLanguage");
      lg.innerHTML = "<b>🌐 اللغة</b><small>لغة واجهة المصحف</small>";
      if (sel) lg.appendChild(sel);
      lg.classList.add("rfq-tilawa-item", "rfq-lang-item");
      lg._rfqLangStyled = true;
    }

    var tl = document.createElement("a");
    tl.id = "rfqTilawaItem"; tl.className = "btn-icon rfq-tilawa-item"; tl.href = "./tilawa.html";
    tl.innerHTML = "<b>🎙️ تصحيح التلاوة</b><small>اقرأ بصوتك ونصحّح لك</small>";
    /* جوه التطبيق (المصحف في إطار): نطلب من الرئيسية تفتحها فوقها
       بدل ما نغيّر الصفحة كلها — فلا يُعاد تحميل التطبيق. */
    tl.addEventListener("click", function (e) {
      if (!(window.parent && window.parent !== window)) return;
      e.preventDefault();
      var p = window.parent, opened = false;
      /* الأوثق: نفتحها مباشرة في إطار التلاوة جوه المصحف (نفس الأصل) */
      try { if (typeof p.openTilawaApp === "function" && p.openTilawaApp("tilawa.html")) opened = true; } catch (err) {}
      if (!opened) {
        try {
          if (p.rfqSections && typeof p.rfqSections.open === "function") { p.rfqSections.open("tilawa.html"); opened = true; }
        } catch (err) {}
      }
      if (!opened) { try { p.postMessage({ type: "rfq:open", url: "tilawa.html" }, location.origin); } catch (err) {} }
      /* آخر حل: لو مفيش أي طريقة، نفتحها في نفس الإطار بدل ما الزرار ما يعملش حاجة */
      setTimeout(function () {
        if (opened) return;
        try {
          if (p.document && p.document.getElementById("tilawaFrame") && p.document.getElementById("tilawaFrame").style.display === "block") return;
          if (p.document && p.document.getElementById("rfqSecFrame")) return;
        } catch (err) {}
        try { location.href = "./tilawa.html"; } catch (err) {}
      }, 700);
    });
    /* زر «أسباب نزول الآيات» تحت «تصحيح التلاوة» وفوق «إحصائياتي» */
    var ab = document.createElement("a");
    ab.className = "btn-icon rfq-tilawa-item rfq-asbab-item"; ab.href = "./asbab.html"; ab.id = "rfqAsbabItem";
    ab.innerHTML = "<b>📜 أسباب نزول الآيات</b><small>أسباب النزول وتسمية السور</small>";
    ab.addEventListener("click", function (e) {
      if (!(window.parent && window.parent !== window)) return;
      e.preventDefault();
      var p = window.parent, opened = false;
      /* الأوثق: نفتحها في إطار «أسباب النزول» جوه المصحف تحت الهيدر (زي تصحيح التلاوة) */
      try { if (typeof p.openAsbabApp === "function" && p.openAsbabApp("asbab.html")) opened = true; } catch (err) {}
      if (!opened) {
        try {
          if (p.rfqSections && typeof p.rfqSections.open === "function") { p.rfqSections.open("asbab.html"); opened = true; }
        } catch (err) {}
      }
      if (!opened) { try { p.postMessage({ type: "rfq:open", url: "asbab.html" }, location.origin); opened = true; } catch (err) {} }
      setTimeout(function () {
        if (opened) return;
        try {
          if (p.document && p.document.getElementById("rfqSecFrame")) return;
          var _af = p.document && p.document.getElementById("asbabFrame");
          if (_af && _af.style.display === "block") return;
        } catch (err) {}
        try { location.href = "./asbab.html"; } catch (err) {}
      }, 700);
    });
    var mu = document.createElement("a");
    mu.id = "rfqMualimItem";
    mu.className = "btn-icon rfq-tilawa-item rfq-mualim-item"; mu.href = "./mualim.html";
    mu.innerHTML = "<b>🧒 المصحف المعلّم للأطفال</b><small>الشيخ الحصري ثم ترديد الأطفال</small>";
    mu.addEventListener("click", function (e) {
      if (!(window.parent && window.parent !== window)) return;
      e.preventDefault();
      var p = window.parent, opened = false;
      /* الأوثق: نفتحه في إطار «المصحف المعلّم» جوه المصحف تحت الهيدر (زي تصحيح التلاوة) */
      try { if (typeof p.openMualimApp === "function" && p.openMualimApp("mualim.html")) opened = true; } catch (err) {}
      if (!opened) {
        try {
          if (p.rfqSections && typeof p.rfqSections.open === "function") { p.rfqSections.open("mualim.html"); opened = true; }
        } catch (err) {}
      }
      if (!opened) { try { p.postMessage({ type: "rfq:open", url: "mualim.html" }, location.origin); opened = true; } catch (err) {} }
      setTimeout(function () {
        if (opened) return;
        try {
          var mf = p.document && p.document.getElementById("mualimFrame");
          if (mf && mf.style.display === "block") return;
          if (p.document && p.document.getElementById("rfqSecFrame")) return;
        } catch (err) {}
        try { location.href = "./mualim.html"; } catch (err) {}
      }, 700);
    });
    panel.appendChild(tl);
    panel.appendChild(ab);
    panel.appendChild(mu);
    reorderMore(panel);
    try {
      new MutationObserver(function () { reorderMore(panel); }).observe(panel, { childList: true });
    } catch (e) {}
    tb.appendChild(wrap);
    btn.onclick = function (e) {
      e.stopPropagation();
      var o = panel.classList.toggle("open");
      btn.setAttribute("aria-expanded", o ? "true" : "false");
    };
    document.addEventListener("click", function (e) {
      if (!wrap.contains(e.target)) { panel.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
    });
    // اختيار أي عنصر يغلق القائمة (إلا قائمة اللغة نفسها)
    panel.addEventListener("click", function (e) {
      if (e.target.tagName === "SELECT" || e.target.tagName === "OPTION") return;
      setTimeout(function () { panel.classList.remove("open"); }, 50);
    });
  }

  function build() {
    var ic = $("indexContainer");
    if (!ic || $("rfqHome")) return;
    injectCss();
    var home = document.createElement("section");
    home.id = "rfqHome";
    home.innerHTML =
      '<div class="rfq-cont" id="rfqContBox"></div>';
    ic.insertBefore(home, ic.firstChild);
    buildMore();
    renderCard();
  }

  /* تحديث تلقائي عند فتح أي صفحة وعند العودة للفهرس */
  function hook() {
    if (typeof window.backToIndex === "function" && !window.__rfqHomeHooked2) {
      window.__rfqHomeHooked2 = true;
      var ob = window.backToIndex;
      var nb = function () {
        var r = ob.apply(this, arguments);
        try { renderCard(); } catch (e) {}
        return r;
      };
      window.backToIndex = nb; window.goToIndex = nb;
    }
  }

  function init() { hook(); build(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.addEventListener("load", function () { hook(); build(); renderCard(); });
})();
