/* رفيق المسلم — رسائل الإشعارات الإيجابية (ويب + Service Worker + تطبيق أندرويد) */
(function (root) {
  'use strict';
  if (!root) return;
  var DHIKR = [
    { t: '🌿 خطوة صغيرة النهارده تقرّبك من ربنا', b: 'دقيقة ذكر واحدة تملأ قلبك طمأنينة — سبحان الله وبحمده 🌿' },
    { t: '✨ لسه الخير قدامك، ابدأ دلوقتي', b: 'قل «أستغفر الله العظيم وأتوب إليه» — باب التوبة مفتوح دائمًا 🤍' },
    { t: '💛 لحظة ذكر لطيفة', b: '«لا حول ولا قوة إلا بالله» — كنز من كنوز الجنة ✨' },
    { t: '🌸 قلبك يستحق الطمأنينة', b: '«ألا بذكر الله تطمئن القلوب» — خذ نفسًا واذكر الله 🤍' },
    { t: '🌟 نور في يومك', b: '«اللهم صلِّ وسلِّم على نبينا محمد» — صلاة واحدة بعشر حسنات ✨' },
    { t: '🤍 دعوة صغيرة بنفع كبير', b: '«اللهم اغفر للمسلمين والمسلمات، والأحياء منهم والأموات»' }
  ];
  var MISSED = [
    '🌿 خطوة صغيرة النهارده تقرّبك من ربنا — لسه فيه وقت وخير كتير مستنيك 🤍',
    '✨ لسه الخير قدامك، ابدأ دلوقتي — كل لحظة فرصة جديدة 🤍',
    '💛 يومك فيه بركة مستنياك — قربة صغيرة تفرّح قلبك وتقرّبك من ربنا 🌿'
  ];
  var PRAYER_LINES = [
    '🌟 {name} قريبة — جهّز قلبك واستعد بلطف، وربنا يحب من يسارع إليه 🤍',
    '✨ {name} — لحظة جميلة تعيد بها ترتيب يومك وتشحن قلبك بالطمأنينة 🌿',
    '💛 {name} — فرصة قريبة للقاء ربك بقلب هادئ مطمئن 🤍'
  ];
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function prayer(label) {
    var n = String(label || '').replace(/^[^\u0600-\u06FF]+/, '').trim() || 'الصلاة';
    var t = pick(PRAYER_LINES).replace('{name}', n);
    var i = t.indexOf(' — ');
    return i > 0 ? [t.slice(0, i), t.slice(i + 3)] : ['🌟 لحظة طيبة بانتظارك', t];
  }
  function dhikr() { return pick(DHIKR); }
  function missed() { return { t: '🌿 خطوة صغيرة النهارده تقرّبك من ربنا', b: pick(MISSED) }; }
  function athkar(name) {
    name = String(name || 'الذكر').trim();
    return { t: '🌿 وقت ' + name, b: 'دقائق قليلة تملأ يومك طمأنينة وبركة — ابدأ بقلب هادئ ونية صادقة ✨' };
  }
  function weekly(total, pct) {
    if (pct >= 90) return 'ما شاء الله! التزامك هذا الأسبوع رائع 🌟 استمر على هذا النور، وكل صلاة خطوة أقرب إلى الله 🤍';
    if (pct >= 60) return 'أداء جميل 🌿 يومك فيه خير كتير — خطوة بسيطة النهارده تكمل بها الطريق ✨';
    if (total > 0) return 'بداية طيبة 🌱 كل صلاة سجّلتها نور في ميزانك — والأيام القادمة مليانة فرص تبدأ منها بقوة 🤍';
    return 'أسبوع جديد يبدأ الآن ✨ أول خطوة صغيرة النهارده تكفي لتفتح باب الخير 🤍';
  }
  function riyad(chapter) { return '📜 من رياض الصالحين' + (chapter ? ' — ' + chapter : ''); }
  var M = { prayer: prayer, dhikr: dhikr, missed: missed, athkar: athkar, weekly: weekly, riyad: riyad };
  root.RFQ_MESSAGES = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof self !== 'undefined' ? self : (typeof window !== 'undefined' ? window : this));
