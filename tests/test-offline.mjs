// اختبار دخان أوفلاين: تحميل الصفحة → تفعيل SW → قطع الإنترنت → إعادة تحميل → التحقق من عرض الصفحة
// التشغيل: node tests/test-offline.mjs  (يتطلب Chrome + npm install)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(process.env.RFQ_APP_DIR || path.join(__dirname, '..'));
const PORT = Number(process.env.RFQ_TEST_PORT || 8901);
const CHROME = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webp': 'image/webp' };

const server = http.createServer((req, res) => {
  const u = new URL(req.url, `http://127.0.0.1:${PORT}`);
  let p = decodeURIComponent(u.pathname);
  if (p === '/') p = '/index.html';
  const candidate = path.resolve(APP_DIR, '.' + path.posix.normalize(p));
  if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  const ext = path.extname(candidate).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(candidate).pipe(res);
});
server.listen(PORT, '127.0.0.1');

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('requestfailed', r => errors.push('REQFAIL: ' + r.url()));

// 1) online load
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle2', timeout: 60000 });
// wait for SW active
await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, { timeout: 30000 }).catch(() => {});
await new Promise(r => setTimeout(r, 2000));

// 2) go offline
const cdp = await page.target().createCDPSession();
await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });

// 3) reload offline
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => errors.push('RELOAD: ' + e.message));
await new Promise(r => setTimeout(r, 3000));
const title = await page.title();
const htmlLen = await page.evaluate(() => document.body ? document.body.innerHTML.length : 0);

await browser.close();
server.close();

const ok = htmlLen > 1000;
console.log(JSON.stringify({ title, htmlLen, errors: errors.slice(0, 10), ok }, null, 2));
process.exit(ok ? 0 : 1);
