// اختبار إشعارات الصلاة بساعة وهمية (بدون Chrome): نافذة وقت الصلاة، وقت تذكير «لسه فيه وقت» بعد الإقامة،
// زر «صليت ✅» (تخزين prayed-<date>-<prayer> وعدم إرسال post بعدها).
// التشغيل: node tests/test-notifications-fake-clock.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(process.env.RFQ_APP_DIR || path.join(__dirname, '..'));

const clock = { now: new Date(2026, 11, 23, 11, 0, 0).getTime() };
const RealDate = Date;
class FakeDate extends RealDate {
  constructor(...args) { if (args.length === 0) super(clock.now); else super(...args); }
  static now() { return clock.now; }
}
function setClock(y, mo, d, h, mi, s = 0) { clock.now = new RealDate(y, mo - 1, d, h, mi, s).getTime(); }

const mem = Object.create(null);
const shown = [];
const listeners = {};
const sandbox = {
  console,
  Date: FakeDate,
  URL, URLSearchParams, TextEncoder, TextDecoder, Blob, Response, Request, Headers, AbortController,
  setTimeout, clearTimeout, setInterval, clearInterval,
  Notification: { permission: 'granted' },
  TimestampTrigger: class TimestampTrigger { constructor(ts) { this.timestamp = Number(ts); } },
  indexedDB: { open() { return {}; } },
  caches: { keys: async () => [], open: async () => ({ keys: async () => [], match: async () => null, put: async () => {}, delete: async () => false }) },
  fetch: async () => new Response('', { status: 200 }),
  navigator: {},
};
sandbox.self = sandbox;
sandbox.location = { href: 'https://rafiqalmuslim.pages.dev/sw-rafiq.js', origin: 'https://rafiqalmuslim.pages.dev' };
sandbox.addEventListener = (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); };
sandbox.clients = { matchAll: async () => [], claim: async () => {}, openWindow: async () => null };
sandbox.registration = {
  showNotification: async (title, opts) => { shown.push({ title, opts }); },
  getNotifications: async () => [],
};
sandbox.skipWaiting = async () => {};
sandbox.importScripts = (...files) => {
  for (const f of files) {
    const p = path.resolve(APP, f.replace(/^\.\//, ''));
    vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: p });
  }
};
const ctx = vm.createContext(sandbox);
for (const f of ['prayer-window.js', 'sw-rafiq.js']) {
  const p = path.join(APP, f);
  vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: p });
}

// استبدال التخزين والجدولة بما يمكن فحصه
vm.runInContext(`
  __mem = Object.create(null);
  _dbGet = async function(store, key) { var v = __mem[store + ':' + key]; return v === undefined ? null : v; };
  _dbSet = async function(store, key, value) { __mem[store + ':' + key] = value; };
  _supportsTimestampTriggers = function() { return true; };
  _clearTimestampNotifications = async function() {};
  _quietNow = function() { return false; };
  _showNotification = async function(title, body, icon, data, extra) { __notified.push({ title: title, body: body, data: data || {}, extra: extra || {} }); return true; };
  __notified = [];
`, ctx);
const run = code => vm.runInContext(code, ctx);
const memSet = (k, v) => { run(`__mem[${JSON.stringify(k)}] = ${JSON.stringify(v)}`); };
const memGet = k => run(`__mem[${JSON.stringify(k)}] == null ? null : __mem[${JSON.stringify(k)}]`);
const clearState = () => { shown.length = 0; run('__notified.length = 0; __mem = Object.create(null);'); };

const pass = [];
function ok(name, cond, extra) { assert.ok(cond, name + (extra ? ' — ' + JSON.stringify(extra) : '')); pass.push(name); }

/* ============ 1) نافذة وقت الصلاة (مثال القاهرة 14:59) ============ */
const times = { fajr: '05:00', sunrise: '06:30', duha: '06:50', dhuhr: '12:00', asr: '14:50', maghrib: '17:30', isha: '19:00' };
const win = (key, h, m) => run(`RFQ_PRAYER_WINDOW.isWindowOpen(${JSON.stringify(times)}, ${JSON.stringify(key)}, ${h * 60 + m})`);
ok('dhuhr window closed at 14:59', win('dhuhr', 14, 59) === false);
ok('asr window open at 14:59', win('asr', 14, 59) === true);
ok('dhuhr window open at 12:05', win('dhuhr', 12, 5) === true);
ok('asr window closed at 17:25 (after maghrib-10)', win('asr', 17, 25) === false);
ok('postAfter never before iqama+10', run('RFQ_PRAYER_WINDOW.postAfter(15, 15)') === 25 && run('RFQ_PRAYER_WINDOW.postAfter(15, 30)') === 40 && run('RFQ_PRAYER_WINDOW.postAfter(40, 15)') === 40);

/* ============ 2) الجدولة: التذكير بعد الإقامة بعشر دقائق ============ */
const settings = {
  desktopNotifEnabled: true, preAzanMinutes: 15, postAzanMinutes: 15, iqamaDelayMinutes: 15,
  postAzanEnabled: true, iqamaEnabled: true, azanEnabled: true, athkarNotificationsEnabled: false,
  hifzReminderEnabled: false, missedReminderEnabled: false, fridaySalawatEnabled: false, ramadanFastingEnabled: false,
  quietEnabled: false,
};
async function schedule(nowArgs, st = settings) {
  clearState();
  setClock(...nowArgs);
  await run(`_scheduleNextPrayer(${JSON.stringify(times)}, ${JSON.stringify(st)})`);
  return shown.slice();
}
const ts = (y, mo, d, h, mi) => new RealDate(y, mo - 1, d, h, mi, 0, 0).getTime();
let jobs = await schedule([2026, 12, 23, 11, 0]);
const byEvent = (ev, key) => jobs.find(j => j.opts.data && j.opts.data.rmEvent === ev && j.opts.data.prayerKey === key);
const dhuhrPost = byEvent('post', 'dhuhr');
const dhuhrIqama = byEvent('iqama', 'dhuhr');
ok('iqama scheduled at azan + 15', dhuhrIqama && dhuhrIqama.opts.showTrigger.timestamp === ts(2026, 12, 23, 12, 15), dhuhrIqama && dhuhrIqama.opts.showTrigger.timestamp);
ok('post scheduled after iqama (+10) not at 12:15', dhuhrPost && dhuhrPost.opts.showTrigger.timestamp === ts(2026, 12, 23, 12, 25), dhuhrPost && dhuhrPost.opts.showTrigger.timestamp);
ok('post has prayed action "صليت ✅"', dhuhrPost && dhuhrPost.opts.actions.some(a => a.action === 'prayed' && a.title.includes('صليت')));
ok('iqama has prayed action "صليت ✅"', dhuhrIqama && dhuhrIqama.opts.actions.some(a => a.action === 'prayed' && a.title.includes('صليت')));
const dhuhrAzan = byEvent('azan', 'dhuhr');
ok('azan has prayed action "صليت ✅"', dhuhrAzan && dhuhrAzan.opts.actions.some(a => a.action === 'prayed' && a.title.includes('صليت')));
ok('hourly Riyad hadith scheduled 12:00..22:00', jobs.some(j => j.opts.data && j.opts.data.rmEvent === 'riyad' && j.opts.data.prayerKey === 'h12') && jobs.some(j => j.opts.data && j.opts.data.rmEvent === 'riyad' && j.opts.data.prayerKey === 'h22') && !jobs.some(j => j.opts.data && j.opts.data.rmEvent === 'riyad' && j.opts.data.prayerKey === 'h23'));

jobs = await schedule([2026, 12, 23, 11, 0], { ...settings, iqamaDelayMinutes: 25, postAzanMinutes: 15 });
ok('iqama 25 -> post at 12:35 (not 12:25)', (() => { const p = jobs.find(j => j.opts.data && j.opts.data.rmEvent === 'post' && j.opts.data.prayerKey === 'dhuhr'); return p && p.opts.showTrigger.timestamp === ts(2026, 12, 23, 12, 35); })());
jobs = await schedule([2026, 12, 23, 11, 0], { ...settings, iqamaDelayMinutes: 10, postAzanMinutes: 30 });
ok('post 30 > iqama 10+10 -> post at 12:30', (() => { const p = jobs.find(j => j.opts.data && j.opts.data.rmEvent === 'post' && j.opts.data.prayerKey === 'dhuhr'); return p && p.opts.showTrigger.timestamp === ts(2026, 12, 23, 12, 30); })());

/* ============ 3) prayed-<date>-<prayer> يمنع جدولة post ============ */
clearState();
setClock(2026, 12, 23, 11, 0);
memSet('notified:prayed-20261223-dhuhr', 1);
await run(`_scheduleNextPrayer(${JSON.stringify(times)}, ${JSON.stringify(settings)})`);
ok('prayed dhuhr -> no post scheduled today', !shown.some(j => j.opts.data && j.opts.data.rmEvent === 'post' && j.opts.data.prayerKey === 'dhuhr' && j.opts.data.dateKey === '20261223'));
ok('prayed dhuhr -> iqama still scheduled', shown.some(j => j.opts.data && j.opts.data.rmEvent === 'iqama' && j.opts.data.prayerKey === 'dhuhr'));

/* ============ 4) _checkAndNotify (بدون TimestampTrigger) عند 12:15 ثم 12:26 ============ */
run('_supportsTimestampTriggers = function() { return false; };');
async function checkAt(y, mo, d, h, mi, prePrayed) {
  clearState();
  setClock(y, mo, d, h, mi);
  memSet('schedule:times', times);
  memSet('schedule:settings', settings);
  memSet('schedule:date', new FakeDate().toDateString());
  if (prePrayed) memSet('notified:prayed-20261223-dhuhr', 1);
  await run('_checkAndNotify()');
  return run('__notified');
}
let n = await checkAt(2026, 12, 23, 12, 15);
const nEv = (arr, ev, key) => arr.find(x => x.data && x.data.rmEvent === ev && x.data.prayerKey === key);
ok('12:15 -> iqama fires', !!nEv(n, 'iqama', 'dhuhr'), n.map(x => x.data.rmEvent + ':' + x.data.prayerKey));
ok('12:15 -> post does NOT fire (post at 12:25)', !nEv(n, 'post', 'dhuhr'));
n = await checkAt(2026, 12, 23, 12, 26);
ok('12:26 -> post fires', !!nEv(n, 'post', 'dhuhr'), n.map(x => x.data.rmEvent + ':' + x.data.prayerKey));
n = await checkAt(2026, 12, 23, 12, 26, true);
ok('12:26 -> post skipped when prayed', !nEv(n, 'post', 'dhuhr'));
n = await checkAt(2026, 12, 23, 14, 59);
ok('14:59 -> no dhuhr post/azan catch-up (window closed)', !nEv(n, 'post', 'dhuhr') && !nEv(n, 'azan', 'dhuhr'));

/* ============ 5) notificationclick على زر «صليت ✅» ============ */
clearState();
setClock(2026, 12, 23, 12, 25);
memSet('schedule:times', times);
memSet('schedule:settings', settings);
const clickHandlers = listeners['notificationclick'] || [];
assert.ok(clickHandlers.length > 0, 'notificationclick handler registered');
let waited = null;
await clickHandlers[0]({
  action: 'prayed',
  notification: { close() {}, data: { rmEvent: 'post', prayerKey: 'dhuhr', dateKey: '20261223' } },
  waitUntil(p) { waited = p; },
});
if (waited) await waited;
ok('prayed click stores prayed-20261223-dhuhr in IndexedDB', !!memGet('notified:prayed-20261223-dhuhr'));

console.log('PASS', pass.length, 'checks');
pass.forEach(x => console.log('  ✓', x));
process.exit(0);
