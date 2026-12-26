/* رفيق المسلم — زرار «رفيق رمضان»: مقفول حتى أول يوم من رمضان (حسب التاريخ الهجري الظاهر في التطبيق) */
(function () {
  "use strict";
  var PREVIEW_KEY = "rfq_ramadan_preview"; // للتجربة فقط: localStorage.rfq_ramadan_preview="1"

  var _hijriFmt = null, _daysMemo = { key: "", val: -1 };
  function hijriParts(d) {
    try {
      if (!_hijriFmt) _hijriFmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" });
      var o = {};
      _hijriFmt.formatToParts(d).forEach(function (p) { o[p.type] = parseInt(p.value, 10); });
      return o;
    } catch (e) { return null; }
  }
  function isRamadan(d) { var h = hijriParts(d || new Date()); return !!h && h.month === 9; }
  function daysUntilRamadan() {
    var d = new Date(); d.setHours(12, 0, 0, 0);
    var k = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    if (_daysMemo.key === k) return _daysMemo.val;
    var res = -1;
    for (var i = 0; i < 400; i++) {
      if (isRamadan(d)) { res = i; break; }
      d.setDate(d.getDate() + 1);
    }
    _daysMemo = { key: k, val: res };
    return res;
  }
  function unlocked() {
    try { if (localStorage.getItem(PREVIEW_KEY) === "1") return true; } catch (e) {}
    return isRamadan(new Date());
  }
  window.rfqRamadan = { isRamadan: isRamadan, unlocked: unlocked, daysUntil: daysUntilRamadan, hijri: hijriParts };

  var CSS =
    ".home-tile.t-ramadan{background:linear-gradient(150deg,rgba(124,58,237,.30),rgba(251,191,36,.18));border:1px solid rgba(251,191,36,.55);position:relative}" +
    ".home-tile.t-ramadan .ht-label{color:#fbbf24}" +
    ".home-tile.t-ramadan.locked{filter:grayscale(.75);opacity:.62}" +
    ".home-tile.t-ramadan .ht-lock{position:absolute;top:8px;left:10px;font-size:.95rem}" +
    ".home-tile.t-ramadan .ht-sub{display:block;font-size:.62rem;opacity:.85;margin-top:2px}" +
    ".home-tile.t-tasbih{--tile-c:rgba(52,211,153,.8);border-color:rgba(52,211,153,.45);background:linear-gradient(160deg,rgba(52,211,153,.18),rgba(251,191,36,.12) 60%,var(--bg-glass) 92%);position:relative}" +
    ".home-tile.t-tasbih .ht-label{color:#6ee7b7;font-weight:900}" +
    "html[data-rafiq-theme=\"light\"] .home-tile.t-tasbih .ht-label{color:#0b6b4d}" +
    "#rfqRamadanOv{position:fixed;inset:0;z-index:9500;background:#070d1a;display:none;flex-direction:column}" +
    "#rfqRamadanOv.open{display:flex}" +
    "#rfqRamadanOv .rr-bar{display:flex;align-items:center;gap:10px;padding:10px 12px;padding-top:calc(10px + env(safe-area-inset-top,0px));background:#0c1730;border-bottom:1px solid rgba(251,191,36,.35)}" +
    "#rfqRamadanOv .rr-bar button{min-height:40px;padding:0 16px;border-radius:12px;border:1px solid rgba(251,191,36,.5);background:rgba(251,191,36,.12);color:#fbbf24;font:800 .9rem Tajawal,sans-serif;cursor:pointer}" +
    "#rfqRamadanOv .rr-bar b{color:#fbbf24;font:800 1.05rem Tajawal,sans-serif}" +
    "#rfqRamadanOv iframe{flex:1;border:0;width:100%;background:#070d1a}" +
    "#rfqRamadanToast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:9600;max-width:88%;padding:12px 18px;border-radius:14px;background:#1a2440;border:1px solid rgba(251,191,36,.5);color:#fde68a;font:700 .9rem Tajawal,sans-serif;text-align:center;direction:rtl}";

  function toast(msg) {
    var old = document.getElementById("rfqRamadanToast"); if (old) old.remove();
    var t = document.createElement("div"); t.id = "rfqRamadanToast"; t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { if (t.parentNode) t.remove(); }, 3500);
  }
  function openOv() {
    var ov = document.getElementById("rfqRamadanOv");
    if (!ov) {
      ov = document.createElement("div"); ov.id = "rfqRamadanOv";
      ov.innerHTML = '<div class="rr-bar"><button id="rrBack">← رجوع</button><b>🌙 رمضان</b></div><iframe id="rrFrame" title="رمضان"></iframe>';
      document.body.appendChild(ov);
      document.getElementById("rrBack").onclick = function () { history.back(); };
    }
    document.getElementById("rrFrame").src = "./ramadan.html?v=1";
    ov.classList.add("open");
    try { history.pushState({ rfqRamadan: 1 }, ""); } catch (e) {}
  }
  function closeOv() {
    var ov = document.getElementById("rfqRamadanOv");
    if (ov) { ov.classList.remove("open"); var f = document.getElementById("rrFrame"); if (f) f.src = "about:blank"; }
  }
  window.addEventListener("popstate", function () { closeOv(); });

  function label(btn) {
    var open = unlocked();
    btn.classList.toggle("locked", !open);
    var lock = btn.querySelector(".ht-lock"), sub = btn.querySelector(".ht-sub");
    if (lock) lock.textContent = open ? "" : "🔒";
    if (sub) {
      if (open) sub.textContent = "افتح الآن";
      else { var n = daysUntilRamadan(); sub.textContent = n > 0 ? "يُفتح أول رمضان • باقي " + n + " يوم" : "يُفتح أول رمضان"; }
    }
  }
  function build() {
    var grid = document.querySelector("#mainApp .home-grid");
    if (!grid || document.getElementById("btnRamadan")) return !!document.getElementById("btnRamadan");
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    var b = document.createElement("button");
    b.className = "home-tile t-ramadan"; b.id = "btnRamadan";
    b.innerHTML = '<span class="ht-star">✦</span><span class="ht-lock"></span><span class="ht-icon">🌙</span><span class="ht-label">رفيق رمضان</span><span class="ht-sub"></span>';
    b.addEventListener("click", function () {
      if (!unlocked()) {
        var n = daysUntilRamadan();
        toast(n > 0 ? "🌙 هيفتح في أول يوم من رمضان — باقي " + n + " يوم بإذن الله" : "🌙 هيفتح في أول يوم من رمضان بإذن الله");
        return;
      }
      openOv();
    });
    var noor = grid.querySelector(".home-tile.t-noor"), duas = grid.querySelector(".home-tile.t-duas");
    if (noor) grid.insertBefore(b, noor);              /* بعد كنز الأدعية وقبل المسلم الصغير */
    else if (duas && duas.nextSibling) grid.insertBefore(b, duas.nextSibling);
    else grid.appendChild(b);
    label(b);
    /* زر «السبحة» بعد رفيق رمضان وقبل المسلم الصغير — يفتح السبحة نفسها الموجودة في الزر العائم */
    var sb = document.createElement("button");
    sb.className = "home-tile t-tasbih"; sb.id = "btnTasbih"; sb.type = "button";
    sb.innerHTML = '<span class="ht-star">✦</span><span class="ht-icon">📿</span><span class="ht-label">السبحة</span>';
    sb.addEventListener("click", function () {
      if (typeof window.openTasbih === "function") window.openTasbih();
      else if (typeof window.rafiqHubAction === "function") window.rafiqHubAction("tasbih");
    });
    if (noor) grid.insertBefore(sb, noor); else grid.appendChild(sb);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) label(b); });
    return true;
  }
  function start() { if (!build()) setTimeout(start, 400); }
  function scheduleStart(){setTimeout(function(){if("requestIdleCallback"in window)requestIdleCallback(start,{timeout:1000});else start()},220)}
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scheduleStart); else scheduleStart();
})();
