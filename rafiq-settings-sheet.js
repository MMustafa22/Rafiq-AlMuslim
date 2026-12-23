/* رفيق المسلم — تنسيق مركز الإعدادات (bottom sheet) + معمل الأصوات + QR + سطر الويدجت.
   زر الإعدادات نفسه في الرئيسية (بلاطة «الإعدادات») — مفيش جير عائم. */
(function () {
  'use strict';

  var CSS =
    'html.rs-lock,html.rs-lock body{overflow:hidden!important}' +
    /* الشيت نفسه */
    '.rs-ov{display:flex!important;align-items:flex-end;justify-content:center;padding:0!important;' +
    'background:rgba(2,6,23,.66)!important;opacity:0;visibility:hidden;pointer-events:none;' +
    'transition:opacity .2s ease,visibility .2s}' +
    '.rs-ov.show{opacity:1;visibility:visible;pointer-events:auto}' +
    '.rs-ov>.rs-box{width:100%;max-width:640px;max-height:92vh;max-height:92dvh;overflow-y:auto;overscroll-behavior:contain;' +
    'background:linear-gradient(180deg,#0b1a2c,#07111f 60%)!important;border:1px solid rgba(212,175,55,.32);' +
    'border-radius:22px 22px 0 0;padding:0 14px calc(20px + env(safe-area-inset-bottom))!important;' +
    'box-shadow:0 -18px 50px rgba(0,0,0,.55);transform:translateY(100%);transition:transform .24s ease}' +
    '.rs-ov.show>.rs-box{transform:translateY(0)}' +
    '.rs-grab{position:sticky;top:0;z-index:3;display:flex;justify-content:center;padding:8px 0 2px;' +
    'background:linear-gradient(180deg,#0b1a2c,#0b1a2c 70%,transparent)}' +
    '.rs-grab::after{content:"";width:42px;height:4px;border-radius:99px;background:rgba(244,213,141,.45)}' +
    '@media(min-width:760px){.rs-ov{align-items:center}.rs-ov>.rs-box{border-radius:22px;max-height:86vh;' +
    'transform:translateY(16px) scale(.98)}.rs-ov.show>.rs-box{transform:none}.rs-grab{display:none}}' +
    /* معمل الأصوات */
    '.rs-lab-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;' +
    'border-bottom:1px solid rgba(255,255,255,.07)}' +
    '.rs-lab-row:last-of-type{border-bottom:0}' +
    '.rs-lab-row b{display:block;font-size:.92rem}' +
    '.rs-lab-row small{display:block;font-size:.74rem;color:#9fb0c4;margin-top:2px;max-width:180px;' +
    'overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.rs-lab-side{display:flex;align-items:center;gap:8px;flex:none}' +
    '.rs-lab-play{min-height:38px;padding:0 14px;border-radius:11px;border:1px solid rgba(244,213,141,.4);' +
    'background:rgba(244,213,141,.12);color:#f5e7c1;font-family:inherit;font-size:.84rem;font-weight:800;cursor:pointer}' +
    '.rs-lab-play.on{background:#f4d58d;color:#111}' +
    '.rs-lab-dur{font-size:.76rem;color:#9fb0c4;min-width:44px;text-align:center;direction:ltr}' +
    '.rs-lab-trim{border-top:1px dashed rgba(244,213,141,.28);margin-top:6px;padding-top:10px}' +
    '.rs-lab-trim .rs-grid{margin-top:8px}' +
    '.rs-qr-box{display:grid;place-items:center;padding:12px;border-radius:16px;background:#fff;margin:10px 0}' +
    '.rs-qr-box canvas{display:block;width:min(78vw,300px);height:auto;image-rendering:pixelated}' +
    '.rs-qr-code{width:100%;min-height:72px;resize:vertical;background:#0f172a;color:#e2e8f0;' +
    'border:1px solid rgba(212,175,55,.4);border-radius:12px;padding:10px;font-size:.72rem;' +
    'direction:ltr;font-family:ui-monospace,monospace;word-break:break-all}' +
    '#rfqWgPin{margin-top:8px}' +
    '#rfqWgPin[hidden]{display:none!important}' +
    '.rs-ov .rs-ver{color:#f4d58d!important;opacity:1!important;padding-bottom:24px!important}' +
    '.rs-ov .rs-btn.rs-danger{background:rgba(239,68,68,.16)!important;border-color:rgba(239,68,68,.55)!important;color:#fecaca!important}' +
    'html[data-rafiq-theme="light"] .rs-btn.rs-danger{background:#fef2f2!important;border-color:#ef4444!important;color:#991b1b!important}' +
    'html[data-rafiq-theme="light"] .rs-ov>.rs-box{background:linear-gradient(180deg,#fffdf8,#f6efdf 70%)!important;border-color:rgba(163,120,19,.28)!important;color:#2b2115!important}' +
    'html[data-rafiq-theme="light"] .rs-grab{background:linear-gradient(180deg,#fffdf8,#fffdf8 70%,transparent)!important}' +
    'html[data-rafiq-theme="light"] .rs-grab::after{background:rgba(163,120,19,.35)}' +
    'html[data-rafiq-theme="light"] .rs-ov .rs-ver{color:#6b4a08!important}' +
    'html[data-rafiq-theme="light"] #rsOv>.rs-box,' +
    'html[data-rafiq-theme="light"] #rsOv .rs-grab,' +
    'html[data-rafiq-theme="light"] #rsOv .rs-head{background:#fbf6ea!important}' +
    'html[data-rafiq-theme="light"] #rsOv .rs-ver{color:#5c4308!important;opacity:1!important}' +
    'html.rs-lock #rafiqHub{display:none!important}';

  function injectCss() {
    var old = document.getElementById('rfqGearCss');
    if (old) old.remove();
    if (document.getElementById('rfqSheetCss')) return;
    var s = document.createElement('style');
    s.id = 'rfqSheetCss';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function removeGear() {
    var g = document.getElementById('rfqGearBtn');
    if (g && g.parentNode) g.parentNode.removeChild(g);
  }

  injectCss();
  removeGear();
  // لو نسخة قديمة أنشأت الجير بعد التحميل
  var tries = 0;
  var t = setInterval(function () { removeGear(); if (++tries > 20) clearInterval(t); }, 250);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var ov = document.getElementById('rsOv');
    if (ov && ov.classList.contains('show') && window.rafiqSettings) window.rafiqSettings.close();
  });
})();
