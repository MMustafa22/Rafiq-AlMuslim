// اختبار انحدار حقيقي لـ quran.html: وقفة طويلة مع الصوت على صفحة مشتركة
// السيناريو:
//  1) فتح سورة النساء من الفهرس بالتشغيل الفعلي (صوت حقيقي يتقدم).
//  2) الصوت يعدّي آية 175 ويكمل بالتشغيل لحد آخر آية 176 (4:176) على الصفحة المشتركة 106.
//  3) إيقاف مؤقت من زر الإيقاف، ثم وقفة طويلة (5 دقائق افتراضيًا عبر LONG_PAUSE_MS=300000).
//  4) الاستكمال من غير إعادة فتح الصفحة: مرة من زر التشغيل، ومرة من «استكمال من آخر آية مسموعة».
//  5) التأكد إن السورة فضلت النساء (4) والصفحة 106، وإن صوت المائدة (005.mp3) ما اتطلبش.
//  6) حالة ملف مدته المعلنة أطول من الفعلية: سورة الفاتحة (001.mp3) بياناتها الفعلية 3 ثواني
//     والاختبار يعلن مدتها 300 ثانية (duration=300)؛ بعد محاولتين failover على نفس الموضع
//     يكمّل للسورة التالية (002) بدون دورة لا نهائية.
//
// التشغيل: راجع tests/README.md
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(process.env.RFQ_APP_DIR || path.join(__dirname, '..'));
const PORT = Number(process.env.RFQ_TEST_PORT || 8899);
const CHROME = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome');
const LONG_PAUSE_MS = Number(process.env.LONG_PAUSE_MS || 300000);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.webp': 'image/webp' };

// WAV صامت 300 ثانية (8kHz mono 16-bit) — يُخدم مكان أي طلب mp3 عشان نتحكم في المدة
function makeWav(seconds = 300, rate = 8000) {
  const dataLen = rate * seconds * 2;
  const buf = Buffer.alloc(44 + dataLen);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataLen, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(dataLen, 40);
  for (let i = 0; i < rate * seconds; i++) {
    const v = Math.round(Math.sin((2 * Math.PI * 220 * i) / rate) * 300);
    buf.writeInt16LE(v, 44 + i * 2);
  }
  return buf;
}
const WAV = makeWav(300);
// سورة الفاتحة (001.mp3): ملف قصير فعليًا (3 ثواني) والمتصفح يعلن مدته 300 ثانية (مدة معلنة أطول من الفعلية)
// نحاكي إعلان المدة الأطول بمطابقة خاصية duration على عنصر الصوت في الاختبار قبل انتهاء التشغيل
const TRUNC_WAV = makeWav(3);

const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, `http://127.0.0.1:${PORT}`);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end('method'); return; }
    let p = decodeURIComponent(u.pathname);
    if (p === '/') p = '/index.html';
    for (let k = 0; k < p.length; k++) { const c = p.charCodeAt(k); if (c === 0 || c === 92) { res.writeHead(400); res.end('bad'); return; } }
    const rootReal = fs.realpathSync(APP_DIR);
    const candidate = path.resolve(APP_DIR, '.' + path.posix.normalize(p));
    const rel = path.relative(APP_DIR, candidate);
    if (!rel || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel) || !fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    const file = fs.realpathSync(candidate);
    const relReal = path.relative(rootReal, file);
    if (!relReal || relReal === '..' || relReal.startsWith('..' + path.sep) || path.isAbsolute(relReal)) { res.writeHead(404); res.end('nf'); return; }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end('err'); }
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));

const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rfq-test-'));
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  userDataDir: userDir,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-gpu', '--disable-dev-shm-usage', '--window-size=420,860']
});

const out = { steps: [], errors: [], audioRequests: [], truncRequests: [], pass: false, fail: [] };
function check(cond, msg) { if (!cond) out.fail.push(msg); return !!cond; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  await page.evaluateOnNewDocument(() => {
    try { if (navigator.serviceWorker) navigator.serviceWorker.register = () => Promise.reject(new Error('SW blocked in test')); } catch (e) {}
    try { localStorage.clear(); } catch (e) {}
  });
  page.on('pageerror', e => out.errors.push('pageerror: ' + e.message));

  await page.setRequestInterception(true);
  page.on('request', req => {
    const url = req.url();
    if (url.startsWith(`http://127.0.0.1:${PORT}/`)) { req.continue(); return; }
    if (/\.mp3(\?|$)/i.test(url) || /mp3quran|everyayah|islamic\.network/i.test(url)) {
      if (/\.mp3(\?|$)/i.test(url) && !/api\/v3\/ayat_timing/i.test(url)) {
        let pathname = '';
        try { pathname = new URL(url).pathname; } catch (e) {}
        const isTrunc = /\/0*1\.mp3$/.test(pathname);
        if (isTrunc) out.truncRequests.push(url); else out.audioRequests.push(url);
        const body0 = isTrunc ? TRUNC_WAV : WAV;
        const range = req.headers()['range'];
        let start = 0, end = body0.length - 1, status = 200;
        const headers = { 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
        if (range) {
          const m = /bytes=(\d*)-(\d*)/.exec(range);
          if (m) {
            start = m[1] ? parseInt(m[1], 10) : 0;
            end = m[2] ? Math.min(parseInt(m[2], 10), body0.length - 1) : body0.length - 1;
            if (isNaN(start) || start >= body0.length) { req.respond({ status: 416, headers: { 'Content-Range': `bytes */${body0.length}` } }); return; }
            status = 206;
            headers['Content-Range'] = `bytes ${start}-${end}/${body0.length}`;
          }
        }
        const body = body0.subarray(start, end + 1);
        headers['Content-Length'] = String(body.length);
        req.respond({ status, headers, body }).catch(() => {});
        return;
      }
      // timing API وأي صوت غير mp3 → 404 سريع بدون شبكة
      req.respond({ status: 404, headers: { 'Access-Control-Allow-Origin': '*' }, body: 'no' }).catch(() => {});
      return;
    }
    req.abort().catch(() => {});
  });

  await page.goto(`http://127.0.0.1:${PORT}/quran.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => typeof window.loadPage === 'function' && typeof window.rfqResumeAudio === 'function' && typeof window.rfqGetResumeState === 'function' && window.__rmAudioSync && typeof window.mpTogglePlay === 'function' && document.getElementById('surah-card-4'), { timeout: 20000 });
  await sleep(700);

  const snap = async (label) => {
    const s = await page.evaluate(() => {
      const ap = document.getElementById('quranAudioPlayer');
      const st = ap ? window.__rmAudioSync.state() : null;
      let resume = null; try { resume = window.rfqGetResumeState(); } catch (e) {}
      let curPage = null; try { curPage = currentPage; } catch (e) {}
      return {
        paused: ap ? ap.paused : null, src: ap ? ap.src : null, dataSurah: ap ? ap.getAttribute('data-surah') : null,
        currentTime: ap ? ap.currentTime : null, duration: ap ? ap.duration : null,
        currentPage: curPage,
        title: (document.getElementById('currentSurahName') || {}).textContent || '',
        last: localStorage.getItem('rm_quran_last'),
        lastAyah: localStorage.getItem('rm_quran_last_ayah'),
        lastGlobal: st ? st.lastAyahG : null,
        badge: (document.getElementById('mpAyahBadge') || {}).textContent || '',
        resume: resume ? { surah: resume.surah, ayah: resume.ayah, ayahGlobal: resume.ayahGlobal, surahName: resume.surahName, time: resume.time, reciterId: resume.reciterId } : null,
        hasSurah4On106: (typeof pageHasSurah === 'function') ? pageHasSurah(106, 4) : null
      };
    });
    out.steps.push({ label, ...s });
    return s;
  };

  // زر التشغيل/الإيقاف. بعد الوقفة الطويلة الهيدر بيتطوى لوحده، فالمستخدم بيفتح الشريط المطوي الأول.
  const tapPlay = async (label) => {
    const collapsed = await page.evaluate(() => document.getElementById('audioPlayerBox').classList.contains('rm-collapsed'));
    if (collapsed) { await page.click('#rmHeaderBar'); await sleep(250); }
    await page.click('#mpPlayPause');
    await sleep(250);
    await snap('after-tap-' + label);
  };

  // 1) فتح سورة النساء من الفهرس بالتشغيل الفعلي
  await page.click('#surah-card-4');
  await page.waitForFunction(() => {
    const ap = document.getElementById('quranAudioPlayer');
    return ap && /\/004\.mp3(\?|$)/.test(ap.src) && ap.getAttribute('data-surah') === '4' && !ap.paused && ap.readyState >= 2 && isFinite(ap.duration) && ap.duration > 100;
  }, { timeout: 20000 });
  const t0 = await page.evaluate(() => document.getElementById('quranAudioPlayer').currentTime);
  await sleep(900);
  const t1 = await page.evaluate(() => document.getElementById('quranAudioPlayer').currentTime);
  check(t1 > t0 + 0.3, `الصوت مش بيتقدم أثناء التشغيل (${t0} -> ${t1})`);
  await snap('playing-surah4-start');

  // 2) ننقل الصوت لأول آية 175 (صفحة قبل 106) ونخليه يكمل بالتشغيل الحقيقي لحد آية 176
  await page.evaluate(() => {
    const ap = document.getElementById('quranAudioPlayer');
    ap.currentTime = 0.9838 * ap.duration;
  });
  await sleep(350);
  await snap('playing-ayah175');

  // 3) التشغيل يكمل لوحده لحد آخر آية 176 على الصفحة المشتركة 106
  await page.waitForFunction(() => {
    const ap = document.getElementById('quranAudioPlayer');
    const st = window.__rmAudioSync.state();
    return ap && !ap.paused && st.lastAyahG === 669 && currentPage === 106;
  }, { timeout: 12000, polling: 60 });
  await sleep(150);
  const sReach = await snap('playing-reached-106-ayah176');
  check(sReach.paused === false, 'المفروض الصوت لسه شغال لحظة الوصول لآية 176');
  check(sReach.dataSurah === '4', 'data-surah لازم يكون 4 لحظة الوصول');
  check(sReach.currentPage === 106, 'لازم الصفحة تكون 106');
  check(sReach.last === '106', 'rm_quran_last لازم يكون 106');
  check(String(sReach.title).includes('النساء'), 'عنوان السورة لازم يكون النساء أثناء التشغيل: ' + sReach.title);
  check(sReach.lastGlobal === 669 && sReach.lastAyah === '669', 'آخر آية عامة لازم تكون 669 (4:176): ' + sReach.lastGlobal + '/' + sReach.lastAyah);
  check(sReach.hasSurah4On106 === true, 'pageHasSurah(106,4) لازم true');

  // 4) إيقاف مؤقت حقيقي من زر التشغيل
  await page.click('#mpPlayPause');
  await page.waitForFunction(() => document.getElementById('quranAudioPlayer').paused === true, { timeout: 5000 });
  await sleep(300);
  const sPause = await snap('paused-after-176');
  check(sPause.paused === true, 'الصوت لازم يكون متوقف بعد الضغط على الإيقاف');
  check(sPause.resume && sPause.resume.surah === 4, 'الحالة المحفوظة عند الإيقاف لازم سورة 4: ' + JSON.stringify(sPause.resume));
  check(sPause.resume && sPause.resume.ayah === 176 && sPause.resume.ayahGlobal === 669, 'الحالة المحفوظة لازم آية 176/669: ' + JSON.stringify(sPause.resume));
  check(sPause.dataSurah === '4' && sPause.currentPage === 106 && String(sPause.title).includes('النساء'), 'بعد الإيقاف: الصفحة 106 والسورة النساء');

  // 5) وقفة طويلة (5 دقائق افتراضيًا)
  await sleep(LONG_PAUSE_MS);
  const sLong = await snap('after-long-pause');
  check(sLong.paused === true, 'لازم يفضل متوقف أثناء الوقفة الطويلة');
  check(sLong.resume && sLong.resume.surah === 4 && sLong.resume.ayah === 176 && sLong.resume.ayahGlobal === 669, 'الحالة بعد الوقفة الطويلة لازم سورة 4 آية 176');
  check(sLong.currentPage === 106 && sLong.dataSurah === '4' && String(sLong.title).includes('النساء'), 'بعد الوقفة الطويلة: صفحة 106 وسورة النساء');

  // 6) الاستكمال بزرار التشغيل — من غير إعادة فتح الصفحة
  await tapPlay('resumeA');
  await page.waitForFunction(() => {
    const ap = document.getElementById('quranAudioPlayer');
    return ap && !ap.paused && ap.currentTime > 0;
  }, { timeout: 8000, polling: 60 });
  await sleep(800);
  const sResumeA = await snap('resumed-via-play-button');
  check(sResumeA.paused === false, 'المفروض الصوت يرجع شغال بعد الاستكمال بزر التشغيل');
  check(sResumeA.dataSurah === '4', 'data-surah بعد الاستكمال لازم 4: ' + sResumeA.dataSurah);
  check(!/\/005\.mp3/.test(String(sResumeA.src)), 'ممنوع يتحمّل صوت سورة المائدة 005: ' + sResumeA.src);
  check(sResumeA.currentPage === 106, 'الصفحة بعد الاستكمال لازم 106: ' + sResumeA.currentPage);
  check(String(sResumeA.title).includes('النساء'), 'العنوان بعد الاستكمال لازم النساء: ' + sResumeA.title);
  check(sResumeA.lastGlobal === 669, 'آخر آية عامة بعد الاستكمال لازم 669: ' + sResumeA.lastGlobal);
  await page.click('#mpPlayPause');
  await page.waitForFunction(() => document.getElementById('quranAudioPlayer').paused === true, { timeout: 5000 });
  await sleep(300);
  const sPause2 = await snap('paused-after-resumeA');
  check(sPause2.resume && sPause2.resume.surah === 4 && sPause2.resume.ayahGlobal === 669, 'الحالة المحفوظة بعد الاستكمال لازم سورة 4 آية 176: ' + JSON.stringify(sPause2.resume));

  // 7) وقفة طويلة تانية ثم الاستكمال بـ«استكمال من آخر آية مسموعة» (نفس الصفحة بدون إعادة فتح)
  await sleep(LONG_PAUSE_MS);
  await page.evaluate(() => { window.rfqResumeAudio(window.rfqGetResumeState()); });
  await page.waitForFunction(() => {
    const ap = document.getElementById('quranAudioPlayer');
    return ap && !ap.paused && ap.currentTime > 0;
  }, { timeout: 8000, polling: 60 });
  await sleep(700);
  const sResumeB = await snap('resumed-via-resumeAudio');
  check(sResumeB.paused === false, 'المفروض الصوت يرجع شغال بعد rfqResumeAudio');
  check(sResumeB.dataSurah === '4', 'data-surah بعد rfqResumeAudio لازم 4: ' + sResumeB.dataSurah);
  check(!/\/005\.mp3/.test(String(sResumeB.src)), 'rfqResumeAudio ممنوع يفتح صوت المائدة 005: ' + sResumeB.src);
  check(sResumeB.currentPage === 106, 'الصفحة بعد rfqResumeAudio لازم 106: ' + sResumeB.currentPage);
  check(String(sResumeB.title).includes('النساء'), 'العنوان بعد rfqResumeAudio لازم النساء: ' + sResumeB.title);
  check(sResumeB.lastGlobal === 669, 'آخر آية عامة بعد rfqResumeAudio لازم 669: ' + sResumeB.lastGlobal);
  await page.click('#mpPlayPause');
  await page.waitForFunction(() => document.getElementById('quranAudioPlayer').paused === true, { timeout: 5000 });
  await sleep(300);
  const sPause3 = await snap('paused-after-resumeB');
  check(sPause3.resume && sPause3.resume.surah === 4 && sPause3.resume.ayahGlobal === 669, 'الحالة المحفوظة بعد rfqResumeAudio لازم سورة 4 آية 176: ' + JSON.stringify(sPause3.resume));

  // 8) ملف مدته المعلنة أطول من الفعلية: سورة الفاتحة (001.mp3) بياناتها الفعلية 3 ثواني ونعلن مدتها 300 ثانية
  //    المفروض بعد محاولتين failover على نفس الموضع ما يفضلش يعيد للأبد، وينتقل للسورة التالية (البقرة 002)
  const truncBefore = out.truncRequests.length;
  await page.evaluate(() => { window.backToIndex(); });
  await sleep(400);
  await page.click('#surah-card-1');
  await page.waitForFunction(() => {
    const ap = document.getElementById('quranAudioPlayer');
    return ap && /\/0*1\.mp3(\?|$)/.test(ap.src) && ap.getAttribute('data-surah') === '1' && !ap.paused;
  }, { timeout: 15000, polling: 60 });
  /* نجعل المدة المعلنة 300 ثانية بينما بيانات الملف الفعلية 3 ثواني فقط */
  await page.evaluate(() => {
    const ap = document.getElementById('quranAudioPlayer');
    try { Object.defineProperty(ap, 'duration', { get: () => 300, configurable: true }); } catch (e) {}
  });
  await sleep(300);
  await snap('truncated-start-001');
  await page.waitForFunction(() => {
    const ap = document.getElementById('quranAudioPlayer');
    return ap && ap.getAttribute('data-surah') === '2' && /\/0*2\.mp3(\?|$)/.test(ap.src);
  }, { timeout: 40000, polling: 100 });
  await sleep(400);
  const sTrunc = await snap('truncated-advanced-to-002');
  check(sTrunc.dataSurah === '2', 'بعد الملف ذي المدة الأطول من الفعلية لازم ينتقل للسورة 2: ' + sTrunc.dataSurah);
  check(sTrunc.currentPage === 2, 'صفحة البقرة بعد الانتقال لازم تكون 2: ' + sTrunc.currentPage);
  const truncTries = out.truncRequests.length - truncBefore;
  check(truncTries >= 2, 'المفروض يحاول failover على الأقل مرة على نفس الموضع قبل الانتقال: ' + truncTries);
  check(truncTries <= 8, 'عدد محاولات الملف المقطوع لازم يكون محدود: ' + truncTries);
  await page.click('#mpPlayPause').catch(() => {});
  await sleep(300);

  check(!out.audioRequests.some(u => /\/005\.mp3/.test(u)), 'لا يجب طلب ملف صوت سورة المائدة نهائيًا: ' + out.audioRequests.join(', '));
} catch (e) {
  out.fail.push('exception: ' + (e && e.stack || e));
} finally {
  out.pass = out.fail.length === 0;
  try { await browser.close(); } catch (e) {}
  try { server.close(); } catch (e) {}
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
}

console.log('RESULT ' + JSON.stringify({ pass: out.pass, fail: out.fail, errors: out.errors.slice(0, 10), audioRequests: out.audioRequests, truncRequests: out.truncRequests }, null, 1));
for (const s of out.steps) {
  console.log('STEP ' + s.label + ' ' + JSON.stringify({ paused: s.paused, dataSurah: s.dataSurah, currentPage: s.currentPage, title: s.title, lastGlobal: s.lastGlobal, badge: s.badge, resume: s.resume, t: s.currentTime && Math.round(s.currentTime * 10) / 10, dur: s.duration && Math.round(s.duration * 10) / 10 }));
}
process.exit(out.pass ? 0 : 1);
