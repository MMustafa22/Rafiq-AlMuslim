/* رفيق المسلم — صفحة «إعدادات الصوت» المستقلة
   اختيار صوت الأذان وصوت الفجر، وتحميل الأصوات للاستخدام بدون إنترنت مسبقًا.
   الصوت يُخزَّن في نفس كاش prayer-qibla-notif.js (IndexedDB) بنفس المفاتيح. */
(function () {
  'use strict';
  if (window.rfqAdhanVoice && window.rfqAdhanVoice.__standalone) return;

  var BASE = 'https://cdn.jsdelivr.net/gh/Kiwifu/adhan-mp3@main/';
  var KEY = 'rfq_adhan_voice_v1';
  var FKEY = 'rfq_fajr_voice_v1';
  var PKEY = 'rfq_adhan_voice_v1_';        /* مؤذن مستقل لكل صلاة */
  var IKEY = 'rfq_iqama_minutes_v1';       /* وقت الإقامة لكل صلاة */
  var MKEY = 'rfq_multi_adhan_v1';         /* تفعيل مؤذن مختلف لكل صلاة */
  var PR = [['dhuhr', 'الظهر', '☀️'], ['asr', 'العصر', '🌤'], ['maghrib', 'المغرب', '🌇'], ['isha', 'العشاء', '🌙']];

  var ADHANS = [
    { id: 'qatami', name: 'ناصر القطامي', file: 'Nasser_Al_Qatami_2_-_Riyadh_(ناصر_القطامي_-_الرياض).mp3' },
    { id: 'abdulbasit', name: 'عبد الباسط عبد الصمد', file: 'Abdulbasit_Abdusamad_1_-_Egypt_(عبد_الباسط_عبد_الصمد_-_مصر).mp3' },
    { id: 'mala', name: 'علي بن أحمد ملا — الحرم المكي', file: 'Ali_Ibn_Ahmad_Mala_1_-_Al_Haram_Al_Maki_(علي_بن_أحمد_ملا_-_الحرم_المكي).mp3' },
    { id: 'madinah', name: 'أذان الحرم المدني', file: 'Adhan_Al_Haram_Al_Madani_-_Al_Madinah_1_(أذان_الحرم_المدني_-_المدينة_المنورة).mp3' },
    { id: 'aqsa', name: 'أذان المسجد الأقصى', file: 'Adhan_Al_Aqsa_-_Jerusalem_(أذان_المسجد_الأقصى_-_القدس).mp3' },
    { id: 'refaat', name: 'محمد رفعت', file: 'Muhammad_Refaat_-_Cairo_(محمد_رفعت_-_القاهرة).mp3' },
    { id: 'mustafa', name: 'مصطفى إسماعيل', file: 'Mustafa_Ismail_-_Egypt_(مصطفى_إسماعيل_-_مصر).mp3' },
    { id: 'nuinaa', name: 'أحمد نعينع', file: 'Ahmed_Nuinaa_1_-_Egypt_(أحمد_نعينع_-_مصر).mp3' },
    { id: 'kassab', name: 'عبد الرحمن كساب', file: 'Abdul_Rahman_Kassab_1_(عبدالرحمن_كساب).mp3' },
    { id: 'qazabri', name: 'عمر القزابري', file: 'Omar_Al_Kazabri_(عمر_القزابري).mp3' },
    { id: 'dosari', name: 'ياسر الدوسري', file: 'Yasser_Al-Dosari_-_Saudi_Arabia_(ياسر_الدوسري_-_المملكة_العربية_السعودية).mp3' },
    { id: 'toubar', name: 'نصر الدين طوبار', file: 'Nasreddine_Toubar_(نصر_الدين_طوبار).mp3' },
    { id: 'kuwait', name: 'أذان الكويت', file: 'Adhan_Kuwait_(أذان_الكويت).mp3' },
    { id: 'turkey', name: 'أذان تركيا', file: 'Adhan_Turkey_1_(أذان_تركيا).mp3' },
    { id: 'dubai', name: 'أذان دبي', file: 'Adhan_Dubai_UAE_(أذان_دبي_الإمارات).mp3' }
  ];

  var FAJRS = [
    { id: 'fajr_madinah', name: 'أذان الفجر — الحرم المدني', file: 'Adhan_Fajr_Al_Haram_Al_Madani_(أذان_الفجر_الحرم_المدني).mp3' },
    { id: 'fajr_makkah', name: 'أذان الفجر — الحرم المكي', file: 'Adhan_Fajr_Al_Haram_Al_Maki_(أذان_الفجر_الحرم_المكي).mp3' },
    { id: 'fajr_cairo', name: 'أذان الفجر — القاهرة', file: 'Adhan_Fajr_Cairo_Egypt_(أذان_الفجر_القاهرة_مصر).mp3' },
    { id: 'fajr_kuwait', name: 'أذان الفجر — الكويت', file: 'Adhan_Fajr_Kuwait_1_(أذان_الفجر_الكويت).mp3' },
    { id: 'fajr_abdulbasit', name: 'عبد الباسط عبد الصمد — فجر', file: 'Abdulbasit_Abdusamad_6_-_Fajr_Egypt_(عبد_الباسط_عبد_الصمد_-_فجر_مصر).mp3' },
    { id: 'fajr_trablsy', name: 'أحمد الطرابلسي — فجر الكويت', file: 'Ahmd_At-Trablsy_-_Fajr_Kuwait_(أحمد_الطرابلسي_-_فجر_الكويت).mp3' },
    { id: 'fajr_aassaf', name: 'ياسين الأسف — فجر العراق', file: 'Yaseen_Al_Aassaf_2_-_Fajr_Iraq_(ياسين_الأسف_-_فجر_العراق).mp3' },
    { id: 'fajr_algeria', name: 'أذان الفجر — الجزائر', file: 'Adhan_Fajr_Algeria_(أذان_الفجر_الجزائر).mp3' }
  ];

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function normalEntry() { return find(ADHANS, lsGet(KEY)) || ADHANS[0]; }
  function fajrEntry() {
    var v = lsGet(FKEY) || 'same';
    if (v === 'same') return normalEntry();
    return find(FAJRS, v) || normalEntry();
  }
  function perEntry(prayer) {
    if (!prayer || prayer === 'fajr') return null;
    return find(ADHANS, lsGet(PKEY + prayer));
  }
  function multiOn() { return lsGet(MKEY) === '1'; }
  function entry(isFajr, prayer) {
    var pe = perEntry(prayer);
    if (pe) return pe;
    return (isFajr || prayer === 'fajr') ? fajrEntry() : normalEntry();
  }
  function urlOf(e) { return BASE + encodeURIComponent(e.file).replace(/%2F/g, '/'); }
  function url(isFajr, prayer) { return urlOf(entry(isFajr, prayer)); }
  function name(isFajr, prayer) { return entry(isFajr, prayer).name; }
  function id(isFajr, prayer) { return entry(isFajr, prayer).id; }
  function iqamaMap() {
    var o = {};
    try { o = JSON.parse(lsGet(IKEY) || '{}') || {}; } catch (e) { o = {}; }
    return o;
  }
  function iqamaMinutes(prayer) {
    var v = iqamaMap()[prayer];
    return v == null ? null : Math.max(0, Math.min(60, Number(v) || 0));
  }
  function addMinutes(hm, mins) {
    var p = String(hm || '').split(':');
    if (p.length < 2) return '';
    var t = (Number(p[0]) * 60 + Number(p[1]) + Number(mins) + 1440) % 1440;
    return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  }

  /* ---------- التنسيق ---------- */
  var CSS =
    '.rfq-sp-ov{position:fixed;inset:0;z-index:10050;display:none;overflow:auto;direction:rtl;background:linear-gradient(165deg,#08131f,#050b14 60%,#071a16)}' +
    '.rfq-sp-ov.open{display:block}' +
    'body.rfq-sp-lock{overflow:hidden}' +
    '.rfq-sp{max-width:880px;margin:0 auto;padding:16px 14px 40px}' +
    '.rfq-sp-head{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:12px;padding:14px 4px;background:#08131f;border-bottom:1px solid rgba(148,163,184,.18);box-shadow:0 8px 18px rgba(0,0,0,.28)}' +
    '.rfq-sp-head h2{flex:1;margin:0;font:900 1.15rem Tajawal,sans-serif;color:#f4d58d}' +
    '.rfq-sp-x{width:40px;height:40px;border-radius:12px;border:1px solid rgba(244,213,141,.35);background:rgba(244,213,141,.12);color:#f4d58d;font-size:1.1rem;cursor:pointer}' +
    '.rfq-sp-lead{margin:2px 0 14px;font-size:.82rem;line-height:1.8;color:#93a4ba}' +
    '.rfq-sp-card{border-radius:20px;padding:16px;margin-bottom:14px;background:rgba(12,26,40,.94);border:1px solid rgba(212,175,55,.24);box-shadow:0 10px 28px rgba(0,0,0,.22)}' +
    '.rfq-sp-card>h3{margin:0 0 4px;font:900 1rem Tajawal,sans-serif;color:#f4d58d;display:flex;align-items:center;gap:8px}' +
    '.rfq-sp-card>p{margin:0 0 12px;font-size:.76rem;line-height:1.8;color:#9fb0c4}' +
    '.rfq-sp-field{display:block;margin-bottom:10px}' +
    '.rfq-sp-field span{display:block;font:800 .76rem Tajawal,sans-serif;color:#cbd5e1;margin-bottom:6px}' +
    '.rfq-sp-field select{width:100%;padding:12px;border-radius:13px;border:1px solid rgba(212,175,55,.35);background:#0a1725;color:#f8fafc;font:700 .86rem Tajawal,sans-serif;-webkit-appearance:none;appearance:none}' +
    '.rfq-sp-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}' +
    '.rfq-sp-btn{display:flex;align-items:center;justify-content:center;gap:6px;padding:11px 10px;border-radius:12px;cursor:pointer;font:800 .8rem Tajawal,sans-serif;border:1px solid rgba(52,211,153,.42);background:rgba(52,211,153,.12);color:#a7f3d0}' +
    '.rfq-sp-btn.gold{border-color:rgba(244,213,141,.42);background:rgba(244,213,141,.12);color:#f4d58d}' +
    '.rfq-sp-btn:disabled{opacity:.55;cursor:default}' +
    '.rfq-sp-status{margin-top:9px;font:700 .74rem Tajawal,sans-serif;color:#93a4ba;min-height:18px}' +
    '.rfq-sp-status.ok{color:#6ee7b7}' +
    '.rfq-sp-status.busy{color:#f4d58d}' +
    '.rfq-sp-status.err{color:#fca5a5}' +
    '.rfq-sp-prog{height:9px;border-radius:99px;background:rgba(148,163,184,.22);overflow:hidden;margin-top:10px;display:none}' +
    '.rfq-sp-prog.on{display:block}' +
    '.rfq-sp-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#10b981,#f4d58d);transition:width .25s}' +
    '.rfq-sp-note{margin-top:10px;padding:10px 12px;border-radius:12px;font-size:.74rem;line-height:1.8;background:rgba(244,213,141,.08);border:1px solid rgba(244,213,141,.24);color:#cbbd97}' +
    '.rfq-sp-iq{display:flex;align-items:center;gap:8px;margin:-2px 0 12px;padding:9px 11px;border-radius:12px;background:rgba(148,163,184,.08);border:1px solid rgba(148,163,184,.18);font:700 .76rem Tajawal,sans-serif;color:#cbd5e1}' +
    '.rfq-sp-pp-test{display:inline-flex;align-items:center;justify-content:center;gap:6px;width:100%;margin:-6px 0 14px;padding:9px;border-radius:11px;cursor:pointer;font:800 .76rem Tajawal,sans-serif;border:1px solid rgba(244,213,141,.38);background:rgba(244,213,141,.10);color:#f4d58d}' +
    '.rfq-sp-iq span{flex:1}' +
    '.rfq-sp-iq input{width:64px;padding:7px;border-radius:9px;border:1px solid rgba(244,213,141,.32);background:#0a1725;color:#f8fafc;font:800 .8rem Tajawal,sans-serif;text-align:center}' +
    '.rfq-sp-iq small{display:block;color:#93a4ba;font-weight:700;font-size:.68rem}' +
    'html[data-rafiq-theme="light"] .rfq-sp-ov{background:linear-gradient(170deg,#fffdf8,#f6efdf 60%,#f2f8f4)}' +
    'html[data-rafiq-theme="light"] .rfq-sp-head{background:#fffdf8;border-bottom-color:rgba(163,120,19,.22);box-shadow:0 8px 18px rgba(120,88,23,.10)}' +
    'html[data-rafiq-theme="light"] .rfq-sp-head h2{color:#8a6408}' +
    'html[data-rafiq-theme="light"] .rfq-sp-x{background:#fffdf8;color:#8a6408;border-color:rgba(163,120,19,.32)}' +
    'html[data-rafiq-theme="light"] .rfq-sp-lead{color:#6b5a3e}' +
    'html[data-rafiq-theme="light"] .rfq-sp-card{background:#fffdf8;border-color:rgba(163,120,19,.24);box-shadow:0 8px 24px rgba(120,88,23,.08)}' +
    'html[data-rafiq-theme="light"] .rfq-sp-card>h3{color:#8a6408}' +
    'html[data-rafiq-theme="light"] .rfq-sp-card>p{color:#6b5a3e}' +
    'html[data-rafiq-theme="light"] .rfq-sp-field span{color:#3a2f1e}' +
    'html[data-rafiq-theme="light"] .rfq-sp-field select{background:#fffdf8;color:#2b2115;border-color:rgba(163,120,19,.32)}' +
    'html[data-rafiq-theme="light"] .rfq-sp-btn{border-color:rgba(15,125,91,.35);background:rgba(15,125,91,.10);color:#0f6b4f}' +
    'html[data-rafiq-theme="light"] .rfq-sp-btn.gold{border-color:rgba(163,120,19,.35);background:rgba(201,162,39,.14);color:#7d5a12}' +
    'html[data-rafiq-theme="light"] .rfq-sp-status{color:#7b6a4f}' +
    'html[data-rafiq-theme="light"] .rfq-sp-status.ok{color:#0f6b4f}' +
    'html[data-rafiq-theme="light"] .rfq-sp-status.err{color:#9c3a30}' +
    'html[data-rafiq-theme="light"] .rfq-sp-note{background:rgba(201,162,39,.10);border-color:rgba(163,120,19,.26);color:#6b5a3e}' +
    'html[data-rafiq-theme="light"] .rfq-sp-iq{background:rgba(201,162,39,.07);border-color:rgba(163,120,19,.2);color:#3a2f1e}' +
    'html[data-rafiq-theme="light"] .rfq-sp-iq input{background:#fffdf8;color:#2b2115;border-color:rgba(163,120,19,.32)}' +
    'html[data-rafiq-theme="light"] .rfq-sp-iq small{color:#7b6a4f}' +
    '@media(max-width:420px){.rfq-sp-actions{grid-template-columns:1fr}}';

  function css() {
    if (document.getElementById('rfqSoundCss')) return;
    var st = document.createElement('style'); st.id = 'rfqSoundCss'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function opts(list, selected) {
    return list.map(function (o) {
      return '<option value="' + o.id + '"' + (o.id === selected ? ' selected' : '') + '>' + o.name + '</option>';
    }).join('');
  }

  function isLight() {
    return document.documentElement.getAttribute('data-rafiq-theme') === 'light';
  }

  function build() {
    if (document.getElementById('rfqSoundPage')) return;
    css();
    var ov = document.createElement('div');
    ov.className = 'rfq-sp-ov'; ov.id = 'rfqSoundPage';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    var fv = lsGet(FKEY) || 'same';
    ov.innerHTML =
      '<div class="rfq-sp">' +
      '<div class="rfq-sp-head"><h2>🎙️ إعدادات الصوت</h2><button class="rfq-sp-x" type="button" id="rfqSpClose" aria-label="إغلاق">×</button></div>' +
      '<p class="rfq-sp-lead">اختر مؤذنك، ونزّل صوته على جهازك مرة واحدة ليعمل الأذان بدون إنترنت. الاختيار يُحفظ تلقائيًا.</p>' +

      '<section class="rfq-sp-card"><h3>🕌 صوت الأذان</h3><p>يُستخدم في أذان الصلوات الخمس.</p>' +
      '<label class="rfq-sp-field"><span>المؤذن</span><select id="rfqAdhanSel">' + opts(ADHANS, multiOn() ? null : normalEntry().id) + '<option value="__multi"' + (multiOn() ? ' selected' : '') + '>🎚️ مؤذن مختلف لكل صلاة — اختر لكل صلاة بالأسفل</option></select></label>' +
      '<div class="rfq-sp-actions"><button type="button" class="rfq-sp-btn gold" id="rfqAdhanTest">▶ تجربة الصوت</button><button type="button" class="rfq-sp-btn" id="rfqAdhanDl">⬇ تحميل للاستخدام بدون إنترنت</button></div>' +
      '<div class="rfq-sp-status" id="rfqAdhanSt"></div></section>' +

      '<section class="rfq-sp-card"><h3>🌅 صوت أذان الفجر</h3><p>يمكنك اختيار صوت خاص بالفجر أو استخدام نفس صوت الأذان.</p>' +
      '<label class="rfq-sp-field"><span>صوت الفجر</span><select id="rfqFajrSel"><option value="same"' + (fv === 'same' ? ' selected' : '') + '>نفس صوت الأذان</option>' + opts(FAJRS, fv) + '</select></label>' +
      '<div class="rfq-sp-actions"><button type="button" class="rfq-sp-btn gold" id="rfqFajrTest">▶ تجربة صوت الفجر</button><button type="button" class="rfq-sp-btn" id="rfqFajrDl">⬇ تحميل للاستخدام بدون إنترنت</button></div>' +
      '<div class="rfq-sp-status" id="rfqFajrSt"></div></section>' +

      '<section class="rfq-sp-card" id="rfqPPSec"><h3>🕌 مؤذن مستقل لكل صلاة</h3><p>اختر صوتًا مختلفًا لكل صلاة — تقدر تشغّل أكثر من صوت مؤذن لأكثر من صلاة، وكل صوت بيتحمّل لوحده. وحدد وقت الإقامة التقريبي بعد الأذان. يُحفظ الاختيار فورًا.</p>' +
      PR.map(function (p) {
        var cur = lsGet(PKEY + p[0]) || '';
        var iq = iqamaMinutes(p[0]);
        return '<label class="rfq-sp-field"><span>' + p[2] + ' ' + p[1] + '</span><select id="rfqPP_' + p[0] + '"><option value=""' + (cur ? '' : ' selected') + '>نفس صوت الأذان</option>' + opts(ADHANS, cur) + '</select></label>' +
          '<button type="button" class="rfq-sp-pp-test" id="rfqPPTest_' + p[0] + '">▶ تجربة صوت ' + p[1] + '</button>' +
          '<div class="rfq-sp-iq"><span>⏱ الإقامة بعد أذان ' + p[1] + '<small id="rfqTP_' + p[0] + '"></small></span><input type="number" inputmode="numeric" min="0" max="60" step="1" id="rfqIq_' + p[0] + '" value="' + (iq == null ? '' : iq) + '" placeholder="افتراضي"></div>';
      }).join('') +
      '</section>' +

      '<section class="rfq-sp-card"><h3>📢 الإقامة</h3><p>الإقامة تُشغَّل بصوت نفس المؤذن المختار، مع ظهور «قد قامت الصلاة» على الشاشة. جرّبها من الزر.</p>' +
      '<div class="rfq-sp-actions"><button type="button" class="rfq-sp-btn gold" id="rfqIqamaTest">▶ تجربة الإقامة</button><button type="button" class="rfq-sp-btn" id="rfqIqamaDl">⬇ تحميل صوت الإقامة</button></div>' +
      '<div class="rfq-sp-status" id="rfqIqamaSt"></div></section>' +

      '<section class="rfq-sp-card"><h3>📥 تحميل الأصوات مسبقًا</h3><p>نزّل أصواتك الآن بدل تحميلها أول مرة عند الأذان. الحجم يختلف حسب الصوت، ويبقى محفوظًا على جهازك.</p>' +
      '<div class="rfq-sp-actions"><button type="button" class="rfq-sp-btn" id="rfqDlSelected">⬇ تحميل الصوتين المختارين</button><button type="button" class="rfq-sp-btn gold" id="rfqDlAll">⬇ تحميل كل الأصوات</button></div>' +
      '<div class="rfq-sp-prog" id="rfqDlProg"><i></i></div>' +
      '<div class="rfq-sp-status" id="rfqDlSt"></div>' +
      '<div class="rfq-sp-note">💡 التحميل يحتاج إنترنت مرة واحدة فقط. بعدها يعمل الأذان من الجهاز حتى بدون اتصال.</div></section>' +
      '</div>';
    document.body.appendChild(ov);

    document.getElementById('rfqSpClose').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });

    var sel = document.getElementById('rfqAdhanSel');
    sel.addEventListener('change', function () {
      if (sel.value === '__multi') {
        lsSet(MKEY, '1');
        setSt('rfqAdhanSt', '🎚️ اختر مؤذن كل صلاة من القسم اللي تحت. الصلوات اللي مش مختار لها صوت بتستخدم المؤذن الأساسي.', 'ok');
        var sec = document.getElementById('rfqPPSec');
        if (sec) setTimeout(function () { try { sec.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }, 120);
      } else {
        lsSet(KEY, sel.value);
        try { localStorage.removeItem(MKEY); } catch (e) {}
        refresh();
      }
      if (window.rfqAdhanVoice && window.rfqAdhanVoice.onChange) window.rfqAdhanVoice.onChange();
    });
    var fsel = document.getElementById('rfqFajrSel');
    fsel.addEventListener('change', function () { lsSet(FKEY, fsel.value); refresh(); });

    PR.forEach(function (p) {
      var sel2 = document.getElementById('rfqPP_' + p[0]);
      if (sel2) sel2.addEventListener('change', function () {
        try {
          if (sel2.value) { lsSet(PKEY + p[0], sel2.value); lsSet(MKEY, '1'); }
          else localStorage.removeItem(PKEY + p[0]);
        } catch (e) {}
        syncMainSel();
        if (window.rfqAdhanVoice && window.rfqAdhanVoice.onChange) window.rfqAdhanVoice.onChange();
        refresh();
      });
      var ptest = document.getElementById('rfqPPTest_' + p[0]);
      if (ptest) ptest.addEventListener('click', function () { playFile(perEntry(p[0]) || normalEntry()); });
      var iq2 = document.getElementById('rfqIq_' + p[0]);
      if (iq2) iq2.addEventListener('change', function () {
        var m = iqamaMap();
        if (String(iq2.value).trim() === '') delete m[p[0]];
        else m[p[0]] = Math.max(0, Math.min(60, Number(iq2.value) || 0));
        lsSet(IKEY, JSON.stringify(m));
        refreshTimeout();
      });
    });

    document.getElementById('rfqAdhanTest').addEventListener('click', function () { preview(false); });
    document.getElementById('rfqFajrTest').addEventListener('click', function () { preview(true); });
    document.getElementById('rfqIqamaTest').addEventListener('click', previewIqama);
    document.getElementById('rfqAdhanDl').addEventListener('click', function () { downloadOne(normalEntry(), false, this, 'rfqAdhanSt'); });
    document.getElementById('rfqFajrDl').addEventListener('click', function () { downloadOne(entry(true), true, this, 'rfqFajrSt'); });
    document.getElementById('rfqIqamaDl').addEventListener('click', function () { downloadOne(normalEntry(), false, this, 'rfqIqamaSt'); });
    document.getElementById('rfqDlSelected').addEventListener('click', downloadSelected);
    document.getElementById('rfqDlAll').addEventListener('click', downloadAll);
    refresh();
  }

  function setSt(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text || '';
    el.className = 'rfq-sp-status' + (cls ? ' ' + cls : '');
  }

  function isCached(e, isFajr) {
    if (typeof window.rfqAzanVoiceCached !== 'function') return Promise.resolve(false);
    return window.rfqAzanVoiceCached(isFajr, e.id).catch(function () { return false; });
  }

  function refreshTimeout() {
    var T = null;
    try { T = window.__rmSettingsAPI && window.__rmSettingsAPI.timings ? window.__rmSettingsAPI.timings() : null; } catch (e) { T = null; }
    PR.forEach(function (p) {
      var box = document.getElementById('rfqTP_' + p[0]);
      if (!box) return;
      var t = T && T[p[0]] ? String(T[p[0]]) : '';
      var iq = iqamaMinutes(p[0]);
      if (!t) { box.textContent = iq == null ? '' : 'بعد ' + iq + ' دقيقة'; return; }
      box.textContent = 'الأذان ' + t + (iq == null ? '' : ' • الإقامة ' + addMinutes(t, iq));
    });
  }

  function refresh() {
    refreshTimeout();
    PR.forEach(function (p) {
      var b = document.getElementById('rfqPPTest_' + p[0]);
      if (!b) return;
      var e = perEntry(p[0]);
      b.dataset.base = 'تجربة صوت ' + p[1] + (e ? ' — ' + e.name : '');
      b.textContent = '▶ ' + b.dataset.base;
      isCached(e || normalEntry(), false).then(function (ok) {
        b.textContent = (ok ? '✅ ' : '▶ ') + b.dataset.base;
      });
    });
    isCached(normalEntry(), false).then(function (ok) {
      setSt('rfqAdhanSt', ok ? '✅ محفوظ على الجهاز — يعمل بدون إنترنت.' : 'ℹ️ غير محفوظ بعد. اضغط «تحميل» لتشغيله بدون إنترنت.', ok ? 'ok' : '');
    });
    isCached(entry(true), true).then(function (ok) {
      setSt('rfqFajrSt', ok ? '✅ محفوظ على الجهاز — يعمل بدون إنترنت.' : 'ℹ️ غير محفوظ بعد.', ok ? 'ok' : '');
    });
    isCached(normalEntry(), false).then(function (ok) {
      setSt('rfqIqamaSt', ok ? '✅ صوت الإقامة محفوظ على الجهاز.' : 'ℹ️ يُستخدم نفس صوت المؤذن المختار.', ok ? 'ok' : '');
    });
  }

  function downloadOne(e, isFajr, btn, stId) {
    if (btn) btn.disabled = true;
    setSt(stId, '⏳ جارٍ التحميل…', 'busy');
    var p;
    if (typeof window.rfqPreloadAzanVoice === 'function') p = window.rfqPreloadAzanVoice(isFajr, e.id, urlOf(e));
    else p = fetch(urlOf(e)).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { return b ? urlOf(e) : null; });
    return Promise.resolve(p).then(function (res) {
      if (btn) btn.disabled = false;
      if (res) setSt(stId, '✅ تم التحميل — الصوت محفوظ على الجهاز.', 'ok');
      else setSt(stId, '⚠️ تعذّر التحميل. تأكد من الإنترنت وجرّب تاني.', 'err');
      return !!res;
    }).catch(function () {
      if (btn) btn.disabled = false;
      setSt(stId, '⚠️ تعذّر التحميل. تأكد من الإنترنت وجرّب تاني.', 'err');
      return false;
    });
  }

  function progress(n, total) {
    var box = document.getElementById('rfqDlProg');
    if (!box) return;
    box.classList.toggle('on', total > 1);
    box.querySelector('i').style.width = Math.round(n / total * 100) + '%';
  }

  function downloadSelected() {
    var tasks = [[normalEntry(), false, 'rfqAdhanSt'], [entry(true), true, 'rfqFajrSt']];
    if (multiOn()) {
      PR.forEach(function (p) {
        var e = perEntry(p[0]);
        if (e && !tasks.some(function (t) { return t[0].id === e.id && !t[1]; })) tasks.push([e, false, 'rfqAdhanSt']);
      });
    }
    progress(0, tasks.length);
    var done = 0, ok = 0;
    function next(i) {
      if (i >= tasks.length) {
        setSt('rfqDlSt', '✅ تم تحميل ' + ok + ' من ' + tasks.length + ' صوتًا وحفظها على الجهاز.', 'ok');
        setTimeout(function () { progress(0, 0); }, 1200);
        refresh();
        return;
      }
      setSt('rfqDlSt', '⏳ ' + (i + 1) + ' من ' + tasks.length + ' — ' + tasks[i][0].name, 'busy');
      downloadOne(tasks[i][0], tasks[i][1], null, tasks[i][2]).then(function (r) {
        if (r) ok++;
        done++; progress(done, tasks.length); next(i + 1);
      });
    }
    next(0);
  }

  function syncMainSel() {
    var sel = document.getElementById('rfqAdhanSel');
    if (!sel) return;
    if (multiOn()) sel.value = '__multi';
    else sel.value = normalEntry().id;
  }

  function downloadAll() {
    var tasks = [];
    ADHANS.forEach(function (e) { tasks.push([e, false]); });
    FAJRS.forEach(function (e) { tasks.push([e, true]); });
    var btn = document.getElementById('rfqDlAll');
    if (btn) btn.disabled = true;
    var done = 0, ok = 0;
    progress(0, tasks.length);
    function next(i) {
      if (i >= tasks.length) {
        if (btn) btn.disabled = false;
        setSt('rfqDlSt', '✅ انتهى التحميل: ' + ok + ' من ' + tasks.length + ' صوتًا محفوظًا على الجهاز.', 'ok');
        setTimeout(function () { progress(0, 0); }, 1500);
        refresh();
        return;
      }
      var t = tasks[i];
      setSt('rfqDlSt', '⏳ ' + (i + 1) + ' من ' + tasks.length + ' — ' + t[0].name, 'busy');
      downloadOne(t[0], t[1], null, t[1] ? 'rfqFajrSt' : 'rfqAdhanSt').then(function (r) {
        if (r) ok++;
        done++;
        progress(done, tasks.length);
        next(i + 1);
      });
    }
    next(0);
  }

  var previewAudio = null;
  function playFile(e) {
    try {
      if (previewAudio) { previewAudio.pause(); previewAudio = null; }
      previewAudio = new Audio(urlOf(e));
      previewAudio.volume = 0.9;
      return previewAudio.play().then(function () {
        setTimeout(function () { try { if (previewAudio) previewAudio.pause(); } catch (err) {} }, 12000);
        return true;
      }).catch(function () {
        if (typeof window.showInAppToast === 'function') {
          window.showInAppToast('⚠️ تعذّر تشغيل العيّنة', 'تأكد من الإنترنت أو حمّل الصوت أولًا', '🔊');
        }
        return false;
      });
    } catch (err) { return Promise.resolve(false); }
  }

  function preview(isFajr) { return playFile(entry(isFajr)); }

  /* الإقامة: مقطع من أذان المؤذن المختار + نص «قد قامت الصلاة» على الشاشة */
  function previewIqama() {
    playFile(normalEntry());
    if (typeof window.showInAppToast === 'function') {
      window.showInAppToast('📢 قَدْ قَامَتِ الصَّلاة', 'هكذا تظهر الإقامة بصوت ' + normalEntry().name, '🕌');
    }
  }

  function open() {
    build();
    var ov = document.getElementById('rfqSoundPage');
    ov.classList.add('open');
    document.body.classList.add('rfq-sp-lock');
    syncMainSel();
    refresh();
    setTimeout(refreshTimeout, 900);
    try { ov.scrollTop = 0; } catch (e) {}
  }

  function close() {
    var ov = document.getElementById('rfqSoundPage');
    if (!ov) return;
    ov.classList.remove('open');
    document.body.classList.remove('rfq-sp-lock');
    if (previewAudio) { try { previewAudio.pause(); } catch (e) {} previewAudio = null; }
  }

  /* فتح الصفحة من قسم «الصوت والتنبيه المسبق» في الإعدادات */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#rfqOpenSoundPage') : null;
    if (!t) return;
    e.preventDefault();
    open();
  }, false);

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  window.rfqAdhanVoice = {
    url: url, name: name, id: id, normal: normalEntry, fajr: fajrEntry,
    perPrayer: perEntry, iqamaMinutes: iqamaMinutes, prayers: PR, multiOn: multiOn, all: ADHANS, fajrList: FAJRS,
    preview: preview, open: open, close: close, __standalone: true
  };
  window.rfqOpenSoundSettings = open;
})();
