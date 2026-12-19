#!/usr/bin/env node
/* رفع رقم الإصدار في كل الأماكن مرة واحدة.
   الاستخدام: node tools/bump-version.mjs <versionName> [versionCode]
   مثال: node tools/bump-version.mjs 15.98   → 1598
   يحدّث: app/version.json · files/VERSION · AndroidManifest.xml في آخر _stage (ويسمّي المجلد _stage-<ver>)
          app/sw-rafiq.js (SW_VERSION + VERSION_HASH) · app/rafiq-extras.js · app/index-part-08.js · app/_redirects
   لا يغيّر أرقام ?v=؛ ارفع ?v= لأي ملف عدّلته في مراجعه وفي STATIC_FILES_RAW (يفحصه preflight). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function findRoot(start) {
  let dir = path.resolve(start);
  while (true) {
    if (fs.existsSync(path.join(dir, 'app', 'version.json')) && fs.existsSync(path.join(dir, 'files'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error('project root not found (needs app/version.json and files/)');
}
const ROOT = process.env.RFQ_ROOT ? path.resolve(process.env.RFQ_ROOT) : findRoot(path.dirname(fileURLToPath(import.meta.url)));
const APP = path.join(ROOT, 'app');
const name = process.argv[2];
if (!name || !/^\d+\.\d+$/.test(name)) { console.error('usage: node tools/bump-version.mjs <major.minor> [code]'); process.exit(1); }
const [maj, min] = name.split('.').map(Number);
const code = Number(process.argv[3] || (maj * 100 + min));
const read = p => fs.readFileSync(p, 'utf8');
const write = (p, s) => fs.writeFileSync(p, s);

/* version.json */
const vjPath = path.join(APP, 'version.json');
const vj = JSON.parse(read(vjPath));
const oldName = String(vj.versionName || '');
vj.versionCode = code; vj.versionName = name;
write(vjPath, JSON.stringify(vj, null, 2) + '\n');
/* files/VERSION */
write(path.join(ROOT, 'files', 'VERSION'), name + '\n');
/* stage rename + manifest */
const work = path.join(ROOT, '.work');
const stages = fs.readdirSync(work).filter(d => /^_stage-\d+\.\d+$/.test(d));
const old = stages.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).pop();
if (!old) throw new Error('no _stage dir');
let stage = path.join(work, old);
const target = path.join(work, '_stage-' + name);
if (stage !== target) { fs.renameSync(stage, target); stage = target; }
const manifest = path.join(stage, 'android-source', 'AndroidManifest.xml');
let mf = read(manifest);
mf = mf.replace(/android:versionCode="\d+"/, 'android:versionCode="' + code + '"').replace(/android:versionName="[^"]+"/, 'android:versionName="' + name + '"');
write(manifest, mf);
/* sw */
{
  const f = path.join(APP, 'sw-rafiq.js');
  let s = read(f);
  s = s.replace(/const SW_VERSION="[^"]+"/, 'const SW_VERSION="' + name + '"');
  s = s.replace(/const VERSION_HASH="([^"]*?)-\d+"/, (m, p) => 'const VERSION_HASH="' + p + '-' + code + '"');
  write(f, s);
}
/* rafiq-extras.js */
{
  const f = path.join(APP, 'rafiq-extras.js');
  let s = read(f);
  s = s.replace(/var APP_VERSION = '[^']+'/, "var APP_VERSION = '" + name + "'");
  s = s.replace(/var APP_VERSION_CODE = \d+/, 'var APP_VERSION_CODE = ' + code);
  write(f, s);
}
/* index-part-08.js */
{
  const f = path.join(APP, 'index-part-08.js');
  let s = read(f);
  s = s.replace(/var RM_APP_VERSION="[^"]+"/, 'var RM_APP_VERSION="' + name + '"');
  write(f, s);
}
/* _redirects: الاسم المرقّم للإصدار الجديد يحوّل للاسم الثابت */
{
  const f = path.join(APP, '_redirects');
  if (fs.existsSync(f)) {
    let s = read(f);
    if (!s.trim()) s = '';
    if (!s.includes('/Rafiq-AlMuslim-' + name + '.apk ')) {
      if (s && !s.endsWith('\n')) s += '\n';
      s += '/Rafiq-AlMuslim-' + name + '.apk /Rafiq-AlMuslim.apk 302\n';
      write(f, s);
    }
  }
}
console.log('version ->', code, name, '| stage:', '_stage-' + name, '| previous:', oldName || '(none)');
