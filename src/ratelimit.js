// D1-backed fixed-window rate limit for the public collector.
// Keyed by a salted SHA-256 of client IP + site; raw IP addresses are never stored.
// The Workers Rate Limiting binding was attached on staging but never returned 429 live
// (it is permissive and counts per location), so the counter lives in D1 instead.
// Fails open on any storage error so ingestion keeps working.

export const RL_LIMIT = 60;   // requests per window, per IP + site
export const RL_PERIOD = 60;  // seconds
const KEEP_WINDOWS = 3;       // old windows older than this many periods are deleted

const saltCache = new WeakMap(); // keyed by the D1 binding

async function salt(db) {
  if (saltCache.has(db)) return saltCache.get(db);
  const fresh = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join('');
  await db.prepare('INSERT OR IGNORE INTO collect_rate_salt(id, salt) VALUES(1, ?)').bind(fresh).run();
  const row = await db.prepare('SELECT salt FROM collect_rate_salt WHERE id = 1').first();
  if (!row || typeof row.salt !== 'string' || !row.salt) throw new Error('no salt');
  saltCache.set(db, row.salt);
  return row.salt;
}

export async function hashKey(db, ip, site) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode((await salt(db)) + '\n' + ip + '\n' + site));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// Returns { limited: boolean, retryAfter: seconds }.
export async function checkRate(env, ip, site, nowMs = Date.now()) {
  try {
    const db = env.ANALYTICS;
    const key = await hashKey(db, ip || 'unknown', site);
    const now = Math.floor(nowMs / 1000);
    const window = now - (now % RL_PERIOD);
    const row = await db.prepare(
      'INSERT INTO collect_rate(key_hash, window_start, n) VALUES(?, ?, 1) ' +
      'ON CONFLICT(key_hash, window_start) DO UPDATE SET n = n + 1 RETURNING n'
    ).bind(key, window).first();
    const n = Number(row && row.n);
    if (!Number.isFinite(n)) return { limited: false, retryAfter: 0 };
    if (n === 1 || n === RL_LIMIT + 1) {
      // Opportunistic cleanup of old windows; failure here must not block ingestion.
      try { await db.prepare('DELETE FROM collect_rate WHERE window_start < ?').bind(window - KEEP_WINDOWS * RL_PERIOD).run(); } catch { /* ignore */ }
    }
    return n > RL_LIMIT ? { limited: true, retryAfter: Math.max(1, window + RL_PERIOD - now) } : { limited: false, retryAfter: 0 };
  } catch {
    return { limited: false, retryAfter: 0 };
  }
}

export function resetSaltCache(db) { if (db) saltCache.delete(db); }
