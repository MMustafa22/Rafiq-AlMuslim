/* 🎧 تحميل التلاوة أوفلاين — يحفظ صوت السور في كاش التطبيق ويشغّلها بدون إنترنت.
 * - يظهر كزر داخل قائمة «المزيد» في صفحة القرآن.
 * - التحميل بضغط من المستخدم، مع اختيار القارئ والسور.
 * - يُخزَّن الملف بمفتاح الرابط الأساسي للقارئ (نفس الرابط الذي يطلبه المشغّل)،
 *   فيقدّمه الـ service worker من الكاش عندما لا يوجد إنترنت.
 */
(function () {
  "use strict";
  if (window.__rfqQuranAudioDl) return;
  window.__rfqQuranAudioDl = true;

  var CACHE = "rafiq-adhkar-quran-v1";
  var REG_KEY = "rfq_quran_audio_reg_v1";
  var TOTALS = {}; // recId -> {n: bytes}
  var running = false, cancel = false;

  function lsGet() {
    try { return JSON.parse(localStorage.getItem(REG_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function lsSet(o) { try { localStorage.setItem(REG_KEY, JSON.stringify(o)); } catch (e) {} }
  function reg() { if (!Object.keys(TOTALS).length) TOTALS = lsGet(); return TOTALS; }
  function saveReg() { lsSet(reg()); }
  function have(recId, n) { var r = reg()[recId]; return !!(r && r[n]); }
  function mark(recId, n, bytes) { var r = reg(); (r[recId] = r[recId] || {})[n] = bytes || 0; saveReg(); }
  function unmark(recId, n) { var r = reg(); if (r[recId]) { delete r[recId][n]; saveReg(); } }
  function mb(b) {
    b = Number(b) || 0;
    return b >= 1048576 ? (b / 1048576).toFixed(1) + " م.ب" : Math.max(1, Math.round(b / 1024)) + " ك.ب";
  }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }

  /* القرّاء والدوال معرّفة بـ const/function داخل صفحة القرآن، وليست على window.
     لا نستخدم eval لأن سياسة الأمان (CSP) تمنعه، فنقرأ الأسماء مباشرة. */
  function pick(name) {
    try { if (window[name] !== undefined && window[name] !== null) return window[name]; } catch (e) {}
    try {
      if (name === "RECITERS" && typeof RECITERS !== "undefined") return RECITERS;
      if (name === "SURAH_NAMES" && typeof SURAH_NAMES !== "undefined") return SURAH_NAMES;
      if (name === "buildAudioUrl" && typeof buildAudioUrl !== "undefined") return buildAudioUrl;
      if (name === "audioMirrors" && typeof audioMirrors !== "undefined") return audioMirrors;
    } catch (e) {}
    return undefined;
  }
  function env() {
    return {
      reciters: pick("RECITERS") || [],
      names: pick("SURAH_NAMES") || [],
      build: pick("buildAudioUrl"),
      mirrors: pick("audioMirrors")
    };
  }

  var css = "" +
    "#rfqAdl{position:fixed;inset:0;z-index:9993;display:none;background:rgba(2,6,23,.96);overflow-y:auto;padding:14px;direction:rtl}" +
    "#rfqAdl.open{display:block}" +
    "#rfqAdl .b{max-width:640px;margin:0 auto;color:#f1f5f9;font-family:Tajawal,sans-serif}" +
    "#rfqAdl .h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px}" +
    "#rfqAdl h2{margin:0;font-size:1.05rem;color:#d4af37;line-height:1.35}" +
    "#rfqAdl .nav{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px}" +
    "#rfqAdl .nv{min-height:42px;border-radius:12px;border:1px solid rgba(212,175,55,.5);background:rgba(212,175,55,.15);color:#f1f5f9;font:800 .88rem Tajawal,sans-serif;cursor:pointer;white-space:nowrap}" +
    "#rfqAdl .x{width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:1.3rem;cursor:pointer;flex:0 0 auto}" +
    "#rfqAdl .card{background:#16233a;border:1px solid rgba(212,175,55,.3);border-radius:16px;padding:12px;margin-bottom:12px}" +
    "#rfqAdl label{display:block;font-size:.82rem;opacity:.85;margin-bottom:6px}" +
    "#rfqAdl select{width:100%;padding:10px;border-radius:12px;border:1px solid rgba(212,175,55,.45);background:#0f1b2d;color:#f1f5f9;font-family:inherit;font-size:.95rem;color-scheme:dark}" +
    "#rfqAdl select option{background:#0f1b2d;color:#f1f5f9}" +
    "#rfqAdl .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px;max-height:280px;overflow-y:auto;margin-top:10px;padding:2px}" +
    "#rfqAdl .s{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#e8eef7;border-radius:10px;padding:7px 4px;font:700 .78rem Tajawal,sans-serif;cursor:pointer;line-height:1.25;text-align:center}" +
    "#rfqAdl .s.on{background:rgba(212,175,55,.28);border-color:#d4af37;color:#fff}" +
    "#rfqAdl .s.dl{border-color:rgba(74,222,128,.75);color:#bbf7d0}" +
    "#rfqAdl .s.dl.on{background:rgba(74,222,128,.22)}" +
    "#rfqAdl .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}" +
    "#rfqAdl button.act{flex:1 1 auto;min-height:44px;border-radius:12px;border:1px solid rgba(212,175,55,.5);background:rgba(212,175,55,.16);color:#f8fafc;font:800 .9rem Tajawal,sans-serif;cursor:pointer;padding:0 14px}" +
    "#rfqAdl button.act.p{background:#d4af37;color:#1a1405;border-color:#d4af37}" +
    "#rfqAdl button.act.g{background:rgba(74,222,128,.18);border-color:rgba(74,222,128,.6);color:#dcfce7}" +
    "#rfqAdl button.act.d{background:rgba(248,113,113,.16);border-color:rgba(248,113,113,.55);color:#fecaca}" +
    "#rfqAdl button.act:disabled{opacity:.45;cursor:default}" +
    "#rfqAdl .meta{font-size:.8rem;opacity:.8;line-height:1.7}" +
    "#rfqAdl .bar{height:8px;border-radius:8px;background:rgba(212,175,55,.2);overflow:hidden;margin:8px 0 4px}" +
    "#rfqAdl .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d4af37,#f0d78c);transition:width .2s}" +
    "#rfqAdl .note{font-size:.76rem;opacity:.7;margin-top:6px}" +
    "body:not(.dark-mode) #rfqAdl{background:rgba(248,246,240,.98)}" +
    "body:not(.dark-mode) #rfqAdl .b{color:#1f2937}" +
    "body:not(.dark-mode) #rfqAdl .card{background:#fffdf8;border-color:rgba(163,120,19,.3)}" +
    "body:not(.dark-mode) #rfqAdl select{background:#fffdf8;color:#1f2937;border-color:rgba(163,120,19,.35);color-scheme:light}" +
    "body:not(.dark-mode) #rfqAdl select option{background:#fffdf8;color:#1f2937}" +
    "body:not(.dark-mode) #rfqAdl .s{background:#fff;color:#374151;border-color:rgba(163,120,19,.25)}" +
    "body:not(.dark-mode) #rfqAdl .s.on{background:rgba(212,175,55,.3);color:#3b2c05}" +
    "body:not(.dark-mode) #rfqAdl button.act{color:#3b2c05}" +
    "body:not(.dark-mode) #rfqAdl .nv{color:#3b2c05}" +
    "@media(max-width:360px){#rfqAdl .nv{font-size:.8rem}}";

  var ov = null, state = { recId: 0, sel: {} };

  function buildUI() {
    var st = document.createElement("style");
    st.id = "rfqAdlCss"; st.textContent = css;
    document.head.appendChild(st);

    ov = document.createElement("div");
    ov.id = "rfqAdl";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-label", "تحميل التلاوة أوفلاين");
    document.body.appendChild(ov);
    ov.innerHTML = '<div class="b">' +
      '<div class="h"><h2>🎧 تحميل التلاوة أوفلاين</h2><button class="x" id="rfqAdlX" type="button" aria-label="إغلاق">×</button></div>' +
      '<div class="nav">' +
      '<button class="nv" id="rfqAdlHome" type="button">🏠 رفيق — الرئيسية</button>' +
      '<button class="nv" id="rfqAdlIdx" type="button">📑 فهرس المصحف</button></div>' +
      '<div class="card"><label for="rfqAdlRec">القارئ</label><select id="rfqAdlRec"></select>' +
      '<div class="meta" id="rfqAdlInfo" style="margin-top:8px"></div>' +
      '<div class="bar"><i id="rfqAdlBar"></i></div>' +
      '<div class="meta" id="rfqAdlStatus">جاهز للتحميل</div></div>' +
      '<div class="card"><label>السور</label>' +
      '<div class="row"><button class="act" id="rfqAdlAll">تحديد الكل (١١٤)</button>' +
      '<button class="act" id="rfqAdlNone">إلغاء التحديد</button></div>' +
      '<div class="grid" id="rfqAdlGrid"></div></div>' +
      '<div class="card"><div class="row">' +
      '<button class="act p" id="rfqAdlGo">⬇ تحميل المحدد</button>' +
      '<button class="act d" id="rfqAdlStop" disabled>⏹ إيقاف</button>' +
      '<button class="act d" id="rfqAdlDel">🗑 حذف المحمّل</button>' +
      '</div><div class="note">اختر القارئ والسور ثم اضغط تحميل. بعد التحميل تشتغل السور بدون إنترنت من داخل التطبيق.</div></div>' +
      '</div>';

    document.getElementById("rfqAdlX").onclick = close;
    document.getElementById("rfqAdlHome").onclick = goHome;
    document.getElementById("rfqAdlIdx").onclick = goIndex;
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    document.getElementById("rfqAdlRec").onchange = function () { state.recId = Number(this.value); state.sel = {}; renderGrid(); };
    document.getElementById("rfqAdlAll").onclick = function () { for (var i = 1; i <= 114; i++) state.sel[i] = 1; renderGrid(); };
    document.getElementById("rfqAdlNone").onclick = function () { state.sel = {}; renderGrid(); };
    document.getElementById("rfqAdlGo").onclick = start;
    document.getElementById("rfqAdlStop").onclick = function () { cancel = true; };
    document.getElementById("rfqAdlDel").onclick = removeCached;

    var sel = document.getElementById("rfqAdlRec"), e = env();
    e.reciters.forEach(function (r) {
      var o = document.createElement("option");
      o.value = r.id; o.textContent = r.name;
      sel.appendChild(o);
    });
    state.recId = Number(e.reciters.length ? e.reciters[0].id : 0);
    sel.value = String(state.recId);
    try {
      var last = Number(localStorage.getItem("rfq_quran_audio_rec") || 0);
      if (last && e.reciters.some(function (r) { return Number(r.id) === last; })) { state.recId = last; sel.value = String(last); }
    } catch (err) {}
  }

  function renderGrid() {
    var e = env(), g = document.getElementById("rfqAdlGrid");
    if (!g) return;
    var html = "";
    for (var n = 1; n <= 114; n++) {
      var cls = "s" + (state.sel[n] ? " on" : "") + (have(state.recId, n) ? " dl" : "");
      html += '<button class="' + cls + '" data-n="' + n + '">' + ar(n) + "<br>" + (e.names[n] || "") + "</button>";
    }
    g.innerHTML = html;
    Array.prototype.forEach.call(g.querySelectorAll("button"), function (b) {
      b.onclick = function () {
        var n = Number(b.getAttribute("data-n"));
        if (state.sel[n]) delete state.sel[n]; else state.sel[n] = 1;
        b.classList.toggle("on");
      };
    });
    renderInfo();
  }

  function renderInfo() {
    var r = reg()[state.recId] || {}, keys = Object.keys(r), total = 0;
    keys.forEach(function (k) { total += Number(r[k]) || 0; });
    var info = document.getElementById("rfqAdlInfo");
    if (info) info.textContent = "المحمّل لهذا القارئ: " + ar(keys.length) + " سورة" + (total ? " — " + mb(total) : "");
    var cnt = Object.keys(state.sel).length;
    var go = document.getElementById("rfqAdlGo");
    if (go && !running) go.textContent = "⬇ تحميل المحدد" + (cnt ? " (" + ar(cnt) + ")" : "");
  }

  function setStatus(t) { var s = document.getElementById("rfqAdlStatus"); if (s) s.textContent = t; }
  function setBar(p) { var b = document.getElementById("rfqAdlBar"); if (b) b.style.width = Math.max(0, Math.min(100, p)) + "%"; }

  async function fetchAudio(recId, n) {
    var e = env(), cands = [];
    try { if (e.mirrors) cands = e.mirrors(recId, n) || []; } catch (err) {}
    if (!cands.length && e.build) cands = [e.build(recId, n)];
    if (e.build) { var own = e.build(recId, n); if (own && cands.indexOf(own) < 0) cands.unshift(own); }
    for (var i = 0; i < cands.length && i < 6; i++) {
      try {
        var res = await fetch(cands[i], { mode: "cors", credentials: "omit", cache: "no-store" });
        if (res && res.ok && res.type !== "opaque") return res;
      } catch (err) {}
    }
    /* بعض الخوادم لا تسمح بالقراءة عبر CORS؛ نجلبها كطلب عادي ونحفظها كما هي */
    for (var j = 0; j < cands.length && j < 3; j++) {
      try {
        var r2 = await fetch(cands[j], { mode: "no-cors", credentials: "omit", cache: "no-store" });
        if (r2 && (r2.type === "opaque" || r2.ok)) return r2;
      } catch (err2) {}
    }
    return null;
  }

  async function start() {
    var list = Object.keys(state.sel).map(Number).filter(function (n) { return !have(state.recId, n); }).sort(function (a, b) { return a - b; });
    if (!list.length) { setStatus(Object.keys(state.sel).length ? "✅ السور المحددة محمّلة بالفعل" : "اختر سورة واحدة على الأقل"); return; }
    var e = env(), canonical = function (n) { return e.build ? e.build(state.recId, n) : ""; };
    running = true; cancel = false;
    var btn = document.getElementById("rfqAdlGo"), stop = document.getElementById("rfqAdlStop"), del = document.getElementById("rfqAdlDel");
    btn.disabled = true; stop.disabled = false; del.disabled = true;
    setBar(0);
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (err) {}
    var cache = await caches.open(CACHE);
    var done = 0, failed = 0;
    for (var i = 0; i < list.length; i++) {
      if (cancel) break;
      var n = list[i];
      setStatus("⏳ تحميل سورة " + (e.names[n] || n) + " — " + ar(i + 1) + " من " + ar(list.length));
      var res = await fetchAudio(state.recId, n);
      if (res) {
        var bytes = 0;
        try {
          var key = canonical(n);
          if (!key) throw new Error("no url");
          if (res.type === "opaque") {
            /* استجابة غير مقروءة (لا CORS): تُحفظ كما هي ويعمل تشغيلها بدون إنترنت */
            await cache.put(key, res);
            mark(state.recId, n, 0);
            done++;
          } else {
            var buf = await res.arrayBuffer();
            bytes = buf.byteLength;
            if (bytes < 3000) throw new Error("ملف صغير");
            await cache.put(key, new Response(buf, { status: 200, headers: { "Content-Type": "audio/mpeg", "Content-Length": String(bytes) } }));
            mark(state.recId, n, bytes);
            done++;
          }
        } catch (err) { failed++; }
      } else failed++;
      setBar((i + 1) / list.length * 100);
      renderGrid();
    }
    running = false;
    btn.disabled = false; stop.disabled = true; del.disabled = false;
    setStatus(cancel ? "⏹ تم الإيقاف — المحمّل: " + ar(done) : "✅ تم تحميل " + ar(done) + " سورة" + (failed ? " · تعذّر " + ar(failed) : ""));
    renderInfo();
  }

  async function removeCached() {
    var r = reg()[state.recId] || {}, keys = Object.keys(r);
    if (!keys.length) { setStatus("لا يوجد صوت محمّل لهذا القارئ"); return; }
    if (!confirm("حذف صوت " + ar(keys.length) + " سورة محمّلة لهذا القارئ؟")) return;
    var cache = await caches.open(CACHE), e = env();
    for (var i = 0; i < keys.length; i++) {
      var n = Number(keys[i]);
      try { if (e.build) await cache.delete(e.build(state.recId, n)); } catch (err) {}
      unmark(state.recId, n);
    }
    state.sel = {};
    renderGrid();
    setStatus("🗑 تم حذف الصوت المحمّل لهذا القارئ");
  }

  var waitTries = 0;
  function open(tries) {
    var e = env();
    if (!e.build || !e.reciters.length) {
      /* بيانات القرّاء تُبنى مع تحميل الصفحة — ننتظر قليلًا بدل رفض الفتح */
      if ((tries || 0) < 30) { setTimeout(function () { open((tries || 0) + 1); }, 200); return; }
      alert("بيانات القرّاء لم تجهز بعد — أعد تحميل الصفحة وجرّب مرة أخرى.");
      return;
    }
    if (!ov) buildUI();
    ov.classList.add("open");
    document.body.style.overflow = "hidden";
    try { localStorage.setItem("rfq_quran_audio_rec", String(state.recId)); } catch (err) {}
    state.sel = {};
    renderGrid();
  }
  function close() {
    if (ov) ov.classList.remove("open");
    document.body.style.overflow = "";
    /* بعض لوحات المصحف تقفل التمرير بعد وصول الحدث — نؤكد الفك في الإطار التالي */
    requestAnimationFrame(function () {
      if (!ov || !ov.classList.contains("open")) document.body.style.overflow = "";
    });
  }

  /* الانتقال من داخل اللوحة: الصفحة الرئيسية أو فهرس المصحف.
     اللوحة تغطي الشاشة، فأزرار الصفحة تحتها لا تُضغط — لذلك الزرّان هنا. */
  function goHome() {
    close();
    try { if (typeof window.goAppHome === "function") { window.goAppHome(); return; } } catch (e) {}
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage("quran:close", "*");
        window.parent.postMessage({ type: "rm-home" }, "*");
        return;
      }
    } catch (e) {}
    location.href = "./index.html";
  }
  function goIndex() {
    var done = false;
    try { if (typeof backToIndex === "function") { backToIndex(); done = true; } } catch (e) {}
    try { if (!done && typeof window.backToIndex === "function") { window.backToIndex(); done = true; } } catch (e) {}
    close();
    try { if (typeof updateCrumbs === "function") updateCrumbs(); } catch (e) {}
    if (!done) location.href = "./quran.html";
  }

  function addButton() {
    if (document.getElementById("rfqAdlOpen")) return;
    var panel = document.getElementById("rfqMorePanel");
    var b = document.createElement("button");
    b.className = "btn-icon"; b.id = "rfqAdlOpen"; b.type = "button";
    b.innerHTML = "🎧 تحميل التلاوة<div style=\"font-size:.68rem;opacity:.8;font-weight:700\">اسمع بدون إنترنت</div>";
    b.onclick = function () { open(0); };
    if (panel) panel.insertBefore(b, panel.firstChild);
    else {
      var tb = document.querySelector("#indexContainer .index-toolbar");
      if (tb) tb.insertBefore(b, tb.lastChild);
    }
    return !!(panel || document.querySelector("#indexContainer .index-toolbar"));
  }

  var tries = 0;
  var t = setInterval(function () {
    tries++;
    var ok = addButton();
    if (ok || tries > 40) clearInterval(t);
  }, 250);

  window.rfqQuranAudioOffline = { open: open, close: close };
})();
