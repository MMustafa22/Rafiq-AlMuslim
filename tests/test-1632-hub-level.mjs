// v16.32: floating hub back in its old place (bottom-left over the score bar), "مبتدئ" opens the level list fully,
// and the install/update banner stays above the dock so it does not block the score bar.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const require2 = createRequire('D:/rafiq-almuslim-v15.2/app/tests/package.json');
const puppeteer = require2('puppeteer-core');
const APP = path.resolve('D:/rafiq-almuslim-v15.2/app');
const PORT = 9426;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]); if (u === '/') u = '/index.html';
  const p = path.resolve(APP, '.' + u);
  if (!p.startsWith(APP) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rfq-hub-1632-'));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', userDataDir: userDir, args: ['--no-sandbox', '--disable-gpu', '--mute-audio'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.setRequestInterception(true);
page.on('request', req => { const u = req.url(); if (u.startsWith('http://127.0.0.1:' + PORT) || u.startsWith('data:') || u.startsWith('blob:')) req.continue(); else req.abort(); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const out = { errors: [] };
await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await wait(4000);
await page.evaluate(() => {
  document.body.classList.add('intro-done');
  const i = document.getElementById('introScreen'); if (i) i.style.display = 'none';
  try { localStorage.setItem('rfq_hub_unlocked', '1'); } catch (e) {}
  // start from a clean page: remove any real install banner for the first check
  const b = document.getElementById('pwa-install-banner'); if (b) b.remove();
  if (typeof rafiqHubSync === 'function') rafiqHubSync();
  if (typeof window._forceBubbleLeft === 'function') window._forceBubbleLeft();
});
await wait(600);

// 1) hub in the old place (bottom-left, over the score bar) + score bar keeps space for it
out.layout = await page.evaluate(() => {
  const R = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right), top: Math.round(r.top), left: Math.round(r.left) }; };
  const dock = document.getElementById('rfqHomeDock');
  const score = dock && dock.querySelector('.scr-card');
  const hub = document.getElementById('rafiqHub');
  const toggle = document.getElementById('rafiqHubToggle');
  const lvNm = document.getElementById('lvNm');
  const scs = getComputedStyle(score), dcs = getComputedStyle(dock);
  return { vh: innerHeight, vw: innerWidth, dock: R(dock), score: R(score), hub: R(hub), toggle: R(toggle), lvNm: R(lvNm), scorePadL: scs.paddingLeft, scorePadR: scs.paddingRight, dockContain: dcs.contain, hubBottomStyle: hub.style.bottom, hubLeftStyle: hub.style.left };
});
const L = out.layout;
out.layoutOk = !!L.dock && !!L.toggle && !!L.score && L.dockContain === 'none'
  && L.scorePadL === '76px' && L.scorePadR === '14px'
  && L.toggle.left <= 20 && L.toggle.bottom >= L.vh - 24
  && L.toggle.bottom > L.dock.top && L.toggle.top < L.dock.bottom;

// 2) tap on "مبتدئ" opens the level list fully (not clipped by the dock)
async function tapLevel() {
  const pos = await page.evaluate(() => {
    const el = document.getElementById('lvNm'); const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const top = document.elementFromPoint(cx, cy);
    return { cx, cy, inside: !!top && (top === el || el.contains(top)), topTag: top ? top.tagName : '' };
  });
  await page.mouse.click(pos.cx, pos.cy);
  await wait(450);
  const res = await page.evaluate(() => {
    const det = document.getElementById('lvDet');
    const r = det.getBoundingClientRect();
    const cs = getComputedStyle(det);
    const cx = Math.min(innerWidth - 10, Math.max(10, r.left + r.width / 2));
    const cy = Math.min(innerHeight - 10, Math.max(10, r.top + Math.min(r.height / 2, 80)));
    const top = document.elementFromPoint(cx, cy);
    return { on: det.classList.contains('on'), display: cs.display, rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom) }, visiblePoint: !!top && (top === det || det.contains(top)), viewportH: innerHeight };
  });
  return { pos, res };
}
{
  const a = await tapLevel();
  out.levelOpen = a;
  out.levelOpenOk = a.pos.inside && a.res.on && a.res.display === 'block' && a.res.rect.h > 150 && a.res.rect.w > 200 && a.res.rect.top >= 0 && a.res.visiblePoint;
  // close again
  await page.evaluate(() => { const d = document.getElementById('lvDet'); if (d) d.classList.remove('on'); });
  await wait(150);
}

// 3) with an install banner, the dock and "مبتدئ" stay usable and the banner sits above the dock
{
  await page.evaluate(() => {
    const b = document.createElement('div'); b.id = 'pwa-install-banner';
    b.innerHTML = '<div style="position:fixed;bottom:0;left:0;right:0;z-index:99999;height:60px;background:#050b14">أضف التطبيق للشاشة الرئيسية</div>';
    document.body.appendChild(b);
    if (typeof window._forceBubbleLeft === 'function') window._forceBubbleLeft();
  });
  await wait(250);
  out.banner = await page.evaluate(() => {
    const b = document.querySelector('#pwa-install-banner > div'); const r = b.getBoundingClientRect();
    const dock = document.getElementById('rfqHomeDock').getBoundingClientRect();
    const dockCs = getComputedStyle(document.getElementById('rfqHomeDock'));
    return { rect: { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) }, dockTop: Math.round(dock.top), dockZ: dockCs.zIndex, bannerZ: getComputedStyle(b).zIndex };
  });
  const a = await tapLevel();
  out.levelWithBanner = a;
  const B = out.banner, R = a.res;
  out.bannerOk = B.rect.h > 0 && B.rect.bottom <= B.dockTop + 1 && Number(B.bannerZ) < Number(B.dockZ) && a.pos.inside && R.on && R.visiblePoint && R.rect.h > 150;
  // close the list
  await page.evaluate(() => { const d = document.getElementById('lvDet'); if (d) d.classList.remove('on'); });
  await wait(150);
  // 4) hub toggle still opens the hub menu with the banner present
  out.hubOpen = await page.evaluate(() => {
    const t = document.getElementById('rafiqHubToggle'); const r = t.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const top = document.elementFromPoint(cx, cy);
    return { cx, cy, hit: !!top && (top === t || t.contains(top)) };
  });
  await page.mouse.click(out.hubOpen.cx, out.hubOpen.cy);
  await wait(450);
  out.hubOpenState = await page.evaluate(() => {
    const hub = document.getElementById('rafiqHub'), menu = document.getElementById('rafiqHubMenu');
    const cs = menu ? getComputedStyle(menu) : null;
    const r = menu ? menu.getBoundingClientRect() : null;
    return { open: hub.classList.contains('open'), menuDisplay: cs && cs.display, menuOpacity: cs && cs.opacity, menuPe: cs && cs.pointerEvents, menuW: r ? Math.round(r.width) : 0, menuH: r ? Math.round(r.height) : 0 };
  });
  const H = out.hubOpenState;
  out.hubOpenOk = out.hubOpen.hit && H.open && H.menuDisplay !== 'none' && Number(H.menuOpacity) > 0.5 && H.menuPe === 'auto' && H.menuW > 100 && H.menuH > 100;
}

out.errors = errors.slice(0, 5);
out.ok = out.layoutOk && out.levelOpenOk && out.bannerOk && out.hubOpenOk && out.errors.length === 0;
console.log(JSON.stringify(out, null, 1));
await page.screenshot({ path: 'D:/rafiq-almuslim-v15.2/.work/hub-1632.png' });
await browser.close().catch(() => {});
server.close();
try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
process.exit(out.ok ? 0 : 1);
