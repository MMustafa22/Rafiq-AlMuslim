/* رفيق المسلم — زر الإعدادات: جير SVG ثابت في الشريط العلوي + نقطة تنبيه
   يفتح مركز الإعدادات الموحّد كـ bottom sheet (المنطق في index-part-08.js). */
(function () {
  'use strict';

  var SVG =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="3.1"/>' +
    '<path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l1.7-1.3-1.9-3.3-2 .8a7.7 7.7 0 0 0-2.6-1.5L14.3 3h-3.8l-.3 2.2a7.7 7.7 0 0 0-2.6 1.5l-2-.8-1.9 3.3 1.7 1.3a7.6 7.6 0 0 0 0 3l-1.7 1.3 1.9 3.3 2-.8a7.7 7.7 0 0 0 2.6 1.5l.3 2.2h3.8l.3-2.2a7.7 7.7 0 0 0 2.6-1.5l2 .8 1.9-3.3z"/>' +
    '</svg>';

  var CSS =
    '#mainApp .usr-info{position:relative}' +
    '#rfqGearBtn{position:relative;display:grid;place-items:center;color:#f5d987}' +
    '#mainApp .usr-info>#rfqGearBtn{position:absolute;inset-inline-start:0;top:0;width:44px;height:44px;' +
    'border-radius:14px;border:1px solid rgba(244,201,93,.42);background:rgba(244,201,93,.12);' +
    'color:#c99a2e;box-shadow:0 6px 18px rgba(0,0,0,.16);cursor:pointer;z-index:6}' +
    'html[data-rafiq-theme="dark"] #mainApp .usr-info>#rfqGearBtn{color:#f5d987}' +
    '#rfqGearBtn svg{display:block;pointer-events:none}' +
    '#rfqGearBtn[aria-expanded="true"]{background:rgba(244,201,93,.18);color:#ffe6a1}' +
    '#rfqGearDot{position:absolute;top:5px;inset-inline-end:5px;width:9px;height:9px;border-radius:50%;' +
    'background:#ef4444;box-shadow:0 0 0 2px #071322}' +
    '#rfqGearDot[hidden]{display:none}' +
    'html.rs-lock,html.rs-lock body{overflow:hidden!important}' +
    /* الشيت نفسه */
    '.rs-ov{display:flex!important;align-items:flex-end;justify-content:center;padding:0!important;' +
    'background:rgba(2,6,23,.66)!important;opacity:0;visibility:hidden;pointer-events:none;' +
    'transition:opacity .2s ease,visibility .2s}' +
    '.rs-ov.show{opacity:1;visibility:visible;pointer-events:auto}' +
    '.rs-ov>.rs-box{width:100%;max-width:640px;max-height:92dvh;overflow-y:auto;overscroll-behavior:contain;' +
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
    /* سطر ويدجت الصلاة تحت المظهر ثلاثي الأبعاد */
    '.rs-wg{margin-top:12px;padding:12px;border-radius:16px;border:1px solid rgba(244,213,141,.28);' +
    'background:linear-gradient(160deg,rgba(16,185,129,.13),rgba(244,213,141,.08));direction:rtl}' +
    '.rs-wg-prev{border-radius:13px;padding:8px 10px;margin-bottom:11px;overflow:hidden;' +
    'background:linear-gradient(315deg,#231e1a,#0e3b3f);border:1px solid rgba(184,147,46,.6);' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}' +
    '.rs-wg-pv-top{display:flex;align-items:center;justify-content:space-between;gap:10px}' +
    '.rs-wg-pv-l{display:flex;flex-direction:column;line-height:1.35;min-width:0}' +
    '.rs-wg-pv-l span{font-size:.58rem;color:#d7dee8}' +
    '.rs-wg-pv-l b{font-size:1.12rem;color:#e8c46a;line-height:1.25}' +
    '.rs-wg-pv-l small{font-size:.6rem;color:#d7dee8}' +
    '.rs-wg-pv-r{display:flex;flex-direction:column;align-items:flex-start;flex:none}' +
    '.rs-wg-pv-r strong{font:800 1.25rem/1.1 ui-monospace,monospace;color:#34d399;letter-spacing:.5px;direction:ltr}' +
    '.rs-wg-pv-r span{font-size:.55rem;color:#b8c4d6}' +
    '.rs-wg-pv-row{display:flex;gap:2px;margin-top:7px;padding-top:7px;border-top:1px solid rgba(255,255,255,.16)}' +
    '.rs-wg-pv-row div{flex:1;text-align:center;font-size:.53rem;color:#d7dee8;line-height:1.35;padding:2px 0;border-radius:7px}' +
    '.rs-wg-pv-row div b{display:block;font-size:.6rem;color:#fff}' +
    '.rs-wg-pv-row div.nx{background:#40b8932e;color:#fbbf24}' +
    '.rs-wg-pv-row div.nx b{color:#fbbf24}' +
    '.rs-wg-pv-loc{text-align:center;font-size:.55rem;color:#b8c4d6;margin-top:4px}' +
    '.rs-wg-head{display:flex;align-items:center;justify-content:space-between;gap:10px}' +
    '.rs-wg-t{min-width:0}.rs-wg-t b{display:block;font-size:.93rem}' +
    '.rs-wg-t span{display:block;font-size:.74rem;color:#9fb0c4;margin-top:3px;line-height:1.6}' +
    '.rs-wg[hidden]{display:none}' +
    '#rfqWgPin{margin-top:2px}' +
    '#rfqWgPin[hidden]{display:none!important}' +
    'html[data-rafiq-theme="light"] .rs-wg{background:linear-gradient(160deg,rgba(15,125,91,.09),rgba(201,162,39,.10));border-color:rgba(163,120,19,.35)}' +
    'html[data-rafiq-theme="light"] .rs-wg-t span{color:#5a4a2e}';

  function injectCss() {
    if (document.getElementById('rfqGearCss')) return;
    var s = document.createElement('style');
    s.id = 'rfqGearCss';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function health() {
    var dot = document.getElementById('rfqGearDot');
    if (!dot) return;
    var bad = false;
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') bad = true;
    } catch (e) { bad = true; }
    if (!navigator.onLine) bad = true;
    dot.hidden = !bad;
    var btn = document.getElementById('rfqGearBtn');
    if (btn) btn.title = bad ? 'الإعدادات — يوجد تنبيه يحتاج انتباهك' : 'الإعدادات';
  }

  function mount() {
    if (document.getElementById('rfqGearBtn')) return true;
    /* الأفضل: رأس الصفحة الرئيسية. الشريط العلوي القديم مخفي على الموبايل. */
    var host = document.querySelector('#mainApp .usr-info');
    var old = null;
    if (host) {
      old = null;
    } else {
      host = document.querySelector('.rfq-top-actions');
      if (!host) return false;
      old = host.querySelector('button[data-open="rfqSettingsPanel"]');
      if (!old) return false;
    }

    /* نسخة جديدة بدون مستمعات قديمة */
    var btn = document.createElement('button');
    btn.id = 'rfqGearBtn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'الإعدادات');
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'rsOv');
    btn.title = 'الإعدادات';
    btn.innerHTML = SVG + '<span id="rfqGearDot" hidden></span>';
    if (old) old.parentNode.replaceChild(btn, old);
    else host.appendChild(btn);

    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (typeof window.openRafiqSettings === 'function') window.openRafiqSettings();
      else if (typeof window.openPanel === 'function') window.openPanel('rfqSettingsPanel');
    });

    health();
    return true;
  }

  injectCss();
  window.rfqGearHealth = health;

  if (!mount()) {
    var tries = 0;
    var t = setInterval(function () {
      if (mount() || ++tries > 40) clearInterval(t);
    }, 250);
  }

  window.addEventListener('online', health);
  window.addEventListener('offline', health);
  window.addEventListener('focus', health);
  document.addEventListener('visibilitychange', health);
  setInterval(health, 20000);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var ov = document.getElementById('rsOv');
    if (ov && ov.classList.contains('show') && window.rafiqSettings) window.rafiqSettings.close();
  });
})();
