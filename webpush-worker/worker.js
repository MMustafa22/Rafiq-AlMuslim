/* رفيق المسلم — Web Push Worker (Cloudflare Cron كل دقيقة)
   يستقبل اشتراك المتصفح وجدول التنبيهات (مواقيت الصلاة + رياض الصالحين + التذكيرات) ويُرسلها عبر Web Push
   حتى لو كان التبويب مغلقًا. لا يُخزَّن أي محتوى شخصي: فقط الاشتراك والجدول الزمني. */
const VAPID_PUBLIC = 'BNVjDhNj0ffQff96tI4lUvKu6DlxaFrq6_xa8PKzVlfbf5H3swZMKvSs0k13ESS-yrXHBQQ6oiroBJ43emf3HJw';
const VAPID_X = '1WMOE2PR99B9_3q0jiVS8q7oOXFoWurr_Frw8rNWV9s';
const VAPID_Y = 'f5H3swZMKvSs0k13ESS-yrXHBQQ6oiroBJ43emf3HJw';
const VAPID_D = '-SObgtt19dB-CgCf9FypQDuQ-j_-Mb67tp6tJ2-MAoM';
const VAPID_SUBJECT = 'mailto:rafiq-almuslim@users.noreply.github.com';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' };
const enc = new TextEncoder();
function b64uEncode(buf) { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function b64uDecode(str) { const s = str.replace(/-/g, '+').replace(/_/g, '/'); const pad = s + '==='.slice((s.length + 3) % 4); const bin = atob(pad); const b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; }
function concat(...arrs) { const len = arrs.reduce((a, x) => a + x.length, 0); const out = new Uint8Array(len); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out; }
async function hmacSign(keyBytes, msg) { const k = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, msg)); }
async function hkdfExtract(salt, ikm) { return hmacSign(salt, ikm); }
async function hkdfExpand(prk, info, len) { let t = new Uint8Array(0), okm = new Uint8Array(0), i = 1; while (okm.length < len) { t = await hmacSign(prk, concat(t, info, new Uint8Array([i++]))); okm = concat(okm, t); } return okm.slice(0, len); }
function derToRaw(der) { const b = new Uint8Array(der); if (b[0] !== 0x30) return b; let o = 2; if (b[1] & 0x80) o += b[1] & 0x7f; o++; const rlen = b[o++]; const r = b.slice(o, o + rlen); o += rlen; o++; const slen = b[o++]; const s = b.slice(o, o + slen); const out = new Uint8Array(64); const rs = r.length === 33 ? r.slice(1) : r, ss = s.length === 33 ? s.slice(1) : s; out.set(rs, 32 - rs.length); out.set(ss, 64 - ss.length); return out; }
async function vapidHeader(endpoint) {
  const aud = new URL(endpoint).origin;
  const h = b64uEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const p = b64uEncode(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: VAPID_SUBJECT })));
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: VAPID_X, y: VAPID_Y, d: VAPID_D, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(h + '.' + p)));
  const raw = sig[0] === 0x30 ? derToRaw(sig) : sig;
  return 'vapid t=' + h + '.' + p + '.' + b64uEncode(raw) + ', k=' + VAPID_PUBLIC;
}
async function encryptPayload(payloadStr, uaPublicB64, authB64) {
  const uaPub = b64uDecode(uaPublicB64), auth = b64uDecode(authB64);
  const asKeys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asKeys.privateKey, 256));
  const prk0 = await hkdfExtract(auth, shared);
  const ikm = await hkdfExpand(prk0, concat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hkdfExtract(salt, ikm);
  const cek = await hkdfExpand(prk, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdfExpand(prk, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const rs = new Uint8Array([0, 0, 16, 0]);
  const header = concat(salt, rs, new Uint8Array([65]), asPub);
  const pt = concat(enc.encode(payloadStr), new Uint8Array([2]));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, tagLength: 128 }, key, pt));
  return concat(header, ct);
}
async function sendPush(sub, payload) {
  const body = await encryptPayload(JSON.stringify(payload), sub.keys.p256dh, sub.keys.auth);
  const auth = await vapidHeader(sub.endpoint);
  const res = await fetch(sub.endpoint, { method: 'POST', headers: { Authorization: auth, TTL: '86400', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' }, body });
  return res.status;
}
async function subId(endpoint) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(endpoint))); return b64uEncode(d).slice(0, 22); }
async function handleSubscribe(request, env) {
  let body; try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'bad-json' }, 400); }
  const sub = body && body.subscription;
  if (!sub || !sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return json({ ok: false, error: 'bad-subscription' }, 400);
  if (!/^https:\/\//.test(sub.endpoint)) return json({ ok: false, error: 'bad-endpoint' }, 400);
  const id = await subId(sub.endpoint);
  const jobs = Array.isArray(body.jobs) ? body.jobs.filter(j => j && j.id && typeof j.at === 'number' && j.at > Date.now() - 60000).slice(0, 1200) : [];
  await env.PUSH_KV.put('sub:' + id, JSON.stringify({ subscription: sub, jobs, updated: Date.now() }), { expirationTtl: 8 * 86400 });
  return json({ ok: true, id, jobs: jobs.length });
}
async function handleUnsubscribe(request, env) {
  let body; try { body = await request.json(); } catch (e) { return json({ ok: false }, 400); }
  if (body && body.endpoint) await env.PUSH_KV.delete('sub:' + await subId(body.endpoint));
  return json({ ok: true });
}
function json(obj, status = 200) { return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } }); }
const AUDIO_BASE = 'https://raw.githubusercontent.com/MMustafa22/Rafiq-AlMuslim-Audio/main/audio/merged/';
const AUDIO_FILES = { 'sabah.mp3': 1, 'masaa.mp3': 1, 'nomas.mp3': 1 };
function audioHeaders(extra) {
  return Object.assign({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges', 'Cache-Control': 'public, max-age=86400' }, extra || {});
}
async function proxyAudio(request, url) {
  const name = url.pathname.slice('/audio/merged/'.length);
  if (!AUDIO_FILES[name]) return json({ ok: false, error: 'not-found' }, 404);
  const range = request.headers.get('Range');
  const upstream = AUDIO_BASE + name;
  const headers = { 'User-Agent': 'rafiq-audio-proxy' };
  if (range) headers.Range = range;
  let lastErr = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(upstream, { method: request.method === 'HEAD' ? 'HEAD' : 'GET', headers, redirect: 'follow', cf: range ? undefined : { cacheTtl: 86400, cacheEverything: true } });
      if (!res.ok && res.status !== 206 && res.status !== 416) throw new Error('upstream ' + res.status);
      const h = audioHeaders({ 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes' });
      const cl = res.headers.get('Content-Length'); if (cl) h['Content-Length'] = cl;
      const cr = res.headers.get('Content-Range'); if (cr) h['Content-Range'] = cr;
      return new Response(request.method === 'HEAD' ? null : res.body, { status: res.status, headers: h });
    } catch (e) { lastErr = String(e && e.message || e); }
  }
  return json({ ok: false, error: 'audio-unavailable', detail: lastErr }, 502);
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname.indexOf('/audio/merged/') === 0) return proxyAudio(request, url);
    if (url.pathname === '/health') return json({ ok: true, service: 'rafiq-webpush' });
    if (url.pathname === '/config') return json({ ok: true, publicKey: VAPID_PUBLIC });
    if (url.pathname === '/subscribe' && request.method === 'POST') return handleSubscribe(request, env);
    if (url.pathname === '/unsubscribe' && request.method === 'POST') return handleUnsubscribe(request, env);
    return json({ ok: false, error: 'not-found' }, 404);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      const now = Date.now();
      let cursor;
      do {
        const list = await env.PUSH_KV.list({ prefix: 'sub:', cursor });
        cursor = list.list_complete ? undefined : list.cursor;
        for (const k of list.keys) {
          const raw = await env.PUSH_KV.get(k.name);
          if (!raw) continue;
          let rec; try { rec = JSON.parse(raw); } catch (e) { continue; }
          const id = k.name.slice(4);
          for (const job of rec.jobs || []) {
            if (job.at > now || job.at < now - 120000) continue;
            const sentKey = 'sent:' + id + ':' + job.id;
            if (await env.PUSH_KV.get(sentKey)) continue;
            await env.PUSH_KV.put(sentKey, '1', { expirationTtl: 172800 });
            try {
              const st = await sendPush(rec.subscription, { title: job.title, body: job.body, tag: job.tag, data: job.data || {}, icon: job.icon });
              if (st === 404 || st === 410) { await env.PUSH_KV.delete(k.name); break; }
            } catch (e) { console.error('push-fail', id, job.id, String(e && e.stack || e)); await env.PUSH_KV.delete(sentKey); }
          }
        }
      } while (cursor);
    })());
  }
};
