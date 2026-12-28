// v16.28: regression test for background/update/storage features.
// - static guards: SW never caches live radio streams; radio retry + health check exist.
// - browser: pending hadith click opens from cache and is cleared.
// - browser: offline storage groups card shows and has clear buttons.
// - browser: radio page shows source-health button; "what's new" dialog opens.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const require2 = createRequire('D:/rafiq-almuslim-v15.2/app/tests/package.json');
const puppeteer = require2('puppeteer-core');
const APP = path.resolve('D:/rafiq-almuslim-v15.2/app');
const read = f => fs.readFileSync(path.join(APP, f), 'utf8');
const PORT = 9419;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp' };

const out = { static: {}, errors: [] };
const sw = read('sw-rafiq.js'), radio = read('rafiq-radio.js'), extras = read('rafiq-extras.js'), offline = read('rafiq-offline.js');
out.static.swSkipsLiveStream = /if\(url\.origin!==self\.location\.origin&&\/\\\.\(m3u8\|ts\|m4s\)\$\/i\.test\(url\.pathname\)\)return;/.test(sw);
out.static.swPendingHadith = sw.includes('rfq-pending-click') && sw.includes('__rfq_pending_hadith');
out.static.radioRetry = radio.includes('function giveUp(msg)') && radio.includes('iP(hone|ad|od)');
out.static.radioHealth = radio.includes('function checkSources(manual)') && radio.includes('rfq_radio_health_v1');
out.static.extrasWhatsNew = extras.includes('function showWhatsNew(notes, name)') && extras.includes('rfqUpdWhats');
out.static.offlineGroups = offline.includes('STORE_GROUPS') && offline.includes('data-a="gclear"');

const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  const p = path.resolve(APP, '.' + u);
  if (!p.startsWith(APP) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rfq-bg-1628-'));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', userDataDir: userDir, args: ['--no-sandbox', '--disable-gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setViewport({ width: 420, height: 860 });
page.on('pageerror', e => out.errors.push(e.message));
await page.setRequestInterception(true);
page.on('request', req => {
  const u = req.url();
  if (u.startsWith('http://127.0.0.1:' + PORT) || u.startsWith('data:') || u.startsWith('blob:')) return req.continue();
  return req.abort();
});
const wait = ms => new Promise(r => setTimeout(r, ms));
await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
try {
  // 1) pending hadith click stored by SW for iPhone opens the hadith and clears the cache entry
  await page.evaluate(() => caches.open('rfq-pending-click').then(c => c.put('./__rfq_pending_hadith', new Response(JSON.stringify({ u: './hadith.html?i=0', t: Date.now() })))));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.waitForFunction(() => { const o = document.getElementById('rfqSecOverlay'); const f = document.getElementById('rfqSecFrame'); return !!(o && o.classList.contains('open') && f && /hadith\.html/i.test(f.getAttribute('src') || '')); }, { timeout: 6000 });
  out.pendingHadithOpened = true;
  await wait(400);
  out.pendingHadithCleared = await page.evaluate(() => caches.open('rfq-pending-click').then(c => c.match('./__rfq_pending_hadith')).then(r => !r));
  await page.evaluate(() => { const o = document.getElementById('rfqSecOverlay'); if (o) o.classList.remove('open'); });
} catch (e) { out.pendingHadithOpened = false; out.pendingHadithError = String(e && e.message || e).slice(0, 200); }

try {
  // 2) offline storage groups card
  await page.evaluate(() => caches.open('quran-data-v1').then(c => c.put('./__test_entry', new Response('x'))));
  await page.evaluate(() => { try { window.RFQ_OFFLINE.openPanel(); } catch (e) {} });
  await page.waitForFunction(() => document.querySelectorAll('#rfoGroups .rfo-row').length > 0, { timeout: 8000 });
  out.offlineGroupsUi = await page.evaluate(() => ({
    rows: document.querySelectorAll('#rfoGroups .rfo-row').length,
    clearBtns: document.querySelectorAll('#rfoGroups button[data-a="gclear"]').length,
    text: (document.querySelector('#rfoGroups .rfo-row') || {}).innerText || ''
  }));
  await page.evaluate(() => { try { window.RFQ_OFFLINE.closePanel(); } catch (e) {} });
} catch (e) { out.offlineGroupsUi = { error: String(e && e.message || e).slice(0, 200) }; }

try {
  // 3) radio health UI
  await page.evaluate(() => window.rfqQuranRadio.open());
  await page.waitForFunction(() => !!document.getElementById('rdHealthCheck'), { timeout: 6000 });
  out.radioHealthUi = await page.evaluate(() => ({ btn: !!document.getElementById('rdHealthCheck'), text: document.getElementById('rdHealth').innerText }));
  await page.evaluate(() => { const p = document.getElementById('radioPage'); if (p) p.classList.remove('active'); try { shPg('mainApp'); } catch (e) {} });
} catch (e) { out.radioHealthUi = { error: String(e && e.message || e).slice(0, 200) }; }

try {
  // 4) what's new dialog
  await page.evaluate(() => window.rfqShowWhatsNew('تجربة تفاصيل التحديث الجديد', '16.28'));
  await page.waitForFunction(() => { const o = document.getElementById('rfqWhatsNew'); return !!(o && o.innerText.includes('الجديد في الإصدار 16.28') && o.innerText.includes('تجربة تفاصيل التحديث الجديد')); }, { timeout: 4000 });
  out.whatsNewUi = true;
  await page.evaluate(() => { const o = document.getElementById('rfqWhatsNew'); if (o) o.remove(); });
} catch (e) { out.whatsNewUi = false; out.whatsNewError = String(e && e.message || e).slice(0, 200); }

out.errors = out.errors.slice(0, 5);
out.ok = out.static.swSkipsLiveStream && out.static.swPendingHadith && out.static.radioRetry && out.static.radioHealth && out.static.extrasWhatsNew && out.static.offlineGroups
  && out.pendingHadithOpened && out.pendingHadithCleared && out.offlineGroupsUi && out.offlineGroupsUi.rows > 0 && out.offlineGroupsUi.clearBtns > 0
  && out.radioHealthUi && out.radioHealthUi.btn && out.whatsNewUi && out.errors.length === 0;
console.log(JSON.stringify(out, null, 1));
await browser.close().catch(() => {});
server.close();
try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
process.exit(out.ok ? 0 : 1);
