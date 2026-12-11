/* رفيق المسلم — اختيار صوت الأذان (بدون العفاسي) وصوت أذان الفجر
   يحفظ الاختيار في localStorage ويستخدمه prayer-qibla-notif.js عند التشغيل. */
(function () {
  "use strict";
  if (window.rfqAdhanVoice) return;

  var BASE = "https://cdn.jsdelivr.net/gh/Kiwifu/adhan-mp3@main/";
  var KEY = "rfq_adhan_voice_v1";      /* صوت الأذان العادي */
  var FKEY = "rfq_fajr_voice_v1";      /* صوت أذان الفجر — "same" يعني نفس صوت الأذان */

  var ADHANS = [
    { id: "qatami", name: "ناصر القطامي", file: "Nasser_Al_Qatami_2_-_Riyadh_(ناصر_القطامي_-_الرياض).mp3" },
    { id: "abdulbasit", name: "عبد الباسط عبد الصمد", file: "Abdulbasit_Abdusamad_1_-_Egypt_(عبد_الباسط_عبد_الصمد_-_مصر).mp3" },
    { id: "mala", name: "علي بن أحمد ملا — الحرم المكي", file: "Ali_Ibn_Ahmad_Mala_1_-_Al_Haram_Al_Maki_(علي_بن_أحمد_ملا_-_الحرم_المكي).mp3" },
    { id: "madinah", name: "أذان الحرم المدني", file: "Adhan_Al_Haram_Al_Madani_-_Al_Madinah_1_(أذان_الحرم_المدني_-_المدينة_المنورة).mp3" },
    { id: "aqsa", name: "أذان المسجد الأقصى", file: "Adhan_Al_Aqsa_-_Jerusalem_(أذان_المسجد_الأقصى_-_القدس).mp3" },
    { id: "refaat", name: "محمد رفعت", file: "Muhammad_Refaat_-_Cairo_(محمد_رفعت_-_القاهرة).mp3" },
    { id: "mustafa", name: "مصطفى إسماعيل", file: "Mustafa_Ismail_-_Egypt_(مصطفى_إسماعيل_-_مصر).mp3" },
    { id: "nuinaa", name: "أحمد نعينع", file: "Ahmed_Nuinaa_1_-_Egypt_(أحمد_نعينع_-_مصر).mp3" },
    { id: "kassab", name: "عبد الرحمن كساب", file: "Abdul_Rahman_Kassab_1_(عبدالرحمن_كساب).mp3" },
    { id: "qazabri", name: "عمر القزابري", file: "Omar_Al_Kazabri_(عمر_القزابري).mp3" },
    { id: "dosari", name: "ياسر الدوسري", file: "Yasser_Al-Dosari_-_Saudi_Arabia_(ياسر_الدوسري_-_المملكة_العربية_السعودية).mp3" },
    { id: "toubar", name: "نصر الدين طوبار", file: "Nasreddine_Toubar_(نصر_الدين_طوبار).mp3" },
    { id: "kuwait", name: "أذان الكويت", file: "Adhan_Kuwait_(أذان_الكويت).mp3" },
    { id: "turkey", name: "أذان تركيا", file: "Adhan_Turkey_1_(أذان_تركيا).mp3" },
    { id: "dubai", name: "أذان دبي", file: "Adhan_Dubai_UAE_(أذان_دبي_الإمارات).mp3" }
  ];

  var FAJRS = [
    { id: "fajr_madinah", name: "أذان الفجر — الحرم المدني", file: "Adhan_Fajr_Al_Haram_Al_Madani_(أذان_الفجر_الحرم_المدني).mp3" },
    { id: "fajr_makkah", name: "أذان الفجر — الحرم المكي", file: "Adhan_Fajr_Al_Haram_Al_Maki_(أذان_الفجر_الحرم_المكي).mp3" },
    { id: "fajr_cairo", name: "أذان الفجر — القاهرة", file: "Adhan_Fajr_Cairo_Egypt_(أذان_الفجر_القاهرة_مصر).mp3" },
    { id: "fajr_kuwait", name: "أذان الفجر — الكويت", file: "Adhan_Fajr_Kuwait_1_(أذان_الفجر_الكويت).mp3" },
    { id: "fajr_abdulbasit", name: "عبد الباسط عبد الصمد — فجر", file: "Abdulbasit_Abdusamad_6_-_Fajr_Egypt_(عبد_الباسط_عبد_الصمد_-_فجر_مصر).mp3" },
    { id: "fajr_trablsy", name: "أحمد الطرابلسي — فجر الكويت", file: "Ahmd_At-Trablsy_-_Fajr_Kuwait_(أحمد_الطرابلسي_-_فجر_الكويت).mp3" },
    { id: "fajr_aassaf", name: "ياسين الأسف — فجر العراق", file: "Yaseen_Al_Aassaf_2_-_Fajr_Iraq_(ياسين_الأسف_-_فجر_العراق).mp3" },
    { id: "fajr_algeria", name: "أذان الفجر — الجزائر", file: "Adhan_Fajr_Algeria_(أذان_الفجر_الجزائر).mp3" }
  ];

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function find(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function normalEntry() { return find(ADHANS, lsGet(KEY)) || ADHANS[0]; }
  function fajrEntry() {
    var v = lsGet(FKEY) || "same";
    if (v === "same") return normalEntry();
    return find(FAJRS, v) || normalEntry();
  }
  function entry(isFajr) { return isFajr ? fajrEntry() : normalEntry(); }
  function urlOf(e) { return BASE + encodeURIComponent(e.file).replace(/%2F/g, "/"); }
  function url(isFajr) { return urlOf(entry(isFajr)); }
  function name(isFajr) { return entry(isFajr).name; }
  function id(isFajr) { return entry(isFajr).id; }

  /* ---------- سطر الإعدادات داخل نافذة «إعدادات التنبيهات» ---------- */
  var CSS =
    ".rfq-voice-box{margin:10px 0 4px;padding:10px 12px;border-radius:12px;border:1px solid rgba(251,191,36,.35);background:#101b2e}" +
    ".rfq-voice-box .rfq-lbl{display:block;font:800 13px Tajawal,sans-serif;color:#fbbf24;margin-bottom:6px}" +
    ".rfq-voice-box select{width:100%;padding:10px;border-radius:10px;border:1px solid rgba(251,191,36,.4);background:#0f172a;color:#f8fafc;font:700 13px Tajawal,sans-serif}" +
    ".rfq-voice-box .rfq-actions{display:flex;gap:8px;margin-top:8px}" +
    ".rfq-voice-box button{flex:1;padding:8px;border-radius:9px;border:1px solid rgba(251,191,36,.4);background:rgba(251,191,36,.12);color:#fbbf24;font:800 12px Tajawal,sans-serif;cursor:pointer}" +
    ".rfq-voice-box .rfq-note{font:700 11px Tajawal,sans-serif;color:#94a3b8;line-height:1.8;margin-top:8px}" +
    "html[data-rafiq-theme=\"light\"] .rfq-voice-box{background:#fffdf8;border-color:rgba(163,120,19,.45)}" +
    "html[data-rafiq-theme=\"light\"] .rfq-voice-box .rfq-lbl{color:#8a6408}" +
    "html[data-rafiq-theme=\"light\"] .rfq-voice-box select{background:#fffdf8;color:#2b2115;border-color:rgba(163,120,19,.45)}" +
    "html[data-rafiq-theme=\"light\"] .rfq-voice-box button{color:#6b4c05;border-color:rgba(163,120,19,.45);background:rgba(201,162,39,.18)}" +
    "html[data-rafiq-theme=\"light\"] .rfq-voice-box .rfq-note{color:#6b5a3a}" +
    /* نافذة التنبيهات الخفيفة في الوضع النهاري */
    "html[data-rafiq-theme=\"light\"] .rm-notif-slim .rfq-notif-group{background:#f7f1e3;border-color:rgba(163,120,19,.35)}" +
    "html[data-rafiq-theme=\"light\"] .rm-notif-slim .rfq-notif-group h3{color:#8a6408}" +
    "html[data-rafiq-theme=\"light\"] .rm-notif-slim .rfq-notif-copy{color:#3b2d17}" +
    "html[data-rafiq-theme=\"light\"] .rm-notif-slim .rfq-notif-copy small{color:#6b5a3a}" +
    "html[data-rafiq-theme=\"light\"] .rm-notif-slim .rfq-notif-row{border-bottom-color:rgba(163,120,19,.22)}" +
    "html[data-rafiq-theme=\"light\"] .rm-notif-slim .rfq-notif-status{background:rgba(16,185,129,.12);border-color:rgba(16,185,129,.35);color:#065f46}" +
    "html[data-rafiq-theme=\"light\"] .rm-notif-slim #rfq-pre-min,html[data-rafiq-theme=\"light\"] .rm-notif-slim #rfq-iqama-delay{background:#fffdf8;color:#2b2115;border-color:rgba(163,120,19,.45)}";

  function css() {
    if (document.getElementById("rfqVoiceCss")) return;
    var st = document.createElement("style"); st.id = "rfqVoiceCss"; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function opts(list, selected, first) {
    var out = first ? '<option value="' + first.id + '">' + first.name + "</option>" : "";
    list.forEach(function (o) {
      out += '<option value="' + o.id + '"' + (o.id === selected ? " selected" : "") + ">" + o.name + "</option>";
    });
    return out;
  }

  function build() {
    var modal = document.getElementById("rm-notif-modal");
    if (!modal || modal.querySelector("#rfqVoiceBox")) return !!modal;
    var content = modal.querySelector(".rm-modal-content");
    if (!content) return false;
    css();
    var anchor = null;
    /* الواجهة المبسطة الحالية: مجموعة «تنبيه الصلاة» — نحط الصوت جواها في الآخر */
    var groups = content.querySelectorAll(".rfq-notif-group");
    for (var g = 0; g < groups.length; g++) {
      var h = groups[g].querySelector("h3");
      var ht = h ? (h.textContent || "") : "";
      if (ht.indexOf("الصوت") > -1) { anchor = groups[g]; break; }
      if (!anchor && ht.indexOf("تنبيه الصلاة") > -1) anchor = groups[g];
    }
    var titles = content.querySelectorAll(".rm-section-title");
    if (!anchor) {
      for (var i = 0; i < titles.length; i++) {
        var t = titles[i].textContent || "";
        if (t.indexOf("الأذان") > -1 && t.indexOf("قبل") === -1) { anchor = titles[i]; break; }
      }
    }
    var box = document.createElement("div");
    box.className = "rfq-voice-box"; box.id = "rfqVoiceBox";
    var fv = lsGet(FKEY) || "same";
    box.innerHTML =
      '<label class="rfq-lbl">🎙️ صوت الأذان</label>' +
      '<select id="rfqAdhanSel">' + opts(ADHANS, normalEntry().id, null) + "</select>" +
      '<div class="rfq-actions"><button type="button" id="rfqAdhanTest">▶ تجربة الصوت</button></div>' +
      '<label class="rfq-lbl" style="margin-top:12px">🌅 صوت أذان الفجر</label>' +
      '<select id="rfqFajrSel">' +
      '<option value="same"' + (fv === "same" ? " selected" : "") + ">نفس صوت الأذان</option>" +
      opts(FAJRS, fv, null) + "</select>" +
      '<div class="rfq-actions"><button type="button" id="rfqFajrTest">▶ تجربة صوت الفجر</button></div>' +
      '<div class="rfq-note">الصوت بيتحمّل من الإنترنت أول مرة وبعدها يتخزن على الجهاز. صوت الإقامة بيستخدم نفس المؤذن المختار.</div>';
    if (anchor && anchor.classList && anchor.classList.contains("rfq-notif-group")) anchor.appendChild(box);
    else if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling);
    else content.appendChild(box);

    var sel = box.querySelector("#rfqAdhanSel");
    sel.addEventListener("change", function () {
      lsSet(KEY, sel.value);
      if (window.rfqAdhanVoice && window.rfqAdhanVoice.onChange) window.rfqAdhanVoice.onChange();
    });
    box.querySelector("#rfqAdhanTest").addEventListener("click", function () { preview(false); });
    var fsel = box.querySelector("#rfqFajrSel");
    fsel.addEventListener("change", function () { lsSet(FKEY, fsel.value); });
    box.querySelector("#rfqFajrTest").addEventListener("click", function () { preview(true); });
    return true;
  }

  var previewAudio = null;
  function preview(isFajr) {
    try {
      if (previewAudio) { previewAudio.pause(); previewAudio = null; }
      previewAudio = new Audio(url(isFajr));
      previewAudio.volume = 0.85;
      previewAudio.play().then(function () {
        setTimeout(function () { try { if (previewAudio) previewAudio.pause(); } catch (e) {} }, 12000);
      }).catch(function () {
        if (typeof window.showInAppToast === "function")
          window.showInAppToast("⚠️ تعذّر تشغيل العيّنة", "تأكد من الاتصال بالإنترنت وجرّب تاني", "🔊");
      });
    } catch (e) {}
  }

  window.rfqAdhanVoice = { url: url, name: name, id: id, normal: normalEntry, fajr: fajrEntry, preview: preview };

  /* نافذة الإعدادات تُعاد بناؤها أكثر من مرة (نسخة خفيفة للموبايل) — نراقب ونضيف الصوت كل مرة */
  var pending = false;
  function ensure() {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; try { build(); } catch (e) {} }, 60);
  }
  try {
    new MutationObserver(ensure).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  setInterval(function () { if (document.getElementById("rm-notif-modal")) ensure(); }, 500);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ensure);
  else ensure();
})();
