#!/usr/bin/env node
/* فحص دوري لحلقات د. سولافا سليم الرسمية على Apple Podcasts (iTunes Search API).
   يقارن الروابط الرسمية بالحلقات المعروفة في التطبيق؛ إذا نزلت حلقة جديدة يخرج بالكود 1
   ويكتب تقريرًا في reports/solafa-report.md لتفتح إشعارًا في GitHub.
   الاستخدام: node tools/check-solafa.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'reports');
const KNOWN = [
  'media.podeo.co/episodes/NDUwODI',
  'b59eeac9-c9fd-4e08-8b4b-82a060fffd86',
  '19649985',
];
const TERM = 'سولافا سليم';
const API = 'https://itunes.apple.com/search?term=' + encodeURIComponent(TERM) + '&entity=podcastEpisode&limit=100&country=eg';
fs.mkdirSync(OUT, { recursive: true });

let results = [];
let err = '';
for (let attempt = 0; attempt < 3 && !results.length; attempt++) {
  try {
    const res = await fetch(API, { headers: { 'User-Agent': 'RafiqContentWatch/1.0' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const j = await res.json();
    results = Array.isArray(j.results) ? j.results : [];
  } catch (e) {
    err = (e && e.message) || 'fetch failed';
    await new Promise(r => setTimeout(r, 1200));
  }
}

const eps = results
  .map(r => ({
    title: r.trackName || '',
    show: r.collectionName || '',
    date: String(r.releaseDate || '').slice(0, 10),
    url: r.previewUrl || '',
    page: r.trackViewUrl || '',
  }))
  .filter(r => /سولافا|سليم/.test(r.title) || /سولافا|سليم/.test(r.show));
const fresh = eps.filter(r => r.url && !KNOWN.some(k => r.url.includes(k)));

let md = '# فحص حلقات د. سولافا سليم الرسمية\n\n';
if (err && !results.length) {
  md += '- تعذّر الفحص: ' + err + '\n';
  fs.writeFileSync(path.join(OUT, 'solafa-report.md'), md);
  console.log(md);
  process.exitCode = 2;
}
md += '- الحلقات المعروفة في التطبيق: ' + KNOWN.length + '\n- الموجودة رسميًا الآن: ' + eps.length + '\n';
if (fresh.length) {
  md += '\n## حلقات جديدة تحتاج إضافتها إلى rafiq-tarbeya-data.js:\n';
  for (const r of fresh) {
    md += '- ' + r.title + ' — ' + r.show + ' (' + r.date + ')\n  - الصوت: ' + r.url + '\n  - الصفحة: ' + r.page + '\n';
  }
} else {
  md += '\n- لا توجد حلقات جديدة رسميًا.\n';
}
fs.writeFileSync(path.join(OUT, 'solafa-report.md'), md);
console.log(md);
process.exitCode = fresh.length ? 1 : 0;
