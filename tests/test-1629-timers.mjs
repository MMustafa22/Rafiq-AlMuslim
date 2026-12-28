// v16.29: no dangling timers when the radio stops or the page is hidden/left.
// - radio probes are aborted on visibility hidden, stop(), and leaving the radio page.
// - radio retry timer is cleared on stop().
// - the auto health-check timer is cancelled when the page is hidden.
// - sections pending-hadith timer is single (deduped) and cancelled on hide/pagehide.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const require2 = createRequire('D:/rafiq-almuslim-v15.2/app/tests/package.json');
const puppeteer = require2('puppeteer-core');
const APP = path.resolve('D:/rafiq-almuslim-v15.2/app');
const read = f => fs.readFileSync(path.join(APP, f), 'utf8');
const PORT = 9421;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  const p = path.resolve(APP, '.' + u);
  if (!p.startsWith(APP) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rfq-timers-1629-'));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', userDataDir: userDir, args: ['--no-sandbox', '--disable-gpu', '--mute-audio'] });
const page = await browser.newPage();
await page.setViewport({ width: 420, height: 860 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.setRequestInterception(true);
page.on('request', req => {
  const u = req.url();
  if (u.startsWith('http://127.0.0.1:' + PORT) || u.startsWith('data:') || u.startsWith('blob:')) return req.continue();
  return req.abort();
});
const wait = ms => new Promise(r => setTimeout(r, ms));
const out = { static: {}, errors: [] };
const radio = read('rafiq-radio.js'), sec = read('rafiq-sections.js');
out.static.radioAbortFn = radio.includes('function abortHealthProbes()');
out.static.radioStopClearsRetry = /function stop\(silent, msg\) \{[\s\S]*?retryTimer\) \{ clearTimeout\(retryTimer\); retryTimer = null; \}[\s\S]*?abortHealthProbes\(\)/.test(radio);
out.static.radioVisibilityAbort = radio.includes("document.addEventListener('visibilitychange', function () { if (document.hidden) abortHealthProbes(); });");
out.static.radioPagehideAbort = radio.includes("window.addEventListener('pagehide', abortHealthProbes);");
out.static.radioProbeTracksCtl = radio.includes('if (ctl) probeCtl.push(ctl);') && radio.includes('probeCtl.splice(i, 1)');
out.static.radioCheckGuard = radio.includes('if (healthChecking) return Promise.resolve();') && radio.includes('var my = ++probeGen;') && radio.includes('if (my !== probeGen) return;');
out.static.sectionsDedupe = sec.includes('function schedulePending(ms)') && sec.includes('clearPendingTimer();') && sec.includes("window.addEventListener('pagehide', clearPendingTimer);");
out.static.sectionsNoDirectTimers = !sec.includes('setTimeout(checkPending, 800)') && !sec.includes('function () { setTimeout(checkPending, 300); }');

await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
try {
  const res = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.rfqQuranRadio.open();
    window.__patchHidden = function (v) {
      try { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return v; } }); } catch (e) {}
      document.dispatchEvent(new Event('visibilitychange'));
    };
    window.__aborts = 0; window.__fetchCalls = 0;
    const realFetch = window.fetch;
    window.fetch = function (u, opts) {
      window.__fetchCalls++;
      const sig = opts && opts.signal;
      if (sig) sig.addEventListener('abort', function () { window.__aborts++; });
      return new Promise(function () {});
    };
    const H = window.rfqQuranRadio._health;
    const r = {};
    // 1) probes start, then visibility hidden aborts them
    window.rfqQuranRadio.checkSources(false);
    await wait(150);
    r.activeWhileChecking = H.activeProbes();
    r.checkingWhileRunning = H.isChecking();
    window.__patchHidden(true);
    await wait(100);
    r.activeAfterHidden = H.activeProbes();
    r.abortsAfterHidden = window.__aborts;
    r.checkingAfterHidden = H.isChecking();
    // second call while hidden (not manual) must not start probes
    const before = H.activeProbes();
    window.rfqQuranRadio.checkSources(false);
    await wait(100);
    r.noProbesWhileHidden = H.activeProbes() === before;
    // 2) visible again, then stop() aborts pending probes
    window.__patchHidden(false);
    window.rfqQuranRadio.checkSources(false);
    await wait(150);
    r.activeBeforeStop = H.activeProbes();
    window.rfqQuranRadio.stop(true);
    await wait(100);
    r.activeAfterStop = H.activeProbes();
    r.abortsAfterStop = window.__aborts;
    // 3) auto health timer cancelled on hide
    try { localStorage.setItem('rfq_radio_health_v1', JSON.stringify({ t: Date.now() - 13 * 3600 * 1000, bad: [] })); } catch (e) {}
    window.__fetchCalls = 0;
    window.rfqQuranRadio.open();
    r.hasTimerAfterOpen = H.hasTimer();
    window.__patchHidden(true);
    await wait(100);
    r.hasTimerAfterHide = H.hasTimer();
    await wait(1800);
    r.fetchCallsAfterHide = window.__fetchCalls;
    window.__patchHidden(false);
    window.fetch = realFetch;
    return r;
  });
  Object.assign(out, { radioTimer: res });
  out.radioTimerOk = res.activeWhileChecking > 0 && res.checkingWhileRunning === true && res.activeAfterHidden === 0 && res.abortsAfterHidden > 0 && res.checkingAfterHidden === false
    && res.noProbesWhileHidden === true && res.activeBeforeStop > 0 && res.activeAfterStop === 0 && res.abortsAfterStop > res.abortsAfterHidden
    && res.hasTimerAfterOpen === true && res.hasTimerAfterHide === false && res.fetchCallsAfterHide === 0;
} catch (e) { out.radioTimerError = String(e && e.message || e).slice(0, 300); out.radioTimerOk = false; }

out.errors = errors.slice(0, 5);
out.ok = Object.values(out.static).every(Boolean) && out.radioTimerOk && out.errors.length === 0;
console.log(JSON.stringify(out, null, 1));
await browser.close().catch(() => {});
server.close();
try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
process.exit(out.ok ? 0 : 1);
