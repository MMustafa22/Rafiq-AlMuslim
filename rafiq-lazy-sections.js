/* رفيق المسلم — تحميل مؤجّل للأقسام الثقيلة
   ملفات «رفيق التطوير» و«خواطر الشعراوي» كبيرة (1.4 م.ب و400 ك.ب)،
   فما تُحمَّل إلا عند الضغط على زرها، عشان الرئيسية تفتح أسرع. */
(function () {
  "use strict";
  if (window.__rfqLazySections) return;
  window.__rfqLazySections = true;

  var jobs = {
    tarbeya: ["rafiq-tarbeya-data.js?v=10", "rafiq-tarbeya.js?v=13"],
    khawatir: ["rafiq-khawatir.js?v=10"]
  };
  var loading = {};

  function inject(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = function () { res(); };
      s.onerror = function () { rej(new Error(src)); };
      document.head.appendChild(s);
    });
  }

  function load(key) {
    if (loading[key]) return loading[key];
    var files = jobs[key] || [];
    loading[key] = files.reduce(function (p, f) {
      return p.then(function () { return inject(f); });
    }, Promise.resolve()).catch(function (err) {
      loading[key] = null; // اسمح بمحاولة جديدة عند فشل الشبكة
      throw err;
    });
    return loading[key];
  }

  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("#btnTarbeya,#btnKhawatir") : null;
    if (!t) return;
    if (t.getAttribute("data-rfq-loaded") === "1") return;
    e.preventDefault();
    e.stopPropagation();
    var key = t.id === "btnTarbeya" ? "tarbeya" : "khawatir";
    var old = t.querySelector(".ht-icon");
    if (old) old.style.opacity = ".45";
    load(key).then(function () {
      t.setAttribute("data-rfq-loaded", "1");
      if (old) old.style.opacity = "";
      setTimeout(function () { t.click(); }, 30);
    }).catch(function () {
      if (old) old.style.opacity = "";
      alert("تعذّر تحميل القسم — تأكد من الاتصال ثم جرّب مرة أخرى.");
    });
  }, true);
})();
