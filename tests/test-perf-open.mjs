// v16.28: measure opening time of the home page and the Quran page on a local server.
// Prints the numbers and fails only when a page is clearly too slow.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const require2 = createRequire('D:/rafiq-almuslim-v15.2/app/tests/package.json');
const puppeteer = require2('puppeteer-core');
const APP = path.resolve('D:/rafiq-almuslim-v15.2/app');
const PORT = 9420;
const LIMIT_HOME_MS = 10000, LIMIT_QURAN_MS = 12000;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  const p = path.resolve(APP, '.' + u);
  if (!p.startsWith(APP) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rfq-perf-1628-'));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', userDataDir: userDir, args: ['--no-sandbox', '--disable-gpu', '--mute-audio'] });
const page = await browser.newPage();
await page.setViewport({ width: 420, height: 860 });
await page.setRequestInterception(true);
page.on('request', req => {
  const u = req.url();
  if (u.startsWith('http://127.0.0.1:' + PORT) || u.startsWith('data:') || u.startsWith('blob:')) return req.continue();
  return req.abort();
});
const out = {};
try {
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => document.readyState === 'complete' || document.readyState === 'interactive', { timeout: 60000 });
  out.homeDomReadyMs = Date.now() - t0;
  const h = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0] || {}; return { dcl: Math.round(n.domContentLoadedEventEnd || 0), load: Math.round(n.loadEventEnd || 0) }; });
  out.home = h;
  const q0 = Date.now();
  await page.goto(`http://127.0.0.1:${PORT}/quran.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => document.querySelectorAll('#surahList .item-card').length >= 114, { timeout: 60000 });
  out.quranListReadyMs = Date.now() - q0;
  const q = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0] || {}; return { dcl: Math.round(n.domContentLoadedEventEnd || 0), load: Math.round(n.loadEventEnd || 0) }; });
  out.quran = q;
  out.ok = out.homeDomReadyMs < LIMIT_HOME_MS && out.quranListReadyMs < LIMIT_QURAN_MS;
} catch (e) { out.error = String(e && e.message || e).slice(0, 300); out.ok = false; }
out.limits = { homeMs: LIMIT_HOME_MS, quranMs: LIMIT_QURAN_MS };
console.log(JSON.stringify(out, null, 1));
await browser.close().catch(() => {});
server.close();
try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
process.exit(out.ok ? 0 : 1);
