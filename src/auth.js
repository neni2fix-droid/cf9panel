// Cloudflare Access JWT validation. Fails closed: any doubt returns { ok: false }.
const KEY_TTL_MS = 60 * 60 * 1000;
const REFETCH_MIN_MS = 60 * 1000;
let cache = { team: '', keys: new Map(), at: 0 };

export function resetKeyCache() { cache = { team: '', keys: new Map(), at: 0 }; }

const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const part = s => JSON.parse(new TextDecoder().decode(b64(s)));

async function loadKeys(team, now) {
  const res = await fetch('https://' + team + '/cdn-cgi/access/certs', { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error('certs');
  const keys = new Map();
  for (const jwk of (await res.json()).keys) {
    keys.set(jwk.kid, await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']));
  }
  cache = { team, keys, at: now };
}

async function keyFor(team, kid, now) {
  const age = now - cache.at;
  if (cache.team !== team || age > KEY_TTL_MS || (!cache.keys.has(kid) && age > REFETCH_MIN_MS)) await loadKeys(team, now);
  return cache.keys.get(kid);
}

export async function verifyAccess(request, env, now = Date.now()) {
  const team = env.ACCESS_TEAM_DOMAIN || '';
  const aud = env.ACCESS_AUD || '';
  if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(team) || !aud) return { ok: false, reason: 'not_configured' };
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token || token.length > 8192) return { ok: false, reason: 'missing' };
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return { ok: false, reason: 'malformed' };
    const header = part(parts[0]);
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return { ok: false, reason: 'alg' };
    const key = await keyFor(team, header.kid, now);
    if (!key) return { ok: false, reason: 'unknown_key' };
    const good = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
    if (!good) return { ok: false, reason: 'signature' };
    const claims = part(parts[1]);
    const seconds = Math.floor(now / 1000);
    if (claims.iss !== 'https://' + team) return { ok: false, reason: 'issuer' };
    if (![].concat(claims.aud).includes(aud)) return { ok: false, reason: 'audience' };
    if (typeof claims.exp !== 'number' || claims.exp <= seconds) return { ok: false, reason: 'expired' };
    if (typeof claims.nbf === 'number' && claims.nbf > seconds + 60) return { ok: false, reason: 'not_yet_valid' };
    if (typeof claims.email !== 'string' || !claims.email) return { ok: false, reason: 'no_identity' };
    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
  }
}
