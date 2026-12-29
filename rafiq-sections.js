/* رفيق المسلم — أقسام داخلية بدون إعادة تحميل
   تفتح الصفحة داخل إطار يغطي الشاشة، وزر «الرئيسية» جوّه الصفحة يقفل الإطار فقط.
   فالرئيسية تفضل محمّلة كما هي، والرجوع فوري. */
(function () {
  "use strict";
  if (window.__rfqSections) return;
  window.__rfqSections = true;

  var ov = null, frame = null, openUrl = "", pushed = false;

  function css() {
    if (document.getElementById("rfqSecCss")) return;
    var st = document.createElement("style");
    st.id = "rfqSecCss";
    st.textContent =
      /* فوق شاشة المصحف (#quranOverlay = 10000) وشاشة الرياض (10000) */
      ".rfq-sec{position:fixed;inset:0;z-index:10060;display:none;background:#070e1a}" +
      ".rfq-sec.open{display:block}" +
      ".rfq-sec iframe{width:100%;height:100%;border:0;display:block;background:#070e1a}" +
      "html[data-rafiq-theme=\"light\"] .rfq-sec{background:#fbf7ef}" +
      "html[data-rafiq-theme=\"light\"] .rfq-sec iframe{background:#fbf7ef}" +
      "body.rfq-sec-open{overflow:hidden}";
    document.head.appendChild(st);
  }

  function build() {
    css();
    ov = document.createElement("div");
    ov.className = "rfq-sec";
    ov.id = "rfqSecOverlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    frame = document.createElement("iframe");
    frame.id = "rfqSecFrame";
    frame.setAttribute("allow", "microphone; clipboard-write");
    frame.title = "قسم رفيق المسلم";
    ov.appendChild(frame);
    document.body.appendChild(ov);
  }

  function open(url) {
    try {
      var _u = new URL(String(url), location.href);
      if (_u.origin !== location.origin) return;
      url = _u.pathname + _u.search + _u.hash;
    } catch (err) { return; }
    if (!ov) build();
    openUrl = url;
    frame.src = url;
    ov.classList.add("open");
    document.body.classList.add("rfq-sec-open");
    try {
      if (!pushed) { history.pushState({ rfqSec: url }, "", "#" + url.replace(/\.html$/, "")); pushed = true; }
    } catch (e) {}
    frame.focus();
  }

  function close(fromHistory) {
    if (!ov || !ov.classList.contains("open")) return;
    ov.classList.remove("open");
    document.body.classList.remove("rfq-sec-open");
    frame.src = "about:blank";
    openUrl = "";
    if (pushed && !fromHistory) {
      pushed = false;
      try { history.back(); } catch (e) {}
    } else {
      pushed = false;
    }
    try { document.querySelector(".home-tile") && document.querySelector(".home-tile").focus({ preventScroll: true }); } catch (e) {}
  }

  /* الرجوع للرئيسية من صفحة مفتوحة فوق التطبيق: نقفل الإطار والمصحف
     بدون إعادة تحميل، فالرئيسية موجودة تحت. */
  function goHome() {
    try { if (typeof window.closeQuranApp === "function") window.closeQuranApp(); } catch (e) {}
    try { if (typeof window.closeIlmApp === "function") window.closeIlmApp(); } catch (e) {}
    try { if (typeof window.shPg === "function") window.shPg("mainApp"); } catch (e) {}
    try { if (typeof window.goTo === "function") window.goTo(1); } catch (e) {}
    try { document.body.style.overflow = ""; } catch (e) {}
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) {}
  }

  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin) return;
    var d = e.data;
    if (d && (d.type === "rfq:close" || d === "rfq:close")) {
      try {
        var mf = document.getElementById("mualimFrame");
        if (mf && mf.style.display !== "none" && typeof window.rfqMualimClose === "function") window.rfqMualimClose();
      } catch (e) {}
      close(false);
    }
    if (d && d.type === "rfq:open" && d.url) {
      var u = String(d.url);
      /* «تصحيح التلاوة» تفتح تحت هيدر المصحف (رفيق المسلم/الفهرس) لا فوقه */
      var plain = u.replace(/^\.\//, "");
      if (/^tilawa(\.html)?$/i.test(plain) && typeof window.rfqTilawaOpen === "function" && window.rfqTilawaOpen(u)) return;
      /* «أسباب نزول الآيات» تفتح تحت هيدر المصحف زي تصحيح التلاوة */
      if (/^asbab(\.html)?$/i.test(plain) && typeof window.rfqAsbabOpen === "function" && window.rfqAsbabOpen(u)) return;
      /* «المصحف المعلّم للأطفال» يفتح تحت هيدر المصحف (رفيق المسلم/الفهرس) */
      if (/^mualim(\.html)?$/i.test(plain) && typeof window.rfqMualimOpen === "function" && window.rfqMualimOpen(u)) return;
      open(u);
    }
    if (d && d.type === "rfq:home") { close(true); goHome(); }
  });

  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-rfq-sec]") : null;
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    open(t.getAttribute("data-rfq-sec"));
  }, true);

  window.addEventListener("popstate", function () {
    if (ov && ov.classList.contains("open")) { pushed = false; close(true); }
  });

  /* الضغط على إشعار رياض الصالحين والتطبيق مفتوح: نفتح الحديث فوق التطبيق
     بدل إعادة تحميل الصفحة، فيستمر أي صوت شغّال في الخلفية. */
  function openNotificationHadith(m) {
    var u = m && m.url ? String(m.url) : "";
    var d = (m && m.data) || {};
    if (!u && d.rmEvent === "riyad" && (d.hadithIdx != null || d.riyadIdx != null)) {
      u = "./hadith.html?i=" + encodeURIComponent(String(d.hadithIdx != null ? d.hadithIdx : d.riyadIdx));
    }
    if (!u || !/hadith\.html/i.test(u)) return false;
    try {
      var check = new URL(u, location.href);
      if (check.origin !== location.origin) return false;
    } catch (e) { return false; }
    open(u);
    return true;
  }
  try {
    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener("message", function (ev) {
        var m = ev.data;
        if (!m || m.type !== "notification_click") return;
        var d = m.data || {};
        if (!(d.rmEvent === "riyad" || (m.url && /hadith\.html/i.test(String(m.url))))) return;
        var ok = false;
        try { ok = openNotificationHadith(m); } catch (e) {}
        if (ok) clearPending();
        try { if (ev.ports && ev.ports[0]) ev.ports[0].postMessage({ ok: !!ok }); } catch (e) {}
      });
    }
  } catch (e) {}

  window.rfqSections = { open: open, close: close };

  /* آيفون قد يفتح التطبيق على الرئيسية ويتجاهل رابط الإشعار: نقرأ الحديث المعلّق */
  var PEND = './__rfq_pending_hadith';
  function clearPending() {
    try { caches.open('rfq-pending-click').then(function (c) { return c.delete(PEND); }).catch(function () {}); } catch (e) {}
  }
  function checkPending() {
    if (!window.caches || document.hidden) return;
    caches.open('rfq-pending-click').then(function (c) {
      return c.match(PEND).then(function (r) {
        if (!r) return;
        return r.json().then(function (o) {
          return c.delete(PEND).then(function (mine) {
            if (mine && o && Date.now() - o.t < 60000) openNotificationHadith({ url: o.u });
          });
        });
      });
    }).catch(function () {});
  }
  var pendTimer = 0;
  function clearPendingTimer() { if (pendTimer) { clearTimeout(pendTimer); pendTimer = 0; } }
  function schedulePending(ms) {
    clearPendingTimer();
    pendTimer = setTimeout(function () { pendTimer = 0; checkPending(); }, ms);
  }
  schedulePending(800);
  window.addEventListener('focus', function () { schedulePending(300); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { clearPendingTimer(); return; }
    schedulePending(300);
  });
  window.addEventListener('pagehide', clearPendingTimer);
})();
