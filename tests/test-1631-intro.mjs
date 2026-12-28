// v16.31: intro page from 16.26 package kept (same design), skippable by tap, auto-hides, main page ready behind it.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const require2 = createRequire('D:/rafiq-almuslim-v15.2/app/tests/package.json');
const puppeteer = require2('puppeteer-core');
const APP = path.resolve('D:/rafiq-almuslim-v15.2/app');
const PORT = 9425;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]); if (u === '/') u = '/index.html';
  const p = path.resolve(APP, '.' + u);
  if (!p.startsWith(APP) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rfq-intro-'));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', userDataDir: userDir, args: ['--no-sandbox', '--disable-gpu', '--mute-audio'] });
const wait = ms => new Promise(r => setTimeout(r, ms));
const out = { static: {}, errors: [] };
const introSrc = fs.readFileSync(path.join(APP, 'intro.js'), 'utf8');
const idx = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
out.static.sameDesign = ['intro-logo-inner', 'icon-512.png', 'intro-name', 'رفيق المسلم', 'intro-progress-bar', 'introStarsContainer', 'intro-glow'].every(k => introSrc.includes(k));
out.static.arabicHint = introSrc.includes('اضغط لتخطي المقدمة') && !introSrc.includes('للskip');
out.static.lighter = introSrc.includes('var starCount=isLowEnd?5:10;') && introSrc.includes('hideTimer=setTimeout(hideIntro,1350);');
out.static.noDisplayNone = !idx.includes('>#mainApp{display:none!important}');
out.static.noForcedRevealLayout = !introSrc.includes('revealTimer=setTimeout(revealHome,450)');
out.static.hubStillHidden = introSrc.includes('body:not(.intro-done) #rafiqHub');

async function newPage() {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  page.on('pageerror', e => out.errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', req => { const u = req.url(); if (u.startsWith('http://127.0.0.1:' + PORT) || u.startsWith('data:') || u.startsWith('blob:')) req.continue(); else req.abort(); });
  return page;
}
// 1) visible intro, tap skips at once
{
  const page = await newPage();
  await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await wait(250);
  out.shown = await page.evaluate(() => {
    const i = document.getElementById('introScreen'); if (!i) return { exists: false };
    const r = i.getBoundingClientRect(); const cs = getComputedStyle(i);
    const m = document.getElementById('mainApp');
    return { exists: true, covers: r.width >= innerWidth - 1 && r.height >= innerHeight - 1, fixed: cs.position === 'fixed', z: cs.zIndex, ring: !!i.querySelector('.intro-logo-ring'), hint: (i.querySelector('.intro-skip-hint') || {}).textContent || '', name: (i.querySelector('.intro-name') || {}).textContent || '', locked: document.documentElement.classList.contains('intro-lock'), mainShown: !!m && getComputedStyle(m).display !== 'none' };
  });
  const t0 = Date.now();
  await page.click('#introScreen');
  for (let i = 0; i < 30; i++) { if (await page.evaluate(() => !document.getElementById('introScreen') && document.body.classList.contains('intro-done'))) break; await wait(50); }
  out.skipMs = Date.now() - t0;
  out.afterSkip = await page.evaluate(() => ({ gone: !document.getElementById('introScreen'), done: document.body.classList.contains('intro-done'), unlocked: !document.documentElement.classList.contains('intro-lock'), homeVisible: (() => { const m = document.getElementById('mainApp'); return !!m && getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().height > 100; })() }));
  await page.close();
}
// 2) auto hide without tap (fresh page, ~1.4s after animation start)
{
  const page = await newPage();
  await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await wait(1900);
  out.autoHidden = await page.evaluate(() => !document.getElementById('introScreen') && document.body.classList.contains('intro-done') && !document.documentElement.classList.contains('intro-lock'));
  await page.close();
}
out.shownOk = out.shown.exists && out.shown.covers && out.shown.fixed && out.shown.z === '99999' && out.shown.ring && /تخطي المقدمة/.test(out.shown.hint) && out.shown.name.trim() === 'رفيق المسلم' && out.shown.locked && out.shown.mainShown;
out.skipOk = out.afterSkip.gone && out.afterSkip.done && out.afterSkip.unlocked && out.afterSkip.homeVisible && out.skipMs < 1200;
out.errors = out.errors.slice(0, 5);
out.ok = Object.values(out.static).every(Boolean) && out.shownOk && out.skipOk && out.autoHidden === true && out.errors.length === 0;
console.log(JSON.stringify(out, null, 1));
await browser.close().catch(() => {});
server.close();
try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
process.exit(out.ok ? 0 : 1);
