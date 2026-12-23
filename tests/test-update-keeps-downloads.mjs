// اختبار انحدار حقيقي: التحميلات (صوت + قرآن + صفحات مصحف + تفسير + ترجمة) مش بتتمسح مع التحديث
// الخطوات:
//  1) تشغيل index.html في Chrome مع service worker حقيقي.
//  2) حفظ ملفات تجريبية في كل كاشات التحميلات + مفاتيح localStorage.
//  3) عمل تحديث فعلي للـ service worker (إصدار جديد) والتأكد إن كاش الواجهة القديم اتشال
//     وكل التحميلات باقية، وإن الصوت المحفوظ بيتقدّم من الكاش.
//  4) إرسال CLEAR_ALL_CACHES والتأكد إن التحميلات باقية.
//  5) تشغيل «إصلاح التطبيق» (repair) والتأكد إن التحميلات باقية بعد إعادة التحميل.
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
const NEW_SW_VERSION = '9.99.99';
const NEW_SW_HASH = 'rm-test-update';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.avif': 'image/avif' };

let updateMode = false;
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
    if (p === '/sw-rafiq.js' && updateMode) {
      let sw = fs.readFileSync(file, 'utf8');
      sw = sw.replace(/const SW_VERSION="[^"]*";const VERSION_HASH="[^"]*";/, `const SW_VERSION="${NEW_SW_VERSION}";const VERSION_HASH="${NEW_SW_HASH}";`);
      res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
      res.end(sw);
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end('err'); }
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));

const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rfq-upd-'));
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  userDataDir: userDir,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-gpu', '--disable-dev-shm-usage', '--window-size=420,860']
});

const out = { steps: [], errors: [], pass: false, fail: [] };
function check(cond, msg) { if (!cond) out.fail.push(msg); return !!cond; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SEEDS = [
  ['quran-mushaf-v1', 'https://www.islamicbook.ws/1/106.jpg', 'image/jpeg', 'MUSHAF-IMG-106'],
  ['quran-mushaf-v1', 'https://raw.githubusercontent.com/QuranHub/quran-pages-images/main/kfgqpc/hafs-wasat/106.jpg', 'image/jpeg', 'MUSHAF-IMG-106-B'],
  ['quran-data-v1', 'https://api.alquran.cloud/v1/page/106/quran-uthmani', 'application/json', '{"data":{"ayahs":[{"surah":{"number":4}}]}}'],
  ['quran-data-v1', 'https://api.alquran.cloud/v1/page/106/ar.muyassar', 'application/json', '{"data":{"ayahs":[{"text":"تفسير الميسر"}]}}'],
  ['quran-data-v1', 'https://cdn.jsdelivr.net/gh/example/ar-tafseer-al-saddi/4.json', 'application/json', '{"ayahs":[{"ayah":176,"text":"تفسير السعدي"}]}'],
  ['rafiq-adhkar-quran-v1', 'https://server13.mp3quran.net/husr/004.mp3', 'audio/mpeg', 'QURAN-AUDIO-004'],
  ['rafiq-adhkar-quran-v1', 'https://rafiq.offline/q/audio/tasbih/subhanallah.mp3', 'audio/mpeg', 'ADHKAR-AUDIO-TASBIH'],
  ['rafiq-media-lazy-v1', 'LOCAL:/audio/adhkar-sabah/ayat-002255.mp3', 'audio/mpeg', 'LOCAL-MEDIA-AUDIO'],
  ['rafiq-adhkar-quran-voice-v1', 'https://server13.mp3quran.net/husr/voice/1/004.mp3', 'audio/mpeg', 'VOICE-POLISH-004'],
  ['rfq-translations-v1', 'https://api.alquran.cloud/v1/page/106/en.sahih', 'application/json', '{"data":{"ayahs":[{"text":"Translation 106"}]}}']
];
const LS_KEYS = { rfq_quran_audio_reg_v1: '{"107":{"4":12345}}', rfq_off_idx_v1: '{"https://rafiq.offline/q/audio/tasbih/subhanallah.mp3":1}', rm_quran_last: '106', rm_audio_last_surah: '4', rm_quran_last_ayah: '669' };

async function cacheState(page) {
  return page.evaluate(async (seeds) => {
    const names = await caches.keys();
    const entries = {};
    for (const [name, url] of seeds) {
      const abs = url.startsWith('LOCAL:') ? location.origin + url.slice(6) : url;
      let ok = false, body = '';
      try {
        const c = await caches.open(name);
        const r = await c.match(abs);
        if (r && r.status === 200) { ok = true; body = await r.text(); }
      } catch (e) {}
      entries[name + ' :: ' + url] = { ok, body };
    }
    const ls = {};
    for (const k of Object.keys(localStorage)) ls[k] = localStorage.getItem(k);
    return { names, entries, ls };
  }, SEEDS);
}

function verifySeeds(state, label) {
  for (const [name, url, , body] of SEEDS) {
    const e = state.entries[name + ' :: ' + url];
    check(e && e.ok, `${label}: الملف مفقود من ${name} (${url})`);
    check(e && e.body === body, `${label}: محتوى الملف اتغير في ${name} (${url})`);
  }
  for (const [k, v] of Object.entries(LS_KEYS)) {
    if (k === 'rfq_off_idx_v1') {
      // التطبيق بيعيد بناء فهرس الأذكار من الكاش عند الفتح، فالمهم إن الفهرس لسه فيه المقطع المحفوظ
      check(typeof state.ls[k] === 'string' && state.ls[k].indexOf('subhanallah.mp3') !== -1, `${label}: فهرس تحميلات الأذكار ضاع (${state.ls[k]})`);
    } else {
      check(state.ls[k] === v, `${label}: localStorage[${k}] ضاع أو اتغير (${state.ls[k]})`);
    }
  }
}

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  page.on('pageerror', e => out.errors.push('pageerror: ' + e.message));

  await page.setRequestInterception(true);
  page.on('request', req => {
    const url = req.url();
    if (url.startsWith(`http://127.0.0.1:${PORT}/`)) { req.continue(); return; }
    req.abort().catch(() => {});
  });

  await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(async () => {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      return !!(reg && reg.active && navigator.serviceWorker.controller);
    } catch (e) { return false; }
  }, { timeout: 90000, polling: 300 });
  await page.waitForFunction(async () => {
    const names = await caches.keys();
    return names.some(n => n.indexOf('rafiq-static-') === 0);
  }, { timeout: 90000, polling: 300 });
  await sleep(800);

  // 2) حفظ ملفات تجريبية في كل كاشات التحميلات + localStorage
  await page.evaluate(async (seeds, lsKeys) => {
    for (const [name, url, ct, body] of seeds) {
      const abs = url.startsWith('LOCAL:') ? location.origin + url.slice(6) : url;
      const c = await caches.open(name);
      await c.put(abs, new Response(body, { status: 200, headers: { 'Content-Type': ct } }));
    }
    for (const [k, v] of Object.entries(lsKeys)) localStorage.setItem(k, v);
  }, SEEDS, LS_KEYS);
  const before = await cacheState(page);
  out.steps.push({ label: 'seeded', caches: before.names });
  verifySeeds(before, 'بعد الحفظ');
  const oldStatic = before.names.find(n => n.indexOf('rafiq-static-') === 0);
  check(!!oldStatic, 'كاش الواجهة الحالي مش موجود');

  // 3) تحديث فعلي للـ service worker
  updateMode = true;
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    await reg.update();
  });
  await page.waitForFunction(async (newHash, oldName) => {
    const names = await caches.keys();
    return names.indexOf('rafiq-static-' + newHash) !== -1 && names.indexOf(oldName) === -1;
  }, { timeout: 90000, polling: 400 }, NEW_SW_HASH, oldStatic);
  await sleep(800);
  const afterUpdate = await cacheState(page);
  out.steps.push({ label: 'after-sw-update', caches: afterUpdate.names });
  check(afterUpdate.names.indexOf('rafiq-static-' + NEW_SW_HASH) !== -1, 'كاش الواجهة الجديد مش موجود بعد التحديث');
  check(afterUpdate.names.indexOf(oldStatic) === -1, 'كاش الواجهة القديم لسه موجود بعد التحديث');
  verifySeeds(afterUpdate, 'بعد تحديث الـ SW');

  // الصوت المحفوظ يتقدّم من الكاش عبر الـ SW
  const served = await page.evaluate(async () => {
    const out = {};
    try { out.quran = await (await fetch('https://server13.mp3quran.net/husr/004.mp3')).text(); } catch (e) { out.quran = 'ERR ' + e.message; }
    try { out.local = await (await fetch(location.origin + '/audio/adhkar-sabah/ayat-002255.mp3')).text(); } catch (e) { out.local = 'ERR ' + e.message; }
    return out;
  });
  out.steps.push({ label: 'sw-serves-cached-audio', ...served });
  check(served.quran === 'QURAN-AUDIO-004', 'الـ SW مش بيقدّم صوت القرآن المحفوظ: ' + served.quran);
  check(served.local === 'LOCAL-MEDIA-AUDIO', 'الـ SW مش بيقدّم الصوت المحلي المحفوظ: ' + served.local);

  // 4) CLEAR_ALL_CACHES
  await page.evaluate(() => new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout waiting CACHES_CLEARED')), 15000);
    const h = (e) => {
      if (e.data && e.data.type === 'CACHES_CLEARED') {
        clearTimeout(t); navigator.serviceWorker.removeEventListener('message', h); resolve(true);
      }
    };
    navigator.serviceWorker.addEventListener('message', h);
    navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_ALL_CACHES' });
  }));
  await sleep(500);
  const afterClear = await cacheState(page);
  out.steps.push({ label: 'after-clear-all-caches', caches: afterClear.names });
  verifySeeds(afterClear, 'بعد CLEAR_ALL_CACHES');

  // 5) إصلاح التطبيق (repair) — يمسح الكاشات غير المحمية ويعيد التحميل
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 30000 }),
    page.evaluate(() => { window.confirm = () => true; window.rafiqSettings.repair(); })
  ]).catch(e => out.errors.push('repair-nav: ' + e.message));
  await sleep(1200);
  const afterRepair = await cacheState(page);
  out.steps.push({ label: 'after-repair', caches: afterRepair.names });
  verifySeeds(afterRepair, 'بعد إصلاح التطبيق');
} catch (e) {
  out.fail.push('exception: ' + (e && e.stack || e));
} finally {
  out.pass = out.fail.length === 0;
  try { await browser.close(); } catch (e) {}
  try { server.close(); } catch (e) {}
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
}

console.log('RESULT ' + JSON.stringify({ pass: out.pass, fail: out.fail, errors: out.errors.slice(0, 10) }, null, 1));
for (const s of out.steps) console.log('STEP ' + s.label + ' ' + JSON.stringify(s.caches || { quran: s.quran, local: s.local }));
process.exit(out.pass ? 0 : 1);
