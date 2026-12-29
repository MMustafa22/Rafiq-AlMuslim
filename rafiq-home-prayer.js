/* رفيق المسلم — بطاقة «الصلاة القادمة» أعلى الشاشة الرئيسية مع عدّاد حي */
(function () {
  "use strict";
  var CSS =
    "#rfqHomePray{margin:6px 10px 10px;padding:12px 14px;border-radius:18px;cursor:pointer;direction:rtl;font-family:Tajawal,sans-serif;" +
    "background:linear-gradient(135deg,rgba(16,185,129,.20),rgba(251,191,36,.12));border:1px solid rgba(251,191,36,.45);" +
    "box-shadow:0 6px 20px rgba(0,0,0,.25);-webkit-tap-highlight-color:transparent}" +
    "#rfqHomePray .hp-top{display:flex;align-items:center;justify-content:space-between;gap:10px}" +
    "#rfqHomePray .hp-k{font-size:.72rem;opacity:.8}#rfqHomePray .hp-n{font-size:1.2rem;font-weight:800;color:#fbbf24;line-height:1.4}" +
    "#rfqHomePray .hp-t{font-size:.78rem;opacity:.85}" +
    "#rfqHomePray .hp-cd{font:800 1.45rem/1.2 Tajawal,sans-serif;letter-spacing:1px;direction:ltr;text-align:left;color:#34d399;" +
    "font-variant-numeric:tabular-nums}#rfqHomePray .hp-cdl{font-size:.66rem;opacity:.75;text-align:left;direction:rtl}" +
    "#rfqHomePray .hp-row{display:flex;justify-content:space-between;gap:4px;margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.12)}" +
    "#rfqHomePray .hp-c{flex:1;text-align:center;padding:5px 2px;border-radius:10px;font-size:.66rem;opacity:.8}" +
    "#rfqHomePray .hp-c b{display:block;font-size:.74rem;font-weight:800}" +
    "#rfqHomePray .hp-c.nx{background:rgba(251,191,36,.2);opacity:1;color:#fbbf24}" +
    "#rfqHomePray .hp-loc{font-size:.68rem;opacity:.7;margin-top:6px;text-align:center}" +
    /* ===== الوضع النهاري: كريمي وذهبي ===== */
    "html[data-rafiq-theme=\"light\"] #rfqHomePray{background:linear-gradient(180deg,#fffdf8 0%,#fbf3e0 100%);border:2px solid #dccb9a;box-shadow:0 8px 22px rgba(120,90,20,.14);color:#3b2d17}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-k{color:#5a4a2e;opacity:1}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-n{color:#8a5a0b}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-t{color:#5a4a2e;opacity:1}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-cd{color:#0b6b4d;letter-spacing:1px}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-cdl{color:#5a4a2e;opacity:1}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-row{border-top:1.5px solid #dccfa4}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-c{color:#5a4a2e;opacity:1;background:transparent}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-c b{color:#3b2d17;font-weight:800}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-c.nx{background:linear-gradient(180deg,#f3d780,#e0b04a);color:#4a3508;border-radius:16px;box-shadow:0 6px 14px rgba(180,130,30,.35)}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-c.nx b{color:#3b2a0a}" +
    "html[data-rafiq-theme=\"light\"] #rfqHomePray .hp-loc{color:#5a4a2e;opacity:1}";
  var box = null, timer = null, lastKey = "", lastLoc = "", tries = 0;
  var elN = null, elT = null, elCd = null, elRow = null, elLoc = null, lastCd = "";

  function ar(s) { return String(s).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 1632); }); } /* أرقام إنجليزية */
  function fmt(ms) {
    var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return ar(p(h) + ":" + p(m) + ":" + p(x));
  }
  function build() {
    var host = document.getElementById("mainApp");
    if (!host || document.getElementById("rfqHomePray")) return !!document.getElementById("rfqHomePray");
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    box = document.createElement("div"); box.id = "rfqHomePray";
    box.setAttribute("role", "button"); box.setAttribute("aria-label", "مواقيت الصلاة");
    box.innerHTML = '<div class="hp-top"><div><div class="hp-k">الصلاة القادمة</div><div class="hp-n" id="hpN">…</div><div class="hp-t" id="hpT">جاري تحديد المواقيت</div></div>' +
      '<div><div class="hp-cd" id="hpCd">--:--:--</div><div class="hp-cdl">متبقي</div></div></div><div class="hp-row" id="hpRow"></div><div class="hp-loc" id="hpLoc"></div>';
    var grid = host.querySelector(".home-grid");
    if (grid && grid.parentNode) grid.parentNode.insertBefore(box, grid);
    else { var hdr = host.querySelector(".hdr"); host.insertBefore(box, hdr ? hdr.nextSibling : host.firstChild); }
    box.addEventListener("click", function () { if (typeof window.openPrayerTimes === "function") window.openPrayerTimes(); });
    elN = document.getElementById("hpN"); elT = document.getElementById("hpT"); elCd = document.getElementById("hpCd");
    elRow = document.getElementById("hpRow"); elLoc = document.getElementById("hpLoc");
    return true;
  }
  function tick() {
    if (!box) return;
    var d = typeof window.__rmNextPrayer === "function" ? window.__rmNextPrayer() : null;
    if (!d) {
      if (tries++ % 5 === 0 && typeof window.__rmRefreshTimes === "function") window.__rmRefreshTimes();
      return;
    }
    var n = d.next, ms = n.at - Date.now();
    if (ms <= 0) return;
    if (!elN) { elN = document.getElementById("hpN"); elT = document.getElementById("hpT"); elCd = document.getElementById("hpCd"); elRow = document.getElementById("hpRow"); elLoc = document.getElementById("hpLoc"); }
    var cd = fmt(ms);
    if (elCd && cd !== lastCd) { lastCd = cd; elCd.textContent = cd; }
    var key = n.key + ":" + n.time;
    if (key !== lastKey) {
      lastKey = key;
      if (elN) elN.textContent = n.name;
      if (elT) elT.textContent = "الساعة " + ar(n.time);
      try { /* نحفظ المواقيت للويدجت مرة واحدة عند تغيّر الصلاة */
        var rawJson = JSON.stringify(d.raw || {});
        if (rawJson !== window.__rfqRawSent && window.RafiqNative && window.RafiqNative.savePrayerTimes) {
          window.__rfqRawSent = rawJson; window.RafiqNative.savePrayerTimes(rawJson);
        }
      } catch (e) {}
      if (elRow) elRow.innerHTML = d.all.map(function (p) {
        return '<div class="hp-c' + (p.key === n.key ? " nx" : "") + '">' + p.name + "<b>" + ar(p.time) + "</b></div>";
      }).join("");
      var loc = [d.city, d.country].filter(Boolean).join("، ");
    }
    var locNow = [d.city, d.country].filter(Boolean).join("، ");
    if (locNow !== lastLoc) {
      lastLoc = locNow;
      if (elLoc) elLoc.textContent = locNow ? "📍 " + locNow : "";
      try { if (locNow && window.RafiqNative && window.RafiqNative.saveWidgetLocation) window.RafiqNative.saveWidgetLocation(locNow); } catch (e) {}
    }
  }
  function start() {
    if (!build()) { setTimeout(start, 400); return; }
    tick(); clearInterval(timer); timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(start, 200); }); else start();
})();
