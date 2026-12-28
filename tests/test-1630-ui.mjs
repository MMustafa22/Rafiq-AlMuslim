// v16.30: date/score bars full width, floating hub above the dock, widget pin button shows at once after off -> on.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const require2 = createRequire('D:/rafiq-almuslim-v15.2/app/tests/package.json');
const puppeteer = require2('puppeteer-core');
const APP = path.resolve('D:/rafiq-almuslim-v15.2/app');
const PORT = 9423;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  if (u === '/') u = '/index.html';
  const p = path.resolve(APP, '.' + u);
  if (!p.startsWith(APP) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rfq-ui-1630-'));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', userDataDir: userDir, args: ['--no-sandbox', '--disable-gpu', '--mute-audio'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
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
  if (typeof rafiqHubSync === 'function') rafiqHubSync();
  if (typeof window._forceBubbleLeft === 'function') window._forceBubbleLeft();
});
await wait(700);
out.layout = await page.evaluate(() => {
  const dock = document.getElementById('rfqHomeDock');
  const hub = document.getElementById('rafiqHub');
  const date = document.getElementById('dateBannerCard');
  const score = dock && dock.querySelector('.scr-card');
  if (!dock || !hub || !date || !score) return { missing: true };
  dock.parentNode && document.documentElement.style.setProperty('--rfq-dock-h', Math.ceil(dock.getBoundingClientRect().height) + 'px');
  if (typeof window._forceBubbleLeft === 'function') window._forceBubbleLeft();
  const dr = dock.getBoundingClientRect(), hr = hub.getBoundingClientRect(), dt = date.getBoundingClientRect(), sc = score.getBoundingClientRect();
  const dcs = getComputedStyle(dock), dts = getComputedStyle(date), scs = getComputedStyle(score);
  return {
    dockPadLeft: dcs.paddingLeft,
    dateLeft: Math.round(dt.left), dateRight: Math.round(dt.right),
    scoreLeft: Math.round(sc.left), scoreRight: Math.round(sc.right),
    dockLeft: Math.round(dr.left), dockRight: Math.round(dr.right),
    datePadL: dts.paddingLeft, datePadR: dts.paddingRight,
    scorePadL: scs.paddingLeft, scorePadR: scs.paddingRight,
    dockTop: Math.round(dr.top), hubBottom: Math.round(hr.bottom), hubW: Math.round(hr.width), hubVisible: hr.width > 0 && hr.height > 0,
    scoreHasDailyClass: score.classList.contains('daily-main-score') || !!score
  };
});
const L = out.layout;
out.layoutOk = !L.missing && L.dockPadLeft === '0px' && Math.abs(L.dateLeft - L.dockLeft) <= 1 && Math.abs(L.dateRight - L.dockRight) <= 1
  && Math.abs(L.scoreLeft - L.dockLeft) <= 1 && Math.abs(L.scoreRight - L.dockRight) <= 1 && L.datePadL === L.datePadR && L.scorePadL === '76px' && L.scorePadR === '14px'
  && L.hubVisible && L.hubBottom > L.dockTop;

// Widget pin button appears immediately after off -> on, stays until added, and triggers native pin.
out.widget = await page.evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  window.__pinCalls = 0;
  const st = { enabled: true, added: false, canPin: true, pin: '' };
  window.RafiqNative = {
    widgetStatus: () => JSON.stringify(st),
    setWidgetEnabled: (on) => { st.enabled = !!on; if (!on) st.pin = ''; },
    pinWidgetNow: () => { window.__pinCalls++; return true; }
  };
  try { localStorage.setItem('rfq_widget_on', '1'); } catch (e) {}
  if (typeof window.openRafiqSettings === 'function') window.openRafiqSettings();
  await wait(300);
  const pin = document.getElementById('rfqWgPin');
  const hint = document.getElementById('rfqWgHint');
  if (!pin || !hint) return { missing: true };
  const r = {};
  // off
  window.rfqWidgetSet(false);
  await wait(80);
  r.hiddenAfterOff = pin.hidden;
  r.statusAfterOff = st.enabled;
  // on again (off -> on)
  window.rfqWidgetSet(true);
  r.hiddenRightAfterOn = pin.hidden;
  r.hintRightAfterOn = hint.textContent;
  await wait(400);
  r.hiddenAfterPoll = pin.hidden;
  r.hintAfterPoll = hint.textContent;
  pin.click();
  await wait(80);
  r.pinCalls = window.__pinCalls;
  // once added, button hides
  st.added = true;
  window.rfqWidgetRefresh && window.rfqWidgetRefresh();
  await wait(50);
  r.hiddenWhenAdded = pin.hidden;
  r.hintWhenAdded = hint.textContent;
  return r;
});
const W = out.widget;
out.widgetOk = !W.missing && W.hiddenAfterOff === true && W.statusAfterOff === false
  && W.hiddenRightAfterOn === false && /أضفها للشاشة الرئيسية/.test(W.hintRightAfterOn || '')
  && W.hiddenAfterPoll === false && W.pinCalls === 1 && W.hiddenWhenAdded === true && /ظاهر/.test(W.hintWhenAdded || '');
out.errors = errors.slice(0, 5);
out.ok = out.layoutOk && out.widgetOk && out.errors.length === 0;
console.log(JSON.stringify(out, null, 1));
await browser.close().catch(() => {});
server.close();
try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
process.exit(out.ok ? 0 : 1);
