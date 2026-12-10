/* رفيق المسلم — «آية وحديث اليوم» في الزر العائم + إشعار يومي من الإعدادات */
(function () {
  "use strict";
  if (window.__rfqDaily) return;
  window.__rfqDaily = true;

  var AYAH_KEY = "rfq_daily_ayah_v1", HD_KEY = "rfq_daily_hadith_v1";
  var NOTIF_KEY = "rfq_daily_notify", TIME_KEY = "rfq_daily_time", LAST_KEY = "rfq_daily_last";

  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
    return null;
  }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function dayIndex() { return Math.floor(Date.now() / 86400000); }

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
      "html[data-rafiq-theme=\"light\"] #rfqDailyPanel{background:rgba(251,247,239,.9)}" +
      "html[data-rafiq-theme=\"light\"] #rfqDailyPanel .box{background:linear-gradient(150deg,#fffdf8,#f7efdd);color:#2b2115;border-color:rgba(163,120,19,.4)}" +
      "html[data-rafiq-theme=\"light\"] #rfqDailyPanel h3,html[data-rafiq-theme=\"light\"] #rfqDailyPanel .r{color:#8a6408}" +
      "html[data-rafiq-theme=\"light\"] #rfqDailyPanel .row button{border-color:rgba(163,120,19,.45);background:rgba(201,162,39,.18);color:#3b2c05}" +
      "html[data-rafiq-theme=\"light\"] #rfqDailyPanel .x{border-color:rgba(163,120,19,.45);background:rgba(201,162,39,.14);color:#3b2c05}" +
      "html[data-rafiq-theme=\"light\"] .hub-btn-daily .hub-ic{color:#8a6408}" +
    document.head.appendChild(st);
  }

  function buildPanel() {
    if (document.getElementById("rfqDailyPanel")) return true;
    css();
    var d = document.createElement("div");
    d.id = "rfqDailyPanel";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-modal", "true");
    d.setAttribute("aria-label", "آية وحديث اليوم");
    d.innerHTML = '<div class="box">' +
      '<div class="hd"><h3>آية وحديث اليوم</h3>' +
      '<button class="x" id="rfqDailyClose" aria-label="إغلاق">×</button></div>' +
      '<p class="a" id="rfqDailyAyah">…</p>' +
      '<div class="r" id="rfqDailyRef"></div>' +
      '<p class="h" id="rfqDailyHadith" hidden></p>' +
      '<div class="row">' +
      '<button data-copy>📋 نسخ</button>' +
      '<button data-share>📤 مشاركة</button>' +
      "</div></div>";
    document.body.appendChild(d);
    d.addEventListener("click", function (e) { if (e.target === d) close(); });
    document.getElementById("rfqDailyClose").onclick = close;
    d.querySelector("[data-copy]").onclick = function () { copy(textOf(), this, "✅ تم النسخ"); };
    d.querySelector("[data-share]").onclick = function () { share(textOf()); };
    return true;
  }

  function buildHubButton() {
    if (document.querySelector(".hub-btn-daily")) return true;
    var anchor = document.querySelector(".hub-btn-names");
    if (!anchor || !anchor.parentNode) return false;
    css();
    var b = document.createElement("button");
    b.type = "button";
    b.className = "hub-btn hub-btn-daily";
    b.innerHTML = '<div class="hub-ic">۞</div><div class="hub-lbl"><span>آية وحديث اليوم</span><span class="hub-sub">اضغط للقراءة</span></div>';
    b.onclick = function (e) { e.preventDefault(); open(); };
    anchor.parentNode.insertBefore(b, anchor.nextSibling);
    return true;
  }

  var VERSES = [];
  var verse = null, hadith = null;

  function textOf() {
    var out = "";
    if (verse) out += "﴿" + verse.text + "﴾\n" + verse.surah + " — الآية " + ar(verse.ayah);
    if (hadith) out += (out ? "\n\n" : "") + hadith.text + "\n— الأربعين النووية، حديث " + ar(hadith.n);
    return out + "\n\n— رفيق المسلم";
  }

  async function copy(t, btn, okText) {
    try { await navigator.clipboard.writeText(t); var old = btn.textContent; btn.textContent = okText; setTimeout(function () { btn.textContent = old; }, 1500); }
    catch (e) { btn.textContent = "تعذّر النسخ"; }
  }
  async function share(t) {
    try { if (navigator.share) { await navigator.share({ title: "رفيق المسلم", text: t }); return; } } catch (e) {}
    try { await navigator.clipboard.writeText(t); } catch (e) {}
  }

  function render() {
    var a = document.getElementById("rfqDailyAyah"), r = document.getElementById("rfqDailyRef"), h = document.getElementById("rfqDailyHadith");
    if (!a) return;
    if (verse) {
      a.textContent = "﴿" + verse.text + "﴾";
      r.textContent = verse.surah + " — الآية " + ar(verse.ayah);
    }
    if (hadith) {
      h.hidden = false;
      h.textContent = "حديث " + ar(hadith.n) + ": " + hadith.text;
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
    if (!VERSES.length) return;
    var v = VERSES[dayIndex() % VERSES.length];
    verse = { text: v.text, surah: v.surah, ayah: v.ayah };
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

  /* ---------- إشعار يومي (من الإعدادات) ---------- */
  function notifyOn() { return ls(NOTIF_KEY) === "on"; }

  async function enableNotify() {
    if (!("Notification" in window)) return { ok: false, msg: "الإشعارات غير متاحة في هذا المتصفح" };
    var p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (p !== "granted") return { ok: false, msg: "الإذن مرفوض من النظام" };
    ls(NOTIF_KEY, "on");
    if (!ls(TIME_KEY)) ls(TIME_KEY, "08:30");
    showDaily(true);
    return { ok: true, msg: "تم تفعيل الإشعار اليومي" };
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
    var title = "آية اليوم — رفيق المسلم";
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

  /* ---------- سطر داخل «الأذكار والإشعارات» ---------- */
  function injectSettings() {
    var box = document.querySelector(".rs-box");
    if (!box) return false;
    if (document.getElementById("rsDailyRow")) return true;
    var target = null;
    var secs = box.querySelectorAll("details.rs-sec");
    for (var i = 0; i < secs.length; i++) {
      var h = (secs[i].querySelector("summary") || {}).textContent || "";
      if (h.indexOf("الأذكار") > -1 && h.indexOf("الإشعارات") > -1) { target = secs[i].querySelector(".rs-in"); break; }
    }
    if (!target) return false;
    var row = document.createElement("div");
    row.className = "rs-row";
    row.id = "rsDailyRow";
    row.innerHTML = '<span>🔔 إشعار آية وحديث اليوم</span>' +
      '<label class="rs-sw"><input type="checkbox" id="rsDailyToggle"' + (notifyOn() ? " checked" : "") + '><i></i></label>';
    target.appendChild(row);

    var tg = row.querySelector("#rsDailyToggle");
    var label = row.querySelector("span");
    tg.addEventListener("change", async function () {
      if (tg.checked) {
        var r = await enableNotify();
        label.textContent = r.ok ? "🔔 إشعار آية وحديث اليوم — مفعّل" : "🔔 " + r.msg;
        if (!r.ok) tg.checked = false;
      } else {
        ls(NOTIF_KEY, "off");
        label.textContent = "🔔 إشعار آية وحديث اليوم";
      }
    });

    var trow = document.createElement("div");
    trow.className = "rs-row";
    trow.id = "rsDailyTimeRow";
    trow.innerHTML = '<span>⏰ وقت إشعار آية وحديث اليوم</span>' +
      '<input id="rsDailyTime" class="rs-sel rs-time" type="time" value="' + hhmm(ls(TIME_KEY) || "08:30") + '">';
    target.appendChild(trow);
    var tm = trow.querySelector("#rsDailyTime");
    tm.addEventListener("change", function () {
      if (tm.value) ls(TIME_KEY, tm.value);
    });
    return true;
  }

  function hhmm(v) {
    var p = String(v).split(":");
    var h = Number(p[0] || 8), m = Number(p[1] || 0);
    return (h < 10 ? "0" + h : h) + ":" + (m < 10 ? "0" + m : m);
  }

  var mo = new MutationObserver(function () {
    if (document.querySelector(".rs-box")) injectSettings();
  });
  mo.observe(document.body, { childList: true, subtree: true });

  /* ---------- تشغيل ---------- */
  var tries = 0;
  var t = setInterval(function () {
    tries++;
    if (buildHubButton() || tries > 60) clearInterval(t);
  }, 250);

  window.rfqDaily = { open: open, close: close, showNow: function () { showDaily(true); } };
})();
