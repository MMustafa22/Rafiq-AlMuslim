/* رفيق المسلم — إذاعة القرآن الكريم: بث مباشر لإذاعات القرآن في الدول
   مصر أولًا ثم باقي الدول. يدعم HLS و MP3. */
(function () {
  'use strict';
  if (window.rfqQuranRadio) return;

  var STATIONS = [
    { c: 'مصر', f: '🇪🇬', n: 'إذاعة القرآن الكريم من القاهرة', u: 'https://stream.radiojar.com/8s5u5tpdtwzuv', src: 'https://misrquran.gov.eg/' },
    { c: 'السعودية', f: '🇸🇦', n: 'إذاعة القرآن الكريم من السعودية', u: 'https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/chunks.m3u8', h: 1 },
    { c: 'الإمارات', f: '🇦🇪', n: 'إذاعة القرآن الكريم من الشارقة', u: 'https://l3.itworkscdn.net/smcquranlive/quranradiolive/icecast.audio' },
    { c: 'الإمارات', f: '🇦🇪', n: 'إذاعة القرآن الكريم من دبي', u: 'https://uk5.internet-radio.com/proxy/dubaiholyquran?mp=/stream' },
    { c: 'الإمارات', f: '🇦🇪', n: 'إذاعة القرآن الكريم من أبوظبي', u: 'https://admn-radio-cdn-lb.starzplayarabia.com/out/v1/admn_radio_enc/quran/quran_hls_nd/index_quranfm_audio_enc_ara.m3u8', h: 1 },
    { c: 'الكويت', f: '🇰🇼', n: 'إذاعة القرآن الكريم من الكويت', u: 'https://kwtkrdota.cdn.mangomolo.com/qrrdo/qrrdo.stream_aac/chunklist.m3u8', h: 1 },
    { c: 'قطر', f: '🇶🇦', n: 'إذاعة القرآن الكريم من قطر', u: 'https://live.kwikmotion.com/qmcquranradiolive/quranradio/playlist.m3u8', h: 1 },
    { c: 'البحرين', f: '🇧🇭', n: 'إذاعة القرآن الكريم من البحرين', u: 'https://5c7b683162943.streamlock.net/live/ngrp:radio-106-1_all/chunklist_w949177482_b981072.m3u8', h: 1 },
    { c: 'عُمان', f: '🇴🇲', n: 'إذاعة القرآن الكريم من عُمان', u: 'https://partwota.cdn.mgmlcdn.com/quranrdoorg/quranrdo.stream_aac/chunklist.m3u8', h: 1 },
    { c: 'الأردن', f: '🇯🇴', n: 'إذاعة القرآن الكريم الأردنية', u: 'https://jrtv-live.ercdn.net/jrradio/quranradio.m3u8', h: 1 },
    { c: 'الأردن', f: '🇯🇴', n: 'إذاعة حياة الدينية', u: 'https://dc1.serverse.com/proxy/kjxwtpdt/stream' },
    { c: 'فلسطين', f: '🇵🇸', n: 'إذاعة القرآن الكريم من نابلس', u: 'https://streaming.zaytonatube.com:8081/holyquran/holyquran/tracks-v1a1/mono.ts.m3u8', h: 1 },
    { c: 'الجزائر', f: '🇩🇿', n: 'إذاعة القرآن الكريم من الجزائر', u: 'https://webradio1.tda.dz:8001/Coran_64K.mp3' },
    { c: 'تونس', f: '🇹🇳', n: 'إذاعة القرآن الكريم من تونس', u: 'https://live.radioquran.tn/live' },
    { c: 'المغرب', f: '🇲🇦', n: 'إذاعة القرآن الكريم من المغرب', u: 'https://asmaki.ma:8000/radio.mp3' },
    { c: 'ليبيا', f: '🇱🇾', n: 'إذاعة المنير من طرابلس', u: 'https://live.munir.ly/proxy/almunirtip/stream' },
    { c: 'لبنان', f: '🇱🇧', n: 'إذاعة القرآن الكريم من لبنان 93.3', u: 'https://audio.osina.cloud:7987/stream' },
    { c: 'تركيا', f: '🇹🇷', n: 'راديو القرآن التركي — Radyo Kuran', u: 'https://anadolu.liderhost.com.tr:8555/stream' },
    { c: 'باكستان', f: '🇵🇰', n: 'إذاعة القرآن الكريم الباكستانية', u: 'https://whmsonic.radio.gov.pk:7002/stream?type=http' },
    { c: 'جنوب أفريقيا', f: '🇿🇦', n: 'إذاعة الحسنى للقرآن الكريم', u: 'https://stream.zeno.fm/pyc8kax6f2zuv' }
  ];
  var HLS_LIB = './hls.min.js?v=1';

  /* روابط بديلة لنفس الإذاعة — المشغل ينتقل إليها تلقائيًا لو الرابط الأساسي فشل */
  var ALT = {
    'إذاعة القرآن الكريم من القاهرة': ['https://n0d.radiojar.com/8s5u5tpdtwzuv', 'https://service.webvideocore.net/CL1olYogIrDWvwqiIKK7eCxOS4PStqG9DuEjAr2ZjZQtvS3d4y9r0cvRhvS17SGN/a_7a4vuubc6mo8.m3u8'],
    'إذاعة القرآن الكريم من السعودية': ['https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/playlist.m3u8', 'https://radio.trtel.vip/'],
    'إذاعة القرآن الكريم من قطر': ['https://live.kwikmotion.com/qmcquranradiolive/quranradio/chunks.m3u8'],
    'إذاعة القرآن الكريم من البحرين': ['https://5c7b683162943.streamlock.net/live/ngrp:radio-106-1_all/playlist.m3u8'],
    'إذاعة القرآن الكريم من عُمان': ['https://partwota.cdn.mgmlcdn.com/quranrdoorg/quranrdo.stream_aac/playlist.m3u8'],
    'إذاعة القرآن الكريم الأردنية': ['https://dc1.serverse.com/proxy/kjxwtpdt/stream'],
    'إذاعة القرآن الكريم من نابلس': ['https://streaming.zaytonatube.com:8081/holyquran/holyquran/tracks-a1/mono.m3u8'],
    'إذاعة المنير من طرابلس': ['https://live.munir.ly/proxy/almunir/stream'],
    'راديو القرآن التركي — Radyo Kuran': ['https://anadolu.liderhost.com.tr:10995/;'],
    'إذاعة القرآن الكريم الباكستانية': ['https://whmsonic.radio.gov.pk:7002/;']
  };
  var FAV_KEY = 'rfq_radio_fav_v1', LAST_KEY = 'rfq_radio_last_v1';

  var HEALTH_KEY = 'rfq_radio_health_v1';
  function loadHealth() { try { var o = JSON.parse(lsGet(HEALTH_KEY) || 'null'); return o && typeof o === 'object' && Array.isArray(o.bad) ? o : { t: 0, bad: [] }; } catch (e) { return { t: 0, bad: [] }; } }
  function saveHealth(o) { try { lsSet(HEALTH_KEY, JSON.stringify(o)); } catch (e) {} }
  function isBad(name) { return loadHealth().bad.indexOf(name) > -1; }
  function setBad(name, bad) {
    if (!name) return;
    var h = loadHealth(), i = h.bad.indexOf(name);
    if (bad && i < 0) h.bad.push(name); else if (!bad && i > -1) h.bad.splice(i, 1);
    saveHealth(h);
  }
  function abortHealthProbes() {
    probeGen++;
    healthChecking = false;
    if (healthTimer) { clearTimeout(healthTimer); healthTimer = 0; }
    var list = probeCtl.slice(); probeCtl = [];
    list.forEach(function (c) { try { c.abort(); } catch (e) {} });
  }
  function probeUrl(u) {
    return new Promise(function (resolve) {
      var ctl = typeof AbortController === 'function' ? new AbortController() : null;
      if (ctl) probeCtl.push(ctl);
      var done = false;
      var timer = setTimeout(function () { finish(false); }, 6000);
      function finish(v) {
        if (done) return; done = true; clearTimeout(timer);
        if (ctl) { var i = probeCtl.indexOf(ctl); if (i > -1) probeCtl.splice(i, 1); try { ctl.abort(); } catch (e) {} }
        resolve(v);
      }
      try {
        fetch(u, { method: 'HEAD', mode: 'no-cors', cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function () { finish(true); }, function () { finish(false); });
      } catch (e) { finish(false); }
    });
  }
  function checkSources(manual) {
    if (healthChecking) return Promise.resolve();
    if (navigator.onLine === false) { if (manual) { try { alert('مفيش اتصال بالإنترنت حاليًا.'); } catch (e) {} } return Promise.resolve(); }
    if (!manual && document.hidden) return Promise.resolve();
    healthChecking = true;
    var my = ++probeGen;
    var stEl = document.getElementById('rdHealth');
    if (stEl) stEl.textContent = '⏳ جارٍ فحص روابط الإذاعات…';
    return Promise.all(STATIONS.map(function (st) {
      var us = urlsOf(st);
      return Promise.all(us.map(function (u) { return probeUrl(u); })).then(function (rs) { return { name: st.n, ok: rs.some(Boolean) }; });
    })).then(function (list) {
      if (my !== probeGen) return;
      healthChecking = false;
      var bad = list.filter(function (x) { return !x.ok; }).map(function (x) { return x.name; });
      saveHealth({ t: Date.now(), bad: bad });
      renderHealth();
      var onC = document.querySelector('.rd-country.on');
      renderStations(onC ? onC.getAttribute('data-c') : (STATIONS[0] ? STATIONS[0].c : ''));
      if (manual) { try { alert(bad.length ? ('تعذّر الوصول لـ ' + bad.length + ' إذاعة من ' + list.length + '. عليها علامة ⚠ في القائمة، وجرّب إذاعة تانية.').replace('⚠', '!') : ('كل روابط الإذاعات (' + list.length + ') تم الوصول لها بنجاح.')); } catch (e) {} }
    }).catch(function () { if (my === probeGen) healthChecking = false; });
  }
  function renderHealth() {
    var box = document.getElementById('rdHealth'); if (!box) return;
    var h = loadHealth();
    var btnStyle = 'border-radius:999px;border:1px solid rgba(52,211,153,.5);background:rgba(52,211,153,.16);color:#b8f5dc;font:800 .74rem Tajawal,sans-serif;padding:6px 11px;cursor:pointer';
    if (!h.t) {
      box.innerHTML = '<span>لسه ما اتعملش فحص لروابط الإذاعات.</span><button type="button" class="rd-hbtn" id="rdHealthCheck" style="' + btnStyle + '">🔄 افحص الروابط</button>';
    } else {
      var when = new Date(h.t);
      var tm = ('0' + when.getHours()).slice(-2) + ':' + ('0' + when.getMinutes()).slice(-2);
      box.innerHTML = '<span>' + (h.bad.length ? ('⚠ ' + h.bad.length + ' إذاعة تعذّر الوصول لها حسب آخر فحص (' + tm + ').') : ('✓ كل الروابط شغالة حسب آخر فحص (' + tm + ').')) + '</span><button type="button" class="rd-hbtn" id="rdHealthCheck" style="' + btnStyle + '">🔄 افحص تاني</button>';
    }
  }

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function favs() { try { var a = JSON.parse(lsGet(FAV_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function isFav(name) { return favs().indexOf(name) > -1; }
  function toggleFav(name) {
    var a = favs(), i = a.indexOf(name);
    if (i > -1) a.splice(i, 1); else a.push(name);
    lsSet(FAV_KEY, JSON.stringify(a));
  }
  function lastPlayed() {
    try { var o = JSON.parse(lsGet(LAST_KEY) || 'null'); return o && STATIONS[o.i] ? o : null; } catch (e) { return null; }
  }
  function urlsOf(st) {
    var list = [st.u].concat(ALT[st.n] || []);
    var out = [];
    list.forEach(function (u) { if (u && out.indexOf(u) < 0) out.push(u); });
    return out;
  }

  var audio = null, hls = null, playing = false, connecting = false, sleepTimer = null, current = 0;
  var tryTimer = null, watchdogTimer = null, connectTimer = null, gen = 0, fails = 0, lastFailAt = 0;
  var wanted = false, everOk = false, retryN = 0, retryTimer = null;
  var probeCtl = [], probeGen = 0, healthTimer = 0, healthChecking = false;
  var lastProgressAt = 0, lastCurrentTime = -1, recovering = false, tearingDown = false, ignorePauseUntil = 0;
  var CONNECT_MS = 11000, HARD_CONNECT_MS = 36000, MAX_FAILS = 10;

  var CSS =
    '.home-tile.t-radio{--tile-c:rgba(52,211,153,.7);--tile-bg:rgba(52,211,153,.14);--tile-glow:rgba(52,211,153,.5);border-color:rgba(52,211,153,.36);background:linear-gradient(165deg,rgba(52,211,153,.13),var(--bg-glass) 62%)}' +
    '.home-tile.t-radio .ht-label{color:#6ee7b7;font-weight:800}' +
    'html[data-rafiq-theme="light"] .home-tile.t-radio .ht-label{color:#0b7355!important}' +
    '#radioPage{padding-bottom:44px}' +
    /* زر «الرئيسية»: واضح في الوضع الليلي والنهاري (كان ذهبيًا باهتًا على خلفية داكنة) */
    '#radioPage .btn-home{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:0 18px;border-radius:12px;' +
    "font:800 .9rem Tajawal,sans-serif;background:#fffdf5!important;border:1px solid rgba(163,120,19,.55)!important;color:#7a5010!important;" +
    'box-shadow:0 2px 8px rgba(120,88,23,.12)}' +
    '#radioPage .btn-home:hover{background:#fff5dd!important;border-color:#a37813!important;color:#5d3f00!important}' +
    'html[data-rafiq-theme="dark"] #radioPage .btn-home{background:rgba(12,34,48,.94)!important;border-color:rgba(212,175,55,.75)!important;color:#f6dc9a!important;box-shadow:0 2px 12px rgba(0,0,0,.4)!important}' +
    'html[data-rafiq-theme="dark"] #radioPage .btn-home:hover{background:rgba(22,60,80,.98)!important;border-color:#e6c766!important;color:#fff6dc!important}' +
    '.rd-page-wrap{max-width:860px;margin:0 auto;padding:16px 14px 28px;direction:rtl}' +
    '.rd-page-head{text-align:center;border-radius:22px;padding:22px 18px;background:linear-gradient(150deg,rgba(16,73,58,.96),rgba(10,30,44,.97));border:1px solid rgba(212,175,55,.34);color:#f7edd3;box-shadow:0 14px 34px rgba(0,0,0,.18)}' +
    '.rd-page-head .rph-em{font-size:2rem}' +
    '.rd-page-head h1{font-family:Tajawal,sans-serif;font-size:1.5rem;margin:6px 0;color:#f1d18a}' +
    '.rd-page-head p{margin:4px auto;font-size:.9rem;line-height:1.8;max-width:560px;color:#eaf2f8}' +
    '.rd-pick{margin:14px 0;border-radius:20px;padding:16px;background:var(--rfq-paper,#0d1a2b);border:1px solid rgba(52,211,153,.32);box-shadow:0 8px 24px rgba(0,0,0,.14);color:var(--rfq-ink,#eaf1f8)}' +
    '.rd-pick h3{margin:0 0 10px;font:900 .95rem Tajawal,sans-serif;color:#f5e7c1!important}' +
    '.rd-countries{display:flex;flex-wrap:wrap;gap:8px;padding:2px 0 10px}' +
    '.rd-country{flex:none;border-radius:999px;border:1px solid rgba(52,211,153,.55);background:rgba(52,211,153,.16);color:#b8f5dc;font:800 .8rem Tajawal,sans-serif;padding:9px 14px;cursor:pointer;white-space:nowrap}' +
    '.rd-country:hover{background:rgba(52,211,153,.26);border-color:rgba(52,211,153,.8)}' +
    '.rd-country.on{background:linear-gradient(135deg,#4ade80,#10b981);color:#03251a;border-color:transparent}' +
    '.rd-stations{display:grid;gap:8px;margin-top:4px}' +
    '.rd-station{display:flex;align-items:center;gap:10px;width:100%;text-align:right;border-radius:14px;border:1px solid rgba(148,163,184,.28);background:rgba(255,255,255,.04);color:#eaf2f8!important;font:800 .86rem Tajawal,sans-serif;padding:12px 13px;cursor:pointer}' +
    '.rd-station small{opacity:.8;font-weight:700;font-size:.72rem}' +
    '.rd-station i{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:rgba(52,211,153,.18);color:#b8f5dc;font-style:normal}' +
    '.rd-station.on{border-color:rgba(52,211,153,.6);background:rgba(52,211,153,.12)}' +
    '.rd-live{margin:12px 0 0;border-radius:20px;padding:18px;background:var(--rfq-paper,#0d1a2b);border:1px solid rgba(52,211,153,.32);box-shadow:0 8px 24px rgba(0,0,0,.14);text-align:center;color:var(--rfq-ink,#eaf1f8)}' +
    '.rd-status{display:inline-flex;align-items:center;gap:7px;font:800 .8rem Tajawal,sans-serif;color:#b8f5dc;background:rgba(16,185,129,.2);border:1px solid rgba(16,185,129,.5);padding:5px 12px;border-radius:999px}' +
    '.rd-status b{width:8px;height:8px;border-radius:50%;background:#10b981;display:inline-block;animation:rphPulse 1.6s infinite}' +
    '@keyframes rphPulse{50%{opacity:.25}}' +
    '.rd-title{font:900 1.1rem Tajawal,sans-serif;margin:12px 0 3px;color:#f5e7c1!important}' +
    '.rd-sub{font-size:.85rem;color:#b6c6d6!important}' +
    '.rd-play{width:92px;height:92px;border-radius:50%;margin:14px auto 6px;display:grid;place-items:center;font-size:2.1rem;cursor:pointer;border:0;color:#07261c;background:radial-gradient(circle at 32% 26%,#b9f7dd,#34d399 62%,#0f9f74);box-shadow:0 12px 30px rgba(16,185,129,.35)}' +
    '.rd-play:active{transform:scale(.96)}' +
    '.rd-play.on{background:radial-gradient(circle at 32% 26%,#ffd9cf,#f87171 62%,#dc2626);color:#3a0a0a;box-shadow:0 12px 30px rgba(220,38,38,.3)}' +
    '.rd-vol{display:flex;align-items:center;gap:10px;margin:12px auto 4px;max-width:340px}' +
    '.rd-vol input{flex:1;accent-color:#10b981}' +
    '.rd-eq{display:flex;justify-content:center;align-items:flex-end;gap:4px;height:24px;margin:4px 0}' +
    '.rd-eq i{width:4px;border-radius:3px;background:linear-gradient(180deg,#34d399,#0f9f74);height:6px;opacity:.35}' +
    '.rd-live.on .rd-eq i{opacity:1;animation:rphEq 1s ease-in-out infinite}' +
    '.rd-eq i:nth-child(2){animation-delay:.12s}.rd-eq i:nth-child(3){animation-delay:.24s}.rd-eq i:nth-child(4){animation-delay:.36s}.rd-eq i:nth-child(5){animation-delay:.48s}' +
    '@keyframes rphEq{50%{height:20px}}' +
    '.rd-sleep{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin-top:10px}' +
    '.rd-sleep button{border-radius:999px;border:1px solid rgba(52,211,153,.5);background:rgba(52,211,153,.16);color:#b8f5dc;font:800 .78rem Tajawal,sans-serif;padding:8px 13px;cursor:pointer}' +
    '.rd-sleep button.on{background:#10b981;color:#03251a;border-color:transparent}' +
    'html[data-rafiq-theme="light"] .rd-page-head{background:linear-gradient(150deg,#eef8f2,#fffdf8 70%);color:#2b2115;border-color:rgba(163,120,19,.28)}' +
    'html[data-rafiq-theme="light"] .rd-page-head h1{color:#0f6b4f}' +
    'html[data-rafiq-theme="light"] .rd-page-head p{color:#3f5a4d}' +
    'html[data-rafiq-theme="light"] .rd-pick,html[data-rafiq-theme="light"] .rd-live{background:#fffdf8;border-color:rgba(163,120,19,.24);box-shadow:0 8px 24px rgba(120,88,23,.08)}' +
    'html[data-rafiq-theme="light"] .rd-pick h3,html[data-rafiq-theme="light"] .rd-title{color:#8a6408!important}' +
    'html[data-rafiq-theme="light"] .rd-sub{color:#6b5a3e!important}' +
    'html[data-rafiq-theme="light"] .rd-country{color:#0d6b50;border-color:rgba(15,125,91,.4);background:rgba(15,125,91,.09)}' +
    'html[data-rafiq-theme="light"] .rd-country.on{color:#04281c;background:linear-gradient(135deg,#34d399,#10b981);border-color:transparent}' +
    'html[data-rafiq-theme="light"] .rd-station{background:#fbf7ef;border-color:rgba(163,120,19,.22);color:#2b2115!important}' +
    'html[data-rafiq-theme="light"] .rd-station.on{background:rgba(15,125,91,.10);border-color:rgba(15,125,91,.45)}' +
    'html[data-rafiq-theme="light"] .rd-station i{background:rgba(15,125,91,.12);color:#0f6b4f}' +
    'html[data-rafiq-theme="light"] .rd-sleep button{color:#0d6b50;border-color:rgba(15,125,91,.4);background:rgba(15,125,91,.09)}' +
    'html[data-rafiq-theme="light"] .rd-sleep button.on{background:#10b981;color:#04281c}' +
    'html[data-rafiq-theme="light"] .rd-status{color:#0d6b50;background:rgba(16,185,129,.14);border-color:rgba(15,125,91,.4)}' +
    'html[data-rafiq-theme="light"] .rd-station i{color:#0d6b50}' +
    '.rd-fav{flex:none;width:34px;height:34px;display:grid;place-items:center;border-radius:50%;background:rgba(148,163,184,.14);border:1px solid rgba(148,163,184,.3);color:#cbd5e1;font-size:1rem;font-style:normal;cursor:pointer}' +
    '.rd-fav.on{background:rgba(251,191,36,.18);border-color:rgba(251,191,36,.6);color:#fbbf24}' +
    '.rd-last{display:none;align-items:center;gap:8px;justify-content:center;flex-wrap:wrap;margin:0 0 10px;padding:9px 12px;border-radius:12px;background:rgba(52,211,153,.1);border:1px solid rgba(52,211,153,.32);font:700 .78rem Tajawal,sans-serif;color:#b8f5dc}' +
    '.rd-resume{padding:7px 12px;border-radius:10px;border:1px solid rgba(52,211,153,.5);background:rgba(52,211,153,.18);color:#eafff7;font:800 .76rem Tajawal,sans-serif;cursor:pointer}' +
    '.rd-empty{padding:14px;border-radius:12px;border:1px dashed rgba(148,163,184,.3);color:#93a4ba;font:700 .8rem Tajawal,sans-serif;text-align:center;line-height:1.8}' +
    'html[data-rafiq-theme="light"] .rd-fav{background:rgba(201,162,39,.1);border-color:rgba(163,120,19,.28);color:#8a6408}' +
    'html[data-rafiq-theme="light"] .rd-fav.on{background:rgba(201,162,39,.2);border-color:rgba(163,120,19,.55);color:#8a6408}' +
    'html[data-rafiq-theme="light"] .rd-last{background:rgba(15,125,91,.08);border-color:rgba(15,125,91,.3);color:#0f6b4f}' +
    'html[data-rafiq-theme="light"] .rd-resume{background:rgba(15,125,91,.12);border-color:rgba(15,125,91,.4);color:#0d6b50}' +
    'html[data-rafiq-theme="light"] .rd-empty{color:#6b5a3e;border-color:rgba(163,120,19,.3)}' +
    'html[data-rafiq-theme="light"] .rd-country.fav{background:rgba(201,162,39,.12);border-color:rgba(163,120,19,.4);color:#8a6408}' +
    '@media (min-width:900px){.rd-play{width:104px;height:104px;font-size:2.4rem}}';

  function injectCss() {
    if (document.getElementById('rfqRadioCss')) return;
    var st = document.createElement('style');
    st.id = 'rfqRadioCss'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function el(id) { return document.getElementById(id); }

  function setStatus(on, text) {
    try { if (navigator.mediaSession) navigator.mediaSession.playbackState = on ? 'playing' : 'paused'; } catch (e) {}
    var box = el('rdLive'); if (box) box.classList.toggle('on', on);
    var st = el('rdStatusText'); if (st) st.textContent = text;
    var btn = el('rdPlay'); if (btn) { btn.classList.toggle('on', on); btn.textContent = on ? '⏸' : '▶'; }
  }

  function stopSleep() {
    if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; }
    var b = document.querySelectorAll('.rd-sleep button');
    for (var i = 0; i < b.length; i++) b[i].classList.remove('on');
  }

  function setMeta() {
    try {
      if (!navigator.mediaSession || typeof MediaMetadata !== 'function') return;
      var st = STATIONS[current] || {};
      navigator.mediaSession.metadata = new MediaMetadata({
        title: String(st.n || 'إذاعة رفيق المسلم'),
        artist: String((st.c ? st.c + ' — ' : '') + 'بث مباشر'),
        album: 'إذاعات القرآن الكريم'
      });
    } catch (e) {}
  }

  var msBound = false;
  function bindMediaSession() {
    if (msBound) return;
    msBound = true;
    try {
      if (navigator.mediaSession) {
        navigator.mediaSession.setActionHandler('play', function () { if (!playing && !connecting) startStation(current); });
        navigator.mediaSession.setActionHandler('pause', function () { stop(); });
        navigator.mediaSession.setActionHandler('stop', function () { stop(); });
      }
    } catch (e) {}
  }

  /* التخلص من عنصر صوت قديم تماماً حتى لا تؤثر أحداثه المتأخرة (خاصة بعد فشل HLS) في المحاولة الجديدة */
  function abandonAudio(a) {
    if (!a) return;
    /* نفس عنصر الصوت يعاد استخدامه: العنصر الجديد يُرفض تشغيله والشاشة مقفولة */
    try { a.onerror = null; } catch (e) {}
    try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) {}
  }

  function ensureAudio() {
    bindMediaSession();
    if (audio) return audio;
    var a = new Audio();
    a.preload = 'auto';
    var vol = el('rdVol');
    if (vol) { try { a.volume = Number(vol.value) / 100; } catch (e) {} }
    a.addEventListener('playing', function () {
      if (audio !== a) return;
      playing = true; connecting = false; recovering = false; fails = 0; everOk = true; retryN = 0; try { setBad(STATIONS[current] && STATIONS[current].n, false); } catch (e) {}
      lastProgressAt = Date.now(); clearTry(); clearConnect();
      setStatus(true, 'على الهواء مباشرة');
      setMeta();
      try { if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing'; } catch (e) {}
    });
    a.addEventListener('error', function () { if (audio === a && playing && !tearingDown) scheduleFail('error'); });
    a.addEventListener('ended', function () { if (audio === a && playing && !tearingDown) scheduleFail('ended'); });
    a.addEventListener('pause', function () {
      if (audio !== a) return;
      if (tearingDown || Date.now() < ignorePauseUntil) return;
      if (playing) {
        // إيقاف مؤقت من النظام (مكالمة/تطبيق آخر): لا نترك الواجهة عالقة على «على الهواء»
        playing = false; connecting = false; recovering = false;
        stopWatchdog(); clearConnect();
        setStatus(false, 'متوقف مؤقتًا — اضغط تشغيل للاستئناف');
        return;
      }
      if (!connecting) { try { if (navigator.mediaSession) navigator.mediaSession.playbackState = 'paused'; } catch (e) {} }
    });
    audio = a;
    return audio;
  }

  function clearTry() { if (tryTimer) { clearTimeout(tryTimer); tryTimer = null; } }
  function clearConnect() { if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; } }
  function armConnectGuard() {
    clearConnect();
    var my = gen;
    connectTimer = setTimeout(function () {
      if (my === gen && connecting && !playing) giveUp('تعذّر تشغيل هذه الإذاعة — جرّب إذاعة أخرى');
    }, HARD_CONNECT_MS);
  }

  /* بث كان شغالاً وانقطع: نعيد المحاولة بدل الإيقاف */
  function giveUp(msg) {
    if (!wanted || !everOk || retryN >= 20) { try { setBad(STATIONS[current] && STATIONS[current].n, true); } catch (e) {} stop(false, msg); return; }
    retryN++;
    teardownMedia();
    playing = false; connecting = true; recovering = false; fails = 0;
    setStatus(false, 'انقطع البث — إعادة المحاولة…');
    retryTimer = setTimeout(function () {
      retryTimer = null;
      if (!wanted) return;
      armConnectGuard();
      attemptStation(0, gen);
      startWatchdog();
    }, Math.min(30000, 3000 * retryN));
  }

  function scheduleFail(reason) {
    if (!playing && !connecting) return;
    if (recovering || tearingDown) return;
    var now = Date.now();
    if (now - lastFailAt < 2000) return;
    lastFailAt = now;
    fails++;
    if (fails > MAX_FAILS) { giveUp('تعذّر تشغيل هذه الإذاعة — جرّب إذاعة أخرى'); return; }
    recovering = true;
    setStatus(playing, 'إعادة الاتصال…');
    restartStream();
  }

  function teardownMedia() {
    clearTry(); clearConnect();
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    gen++;
    tearingDown = true;
    ignorePauseUntil = Date.now() + 800;
    if (hls) { try { hls.destroy(); } catch (e) {} hls = null; }
    abandonAudio(audio);
    tearingDown = false;
  }

  function restartStream() {
    if (!playing && !connecting) return;
    teardownMedia();
    playing = false; connecting = true; recovering = true;
    armConnectGuard();
    attemptStation(0, gen);
  }

  function startWatchdog() {
    stopWatchdog();
    lastProgressAt = Date.now();
    lastCurrentTime = audio ? audio.currentTime : -1;
    watchdogTimer = setInterval(function () {
      if (!playing || !audio) return;
      var now = Date.now();
      var ct = audio.currentTime || 0;
      if (ct !== lastCurrentTime) { lastCurrentTime = ct; lastProgressAt = now; return; }
      if (now - lastProgressAt > 12000) {
        lastProgressAt = now;
        scheduleFail('no-progress');
      }
    }, 2500);
  }
  function stopWatchdog() { if (watchdogTimer) { clearInterval(watchdogTimer); watchdogTimer = null; } }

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

  function startHls(url, my, onFail) {
    var a = ensureAudio();
    clearTry();
    var done = false;
    function failConnect() {
      if (done || my !== gen) return;
      done = true; clearTry();
      if (!connecting || playing) return;
      try { if (hls) hls.destroy(); } catch (e) {}
      hls = null;
      abandonAudio(a);
      setTimeout(function () { if (my === gen && connecting && !playing) onFail && onFail(); }, 40);
    }
    try { a.onerror = null; } catch (e) {}
    tryTimer = setTimeout(failConnect, CONNECT_MS);
    loadHlsLib().then(function (H) {
      if (my !== gen || done) return;
      if (!H || !H.isSupported()) { startFile(url, my, onFail); return; }
      try {
        hls = new H({
          liveDurationInfinity: true, enableWorker: true, backBufferLength: 30,
          manifestLoadingTimeOut: CONNECT_MS, levelLoadingTimeOut: CONNECT_MS, fragLoadingTimeOut: 20000,
          manifestLoadingMaxRetry: 1, levelLoadingMaxRetry: 1, fragLoadingMaxRetry: 2
        });
        var cur = hls;
        hls.loadSource(url);
        hls.attachMedia(a);
        hls.on(H.Events.MANIFEST_PARSED, function () {
          if (my !== gen || done || hls !== cur) return;
          var p = a.play();
          if (p && p.catch) p.catch(function () { if (hls === cur) failConnect(); });
        });
        hls.on(H.Events.ERROR, function (ev, data) {
          if (my !== gen || hls !== cur || !data) return;
          var manifestFail = data.type === H.ErrorTypes.NETWORK_ERROR && data.details && /MANIFEST/i.test(String(data.details));
          if (!data.fatal && !manifestFail) return;
          if (data.type === H.ErrorTypes.MEDIA_ERROR && cur && !cur._rfqMediaRetry) {
            cur._rfqMediaRetry = true;
            try { cur.recoverMediaError(); return; } catch (e) {}
          }
          try { cur.destroy(); } catch (e) {}
          if (hls === cur) hls = null;
          clearTry();
          if (playing) scheduleFail('hls-fatal');
          else failConnect();
        });
      } catch (e) { failConnect(); }
    });
  }

  function startFile(url, my, onFail) {
    var a = ensureAudio();
    clearTry();
    var done = false;
    function failConnect() {
      if (done || my !== gen) return;
      done = true; clearTry();
      if (!connecting || playing) return;
      abandonAudio(a);
      setTimeout(function () { if (my === gen && connecting && !playing) onFail && onFail(); }, 40);
    }
    tryTimer = setTimeout(failConnect, CONNECT_MS);
    a.onerror = failConnect;
    try { a.src = url; a.load(); } catch (e) { failConnect(); return; }
    var p = a.play();
    if (p && p.catch) p.catch(failConnect);
  }

  function attemptStation(attempt, my) {
    if (my == null) my = gen;
    var st = STATIONS[current]; if (!st) return;
    if (my !== gen) return;
    var list = urlsOf(st);
    if (attempt >= list.length) {
      giveUp('تعذّر تشغيل هذه الإذاعة — جرّب إذاعة أخرى');
      return;
    }
    var u = list[attempt];
    if (attempt > 0) setStatus(false, 'الرابط الأساسي لا يعمل — جرّب رابط بديل (' + (attempt + 1) + ' من ' + list.length + ')…');
    else setStatus(false, 'جارٍ الاتصال بالإذاعة…');
    var again = function () { if (my !== gen || (!playing && !connecting)) return; attemptStation(attempt + 1, my); };
    /* نوع المشغل حسب الرابط نفسه: بعض المحطات HLS ورابطها البديل MP3 والعكس */
    /* آيفون/آيباد: مشغل HLS الأصلي يستمر والشاشة مقفولة، بعكس hls.js */
    var apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    if (/\.m3u8(\?|$)/i.test(u) && !apple) startHls(u, my, again);
    else startFile(u, my, again);
  }

  function startStation(i) {
    current = i;
    var st = STATIONS[i];
    teardownMedia();
    wanted = true; everOk = false; retryN = 0;
    playing = false; connecting = true; recovering = false; fails = 0; lastFailAt = Date.now() - 5000;
    if (el('rdTitle')) el('rdTitle').textContent = st.n;
    if (el('rdSub')) el('rdSub').textContent = st.c + ' — بث مباشر';
    var list = document.querySelectorAll('.rd-station');
    for (var k = 0; k < list.length; k++) list[k].classList.toggle('on', Number(list[k].getAttribute('data-i')) === i);
    lsSet(LAST_KEY, JSON.stringify({ i: i, at: Date.now() }));
    window.rfqRadioCurrent = i;
    setMeta();
    armConnectGuard();
    attemptStation(0, gen);
    startWatchdog();
    return;
  }

  function stop(silent, msg) {
    wanted = false;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    abortHealthProbes();
    playing = false; connecting = false; recovering = false; fails = 0;
    teardownMedia();
    stopWatchdog();
    stopSleep();
    setStatus(false, msg || 'جاهز للتشغيل');
    try { if (navigator.mediaSession) navigator.mediaSession.playbackState = 'paused'; } catch (e) {}
  }

  function play() {
    if (playing || connecting) { stop(); return; }
    startStation(current);
  }

  function renderStations(country) {
    var box = el('rdStations');
    if (!box) return;
    var html = '';
    STATIONS.forEach(function (s, i) {
      if (country === '__fav' ? !isFav(s.n) : s.c !== country) return;
      var f = isFav(s.n), bad = isBad(s.n);
      html += '<button type="button" class="rd-station' + (bad ? ' rd-bad' : '') + '" data-i="' + i + '"><i>' + (bad ? '⚠' : '📻') + '</i><span>' + s.n + '<br><small>' + s.c + (bad ? ' — تعذّر الوصول حسب آخر فحص' : ' — بث مباشر') + '</small></span>' +
        '<em class="rd-fav' + (f ? ' on' : '') + '" data-fav="' + i + '" role="button" aria-label="إضافة للمفضلة" title="المفضلة">' + (f ? '★' : '☆') + '</em></button>';
    });
    if (!html) html = '<div class="rd-empty">لا توجد إذاعات هنا بعد. اضغط ☆ بجانب أي إذاعة لتضيفها إلى المفضلة.</div>';
    box.innerHTML = html;
    var btns = box.querySelectorAll('.rd-station');
    for (var k = 0; k < btns.length; k++) {
      btns[k].addEventListener('click', function (e) {
        var fv = e.target.closest ? e.target.closest('.rd-fav') : null;
        if (fv) {
          e.preventDefault(); e.stopPropagation();
          var st = STATIONS[Number(fv.getAttribute('data-fav'))];
          if (st) toggleFav(st.n);
          renderStations(country);
          return;
        }
        startStation(Number(this.getAttribute('data-i')));
      });
    }
    var all = document.querySelectorAll('.rd-station');
    for (var j = 0; j < all.length; j++) all[j].classList.toggle('on', Number(all[j].getAttribute('data-i')) === current);
  }

  /* آخر استماع: بطاقة تظهر فوق المشغل لاستئناف آخر إذاعة */
  function renderLast() {
    var box = el('rdLast');
    if (!box) return;
    var l = lastPlayed();
    if (!l) { box.style.display = 'none'; box.innerHTML = ''; return; }
    var st = STATIONS[l.i];
    box.style.display = 'flex';
    box.innerHTML = '<span>⏮ آخر استماع: <b>' + st.n + '</b></span><button type="button" class="rd-resume">استئناف ▶</button>';
    var b = box.querySelector('.rd-resume');
    if (b) b.addEventListener('click', function () {
      var cb = document.querySelector('.rd-country[data-c="' + st.c + '"]');
      if (cb) cb.click();
      startStation(l.i);
    });
  }

  function build() {
    if (document.getElementById('radioPage')) return;
    injectCss();
    var countries = [];
    STATIONS.forEach(function (s) { if (countries.indexOf(s.c) < 0) countries.push(s.c); });
        var chips = '<button type="button" class="rd-country fav" data-c="__fav">⭐ المفضلة</button>';
    countries.forEach(function (c, i) {
      chips += '<button type="button" class="rd-country' + (i === 0 ? ' on' : '') + '" data-c="' + c + '">' + c + '</button>';
    });

    var p = document.createElement('section');
    p.id = 'radioPage'; p.className = 'container page';
    p.innerHTML =
      '<div class="rd-page-wrap">' +
      '<div style="margin-bottom:10px"><button class="btn-home" id="rdBack">← الرئيسية</button></div>' +
      '<header class="rd-page-head"><div class="rph-em">📻</div><h1>إذاعة القرآن الكريم</h1>' +
      '<p>بث مباشر لإذاعات القرآن الكريم في كل الدول.</p></header>' +
      '<div class="rd-pick"><h3>🌍 اختر الدولة</h3><div class="rd-countries" id="rdCountries">' + chips + '</div>' +
      '<h3>📻 الإذاعات المتاحة</h3><div id="rdHealth" style="margin:8px 0 4px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font:700 .78rem Tajawal,sans-serif;color:#b8f5dc"></div><div class="rd-stations" id="rdStations"></div></div>' +
      '<div class="rd-live" id="rdLive">' +
      '<div class="rd-last" id="rdLast" style="display:none"></div>' +
      '<span class="rd-status"><b></b><span id="rdStatusText">جاهز للتشغيل</span></span>' +
      '<div class="rd-title" id="rdTitle">' + STATIONS[0].n + '</div>' +
      '<div class="rd-sub" id="rdSub">' + STATIONS[0].c + ' — بث مباشر</div>' +
      '<div class="rd-eq"><i></i><i></i><i></i><i></i><i></i></div>' +
      '<button class="rd-play" id="rdPlay" type="button" aria-label="تشغيل الإذاعة">▶</button>' +
      '<div class="rd-vol"><span>🔉</span><input id="rdVol" type="range" min="10" max="100" step="5" value="85" aria-label="مستوى الصوت"><span>🔊</span></div>' +
      '<div class="rd-sleep"><button type="button" data-min="15">⏱ 15 دقيقة</button><button type="button" data-min="45">⏱ 45 دقيقة</button><button type="button" data-min="30">⏱ 30 دقيقة</button><button type="button" data-min="60">⏱ 60 دقيقة</button><button type="button" data-min="0">إيقاف المؤقت</button></div>' +
      '</div></div>';
    document.body.appendChild(p);

    el('rdBack').addEventListener('click', function () { abortHealthProbes(); try { shPg('mainApp'); } catch (e) {} });
    el('rdPlay').addEventListener('click', play);
    var healthBox = el('rdHealth');
    if (healthBox) healthBox.addEventListener('click', function (e) { if (e.target && e.target.id === 'rdHealthCheck') { e.preventDefault(); checkSources(true); } });
    el('rdVol').addEventListener('input', function () { if (audio) audio.volume = Number(this.value) / 100; });
    var cbs = p.querySelectorAll('.rd-country');
    for (var i = 0; i < cbs.length; i++) {
      cbs[i].addEventListener('click', function () {
        for (var k = 0; k < cbs.length; k++) cbs[k].classList.remove('on');
        this.classList.add('on');
        renderStations(this.getAttribute('data-c'));
      });
    }
    var btns = p.querySelectorAll('.rd-sleep button');
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener('click', function () {
        stopSleep();
        var m = Number(this.getAttribute('data-min'));
        if (!m) return;
        this.classList.add('on');
        sleepTimer = setTimeout(function () { stop(); setStatus(false, 'انتهى مؤقت النوم'); }, m * 60000);
      });
    }
    renderStations(countries[0]);
    renderLast();
    renderHealth();
  }

  function open() {
    build();
    renderLast();
    renderHealth();
    var hh = loadHealth();
    if (healthTimer) { clearTimeout(healthTimer); healthTimer = 0; }
    if (navigator.onLine !== false && (!hh.t || Date.now() - hh.t > 12 * 3600 * 1000)) healthTimer = setTimeout(function () { healthTimer = 0; checkSources(false); }, 1500);
    if (playing) setStatus(true, 'على الهواء مباشرة'); else if (connecting) setStatus(false, 'جارٍ الاتصال بالإذاعة…'); else setStatus(false, 'جاهز للتشغيل');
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

  window.addEventListener('online', function () {
    if ((playing || connecting) && !recovering && audio && (connecting || audio.paused || audio.readyState < 3)) {
      recovering = true; restartStream();
    }
  });

  document.addEventListener('visibilitychange', function () { if (document.hidden) abortHealthProbes(); });
  window.addEventListener('pagehide', abortHealthProbes);

  window.rfqQuranRadio = { open: open, stop: stop, stations: STATIONS, checkSources: checkSources, _health: { activeProbes: function () { return probeCtl.length; }, hasTimer: function () { return !!healthTimer; }, isChecking: function () { return healthChecking; } } };
})();
