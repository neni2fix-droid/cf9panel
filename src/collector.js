// Public analytics ingestion. The only unauthenticated write in the Worker.
import { allowed } from './sites.js';
import { text } from './http.js';
import { checkRate } from './ratelimit.js';

export const MAX_BODY = 4096;
const CORS = { 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type' };

function originHost(origin) {
  try { const u = new URL(origin); return u.protocol === 'https:' && allowed(u.hostname) ? u.hostname : ''; } catch { return ''; }
}

async function readCapped(request) {
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY || !request.body) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  return new Blob(chunks).text();
}

export function cleanPath(p) {
  const raw = typeof p === 'string' ? p.split(/[?#]/)[0].replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 240) : '';
  return raw.startsWith('/') ? raw : '/';
}

export async function collect(request, env) {
  const origin = request.headers.get('origin') || '';
  const host = originHost(origin);
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { ...CORS, 'access-control-max-age': '86400', ...(host ? { 'access-control-allow-origin': origin } : {}) } });
  }
  if (request.method !== 'POST') return text('method not allowed', 405, { allow: 'POST, OPTIONS' });
  if (!host) return text('origin not allowed', 403);
  const rl = await checkRate(env, request.headers.get('cf-connecting-ip') || 'unknown', host);
  if (rl.limited) return text('too many requests', 429, { 'retry-after': String(rl.retryAfter) });
  const body = await readCapped(request);
  if (body === null) return text('payload too large or empty', 413);
  let d;
  try { d = JSON.parse(body); } catch { return text('bad json', 400); }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return text('bad payload', 400);
  if (d.site !== host) return text('origin not allowed', 403);
  let referrer = '';
  try { referrer = typeof d.referrer === 'string' && d.referrer ? new URL(d.referrer).hostname.slice(0, 253) : ''; } catch { /* ignore */ }
  const ua = typeof d.ua === 'string' ? d.ua.slice(0, 300).toLowerCase() : '';
  const device = /ipad|tablet/.test(ua) ? 'tablet' : /mobile|android|iphone/.test(ua) ? 'mobile' : 'desktop';
  const visitor = typeof d.visitor === 'string' ? d.visitor.slice(0, 80) : '';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(host + ':' + visitor));
  const hash = [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('');
  try {
    await env.ANALYTICS.prepare('INSERT INTO page_events(site,page_path,referrer_host,country,device,visitor_hash) VALUES(?,?,?,?,?,?)')
      .bind(host, cleanPath(d.path), referrer, (request.cf && request.cf.country) || 'unknown', device, hash).run();
  } catch {
    return text('temporarily unavailable', 503);
  }
  return text('ok', 200, { ...CORS, 'access-control-allow-origin': origin });
}
