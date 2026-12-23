#!/usr/bin/env node
/* فحص دوري لحلقات «رفيق التطوير» على archive.org عبر Metadata API.
   يفحص كل مجموعة (identifier) مرة واحدة بدل فحص 4993 رابطًا، ويتأكد أن كل ملف موجود وحجمه > 0.
   ملاحظة: التطبيق نفسه يجرب رابط /serve ثم metadata تلقائيًا عند فشل الرابط الأساسي.
   الاستخدام: node tools/check-tarbeya-links.mjs
   الخروج: 0 سليم | 1 توجد ملفات مفقودة/مجموعات ناقصة | 2 تعذّر الوصول للشبكة أو كل المجموعات. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'reports');
const src = fs.readFileSync(path.join(ROOT, 'rafiq-tarbeya-data.js'), 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const DATA = sandbox.window.RFQ_TARBEYA || { sheikhs: [], total: 0 };

const groups = new Map();
let total = 0;
for (const sh of DATA.sheikhs) {
  for (const se of sh.series) {
    for (const e of se.e) {
      total++;
      const m = /^https:\/\/archive\.org\/download\/([^/]+)\/(.+)$/.exec(e.u || '');
      if (!m) continue;
      const id = decodeURIComponent(m[1]);
      const file = decodeURIComponent(m[2].split('?')[0]);
      if (!groups.has(id)) groups.set(id, new Map());
      if (!groups.get(id).has(file)) groups.get(id).set(file, e.t || file);
    }
  }
}

const missing = [];
const badMeta = [];
let filesOk = 0;

async function checkId(id) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch('https://archive.org/metadata/' + encodeURIComponent(id), {
        headers: { 'User-Agent': 'RafiqLinkCheck/1.0' },
        signal: AbortSignal.timeout(25000),
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      if (!j || !j.server || !j.dir || !Array.isArray(j.files)) throw new Error('metadata ناقصة');
      const byName = new Map();
      for (const f of j.files) {
        const name = String((f && f.name) || '');
        if (!name) continue;
        byName.set(name.toLowerCase(), f);
      }
      for (const [file, title] of groups.get(id)) {
        const low = file.toLowerCase();
        const base = low.split('/').pop();
        let f = byName.get(low);
        if (!f) {
          for (const [name, cand] of byName) {
            if (name === base || name.endsWith('/' + base)) { f = cand; break; }
          }
        }
        if (!f || Number(f.size || 0) <= 0) missing.push({ id, file, title });
        else filesOk++;
      }
      return;
    } catch (e) {
      if (attempt === 1) badMeta.push({ id, error: (e && e.message) || 'error' });
      await new Promise(r => setTimeout(r, 900));
    }
  }
}

const ids = [...groups.keys()];
let next = 0;
async function lane() {
  while (next < ids.length) await checkId(ids[next++]);
}
await Promise.all(Array.from({ length: 4 }, lane));

const archiveFiles = [...groups.values()].reduce((a, m) => a + m.size, 0);
let md = '# فحص روابط رفيق التطوير (archive.org)\n\n';
md += '- مجموعات archive.org: ' + ids.length + '\n';
md += '- حلقات archive.org: ' + archiveFiles + ' من أصل ' + total + ' حلقة\n';
md += '- ملفات سليمة: ' + filesOk + '\n';
md += '- ملفات مفقودة/فارغة: ' + missing.length + '\n';
md += '- مجموعات تعذّر فحص بياناتها: ' + badMeta.length + '\n';
if (missing.length) {
  md += '\n## ملفات مفقودة (التطبيق سيجرب رابط /serve ثم metadata تلقائيًا، والأفضل تحديث الفهرس):\n';
  for (const m of missing.slice(0, 200)) md += '- `' + m.id + '/' + m.file + '` — ' + m.title + '\n';
  if (missing.length > 200) md += '- ... وباقي ' + (missing.length - 200) + ' ملفًا\n';
}
if (badMeta.length) {
  md += '\n## مجموعات تعذّر الوصول لبياناتها:\n';
  for (const b of badMeta) md += '- `' + b.id + '`: ' + b.error + '\n';
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'tarbeya-report.md'), md);
console.log(md.split('\n').slice(0, 10).join('\n'));
const allUnreachable = ids.length > 0 && badMeta.length === ids.length;
if (missing.length || badMeta.length) process.exit(allUnreachable ? 2 : 1);
process.exit(0);
