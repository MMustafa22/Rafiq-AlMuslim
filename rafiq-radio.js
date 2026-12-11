/* رفيق المسلم — إذاعة القرآن الكريم من القاهرة (بث مباشر)
   المصدر: البث الرسمي لإذاعة القرآن الكريم المصرية (misrquran.gov.eg). */
(function () {
  'use strict';
  if (window.rfqQuranRadio) return;

  var HLS_URL = 'https://service.webvideocore.net/CL1olYogIrDWvwqiIKK7eCxOS4PStqG9DuEjAr2ZjZQtvS3d4y9r0cvRhvS17SGN/a_7a4vuubc6mo8.m3u8';
  var MP3_FALLBACK = 'https://stream.radiojar.com/8s5u5tpdtwzuv';
  var HLS_LIB = './hls.min.js?v=1';
  var SOURCE = 'https://misrquran.gov.eg/';

  var audio = null, hls = null, playing = false, sleepTimer = null;

  var CSS =
    '.home-tile.t-radio{--tile-c:rgba(52,211,153,.7);--tile-bg:rgba(52,211,153,.14);--tile-glow:rgba(52,211,153,.5);border-color:rgba(52,211,153,.36);background:linear-gradient(165deg,rgba(52,211,153,.13),var(--bg-glass) 62%)}' +
    '.home-tile.t-radio .ht-label{color:#6ee7b7;font-weight:800}' +
    'html[data-rafiq-theme="light"] .home-tile.t-radio .ht-label{color:#0b7355!important}' +
    '#radioPage{padding-bottom:44px}' +
    '.rd-page-wrap{max-width:820px;margin:0 auto;padding:16px 14px 28px;direction:rtl}' +
    '.rd-page-head{text-align:center;border-radius:22px;padding:22px 18px;background:linear-gradient(150deg,rgba(16,73,58,.96),rgba(10,30,44,.97));border:1px solid rgba(212,175,55,.34);color:#f7edd3;box-shadow:0 14px 34px rgba(0,0,0,.18)}' +
    '.rd-page-head .rph-em{font-size:2rem}' +
    '.rd-page-head h1{font-family:Tajawal,sans-serif;font-size:1.5rem;margin:6px 0;color:#f1d18a}' +
    '.rd-page-head p{margin:4px auto;font-size:.85rem;line-height:1.8;max-width:520px;color:#dfe7ef}' +
    '.rd-live{margin:14px 0;border-radius:20px;padding:18px;background:var(--rfq-paper,#0d1a2b);border:1px solid rgba(52,211,153,.32);box-shadow:0 8px 24px rgba(0,0,0,.14);text-align:center;color:var(--rfq-ink,#e8eef7)}' +
    '.rd-status{display:inline-flex;align-items:center;gap:7px;font:800 .78rem Tajawal,sans-serif;color:#0f6b4f;background:rgba(16,185,129,.14);border:1px solid rgba(16,185,129,.34);padding:5px 12px;border-radius:999px}' +
    '.rd-status b{width:8px;height:8px;border-radius:50%;background:#10b981;display:inline-block;animation:rphPulse 1.6s infinite}' +
    '@keyframes rphPulse{50%{opacity:.25}}' +
    '.rd-title{font:900 1.15rem Tajawal,sans-serif;margin:12px 0 3px;color:var(--rfq-ink,#f5e7c1)}' +
    '.rd-sub{font-size:.82rem;color:var(--text-secondary,#93a4ba)}' +
    '.rd-play{width:96px;height:96px;border-radius:50%;margin:16px auto 8px;display:grid;place-items:center;font-size:2.2rem;cursor:pointer;border:0;color:#07261c;background:radial-gradient(circle at 32% 26%,#b9f7dd,#34d399 62%,#0f9f74);box-shadow:0 12px 30px rgba(16,185,129,.35)}' +
    '.rd-play:active{transform:scale(.96)}' +
    '.rd-play.on{background:radial-gradient(circle at 32% 26%,#ffd9cf,#f87171 62%,#dc2626);color:#3a0a0a;box-shadow:0 12px 30px rgba(220,38,38,.3)}' +
    '.rd-vol{display:flex;align-items:center;gap:10px;margin:14px auto 4px;max-width:340px}' +
    '.rd-vol input{flex:1;accent-color:#10b981}' +
    '.rd-eq{display:flex;justify-content:center;align-items:flex-end;gap:4px;height:26px;margin:6px 0}' +
    '.rd-eq i{width:4px;border-radius:3px;background:linear-gradient(180deg,#34d399,#0f9f74);height:6px;opacity:.35}' +
    '.rd-live.on .rd-eq i{opacity:1;animation:rphEq 1s ease-in-out infinite}' +
    '.rd-eq i:nth-child(2){animation-delay:.12s}.rd-eq i:nth-child(3){animation-delay:.24s}.rd-eq i:nth-child(4){animation-delay:.36s}.rd-eq i:nth-child(5){animation-delay:.48s}' +
    '@keyframes rphEq{50%{height:22px}}' +
    '.rd-sleep{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin-top:10px}' +
    '.rd-sleep button{border-radius:999px;border:1px solid rgba(52,211,153,.4);background:rgba(52,211,153,.12);color:#0f6b4f;font:800 .76rem Tajawal,sans-serif;padding:7px 13px;cursor:pointer}' +
    '.rd-sleep button.on{background:#10b981;color:#062a1e;border-color:transparent}' +
    '.rd-note{margin-top:13px;border-radius:14px;padding:11px 13px;font-size:.76rem;line-height:1.8;background:rgba(251,191,36,.10);border:1px solid rgba(251,191,36,.28);color:#6b5a3a;text-align:right}' +
    '.rd-note a{color:#0f7d5b;font-weight:800}' +
    '@media (min-width:900px){.rd-play{width:108px;height:108px;font-size:2.5rem}}';

  function injectCss() {
    if (document.getElementById('rfqRadioCss')) return;
    var st = document.createElement('style');
    st.id = 'rfqRadioCss'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function el(id) { return document.getElementById(id); }

  function setStatus(on, text) {
    var box = el('rdLive'); if (box) box.classList.toggle('on', on);
    var st = el('rdStatusText'); if (st) st.textContent = text;
    var btn = el('rdPlay'); if (btn) { btn.classList.toggle('on', on); btn.textContent = on ? '⏸' : '▶'; }
  }

  function stopSleep() {
    if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; }
    var b = document.querySelectorAll('.rd-sleep button');
    for (var i = 0; i < b.length; i++) b[i].classList.remove('on');
  }


  function ensureAudio() {
    if (audio) return audio;
    audio = new Audio();
    audio.preload = 'none';
    audio.addEventListener('playing', function () { playing = true; setStatus(true, 'على الهواء مباشرة'); });
    audio.addEventListener('waiting', function () { if (playing) setStatus(true, 'جارٍ التحميل…'); });
    return audio;
  }

  function loadHlsLib() {
    return new Promise(function (resolve) {
      if (window.Hls) return resolve(window.Hls);
      var sc = document.createElement('script');
      sc.src = HLS_LIB;
      sc.onload = function () { resolve(window.Hls || null); };
      sc.onerror = function () { resolve(null); };
      document.head.appendChild(sc);
    });
  }

  function startHls(Hls) {
    var a = ensureAudio();
    try {
      hls = new Hls({ liveDurationInfinity: true, enableWorker: true });
      hls.loadSource(HLS_URL);
      hls.attachMedia(a);
      hls.on(Hls.Events.MANIFEST_PARSED, function () {
        a.play().then(function () { playing = true; })
          .catch(function () { setStatus(false, 'اضغط زر التشغيل مرة أخرى لبدء البث'); });
      });
      hls.on(Hls.Events.ERROR, function (ev, data) {
        if (data && data.fatal) {
          try { hls.destroy(); } catch (e) {}
          hls = null;
          startMp3();
        }
      });
    } catch (e) { startMp3(); }
  }

  function startNativeHls() {
    var a = ensureAudio();
    a.src = HLS_URL;
    return a.play().then(function () { playing = true; })
      .catch(function () { setStatus(false, 'اضغط زر التشغيل مرة أخرى لبدء البث'); });
  }

  function startMp3() {
    var a = ensureAudio();
    a.src = MP3_FALLBACK;
    a.play().then(function () { playing = true; })
      .catch(function () { setStatus(false, 'تعذّر التشغيل — تأكد من الإنترنت وجرّب تاني'); });
  }

  function stop() {
    playing = false;
    if (hls) { try { hls.destroy(); } catch (e) {} hls = null; }
    if (audio) { try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) {} }
    stopSleep();
    setStatus(false, 'جاهز للتشغيل');
  }

  function play() {
    if (playing) { stop(); return; }
    setStatus(false, 'جارٍ الاتصال بالإذاعة…');
    var a = ensureAudio();
    if (typeof a.canPlayType === 'function' && a.canPlayType('application/vnd.apple.mpegurl')) {
      startNativeHls(); return;
    }
    loadHlsLib().then(function (Hls) {
      if (Hls && Hls.isSupported()) startHls(Hls);
      else startMp3();
    });
  }

  function build() {
    if (document.getElementById('radioPage')) return;
    injectCss();
    var p = document.createElement('section');
    p.id = 'radioPage'; p.className = 'container page';
    p.innerHTML =
      '<div class="rd-page-wrap">' +
      '<div style="margin-bottom:10px"><button class="btn-home" id="rdBack">← الرئيسية</button></div>' +
      '<header class="rd-page-head"><div class="rph-em">📻</div><h1>إذاعة القرآن الكريم من القاهرة</h1>' +
      '<p>بث مباشر على مدار الساعة — تلاوات وبرامج إذاعة القرآن الكريم المصرية.</p></header>' +
      '<div class="rd-live" id="rdLive">' +
      '<span class="rd-status"><b></b><span id="rdStatusText">جاهز للتشغيل</span></span>' +
      '<div class="rd-title">القرآن الكريم — بث مباشر</div>' +
      '<div class="rd-sub">اضغط زر التشغيل للاستماع</div>' +
      '<div class="rd-eq"><i></i><i></i><i></i><i></i><i></i></div>' +
      '<button class="rd-play" id="rdPlay" type="button" aria-label="تشغيل الإذاعة">▶</button>' +
      '<div class="rd-vol"><span>🔉</span><input id="rdVol" type="range" min="10" max="100" step="5" value="85" aria-label="مستوى الصوت"><span>🔊</span></div>' +
      '<div class="rd-sleep"><button type="button" data-min="15">⏱ 15 دقيقة</button><button type="button" data-min="30">⏱ 30 دقيقة</button><button type="button" data-min="60">⏱ 60 دقيقة</button><button type="button" data-min="0">إيقاف المؤقت</button></div>' +
      '<div class="rd-note">📡 البث يحتاج اتصالًا بالإنترنت. الصوت من البث الرسمي لإذاعة القرآن الكريم المصرية. المصدر: <a href="' + SOURCE + '" target="_blank" rel="noopener">misrquran.gov.eg</a></div>' +
      '</div></div>';
    document.body.appendChild(p);

    el('rdBack').addEventListener('click', function () { stop(); try { shPg('mainApp'); } catch (e) {} });
    el('rdPlay').addEventListener('click', play);
    el('rdVol').addEventListener('input', function () { if (audio) audio.volume = Number(this.value) / 100; });
    var btns = p.querySelectorAll('.rd-sleep button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        stopSleep();
        var m = Number(this.getAttribute('data-min'));
        if (!m) return;
        this.classList.add('on');
        sleepTimer = setTimeout(function () { stop(); setStatus(false, 'انتهى مؤقت النوم'); }, m * 60000);
      });
    }
  }

  function open() {
    build();
    try { document.querySelectorAll('.page.active').forEach(function (x) { x.classList.remove('active'); }); } catch (e) {}
    el('radioPage').classList.add('active');
    try { if (typeof rafiqHubHide === 'function') rafiqHubHide(); } catch (e) {}
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) {}
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#btnQuranRadio') : null;
    if (!t) return;
    e.preventDefault();
    open();
  }, false);

  window.rfqQuranRadio = { open: open, stop: stop };
})();
