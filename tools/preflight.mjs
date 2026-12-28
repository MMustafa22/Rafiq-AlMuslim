#!/usr/bin/env node
/* فحص ما قبل الإصدار (Preflight) — رفيق المسلم
   الاستخدام (من مجلد app أو من أي مكان):
     node tools/preflight.mjs [مسار APK]
   يتحقق من: تطابق الإصدار في version.json / files/VERSION / AndroidManifest في آخر _stage،
   وSW_VERSION وVERSION_HASH، وتوافق قوائم sw-rafiq.js، وversion APP في rafiq-extras.js،
   ثم فحوص APK: package + versionCode/Name + بصمة الشهادة + v2/v3 + zipalign،
   ثم RELEASE.json إن وُجد (بصمات APK والأرشيفات).
   الخروج: 0 = كل الفحوص ناجحة، 1 = يوجد فشل. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(__dirname, '..');
function findRoot(start) {
  const rootArg = process.argv.find(a => typeof a === 'string' && a.startsWith('--root='));
  if (rootArg) return path.resolve(rootArg.slice('--root='.length));
  let dir = path.resolve(start);
  while (true) {
    if (fs.existsSync(path.join(dir, 'app', 'version.json')) && fs.existsSync(path.join(dir, 'files'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.resolve(start, '..');
}
const ROOT = findRoot(APP);
const FILES = path.join(ROOT, 'files');
// --ci: source-only checks for GitHub Actions (no files/, no .work/_stage, no APK, no RELEASE.json in the repo).
const CI = process.argv.includes('--ci');
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log((ok ? '✅ PASS' : '❌ FAIL') + ' — ' + name + (detail ? '  [' + detail + ']' : ''));
}
function read(p) { return fs.readFileSync(p, 'utf8'); }
function sha256(p) { return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); }
function latestStage() {
  const work = path.join(ROOT, '.work');
  if (!fs.existsSync(work)) return null;
  const dirs = fs.readdirSync(work).filter(d => /^_stage-\d+\.\d+$/.test(d)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return dirs.length ? path.join(work, dirs[dirs.length - 1]) : null;
}
function findSdkBuildTools() {
  const candidates = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, path.join(os.homedir(), 'AppData/Local/Android/Sdk'), path.join(os.homedir(), 'Android/Sdk'), path.join(os.homedir(), 'Library/Android/sdk')].filter(Boolean);
  for (const sdk of candidates) {
    const bt = path.join(sdk, 'build-tools');
    if (!fs.existsSync(bt)) continue;
    const vers = fs.readdirSync(bt).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    for (const v of vers) {
      const d = path.join(bt, v);
      if (fs.existsSync(path.join(d, 'apksigner.bat')) || fs.existsSync(path.join(d, 'apksigner'))) return { dir: d, version: v };
    }
  }
  return null;
}
function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32', windowsHide: true });
  return { status: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

console.log('=== Preflight — رفيق المسلم ===\n');

/* 1) الإصدار */
let ver = null;
try { ver = JSON.parse(read(path.join(APP, 'version.json'))); check('version.json JSON صالح', true, `${ver.versionCode}/${ver.versionName}`); }
catch (e) { check('version.json JSON صالح', false, e.message); }
const code = Number(ver?.versionCode || 0), name = String(ver?.versionName || '');
check('versionCode و versionName موجودان', code > 0 && !!name, `${code}/${name}`);

if (CI) console.log('ℹ️ وضع --ci: فحوص المصدر فقط (بدون files/ وAPK وRELEASE.json)');
else {
const filesVersion = fs.existsSync(path.join(FILES, 'VERSION')) ? read(path.join(FILES, 'VERSION')).trim() : '';
check('files/VERSION يطابق version.json', filesVersion === name, `files=${filesVersion} vs ${name}`);
}

const stage = CI ? null : latestStage();
if (!CI) check('يوجد مجلد _stage في .work', !!stage, stage || 'none');
if (stage) {
  const manifest = path.join(stage, 'android-source', 'AndroidManifest.xml');
  if (fs.existsSync(manifest)) {
    const m = read(manifest);
    const mc = /android:versionCode="(\d+)"/.exec(m)?.[1];
    const mn = /android:versionName="([^"]+)"/.exec(m)?.[1];
    const pkg = /package="([^"]+)"/.exec(m)?.[1];
    check('AndroidManifest (آخر stage) يطابق الإصدار', mc === String(code) && mn === name && pkg === 'com.rafiq.almuslim', `${pkg} ${mc}/${mn}`);
  } else check('AndroidManifest موجود في آخر stage', false, manifest);
}

/* 2) Service Worker والقوائم */
const swPath = path.join(APP, 'sw-rafiq.js');
const sw = fs.existsSync(swPath) ? read(swPath) : '';
const swVer = /const SW_VERSION="([^"]+)"/.exec(sw)?.[1] || '';
const hash = /const VERSION_HASH="([^"]+)"/.exec(sw)?.[1] || '';
check('SW_VERSION يطابق versionName', swVer === name, swVer);
check('VERSION_HASH يخص هذا الإصدار', hash.endsWith('-' + code), hash);
function arr(src, key) {
  const i = src.indexOf('const ' + key + '=');
  if (i < 0) return null;
  const s = src.indexOf('[', i), e = src.indexOf('];', s);
  try { return JSON.parse(src.slice(s, e + 1)); } catch (_) { return null; }
}
const st = arr(sw, 'STATIC_FILES_RAW');
check('قائمة STATIC موجودة', Array.isArray(st), `static=${st?.length}`);
const extrasEntry = (st || []).find(x => x.startsWith('./rafiq-extras.js'));
check('rafiq-extras.js مُدرج في STATIC', !!extrasEntry, extrasEntry || '');
check('لا كود ميت لفحص التحديث في الـ SW', !sw.includes('startUpdateChecker') && !sw.includes('UPDATE_CHECK_FILES'));

/* 3) rafiq-extras.js يطابق الإصدار */
const extrasPath = path.join(APP, 'rafiq-extras.js');
if (fs.existsSync(extrasPath)) {
  const ex = read(extrasPath);
  const ev = /var APP_VERSION = '([^']+)'/.exec(ex)?.[1];
  const ec = Number(/var APP_VERSION_CODE = (\d+)/.exec(ex)?.[1] || 0);
  check('rafiq-extras.js يطابق version.json', ev === name && ec === code, `${ec}/${ev}`);
} else check('rafiq-extras.js موجود', false);
const idxHtml = read(path.join(APP, 'index.html'));
check('index.html يحمّل rafiq-extras.js', !!extrasEntry && idxHtml.includes(extrasEntry));
check('index.html يحمّل adhan محليًا (حساب بدون إنترنت)', idxHtml.includes('./adhan.umd.min.js'));

/* ?v= consistency: كل رابط ?v= في HTML/JS/CSS لازم يطابق STATIC_FILES_RAW حرفيًا، ونسخة واحدة لكل ملف */
const swRawList = (st || []).map(x => String(x));
const swRawSet = new Set(swRawList);
const swByPath = new Map();
const dupSw = [];
for (const x of swRawList) {
  const [p, q] = x.split('?');
  const key = p.replace(/^\.\//, '');
  if (swByPath.has(key)) dupSw.push(key);
  swByPath.set(key, q || '');
}
const vRefFiles = fs.readdirSync(APP).filter(f => /\.(html|js|css)$/.test(f) && f !== 'sw-rafiq.js');
const vRefRe = /(?<![A-Za-z0-9_./:-])(?:\.\/)?((?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:js|css|json|png|jpe?g|svg|html|woff2?))\?v=([A-Za-z0-9_.-]+)/g;
const refVersions = new Map();
for (const f of vRefFiles) {
  const text = read(path.join(APP, f));
  let m; vRefRe.lastIndex = 0;
  while ((m = vRefRe.exec(text))) {
    if (!refVersions.has(m[1])) refVersions.set(m[1], new Set());
    refVersions.get(m[1]).add(m[2]);
  }
}
const vConflicts = [], vMissing = [];
for (const [f, vers] of refVersions) {
  if (vers.size > 1) vConflicts.push(f + ' ?v=' + [...vers].join(' / '));
  const v = [...vers][0];
  if (!swRawSet.has('./' + f + '?v=' + v)) {
    const swq = swByPath.has(f) ? (swByPath.get(f) || 'بدون ?v=') : 'غير موجود';
    vMissing.push(f + '?v=' + v + ' (SW: ' + swq + ')');
  }
}
check('?v= موحّد لكل ملف (لا تعارض بين الصفحات والسكربتات)', vConflicts.length === 0, vConflicts.slice(0, 5).join(', '));
check('كل روابط ?v= موجودة حرفيًا في STATIC_FILES_RAW', vMissing.length === 0, vMissing.slice(0, 6).join(', '));
check('STATIC_FILES_RAW بلا مسارات مكررة', dupSw.length === 0, dupSw.slice(0, 5).join(', '));
const plainHtmlRefs = [];
for (const f of vRefFiles.filter(x => x.endsWith('.html'))) {
  const text = read(path.join(APP, f));
  for (const m of text.matchAll(/(?:src|href)=["']\.?\/([^"'?]+\.(?:js|css|html))["']/g)) {
    const key = m[1];
    if (swByPath.has(key) && swByPath.get(key)) plainHtmlRefs.push(f + ' → ' + key + ' (SW: ?' + swByPath.get(key) + ')');
  }
}
check('لا روابط HTML بدون ?v= لملفات الـ SW تستخدم ?v=', plainHtmlRefs.length === 0, plainHtmlRefs.slice(0, 5).join(', '));

/* 4) فحوص APK */
const argApk = !CI && process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : '';
const apkPath = argApk || path.join(FILES, `Rafiq-AlMuslim-${name}.apk`);
if (CI) { /* APK checks are skipped in CI (the APK is a release artifact, not in the repo) */ }
else if (!fs.existsSync(apkPath)) {
  check('ملف APK موجود', false, apkPath);
} else {
  console.log('\n--- فحص APK: ' + path.basename(apkPath));
  check('ملف APK موجود', true, path.basename(apkPath));
  const bt = findSdkBuildTools();
  if (!bt) { check('أدوات Android build-tools متاحة', false, 'اضبط ANDROID_HOME'); }
  else {
    const aapt = path.join(bt.dir, 'aapt');
    const apksigner = path.join(bt.dir, process.platform === 'win32' ? 'apksigner.bat' : 'apksigner');
    const zipalign = path.join(bt.dir, 'zipalign');
    const badging = run(aapt, ['dump', 'badging', apkPath]);
    const pkg = /package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'/.exec(badging.out);
    check('APK: package/version', !!pkg && pkg[1] === 'com.rafiq.almuslim' && pkg[2] === String(code) && pkg[3] === name, pkg ? `${pkg[1]} ${pkg[2]}/${pkg[3]}` : 'aapt failed');

    const kbPath = [path.join(ROOT, '.secrets', 'KEY-BACKUP.txt'), path.join(FILES, 'KEY-BACKUP.txt')].find(p => fs.existsSync(p)) || '';
    const kb = kbPath ? read(kbPath) : '';
    const expected = (/SHA-256\s*:\s*([0-9A-Fa-f:]{95})/.exec(kb)?.[1] || '').replace(/:/g, '').toLowerCase();
    const certs = run(apksigner, ['verify', '--print-certs', apkPath]);
    const cert = (/Signer #1 certificate SHA-256 digest:\s*([0-9a-f]+)/i.exec(certs.out)?.[1] || '').toLowerCase();
    check('بصمة شهادة التوقيع تطابق KEY-BACKUP.txt', !!cert && cert === expected, cert ? cert.slice(0, 12) + '…' + cert.slice(-6) : 'no cert');

    const v = run(apksigner, ['verify', '--verbose', apkPath]);
    check('التوقيع v2 + v3 ناجح', /Verified using v2 scheme[^\n]*:\s*true/.test(v.out) && /Verified using v3 scheme[^\n]*:\s*true/.test(v.out));
    check('توقيع v1 معطّل (اختياري)', /Verified using v1 scheme[^\n]*:\s*false/.test(v.out));

    const z = run(zipalign, ['-c', '-p', '4', apkPath]);
    check('zipalign -c -p 4', z.status === 0);
  }
}

/* 4.5) نظافة الملفات العامة والـ APK */
check('RELEASE.json غير موجود في app/ (فقط في files/)', !fs.existsSync(path.join(APP, 'RELEASE.json')));
const appApks = fs.readdirSync(APP).filter(f => f.endsWith('.apk'));
const redir = fs.existsSync(path.join(APP, '_redirects')) ? read(path.join(APP, '_redirects')) : '';
check('لا يوجد APK داخل app/ (يُستضاف على GitHub Releases)', appApks.length === 0, appApks.join(', '));
check('_redirects بلا أي روابط APK (التحميل من GitHub Releases مباشرة)', !/\.apk\b/i.test(redir) && redir.split('\n').some(l => l.trim() === '/download.html https://github.com/MMustafa22/Rafiq-AlMuslim/releases/latest 302'));
const bigFiles = [];
(function scanBig(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', 'tests', 'tools', '.github', '.wrangler'].includes(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) scanBig(p);
    else { const sz = fs.statSync(p).size; if (sz > 25 * 1024 * 1024) bigFiles.push(path.relative(APP, p) + ' ' + sz); }
  }
})(APP);
check('لا ملفات تتجاوز 25MiB في app/ (حد Cloudflare Pages للملف)', bigFiles.length === 0, bigFiles.join(', '));
if (!CI) {
  const cfDocs = ['README.md', 'CHANGES-v15.md', 'CAPACITOR-IOS.md', 'RELEASE.json', 'RELEASE-NOTES-KHAWATIR.txt', '.adhan-url.txt'].filter(f => fs.existsSync(path.join(ROOT, '.work', '_pack', 'cloudflare', f)));
  check('لا ملفات داخلية في حزمة Cloudflare', cfDocs.length === 0, cfDocs.join(', '));
}
const secretFiles = ['key.txt', 'KEY-BACKUP.txt', 'credentials.txt'].filter(f => fs.existsSync(path.join(FILES, f)));
check('ملفات أسرار التوقيع خارج files/ (في .secrets/)', secretFiles.length === 0, secretFiles.join(', '));

/* 5) RELEASE.json */
const relPath = path.join(FILES, 'RELEASE.json');
if (CI) { /* RELEASE.json is written at release time, not in the repo */ }
else if (fs.existsSync(relPath)) {
  try {
    const rel = JSON.parse(read(relPath));
    check('RELEASE.json الإصدار', rel.versionCode === code && rel.versionName === name, `${rel.versionCode}/${rel.versionName}`);
    if (rel.apk?.file && fs.existsSync(path.join(FILES, rel.apk.file))) {
      check('RELEASE.json بصمة APK', rel.apk.sha256 === sha256(path.join(FILES, rel.apk.file)));
      check('RELEASE.json حجم APK', Number(rel.apk.bytes) === fs.statSync(path.join(FILES, rel.apk.file)).size);
    } else check('RELEASE.json APK موجود', false);
    for (const a of rel.archives || []) {
      const p = path.join(FILES, a.file);
      if (!fs.existsSync(p)) { check('RELEASE.json أرشيف: ' + a.file, false, 'مفقود'); continue; }
      check('RELEASE.json أرشيف: ' + a.file, sha256(p) === a.sha256 && fs.statSync(p).size === Number(a.bytes));
    }
    const secretEntries = (rel.files || []).filter(x => /key\.txt|KEY-BACKUP|credentials/i.test(x.file || ''));
    check('RELEASE.json لا يسجل أسماء/بصمات ملفات الأسرار', secretEntries.length === 0, secretEntries.map(x => x.file).join(', '));
    if (rel.sw) check('RELEASE.json SW_VERSION/VERSION_HASH', rel.sw.version === swVer && rel.sw.hash === hash);
    if (rel.certificateSha256) check('RELEASE.json بصمة الشهادة', true, rel.certificateSha256.slice(0, 12) + '…');
    check('RELEASE.json الإصدار الحالي (ليس قديماً)', rel.versionCode === code, String(rel.versionCode));
  } catch (e) { check('RELEASE.json صالح', false, e.message); }
} else if (!CI) console.log('ℹ️ RELEASE.json غير موجود بعد (يُنشأ عند الإصدار).');

const failed = results.filter(r => !r.ok);
console.log('\n=== النتيجة: ' + (results.length - failed.length) + '/' + results.length + ' ناجح' + (failed.length ? ' — يوجد ' + failed.length + ' فشل' : ' — كل الفحوص ناجحة ✅') + ' ===');
process.exit(failed.length ? 1 : 0);
