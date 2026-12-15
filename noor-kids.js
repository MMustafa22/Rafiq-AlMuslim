/* كنز المسلم الصغير — محرك الموسوعة والألعاب التعليمية الجديدة
   يعمل داخل noor.html ويضيف موسوعة معرفة للأطفال + 9 ألعاب جديدة + أقسام جديدة في ساحة التحدي. */
(function () {
  'use strict';
  if (window.__NRK_LOADED) return;
  window.__NRK_LOADED = true;

  var D = window.NRK_DATA || { cats: [] };
  var G = window.NRK_GAMES || {};
  var LSKEY = 'nrk_v1';
  var TOTAL_ITEMS = 0;
  (D.cats || []).forEach(function (c) { TOTAL_ITEMS += (c.items || []).length; });

  function defState() { return { pts: 0, read: {}, games: {} }; }
  var ST = (function () {
    try {
      var o = JSON.parse(localStorage.getItem(LSKEY) || 'null');
      if (o && typeof o === 'object') {
        o.pts = Number(o.pts) || 0; o.read = o.read || {}; o.games = o.games || {};
        return o;
      }
    } catch (e) {}
    return defState();
  })();
  function save() { try { localStorage.setItem(LSKEY, JSON.stringify(ST)); } catch (e) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function pick(a, n) { return shuffle(a).slice(0, n); }
  function snd(name) { try { if (typeof window[name] === 'function') window[name](); } catch (e) {} }
  function addTQ(n) { try { if (typeof window.addTQ === 'function') window.addTQ(n); } catch (e) {} }
  function stripHtml(s) { var d = document.createElement('div'); d.innerHTML = String(s || ''); return d.textContent || d.innerText || ''; }
  function readCount() { return Object.keys(ST.read || {}).length; }
  function starsHtml(n) {
    var h = '';
    for (var i = 1; i <= 3; i++) h += '<span class="nrk-star' + (i <= n ? ' on' : '') + '">★</span>';
    return h;
  }

  /* ------------------------------------------------ الصوت والنطق */
  var _u = null, _speaking = false;
  function stopSpeak() {
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
    _speaking = false;
  }
  function speak(txt) {
    try {
      if (!('speechSynthesis' in window)) return;
      stopSpeak();
      _u = new SpeechSynthesisUtterance(String(txt || '').slice(0, 4000));
      _u.lang = 'ar-SA'; _u.rate = 0.9; _u.pitch = 1;
      var vs = speechSynthesis.getVoices() || [];
      var ar = null;
      for (var i = 0; i < vs.length; i++) { if (vs[i].lang && vs[i].lang.toLowerCase().indexOf('ar') === 0) { ar = vs[i]; break; } }
      if (ar) _u.voice = ar;
      _u.onstart = function () { _speaking = true; };
      _u.onend = _u.onerror = function () { _speaking = false; };
      speechSynthesis.speak(_u);
    } catch (e) {}
  }

  /* ------------------------------------------------ CSS */
  function injectCSS() {
    if (document.getElementById('nrk-style')) return;
    var css = '' +
      '.nrk-ov{position:fixed;inset:0;z-index:99990;display:none;overflow-y:auto;-webkit-overflow-scrolling:touch;direction:rtl;color:#f0f4ff;font-family:Cairo,Tajawal,sans-serif;background:radial-gradient(900px 500px at 85% -10%,rgba(251,191,36,.16),transparent 60%),radial-gradient(800px 500px at 5% 0%,rgba(56,189,248,.13),transparent 55%),linear-gradient(180deg,#04101f,#020c1e 55%,#04152a)}' +
      '.nrk-ov.on{display:block}' +
      '.nrk-wrap{max-width:940px;margin:0 auto;padding:12px 12px 70px}' +
      '.nrk-top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;padding:10px 6px;margin:0 -6px 12px;background:rgba(4,16,31,.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid rgba(212,160,23,.22)}' +
      '.nrk-top b{font-size:1rem;color:#fbbf24;display:block;line-height:1.25}' +
      '.nrk-top small{font-size:.68rem;color:#8fabd4;display:block}' +
      '.nrk-ic{width:40px;height:40px;flex:0 0 auto;border-radius:13px;border:1px solid rgba(244,213,141,.34);background:rgba(244,213,141,.12);color:#f4d58d;font-size:1.05rem;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
      '.nrk-ic:active{transform:scale(.95)}' +
      '.nrk-brand{flex:1;display:flex;align-items:center;gap:8px;min-width:0}' +
      '.nrk-brand .em{font-size:1.5rem;filter:drop-shadow(0 0 8px rgba(251,191,36,.6))}' +
      '.nrk-pts{flex:0 0 auto;display:flex;align-items:center;gap:5px;padding:6px 11px;border-radius:999px;background:linear-gradient(135deg,rgba(251,191,36,.2),rgba(251,191,36,.06));border:1px solid rgba(251,191,36,.38);color:#fde68a;font-weight:800;font-size:.8rem}' +
      '.nrk-hero{position:relative;border-radius:24px;padding:18px 16px;margin-bottom:14px;background:linear-gradient(150deg,rgba(251,191,36,.17),rgba(16,185,129,.10) 55%,rgba(12,26,40,.85));border:1px solid rgba(244,213,141,.3);box-shadow:0 14px 34px rgba(0,0,0,.3);overflow:hidden}' +
      '.nrk-hero:after{content:"";position:absolute;inset-inline-start:-40px;top:-50px;width:160px;height:160px;border-radius:50%;background:radial-gradient(circle,rgba(251,191,36,.25),transparent 70%);pointer-events:none}' +
      '.nrk-hero h2{margin:0 0 6px;font-size:1.35rem;color:#fde68a;font-weight:900}' +
      '.nrk-hero p{margin:0;font-size:.82rem;line-height:1.85;color:#c7d6ea}' +
      '.nrk-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px}' +
      '.nrk-stat{border-radius:15px;padding:9px 6px;text-align:center;background:rgba(2,12,30,.55);border:1px solid rgba(148,163,184,.18)}' +
      '.nrk-stat b{display:block;font-size:1.05rem;color:#fbbf24}' +
      '.nrk-stat span{font-size:.63rem;color:#93a4ba}' +
      '.nrk-fact{margin-top:12px;padding:11px 13px;border-radius:16px;background:rgba(56,189,248,.09);border:1px dashed rgba(56,189,248,.35);font-size:.8rem;line-height:1.8;color:#d7ecff;display:flex;gap:9px;align-items:flex-start}' +
      '.nrk-fact .em{font-size:1.25rem;flex:0 0 auto}' +
      '.nrk-fact .tx{flex:1}' +
      '.nrk-fact .tx b{color:#7dd3fc;display:block;margin-bottom:2px;font-size:.78rem}' +
      '.nrk-mini{cursor:pointer;flex:0 0 auto;background:rgba(56,189,248,.16);border:1px solid rgba(56,189,248,.4);color:#bae6fd;border-radius:10px;padding:5px 8px;font:700 .66rem Cairo,sans-serif}' +
      '.nrk-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0}' +
      '.nrk-tab{display:flex;align-items:center;justify-content:center;gap:7px;padding:12px 8px;border-radius:16px;border:1px solid rgba(148,163,184,.22);background:rgba(12,26,40,.6);color:#cbd5e1;font:800 .84rem Cairo,sans-serif;cursor:pointer}' +
      '.nrk-tab.on{background:linear-gradient(135deg,#f4d58d,#c9961a);color:#0b1a2c;border-color:transparent;box-shadow:0 8px 20px rgba(251,191,36,.25)}' +
      '.nrk-sec-ttl{display:flex;align-items:center;justify-content:space-between;margin:16px 2px 9px}' +
      '.nrk-sec-ttl h3{margin:0;font-size:.98rem;color:#fde68a;display:flex;align-items:center;gap:6px}' +
      '.nrk-sec-ttl span{font-size:.68rem;color:#8fabd4}' +
      '.nrk-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px}' +
      '.nrk-cat{position:relative;cursor:pointer;border-radius:19px;padding:13px 11px 11px;background:linear-gradient(160deg,rgba(15,32,52,.95),rgba(8,20,35,.92));border:1px solid rgba(212,160,23,.2);box-shadow:0 8px 20px rgba(0,0,0,.2);overflow:hidden;transition:transform .15s}' +
      '.nrk-cat:active{transform:scale(.97)}' +
      '.nrk-cat .ic{width:44px;height:44px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:1.45rem;margin-bottom:8px;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.25)}' +
      '.nrk-cat .tt{font-weight:900;font-size:.88rem;color:#f8fafc;margin-bottom:3px}' +
      '.nrk-cat .sb{font-size:.66rem;line-height:1.6;color:#93a4ba;min-height:30px}' +
      '.nrk-cat .meta{display:flex;align-items:center;justify-content:space-between;margin-top:8px;font-size:.64rem;color:#fbbf24;font-weight:700}' +
      '.nrk-cat .bar{height:5px;border-radius:99px;background:rgba(255,255,255,.09);margin-top:6px;overflow:hidden}' +
      '.nrk-cat .bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#10b981,#fbbf24)}' +
      '.nrk-games{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:10px}' +
      '.nrk-g{cursor:pointer;position:relative;border-radius:19px;padding:13px 11px;background:linear-gradient(160deg,rgba(14,30,52,.96),rgba(8,19,34,.94));border:1px solid rgba(52,211,153,.22);box-shadow:0 8px 20px rgba(0,0,0,.2);transition:transform .15s}' +
      '.nrk-g:active{transform:scale(.97)}' +
      '.nrk-g .ic{width:46px;height:46px;border-radius:15px;display:flex;align-items:center;justify-content:center;font-size:1.5rem;margin-bottom:8px;background:rgba(52,211,153,.11);border:1px solid rgba(52,211,153,.28)}' +
      '.nrk-g .tt{font-weight:900;font-size:.9rem;color:#f8fafc;margin-bottom:3px}' +
      '.nrk-g .sb{font-size:.67rem;line-height:1.6;color:#93a4ba;min-height:30px}' +
      '.nrk-g .meta{display:flex;align-items:center;justify-content:space-between;margin-top:9px;font-size:.65rem;color:#6ee7b7;font-weight:700}' +
      '.nrk-g .meta .st{letter-spacing:1px;color:#fbbf24}' +
      '.nrk-badges{display:flex;flex-wrap:wrap;gap:7px}' +
      '.nrk-badge{display:flex;align-items:center;gap:5px;padding:6px 10px;border-radius:12px;font-size:.68rem;font-weight:700;background:rgba(255,255,255,.04);border:1px solid rgba(148,163,184,.16);color:#64748b}' +
      '.nrk-badge.on{background:rgba(251,191,36,.12);border-color:rgba(251,191,36,.35);color:#fde68a}' +
      '.nrk-list{display:flex;flex-direction:column;gap:9px}' +
      '.nrk-row{cursor:pointer;display:flex;align-items:center;gap:11px;padding:12px 13px;border-radius:17px;background:linear-gradient(160deg,rgba(14,30,52,.95),rgba(8,19,34,.92));border:1px solid rgba(148,163,184,.18)}' +
      '.nrk-row:active{transform:scale(.985)}' +
      '.nrk-row .ic{width:42px;height:42px;flex:0 0 auto;border-radius:13px;background:rgba(251,191,36,.11);border:1px solid rgba(251,191,36,.24);display:flex;align-items:center;justify-content:center;font-size:1.3rem}' +
      '.nrk-row .tx{flex:1;min-width:0}' +
      '.nrk-row .tx b{display:block;font-size:.88rem;color:#f8fafc;margin-bottom:2px}' +
      '.nrk-row .tx span{display:block;font-size:.68rem;line-height:1.6;color:#93a4ba}' +
      '.nrk-row .ck{flex:0 0 auto;font-size:.9rem;color:#34d399}' +
      '.nrk-row.read{border-color:rgba(52,211,153,.3)}' +
      '.nrk-crumb{display:flex;align-items:center;gap:7px;font-size:.72rem;color:#93a4ba;margin:2px 2px 10px}' +
      '.nrk-crumb b{color:#fbbf24}' +
      '.nrk-itemhead{display:flex;align-items:center;gap:12px;padding:14px;border-radius:20px;background:linear-gradient(150deg,rgba(251,191,36,.15),rgba(12,26,40,.9));border:1px solid rgba(244,213,141,.28);margin-bottom:12px}' +
      '.nrk-itemhead .ic{width:52px;height:52px;flex:0 0 auto;border-radius:16px;background:rgba(251,191,36,.16);border:1px solid rgba(251,191,36,.3);display:flex;align-items:center;justify-content:center;font-size:1.7rem}' +
      '.nrk-itemhead h2{margin:0 0 3px;font-size:1.08rem;color:#fde68a}' +
      '.nrk-itemhead p{margin:0;font-size:.72rem;color:#9fb0c4;line-height:1.6}' +
      '.nrk-card{border-radius:19px;padding:14px 14px 12px;margin-bottom:11px;background:linear-gradient(165deg,rgba(14,30,50,.95),rgba(8,19,34,.92));border:1px solid rgba(148,163,184,.17);box-shadow:0 8px 20px rgba(0,0,0,.16)}' +
      '.nrk-card h3{margin:0 0 8px;font-size:.95rem;color:#fbbf24;display:flex;align-items:center;gap:7px}' +
      '.nrk-card h3 .ic{font-size:1.15rem}' +
      '.nrk-card .tx{font-size:.86rem;line-height:2;color:#e2ecf8}' +
      '.nrk-card .tx b{color:#fde68a}' +
      '.nrk-card .ayah{margin-top:10px;padding:10px 12px;border-radius:13px;background:rgba(52,211,153,.08);border:1px solid rgba(52,211,153,.25);color:#a7f3d0;font-family:Amiri,serif;font-size:.95rem;line-height:2;text-align:center}' +
      '.nrk-card .tip{margin-top:9px;padding:8px 11px;border-radius:12px;background:rgba(251,191,36,.08);border-inline-start:3px solid #fbbf24;font-size:.76rem;line-height:1.8;color:#fde68a}' +
      '.nrk-names{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:9px}' +
      '.nrk-name{border-radius:17px;padding:11px 12px;background:linear-gradient(160deg,rgba(244,114,182,.12),rgba(12,26,40,.92));border:1px solid rgba(244,114,182,.25)}' +
      '.nrk-name b{display:block;color:#fde68a;font-size:1rem;margin-bottom:4px;font-family:Amiri,serif}' +
      '.nrk-name span{font-size:.72rem;line-height:1.7;color:#cbd5e1}' +
      '.nrk-listitem{display:flex;gap:10px;padding:11px 12px;border-radius:16px;background:rgba(12,26,40,.7);border:1px solid rgba(148,163,184,.14);margin-bottom:8px}' +
      '.nrk-listitem .ic{flex:0 0 auto;font-size:1.25rem;line-height:1.4}' +
      '.nrk-listitem b{display:block;font-size:.84rem;color:#fde68a;line-height:1.8;margin-bottom:3px}' +
      '.nrk-listitem span{display:block;font-size:.76rem;line-height:1.85;color:#cbd5e1}' +
      '.nrk-btnrow{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}' +
      '.nrk-btn{display:flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:10px 12px;border-radius:15px;cursor:pointer;font:800 .82rem Cairo,sans-serif;border:1px solid rgba(244,213,141,.34);background:rgba(244,213,141,.1);color:#fde68a}' +
      '.nrk-btn:active{transform:scale(.98)}' +
      '.nrk-btn.gold{background:linear-gradient(135deg,#f4d58d,#c9961a);color:#0b1a2c;border-color:transparent}' +
      '.nrk-btn.green{background:linear-gradient(135deg,#34d399,#059669);color:#052e1f;border-color:transparent}' +
      '.nrk-btn.ghost{background:rgba(255,255,255,.05);color:#cbd5e1;border-color:rgba(148,163,184,.22)}' +
      '.nrk-btn.wide{grid-column:1/-1}' +
      '.nrk-btn.done{opacity:.65}' +
      '.nrk-gbar{display:flex;align-items:center;gap:9px;margin-bottom:10px}' +
      '.nrk-gbar b{flex:1;font-size:.92rem;color:#fde68a;display:flex;align-items:center;gap:6px}' +
      '.nrk-chip{flex:0 0 auto;padding:5px 10px;border-radius:999px;background:rgba(56,189,248,.13);border:1px solid rgba(56,189,248,.3);color:#bae6fd;font-size:.68rem;font-weight:800}' +
      '.nrk-prog{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin-bottom:12px}' +
      '.nrk-prog i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#10b981,#fbbf24);transition:width .3s}' +
      '.nrk-qcard{border-radius:22px;padding:16px 14px;background:linear-gradient(165deg,rgba(14,30,52,.96),rgba(8,19,34,.94));border:1px solid rgba(212,160,23,.24);box-shadow:0 12px 28px rgba(0,0,0,.25)}' +
      '.nrk-q{font-size:1.02rem;line-height:2;color:#f8fafc;font-weight:800;margin-bottom:13px}' +
      '.nrk-clues{font-size:.84rem;font-weight:600;line-height:2;color:#cbd5e1;margin-top:8px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(148,163,184,.14)}' +
      '.nrk-opts{display:flex;flex-direction:column;gap:8px}' +
      '.nrk-opt{cursor:pointer;text-align:right;padding:12px 13px;border-radius:14px;border:1px solid rgba(148,163,184,.22);background:rgba(255,255,255,.045);color:#e2ecf8;font:700 .86rem Cairo,sans-serif;line-height:1.7;transition:all .15s}' +
      '.nrk-opt:active{transform:scale(.99)}' +
      '.nrk-opt.correct{border-color:rgba(52,211,153,.7);background:rgba(52,211,153,.18);color:#bbf7d0}' +
      '.nrk-opt.wrong{border-color:rgba(248,113,113,.7);background:rgba(248,113,113,.16);color:#fecaca}' +
      '.nrk-opt.dim{opacity:.55}' +
      '.nrk-why{margin-top:11px;padding:11px 13px;border-radius:14px;font-size:.78rem;line-height:1.85;background:rgba(251,191,36,.09);border:1px solid rgba(251,191,36,.28);color:#fde68a}' +
      '.nrk-why.good{background:rgba(52,211,153,.09);border-color:rgba(52,211,153,.3);color:#bbf7d0}' +
      '.nrk-why.bad{background:rgba(248,113,113,.09);border-color:rgba(248,113,113,.3);color:#fecaca}' +
      '.nrk-next{margin-top:10px;width:100%}' +
      '.nrk-result{text-align:center;border-radius:24px;padding:22px 16px;background:linear-gradient(160deg,rgba(251,191,36,.16),rgba(12,26,40,.94));border:1px solid rgba(244,213,141,.32);box-shadow:0 14px 32px rgba(0,0,0,.28)}' +
      '.nrk-result .big{font-size:3.4rem;line-height:1;margin-bottom:8px;animation:nrkPop .5s ease}' +
      '@keyframes nrkPop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.15)}100%{transform:scale(1);opacity:1}}' +
      '.nrk-result h2{margin:0 0 6px;color:#fde68a;font-size:1.25rem}' +
      '.nrk-result .sc{font-size:.86rem;color:#cbd5e1;line-height:1.9;margin-bottom:4px}' +
      '.nrk-result .pts{display:inline-block;margin:8px 0 4px;padding:6px 14px;border-radius:999px;background:rgba(251,191,36,.16);border:1px solid rgba(251,191,36,.38);color:#fde68a;font-weight:800;font-size:.82rem}' +
      '.nrk-stars{font-size:1.9rem;letter-spacing:4px;margin:6px 0 4px;direction:ltr}' +
      '.nrk-star{color:rgba(255,255,255,.16)}.nrk-star.on{color:#fbbf24;text-shadow:0 0 12px rgba(251,191,36,.6)}' +
      '.nrk-steps{display:flex;flex-direction:column;gap:7px;margin-bottom:12px}' +
      '.nrk-step{cursor:pointer;padding:11px 13px;border-radius:14px;border:1px solid rgba(148,163,184,.22);background:rgba(255,255,255,.045);color:#e2ecf8;font:700 .84rem Cairo,sans-serif;display:flex;align-items:center;gap:9px}' +
      '.nrk-step .n{width:26px;height:26px;flex:0 0 auto;border-radius:50%;background:rgba(251,191,36,.15);border:1px solid rgba(251,191,36,.3);color:#fde68a;display:flex;align-items:center;justify-content:center;font-size:.72rem}' +
      '.nrk-step.placed{border-color:rgba(52,211,153,.4);background:rgba(52,211,153,.1);cursor:default}' +
      '.nrk-step.placed .n{background:rgba(52,211,153,.2);border-color:rgba(52,211,153,.35);color:#a7f3d0}' +
      '.nrk-step.shake{animation:nrkShake .35s}' +
      '@keyframes nrkShake{0%,100%{transform:translateX(0)}25%{transform:translateX(6px)}75%{transform:translateX(-6px)}}' +
      '.nrk-ordzone{min-height:60px;display:flex;flex-direction:column;gap:7px;padding:10px;border-radius:17px;border:1px dashed rgba(251,191,36,.35);background:rgba(251,191,36,.04);margin-bottom:12px}' +
      '.nrk-ordzone .ph{font-size:.72rem;color:#8fabd4;text-align:center;padding:14px 4px}' +
      '.nrk-memgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}' +
      '.nrk-mem{position:relative;aspect-ratio:1/1;border-radius:16px;cursor:pointer;perspective:600px}' +
      '.nrk-mem .in{position:absolute;inset:0;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;transition:transform .25s;backface-visibility:hidden;-webkit-backface-visibility:hidden}' +
      '.nrk-mem .back{background:linear-gradient(150deg,rgba(212,160,23,.25),rgba(12,26,40,.9));border:1px solid rgba(244,213,141,.32);color:#f4d58d;font-size:1.5rem}' +
      '.nrk-mem .front{background:linear-gradient(160deg,rgba(14,30,52,.98),rgba(8,19,34,.96));border:1px solid rgba(52,211,153,.3);transform:rotateY(180deg);font-size:1.7rem}' +
      '.nrk-mem .front span{font-size:.62rem;color:#cbd5e1;font-weight:800}' +
      '.nrk-mem.open .back{transform:rotateY(180deg)}' +
      '.nrk-mem.open .front{transform:rotateY(360deg)}' +
      '.nrk-mem.done{pointer-events:none;opacity:.75}' +
      '.nrk-mem.done .front{border-color:rgba(251,191,36,.5)}' +
      '.nrk-scrtiles{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:12px 0;direction:rtl}' +
      '.nrk-tile{min-width:44px;height:48px;padding:0 9px;border-radius:13px;border:1px solid rgba(244,213,141,.35);background:rgba(244,213,141,.12);color:#fde68a;font:900 1.25rem Cairo,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
      '.nrk-tile:active{transform:scale(.94)}' +
      '.nrk-tile.used{opacity:.25;pointer-events:none}' +
      '.nrk-scrans{min-height:56px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:10px;border-radius:16px;border:1px dashed rgba(52,211,153,.4);background:rgba(52,211,153,.05);margin-bottom:10px}' +
      '.nrk-scrans .nrk-tile{background:rgba(52,211,153,.16);border-color:rgba(52,211,153,.4);color:#a7f3d0}' +
      '.nrk-hint{text-align:center;font-size:.78rem;color:#93a4ba;margin:4px 0 10px}' +
      '.nrk-hint b{color:#fde68a}' +
      '.nrk-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%) translateY(20px);z-index:100001;background:rgba(2,12,30,.95);border:1px solid rgba(251,191,36,.4);color:#fde68a;padding:10px 16px;border-radius:14px;font:800 .8rem Cairo,sans-serif;opacity:0;transition:.25s;pointer-events:none;max-width:88vw;text-align:center}' +
      '.nrk-toast.on{opacity:1;transform:translateX(-50%) translateY(0)}' +
      '.nrk-cover-btn{background:linear-gradient(135deg,#34d399,#0ea5e9) !important;color:#04101f !important;border:none !important;font-weight:900 !important}' +
      '@media(max-width:480px){.nrk-wrap{padding:8px 9px 70px}.nrk-hero h2{font-size:1.15rem}.nrk-cats,.nrk-games{grid-template-columns:1fr 1fr;gap:8px}.nrk-cat,.nrk-g{padding:11px 9px}.nrk-q{font-size:.94rem}.nrk-top b{font-size:.9rem}}';
    var st = document.createElement('style');
    st.id = 'nrk-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ------------------------------------------------ الحالة والعرض */
  var ov = null, body = null, subEl = null, ptsEl = null, navBtn = null;
  var view = { type: 'home' };
  var stack = [];
  var homeTab = 'know';
  var curCat = null, curItem = null;
  var qState = null, ordState = null, memState = null, scrState = null;

  function toast(msg) {
    var t = document.getElementById('nrkToast');
    if (!t) { t = document.createElement('div'); t.id = 'nrkToast'; t.className = 'nrk-toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(window.__nrkToastT);
    window.__nrkToastT = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  /* ------------------------------------------------ أدوات البيانات */
  function gameDefs() {
    return [
      { id: 'kquiz', ic: '❓', t: 'تحدي المعرفة', d: '8 أقسام وأسئلة جديدة متنوعة' },
      { id: 'tf', ic: '⚖️', t: 'صح أم خطأ', d: '30 عبارة سريعة تختبر فهمك' },
      { id: 'who', ic: '🕵️', t: 'من أنا؟', d: 'خمّن النبي أو الصحابي من صفاته' },
      { id: 'order', ic: '🔢', t: 'رتّب الخطوات', d: 'الوضوء والصلاة وأركان الإسلام' },
      { id: 'fill', ic: '✏️', t: 'الكلمة الناقصة', d: 'أكمل الآية أو الحديث الشريف' },
      { id: 'names', ic: '💎', t: 'أسماء الله', d: 'طابق الاسم مع معناه الصحيح' },
      { id: 'letters', ic: '🔤', t: 'الحروف الهجائية', d: 'اختر أول حرف للكلمة' },
      { id: 'scramble', ic: '🧩', t: 'لغز الحروف', d: 'رتّب الحروف واعرف الكلمة' },
      { id: 'memory', ic: '🧠', t: 'لعبة الذاكرة', d: 'لاقي الأزواج المتشابهة' }
    ];
  }
  function findCat(id) {
    for (var i = 0; i < D.cats.length; i++) if (D.cats[i].id === id) return D.cats[i];
    return null;
  }
  function findItem(cat, id) {
    if (!cat) return null;
    for (var i = 0; i < cat.items.length; i++) if (cat.items[i].id === id) return cat.items[i];
    return null;
  }
  function catReadCount(cat) {
    var n = 0;
    (cat.items || []).forEach(function (it) { if (ST.read[cat.id + '/' + it.id]) n++; });
    return n;
  }
  function factsList() {
    var c = findCat('facts');
    return (c && c.items && c.items[0] && c.items[0].items) ? c.items[0].items : [];
  }
  var factOffset = 0;
  function currentFact() {
    var f = factsList();
    if (!f.length) return null;
    var now = new Date();
    var day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    return f[(day + factOffset) % f.length];
  }
  function asmaNames() {
    var c = findCat('asma');
    if (!c) return [];
    for (var i = 0; i < c.items.length; i++) if (c.items[i].type === 'names') return c.items[i].names || [];
    return [];
  }

  /* ------------------------------------------------ شاشات الرئيسية */
  function renderHome() {
    var rc = readCount();
    var played = 0, starTotal = 0;
    Object.keys(ST.games).forEach(function (k) {
      var g = ST.games[k] || {};
      played += (g.plays || 0); starTotal += (g.stars || 0);
    });
    var f = currentFact();
    var h = '';
    h += '<div class="nrk-hero"><h2>✨ كنز المسلم الصغير</h2>' +
      '<p>موسوعة معرفة مبسطة وألعاب تعليمية ممتعة لكل طفل مسلم: أركان الدين، أسماء الله، سور قصيرة، أحاديث، أدعية، أنبياء وصحابة، سيرة، حيوانات القرآن، وأماكن مباركة.</p>' +
      '<div class="nrk-stats">' +
      '<div class="nrk-stat"><b>' + ST.pts + '</b><span>نقطة</span></div>' +
      '<div class="nrk-stat"><b>' + rc + '/' + TOTAL_ITEMS + '</b><span>موضوع مقروء</span></div>' +
      '<div class="nrk-stat"><b>' + played + '</b><span>لعبة</span></div>' +
      '<div class="nrk-stat"><b>' + starTotal + '</b><span>نجمة</span></div>' +
      '</div>';
    if (f) {
      h += '<div class="nrk-fact"><span class="em">💡</span><div class="tx"><b>هل تعلم؟</b><span>' + esc(f.t) + ' ' + esc(f.d) + '</span></div><button class="nrk-mini" data-nrk="fact">معلومة تانية</button></div>';
    }
    h += '</div>';
    h += '<div class="nrk-tabs">' +
      '<button class="nrk-tab' + (homeTab === 'know' ? ' on' : '') + '" data-nrk="tab" data-v="know">📚 موسوعة المعرفة</button>' +
      '<button class="nrk-tab' + (homeTab === 'games' ? ' on' : '') + '" data-nrk="tab" data-v="games">🎮 ألعاب جديدة</button>' +
      '</div>';
    if (homeTab === 'know') {
      h += '<div class="nrk-sec-ttl"><h3>📚 اختر قسمًا وابدأ الرحلة</h3><span>' + D.cats.length + ' قسمًا • ' + TOTAL_ITEMS + ' موضوعًا</span></div>';
      h += '<div class="nrk-cats">';
      D.cats.forEach(function (c) {
        var total = (c.items || []).length, done = catReadCount(c);
        var pct = total ? Math.round(done / total * 100) : 0;
        h += '<div class="nrk-cat" data-nrk="cat" data-id="' + c.id + '" style="border-color:' + (c.color || '#d4a017') + '44">' +
          '<div class="ic" style="background:' + (c.color || '#fbbf24') + '1f;border-color:' + (c.color || '#fbbf24') + '44">' + c.ic + '</div>' +
          '<div class="tt">' + esc(c.title) + '</div>' +
          '<div class="sb">' + esc(c.sub || '') + '</div>' +
          '<div class="meta"><span>' + done + ' من ' + total + '</span><span>' + (pct === 100 ? '✅ خلصت' : pct + '%') + '</span></div>' +
          '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
          '</div>';
      });
      h += '</div>';
    } else {
      h += '<div class="nrk-sec-ttl"><h3>🎮 ألعاب تعليمية جديدة</h3><span>9 ألعاب ممتعة</span></div>';
      h += '<div class="nrk-games">';
      gameDefs().forEach(function (g) {
        var rec = ST.games[g.id] || (g.id === 'kquiz' ? null : ST.games[g.id]);
        var bestTxt = 'العب';
        var st = '';
        if (rec && rec.plays) {
          bestTxt = 'أفضل: ' + rec.best + '%';
          st = starsHtml(rec.stars || 0);
        }
        h += '<div class="nrk-g" data-nrk="game" data-id="' + g.id + '">' +
          '<div class="ic">' + g.ic + '</div>' +
          '<div class="tt">' + esc(g.t) + '</div>' +
          '<div class="sb">' + esc(g.d) + '</div>' +
          '<div class="meta"><span>' + bestTxt + '</span><span class="st">' + st + '</span></div>' +
          '</div>';
      });
      h += '</div>';
      h += '<div class="nrk-sec-ttl"><h3>🏅 شاراتك</h3><span>اجمعها كلها!</span></div>';
      h += '<div class="nrk-badges">';
      calcBadges().forEach(function (b) {
        h += '<div class="nrk-badge' + (b.on ? ' on' : '') + '"><span>' + b.ic + '</span><span>' + b.t + '</span></div>';
      });
      h += '</div>';
    }
    return h;
  }

  function calcBadges() {
    var rc = readCount();
    var gamesPlayed = 0, threeStar = 0, any = Object.keys(ST.games).length;
    Object.keys(ST.games).forEach(function (k) {
      var g = ST.games[k] || {};
      gamesPlayed += (g.plays || 0);
      if ((g.stars || 0) >= 3) threeStar++;
    });
    return [
      { ic: '📖', t: 'أول معرفة', on: rc >= 1 },
      { ic: '📚', t: 'قارئ نشيط', on: rc >= 10 },
      { ic: '🧠', t: 'موسوعة صغيرة', on: rc >= 30 },
      { ic: '🌟', t: 'قارئ الكنز', on: rc >= TOTAL_ITEMS },
      { ic: '🎮', t: 'أول لعبة', on: any >= 1 },
      { ic: '🏅', t: '5 ألعاب', on: gamesPlayed >= 5 },
      { ic: '⭐', t: '3 نجوم', on: threeStar >= 1 },
      { ic: '👑', t: 'بطل الألعاب', on: threeStar >= 5 },
      { ic: '💎', t: '100 نقطة', on: ST.pts >= 100 }
    ];
  }

  function renderCat() {
    var c = curCat;
    if (!c) return renderHome();
    var h = '<div class="nrk-crumb"><span>📚 الموسوعة</span><span>›</span><b>' + esc(c.title) + '</b></div>';
    h += '<div class="nrk-itemhead"><div class="ic">' + c.ic + '</div><div><h2>' + esc(c.title) + '</h2><p>' + esc(c.sub || '') + ' — ' + catReadCount(c) + ' من ' + c.items.length + ' موضوع مقروء</p></div></div>';
    h += '<div class="nrk-list">';
    c.items.forEach(function (it, idx) {
      var read = !!ST.read[c.id + '/' + it.id];
      var sub = it.sub || '';
      if (it.type === 'names') sub = (it.names || []).length + ' اسمًا — ' + sub;
      else if (it.items) sub = (it.items || []).length + ' عنصرًا — ' + sub;
      else sub = (it.cards || []).length + ' صفحة — ' + sub;
      h += '<div class="nrk-row' + (read ? ' read' : '') + '" data-nrk="item" data-cat="' + c.id + '" data-id="' + it.id + '">' +
        '<div class="ic">' + it.ic + '</div>' +
        '<div class="tx"><b>' + (idx + 1) + '. ' + esc(it.title) + '</b><span>' + esc(sub) + '</span></div>' +
        '<div class="ck">' + (read ? '✅' : '‹') + '</div>' +
        '</div>';
    });
    h += '</div>';
    return h;
  }

  function itemSpeakText() {
    var it = curItem;
    if (!it) return '';
    var out = it.title + '. ' + (it.sub || '');
    if (it.type === 'names') {
      out += '. ' + (it.names || []).map(function (n) { return n.n + ' ' + n.m; }).join('. ');
    } else if (it.items) {
      out += '. ' + it.items.map(function (x) { return x.t + '. ' + x.d; }).join(' ');
    } else {
      (it.cards || []).forEach(function (c) {
        out += '. ' + c.h + '. ' + stripHtml(c.t) + (c.a ? (' ' + stripHtml(c.a)) : '') + (c.tip ? (' ' + stripHtml(c.tip)) : '');
      });
    }
    return out;
  }

  function renderItem() {
    var c = curCat, it = curItem;
    if (!c || !it) return renderHome();
    var key = c.id + '/' + it.id;
    var read = !!ST.read[key];
    var h = '<div class="nrk-crumb"><span>📚 الموسوعة</span><span>›</span><span>' + esc(c.title) + '</span><span>›</span><b>' + esc(it.title) + '</b></div>';
    h += '<div class="nrk-itemhead"><div class="ic">' + it.ic + '</div><div><h2>' + esc(it.title) + '</h2><p>' + esc(it.sub || '') + '</p></div></div>';
    h += '<div class="nrk-btnrow">' +
      '<button class="nrk-btn" data-nrk="speak">🔊 استمع للنص</button>' +
      '<button class="nrk-btn ' + (read ? 'done' : 'green') + '" data-nrk="readdone">' + (read ? '✅ تمت القراءة' : '✅ خلصت القراءة (+5)') + '</button>' +
      '</div>';
    if (it.type === 'names') {
      h += '<div class="nrk-names">';
      (it.names || []).forEach(function (n) {
        h += '<div class="nrk-name"><b>' + esc(n.n) + '</b><span>' + esc(n.m) + '</span></div>';
      });
      h += '</div>';
    } else if (it.items) {
      if (it.intro) h += '<div class="nrk-card"><div class="tx">' + esc(it.intro) + '</div></div>';
      h += '<div>';
      (it.items || []).forEach(function (x) {
        h += '<div class="nrk-listitem"><div class="ic">' + (x.ic || '•') + '</div><div><b>' + esc(x.t) + '</b><span>' + esc(x.d) + '</span></div></div>';
      });
      h += '</div>';
    } else {
      (it.cards || []).forEach(function (cd) {
        h += '<div class="nrk-card"><h3><span class="ic">' + (cd.ic || '📌') + '</span><span>' + esc(cd.h) + '</span></h3>';
        h += '<div class="tx">' + cd.t + '</div>';
        if (cd.a) h += '<div class="ayah">' + cd.a + '</div>';
        if (cd.tip) h += '<div class="tip">💡 ' + esc(cd.tip) + '</div>';
        h += '</div>';
      });
    }
    /* next / prev topic */
    var idx = -1;
    c.items.forEach(function (x, i) { if (x.id === it.id) idx = i; });
    var prev = idx > 0 ? c.items[idx - 1] : null;
    var next = idx >= 0 && idx < c.items.length - 1 ? c.items[idx + 1] : null;
    h += '<div class="nrk-btnrow">';
    if (prev) h += '<button class="nrk-btn ghost" data-nrk="item" data-cat="' + c.id + '" data-id="' + prev.id + '">→ السابق: ' + esc(prev.title) + '</button>';
    if (next) h += '<button class="nrk-btn gold" data-nrk="item" data-cat="' + c.id + '" data-id="' + next.id + '">التالي: ' + esc(next.title) + ' ←</button>';
    h += '<button class="nrk-btn ghost wide" data-nrk="cat" data-id="' + c.id + '">📚 كل مواضيع ' + esc(c.title) + '</button>';
    h += '</div>';
    return h;
  }

  /* ------------------------------------------------ شاشات الألعاب */
  function renderQuizCats() {
    var h = '<div class="nrk-gbar"><button class="nrk-ic" data-nrk="back">→</button><b>❓ تحدي المعرفة</b><span class="nrk-chip">اختر القسم</span></div>';
    h += '<div class="nrk-hint">10 أسئلة من كل قسم مع توضيح الإجابة الصحيحة 🌟</div>';
    h += '<div class="nrk-games">';
    (G.quizCats || []).forEach(function (c) {
      var rec = ST.games['kquiz:' + c.id];
      var meta = rec && rec.plays ? ('أفضل: ' + rec.best + '%') : 'ابدأ التحدي';
      h += '<div class="nrk-g" data-nrk="qcat" data-id="' + c.id + '">' +
        '<div class="ic">' + c.ic + '</div><div class="tt">' + esc(c.title) + '</div><div class="sb">' + esc(c.d) + '</div>' +
        '<div class="meta"><span>' + meta + '</span><span class="st">' + (rec ? starsHtml(rec.stars || 0) : '') + '</span></div></div>';
    });
    h += '</div>';
    return h;
  }

  function prepOptions(opts, a) {
    var arr = (opts || []).map(function (t, i) { return { t: t, ok: i === a }; });
    arr = shuffle(arr);
    var na = 0;
    for (var i = 0; i < arr.length; i++) if (arr[i].ok) { na = i; break; }
    return { opts: arr.map(function (x) { return x.t; }), a: na };
  }

  function renderQuiz() {
    var s = qState;
    var it = s.items[s.idx];
    var pct = Math.round(s.idx / s.items.length * 100);
    var h = '<div class="nrk-gbar"><button class="nrk-ic" data-nrk="back">→</button><b>' + s.icon + ' ' + esc(s.title) + '</b><span class="nrk-chip">' + (s.idx + 1) + ' من ' + s.items.length + '</span></div>';
    h += '<div class="nrk-prog"><i style="width:' + pct + '%"></i></div>';
    h += '<div class="nrk-qcard"><div class="nrk-q">' + it.q + '</div><div class="nrk-opts">';
    it.opts.forEach(function (o, i) {
      h += '<button class="nrk-opt" data-nrk="qopt" data-i="' + i + '">' + esc(o) + '</button>';
    });
    h += '</div><div id="nrkWhy"></div></div>';
    return h;
  }

  function answerQOpt(el) {
    var s = qState;
    if (!s || s.locked) return;
    s.locked = true;
    var it = s.items[s.idx];
    var i = parseInt(el.getAttribute('data-i'), 10);
    var opts = body.querySelectorAll('.nrk-opt');
    var good = i === it.a;
    for (var k = 0; k < opts.length; k++) {
      opts[k].classList.add('dim');
      if (k === it.a) { opts[k].classList.remove('dim'); opts[k].classList.add('correct'); }
    }
    if (good) { s.correct++; snd('sndCorrect'); }
    else { el.classList.remove('dim'); el.classList.add('wrong'); snd('sndWrong'); }
    var why = '<div class="nrk-why ' + (good ? 'good' : 'bad') + '">' +
      (good ? '✅ إجابة صحيحة! أحسنت 🌟' : ('❌ الإجابة الصحيحة: <b>' + esc(it.opts[it.a]) + '</b>')) +
      (it.why ? ('<br>' + it.why) : '') +
      '<button class="nrk-btn gold nrk-next" data-nrk="qnext">' + (s.idx + 1 >= s.items.length ? 'شوف نتيجتي 🏆' : 'السؤال التالي ←') + '</button>' +
      '</div>';
    document.getElementById('nrkWhy').innerHTML = why;
  }

  function quizNext() {
    var s = qState;
    if (!s) return;
    s.idx++;
    s.locked = false;
    if (s.idx >= s.items.length) {
      finishGame(s.id, Math.round(s.correct / s.items.length * 100), s.correct * s.ptsPer, 'إجابات صحيحة: ' + s.correct + ' من ' + s.items.length);
    } else {
      render();
    }
  }

  function finishGame(id, pct, pts, detail) {
    pct = Math.max(0, Math.min(100, Math.round(pct)));
    var stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
    var g = ST.games[id] || { plays: 0, best: 0, stars: 0 };
    g.plays = (g.plays || 0) + 1;
    if (pct > (g.best || 0)) g.best = pct;
    if (stars > (g.stars || 0)) g.stars = stars;
    ST.games[id] = g;
    pts = Math.max(1, Math.round(pts || 1));
    ST.pts += pts;
    save();
    addTQ(Math.max(1, Math.round(pts / 2)));
    snd('sndComplete');
    stack.push(view);
    view = { type: 'result', id: id, pct: pct, stars: stars, pts: pts, detail: detail || '' };
    render();
  }

  function renderResult() {
    var r = view;
    var big = r.pct >= 90 ? '🏆' : r.pct >= 70 ? '🌟' : '🎉';
    var msg = r.pct >= 90 ? 'ممتاز! أنت بطل حقيقي' : r.pct >= 70 ? 'رائع جدًا! استمر' : r.pct >= 40 ? 'جيد! تقدر تبقى أحسن' : 'لا تستسلم، اقرأ وجرّب تاني';
    var h = '<div class="nrk-result"><div class="big">' + big + '</div><h2>' + msg + '</h2>' +
      '<div class="nrk-stars">' + starsHtml(r.stars) + '</div>' +
      '<div class="sc">' + esc(r.detail || '') + '</div>' +
      '<div class="pts">+' + r.pts + ' نقطة</div>' +
      '<div class="nrk-btnrow">' +
      '<button class="nrk-btn gold" data-nrk="again" data-id="' + esc(r.id) + '">🔁 العب مرة تانية</button>' +
      '<button class="nrk-btn ghost" data-nrk="home">🏠 الرئيسية</button>' +
      '<button class="nrk-btn green wide" data-nrk="tab" data-v="games">🎮 كل الألعاب</button>' +
      '</div></div>';
    return h;
  }

  /* ---------------- 🧩 رتّب الخطوات ---------------- */
  function renderOrder() {
    var s = ordState, set = s.set;
    var h = '<div class="nrk-gbar"><button class="nrk-ic" data-nrk="back">→</button><b>' + set.ic + ' ' + esc(set.title) + '</b><span class="nrk-chip">' + s.placed.length + ' من ' + set.steps.length + '</span></div>';
    h += '<div class="nrk-hint">اضغط على الخطوات بالترتيب الصحيح — <b>' + esc(set.tip) + '</b></div>';
    h += '<div class="nrk-ordzone">';
    if (!s.placed.length) h += '<div class="ph">الخطوة الصحيحة الأولى تظهر هنا ⬇️</div>';
    s.placed.forEach(function (p, idx) {
      h += '<div class="nrk-step placed"><span class="n">' + (idx + 1) + '</span><span>' + esc(p.t) + '</span></div>';
    });
    h += '</div><div class="nrk-steps">';
    s.pool.forEach(function (p) {
      if (p.done) return;
      h += '<button class="nrk-step" data-nrk="ord" data-i="' + p.i + '"><span class="n">•</span><span>' + esc(p.t) + '</span></button>';
    });
    h += '</div>';
    return h;
  }
  function orderTap(el) {
    var s = ordState;
    if (!s) return;
    var i = parseInt(el.getAttribute('data-i'), 10);
    var p = null;
    s.pool.forEach(function (x) { if (x.i === i) p = x; });
    if (!p || p.done) return;
    if (p.i === s.placed.length) {
      p.done = true; s.placed.push(p); snd('sndCorrect');
      if (s.placed.length >= s.set.steps.length) {
        var mistakes = s.mistakes || 0;
        var pct = mistakes === 0 ? 100 : mistakes <= 2 ? 80 : 60;
        finishGame('order', pct, Math.max(5, 20 - mistakes * 3), 'خلصت الترتيب الصحيح' + (mistakes ? (' — أخطاء: ' + mistakes) : ' من غير أخطاء!'));
        return;
      }
      render();
    } else {
      s.mistakes = (s.mistakes || 0) + 1;
      snd('sndWrong');
      el.classList.add('shake');
      setTimeout(function () { try { el.classList.remove('shake'); } catch (e) {} }, 400);
      toast('جرّب الخطوة اللي قبلها 😊');
    }
  }

  /* ---------------- 🧠 لعبة الذاكرة ---------------- */
  function renderMemory() {
    var s = memState;
    var h = '<div class="nrk-gbar"><button class="nrk-ic" data-nrk="back">→</button><b>🧠 لعبة الذاكرة</b><span class="nrk-chip">حركات: ' + s.moves + '</span></div>';
    h += '<div class="nrk-hint">افتح كرتين ولاقي الزوج المتشابه — <b>' + s.matched + ' من 8 أزواج</b></div>';
    h += '<div class="nrk-memgrid">';
    s.deck.forEach(function (c, i) {
      var cls = 'nrk-mem' + (c.done ? ' done open' : '') + (s.open.indexOf(i) >= 0 ? ' open' : '');
      h += '<div class="' + cls + '" data-nrk="mem" data-i="' + i + '"><div class="in back">✨</div><div class="in front">' + c.e + '<span>' + esc(c.l) + '</span></div></div>';
    });
    h += '</div>';
    return h;
  }
  function memTap(el) {
    var s = memState;
    if (!s || s.lock) return;
    var i = parseInt(el.getAttribute('data-i'), 10);
    var c = s.deck[i];
    if (!c || c.done || s.open.indexOf(i) >= 0) return;
    s.open.push(i);
    el.classList.add('open');
    snd('sndClick');
    if (s.open.length === 2) {
      s.moves++;
      var a = s.open[0], b = s.open[1];
      if (s.deck[a].pi === s.deck[b].pi) {
        s.deck[a].done = true; s.deck[b].done = true;
        s.matched++; s.open = [];
        snd('sndCorrect');
        setTimeout(function () {
          if (s.matched >= 8) {
            var pct = Math.max(40, 100 - Math.max(0, s.moves - 8) * 5);
            finishGame('memory', pct, 25, 'خلصت كل الأزواج في ' + s.moves + ' حركة');
          } else render();
        }, 520);
      } else {
        s.lock = true; snd('sndWrong');
        setTimeout(function () {
          s.open = []; s.lock = false; render();
        }, 950);
      }
    }
  }
  function _mutedAudio() { return false; }

  /* ---------------- 🧩 لغز الحروف ---------------- */
  function loadScrWord() {
    var s = scrState, w = s.words[s.idx];
    s.word = w.w; s.hint = w.h || '';
    s.letters = shuffle(w.w.split(''));
    s.used = s.letters.map(function () { return false; });
    s.answer = []; s.checked = false; s.ok = false;
  }
  function renderScramble() {
    var s = scrState;
    var h = '<div class="nrk-gbar"><button class="nrk-ic" data-nrk="back">→</button><b>🧩 لغز الحروف</b><span class="nrk-chip">كلمة ' + (s.idx + 1) + ' من ' + s.words.length + '</span></div>';
    h += '<div class="nrk-hint">رتّب الحروف لتصنع الكلمة — <b>💡 ' + esc(s.hint) + '</b></div>';
    h += '<div class="nrk-scrans">';
    if (!s.answer.length) h += '<span class="nrk-hint" style="margin:12px auto">اضغط على الحروف بالترتيب ⬇️</span>';
    s.answer.forEach(function (li, pos) {
      h += '<button class="nrk-tile" data-nrk="scrback" data-p="' + pos + '">' + esc(s.letters[li]) + '</button>';
    });
    h += '</div><div class="nrk-scrtiles">';
    s.letters.forEach(function (ch, i) {
      h += '<button class="nrk-tile' + (s.used[i] ? ' used' : '') + '" data-nrk="scrtile" data-i="' + i + '">' + esc(ch) + '</button>';
    });
    h += '</div>';
    if (!s.checked) {
      h += '<div class="nrk-btnrow"><button class="nrk-btn ghost wide" data-nrk="scrdel">🧹 امسح الكلمة</button></div>';
    } else {
      h += '<div class="nrk-why ' + (s.ok ? 'good' : 'bad') + '">' + (s.ok ? '✅ صح! الكلمة هي «' + esc(s.word) + '» 🌟' : '❌ مش صح، الكلمة الصح هي «' + esc(s.word) + '»') +
        '<button class="nrk-btn gold nrk-next" data-nrk="scrnext">' + (s.idx + 1 >= s.words.length ? 'شوف نتيجتي 🏆' : 'الكلمة التالية ←') + '</button></div>';
    }
    return h;
  }
  function scrCheckComplete() {
    var s = scrState;
    if (!s || s.checked) return;
    if (s.answer.length === s.letters.length) {
      var built = s.answer.map(function (i) { return s.letters[i]; }).join('');
      s.checked = true;
      if (built === s.word) { s.ok = true; s.correct++; snd('sndCorrect'); }
      else { s.ok = false; snd('sndWrong'); }
    }
  }
  function scrTap(i) {
    var s = scrState;
    if (!s || s.checked || s.used[i]) return;
    s.used[i] = true; s.answer.push(i); snd('sndClick');
    scrCheckComplete(); render();
  }
  function scrBack(pos) {
    var s = scrState;
    if (!s || s.checked) return;
    var li = s.answer.splice(pos, 1)[0];
    if (li != null) s.used[li] = false;
    snd('sndClick'); render();
  }
  function scrDelete() {
    var s = scrState;
    if (!s || s.checked) return;
    s.used = s.letters.map(function () { return false; });
    s.answer = []; snd('sndClick'); render();
  }
  function scrNext() {
    var s = scrState;
    if (!s) return;
    s.idx++;
    if (s.idx >= s.words.length) {
      finishGame('scramble', Math.round(s.correct / s.words.length * 100), Math.max(2, s.correct * 4), 'كلمات صحيحة: ' + s.correct + ' من ' + s.words.length);
    } else {
      loadScrWord(); render();
    }
  }

  /* ------------------------------------------------ ربط الصوت والأرقام لكل لعبة */
  function currentLetterPool() {
    return ['أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'هـ', 'و', 'ي'];
  }

  /* ------------------------------------------------ بدء الألعاب */
  function pushView(v) { stack.push(view); view = v; render(); }

  function beginTF() {
    var pool = pick(G.tf || [], 10);
    var items = pool.map(function (x) {
      var p = prepOptions(['صح ✅', 'خطأ ❌'], x.a ? 0 : 1);
      return { q: x.s, opts: p.opts, a: p.a, why: x.why || '' };
    });
    qState = { id: 'tf', title: 'صح أم خطأ', icon: '⚖️', items: items, idx: 0, correct: 0, ptsPer: 5, locked: false };
    pushView({ type: 'quiz' });
  }
  function beginWho() {
    var pool = pick(G.whoami || [], 8);
    var items = pool.map(function (x) {
      var p = prepOptions(x.opts, x.a);
      var q = 'من أنا؟<div class="nrk-clues">' + (x.clues || []).map(function (c) { return '• ' + esc(c); }).join('<br>') + '</div>';
      return { q: q, opts: p.opts, a: p.a, why: '✅ ' + esc(x.ans || '') };
    });
    qState = { id: 'who', title: 'من أنا؟', icon: '🕵️', items: items, idx: 0, correct: 0, ptsPer: 5, locked: false };
    pushView({ type: 'quiz' });
  }
  function beginFill() {
    var pool = pick(G.fill || [], 10);
    var items = pool.map(function (x) {
      var p = prepOptions(x.opts, x.a);
      return { q: x.s, opts: p.opts, a: p.a, why: '<b>' + esc(x.full) + '</b> — ' + esc(x.src) };
    });
    qState = { id: 'fill', title: 'الكلمة الناقصة', icon: '✏️', items: items, idx: 0, correct: 0, ptsPer: 5, locked: false };
    pushView({ type: 'quiz' });
  }
  function beginNames() {
    var all = asmaNames();
    if (all.length < 5) { toast('قائمة الأسماء غير متاحة'); return; }
    var pool = pick(all, 10);
    var items = pool.map(function (n) {
      var others = pick(all.filter(function (x) { return x.n !== n.n && x.m !== n.m; }), 3).map(function (x) { return x.m; });
      var p = prepOptions([n.m].concat(others), 0);
      return { q: 'ما معنى اسم الله «<b>' + esc(n.n) + '</b>»؟', opts: p.opts, a: p.a, why: '<b>' + esc(n.n) + '</b> : ' + esc(n.m) };
    });
    qState = { id: 'names', title: 'أسماء الله الحسنى', icon: '💎', items: items, idx: 0, correct: 0, ptsPer: 5, locked: false };
    pushView({ type: 'quiz' });
  }
  function beginLetters() {
    var pool = pick(G.letters || [], 10);
    var letters = currentLetterPool();
    var items = pool.map(function (x) {
      var first = x.w.charAt(0);
      var others = pick(letters.filter(function (l) { return l !== first; }), 3);
      var p = prepOptions([first].concat(others), 0);
      return { q: 'بأي حرف تبدأ كلمة «<b>' + esc(x.w) + '</b>» ' + (x.e || '') + '؟', opts: p.opts, a: p.a, why: 'كلمة «' + esc(x.w) + '» تبدأ بحرف «<b>' + esc(first) + '</b>».' };
    });
    qState = { id: 'letters', title: 'الحروف الهجائية', icon: '🔤', items: items, idx: 0, correct: 0, ptsPer: 5, locked: false };
    pushView({ type: 'quiz' });
  }
  function beginOrder() {
    var set = pick(G.order || [], 1)[0];
    if (!set) return;
    ordState = {
      set: set,
      pool: shuffle(set.steps.map(function (s, i) { return { t: s, i: i, done: false }; })),
      placed: [], mistakes: 0
    };
    pushView({ type: 'order' });
  }
  function beginMemory() {
    var pairs = pick(G.memory || [], 8);
    if (!pairs.length) return;
    var deck = [];
    pairs.forEach(function (p, pi) { deck.push({ e: p.e, l: p.l, pi: pi }); deck.push({ e: p.e, l: p.l, pi: pi }); });
    memState = { deck: shuffle(deck), open: [], matched: 0, moves: 0, lock: false };
    pushView({ type: 'memory' });
  }
  function beginScramble() {
    var words = pick(G.scramble || [], 5);
    if (!words.length) return;
    scrState = { words: words, idx: 0, correct: 0 };
    loadScrWord();
    pushView({ type: 'scramble' });
  }

  function launch(id) {
    try {
      if (id === 'kquiz') { pushView({ type: 'quizcats' }); return; }
      if (id.indexOf('kquiz:') === 0) {
        var cat = id.slice(6);
        var meta = null;
        (G.quizCats || []).forEach(function (c) { if (c.id === cat) meta = c; });
        var pool = (G.quiz || []).filter(function (q) { return q.cat === cat; });
        pool = pick(pool, Math.min(10, pool.length));
        if (!pool.length) { toast('لا توجد أسئلة'); return; }
        var items = pool.map(function (x) {
          var p = prepOptions(x.opts, x.a);
          return { q: x.q, opts: p.opts, a: p.a, why: x.why || '' };
        });
        qState = { id: 'kquiz:' + cat, title: (meta ? meta.title : 'تحدي المعرفة'), icon: (meta ? meta.ic : '❓'), items: items, idx: 0, correct: 0, ptsPer: 5, locked: false };
        pushView({ type: 'quiz' });
        return;
      }
      if (id === 'tf') { beginTF(); return; }
      if (id === 'who') { beginWho(); return; }
      if (id === 'fill') { beginFill(); return; }
      if (id === 'names') { beginNames(); return; }
      if (id === 'letters') { beginLetters(); return; }
      if (id === 'order') { beginOrder(); return; }
      if (id === 'memory') { beginMemory(); return; }
      if (id === 'scramble') { beginScramble(); return; }
    } catch (e) {
      toast('حصلت مشكلة صغيرة، جرّب تاني');
    }
  }

  /* ------------------------------------------------ التنقل والفتح */
  function render() {
    if (!body) return;
    stopSpeak();
    try {
      if (ptsEl) ptsEl.textContent = ST.pts;
      if (subEl) {
        subEl.textContent = view.type === 'home' ? 'موسوعة وألعاب تعليمية' :
          view.type === 'cat' || view.type === 'item' ? (curCat ? curCat.title : 'الموسوعة') :
          view.type === 'quiz' || view.type === 'order' || view.type === 'memory' || view.type === 'scramble' || view.type === 'result' || view.type === 'quizcats' ? 'الألعاب التعليمية' : 'موسوعة وألعاب تعليمية';
      }
      if (view.type === 'home') body.innerHTML = renderHome();
      else if (view.type === 'cat') body.innerHTML = renderCat();
      else if (view.type === 'item') body.innerHTML = renderItem();
      else if (view.type === 'quizcats') body.innerHTML = renderQuizCats();
      else if (view.type === 'quiz') body.innerHTML = renderQuiz();
      else if (view.type === 'order') body.innerHTML = renderOrder();
      else if (view.type === 'memory') body.innerHTML = renderMemory();
      else if (view.type === 'scramble') body.innerHTML = renderScramble();
      else if (view.type === 'result') body.innerHTML = renderResult();
      else body.innerHTML = renderHome();
      try { ov.scrollTop = 0; } catch (e) {}
    } catch (e) {
      body.innerHTML = '<div class="nrk-card"><h3>😅 حصل خطأ صغير</h3><div class="tx">جرّب ترجع للرئيسية وتكمل.</div></div><div class="nrk-btnrow"><button class="nrk-btn gold wide" data-nrk="home">🏠 الرئيسية</button></div>';
    }
  }

  function ensureUI() {
    if (ov) return;
    injectCSS();
    ov = document.createElement('div');
    ov.id = 'nrkOv'; ov.className = 'nrk-ov';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="nrk-wrap">' +
      '<div class="nrk-top">' +
      '<button class="nrk-ic" type="button" data-nrk="back" title="رجوع">→</button>' +
      '<div class="nrk-brand"><span class="em">✨</span><div><b>كنز المسلم الصغير</b><small id="nrkSub">موسوعة وألعاب تعليمية</small></div></div>' +
      '<div class="nrk-pts">⭐ <span id="nrkPts">0</span></div>' +
      '<button class="nrk-ic" type="button" data-nrk="close" title="إغلاق">✕</button>' +
      '</div><div id="nrkBody"></div></div>';
    document.body.appendChild(ov);
    body = ov.querySelector('#nrkBody');
    subEl = ov.querySelector('#nrkSub');
    ptsEl = ov.querySelector('#nrkPts');
    ov.addEventListener('click', onClick);
  }

  function openHub() {
    ensureUI();
    stack = [];
    view = { type: 'home' };
    ov.classList.add('on');
    if (navBtn) navBtn.classList.add('on');
    document.querySelectorAll('#topnav .nvbtn').forEach(function (b) { if (b !== navBtn) b.classList.remove('on'); });
    render();
  }
  function closeHub() {
    stopSpeak();
    if (ov) ov.classList.remove('on');
    if (navBtn) navBtn.classList.remove('on');
    stack = [];
    view = { type: 'home' };
  }
  function goBack() {
    if (stack.length) { view = stack.pop(); render(); }
    else closeHub();
  }

  function openItem(catId, itemId) {
    var c = findCat(catId), it = findItem(c, itemId);
    if (!c || !it) return;
    curCat = c; curItem = it;
    stack.push(view);
    view = { type: 'item' };
    render();
  }
  function markRead() {
    if (!curCat || !curItem) return;
    var key = curCat.id + '/' + curItem.id;
    if (ST.read[key]) { toast('قرأت الموضوع ده قبل كده ✅'); return; }
    ST.read[key] = 1; ST.pts += 5; save();
    addTQ(2);
    snd('sndBadge');
    toast('+5 نقاط — أحسنت! 🌟');
    render();
  }

  function onClick(ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-nrk]') : null;
    if (!t) return;
    var a = t.getAttribute('data-nrk');
    try {
      if (a === 'close') { closeHub(); return; }
      if (a === 'back') { goBack(); return; }
      if (a === 'home') { stack = []; view = { type: 'home' }; render(); return; }
      if (a === 'tab') {
        homeTab = t.getAttribute('data-v') || 'know';
        stack = []; view = { type: 'home' }; render(); return;
      }
      if (a === 'fact') { factOffset++; render(); return; }
      if (a === 'cat') {
        var c = findCat(t.getAttribute('data-id'));
        if (!c) return;
        curCat = c; stack.push(view); view = { type: 'cat' }; render(); return;
      }
      if (a === 'item') { openItem(t.getAttribute('data-cat'), t.getAttribute('data-id')); return; }
      if (a === 'game' || a === 'qcat') { launch(a === 'qcat' ? ('kquiz:' + t.getAttribute('data-id')) : t.getAttribute('data-id')); return; }
      if (a === 'again') { launch(t.getAttribute('data-id')); return; }
      if (a === 'qopt') { answerQOpt(t); return; }
      if (a === 'qnext') { quizNext(); return; }
      if (a === 'ord') { orderTap(t); return; }
      if (a === 'mem') { memTap(t); return; }
      if (a === 'scrtile') { scrTap(parseInt(t.getAttribute('data-i'), 10)); return; }
      if (a === 'scrback') { scrBack(parseInt(t.getAttribute('data-p'), 10)); return; }
      if (a === 'scrdel') { scrDelete(); return; }
      if (a === 'scrnext') { scrNext(); return; }
      if (a === 'speak') { speak(itemSpeakText()); toast('🔊 جارٍ القراءة...'); return; }
      if (a === 'readdone') { markRead(); return; }
    } catch (e) {
      try { toast('حصلت مشكلة صغيرة، جرّب تاني'); } catch (_e) {}
    }
  }

  /* ------------------------------------------------ إضافة الأزرار داخل نوور */
  function extendArena() {
    try {
      if (Array.isArray(window.QUIZ_BANK) && Array.isArray(G.quiz) && !window.__nrkQuizPushed) {
        Array.prototype.push.apply(window.QUIZ_BANK, G.quiz);
        window.__nrkQuizPushed = true;
      }
    } catch (e) {}
    try {
      var box = document.querySelector('#qzMenu .qz-modes');
      if (box && !box.querySelector('.nrk-qzmode')) {
        (G.quizCats || []).forEach(function (c) {
          var d = document.createElement('div');
          d.className = 'qz-mode nrk-qzmode';
          d.innerHTML = '<span class="qz-mode-ic">' + c.ic + '</span><div class="qz-mode-nm">' + esc(c.title) + '</div><div class="qz-mode-dsc">' + esc(c.d) + '</div>';
          d.addEventListener('click', function (e) {
            e.preventDefault(); e.stopPropagation();
            try { if (typeof window.startQuiz === 'function') window.startQuiz(c.id); else openHub(); } catch (err) { openHub(); }
          });
          box.appendChild(d);
        });
      }
    } catch (e) {}
  }

  function addLaunchers() {
    injectCSS();
    var nav = document.getElementById('topnav');
    if (nav && !document.getElementById('nrkNavBtn')) {
      navBtn = document.createElement('button');
      navBtn.className = 'nvbtn'; navBtn.id = 'nrkNavBtn'; navBtn.type = 'button';
      navBtn.innerHTML = '✨ كنز المسلم';
      navBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openHub(); });
      nav.appendChild(navBtn);
      nav.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('.nvbtn[data-nav]') : null;
        if (b && ov && ov.classList.contains('on')) closeHub();
      }, true);
    }
    var cvrBtn = document.querySelector('#cvr .btn-go');
    if (cvrBtn && cvrBtn.parentNode && !document.getElementById('nrkCoverBtn')) {
      var b2 = document.createElement('button');
      b2.id = 'nrkCoverBtn'; b2.type = 'button';
      b2.className = 'btn-go nrk-cover-btn';
      b2.textContent = '🧠 كنز المسلم الصغير';
      b2.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openHub(); });
      cvrBtn.parentNode.appendChild(b2);
    }
    var gl = document.querySelector('#games .gm-list');
    if (gl && !document.getElementById('nrkGameCard')) {
      var card = document.createElement('div');
      card.id = 'nrkGameCard'; card.className = 'gm-card new-card';
      card.innerHTML = '<span class="gm-badge">جديد</span><span class="gm-ic">✨</span><div class="gm-nm">كنز المسلم الصغير</div><div class="gm-dsc">موسوعة معرفة مبسطة + 9 ألعاب تعليمية جديدة</div>' +
        '<div class="gm-diff-dots"><span class="gm-diff-dot on"></span><span class="gm-diff-dot on"></span><span class="gm-diff-dot on"></span></div>';
      card.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openHub(); });
      gl.insertBefore(card, gl.firstChild);
    }
    extendArena();
  }

  function boot() {
    try {
      injectCSS();
      addLaunchers();
      document.addEventListener('keydown', function (e) {
        if (e && e.key === 'Escape' && ov && ov.classList.contains('on')) closeHub();
      });
    } catch (e) {
      try { console.warn('[NRK] boot', e && e.message); } catch (_e) {}
    }
  }

  window.NRK = {
    open: openHub, close: closeHub, state: ST, data: D, games: G,
    _launch: launch, _finish: finishGame
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
