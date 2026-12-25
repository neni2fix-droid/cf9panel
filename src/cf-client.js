// Read-only Cloudflare API client. GET only, fixed paths, no caller-supplied URLs.
const BASE = 'https://api.cloudflare.com/client/v4';
const TIMEOUT_MS = 8000;
const MAX_PAGES = 20;

export class CfError extends Error {
  constructor(code) { super(code); this.code = code; }
}

const id = v => { if (!/^[0-9a-f]{32}$/.test(v)) throw new CfError('bad_config'); return v; };
const name = v => { if (!/^[A-Za-z0-9_-]{1,100}$/.test(v)) throw new CfError('malformed_response'); return v; };

export function config(env) {
  const account = id(env.CF_ACCOUNT_ID || '');
  const zones = String(env.CF_ZONE_IDS || '').split(',').filter(Boolean).map(id);
  return { account, zones };
}

// Every upstream path the Worker can ever call.
export const PATHS = {
  account: a => '/accounts/' + id(a),
  zones: a => '/zones?per_page=50&account.id=' + id(a),
  dns: z => '/zones/' + id(z) + '/dns_records?per_page=100',
  routes: z => '/zones/' + id(z) + '/workers/routes',
  scripts: a => '/accounts/' + id(a) + '/workers/scripts',
  deployments: (a, s) => '/accounts/' + id(a) + '/workers/scripts/' + name(s) + '/deployments',
  domains: a => '/accounts/' + id(a) + '/workers/domains',
  pages: a => '/accounts/' + id(a) + '/pages/projects',
  d1: a => '/accounts/' + id(a) + '/d1/database?per_page=100',
  r2: a => '/accounts/' + id(a) + '/r2/buckets',
  kv: a => '/accounts/' + id(a) + '/storage/kv/namespaces?per_page=100',
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function once(env, path) {
  if (!env.CF_API_TOKEN) throw new CfError('secret_missing');
  let res;
  try {
    res = await fetch(BASE + path, { method: 'GET', redirect: 'manual', headers: { authorization: 'Bearer ' + env.CF_API_TOKEN }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    throw new CfError(e && e.name === 'TimeoutError' ? 'timeout' : 'upstream_error');
  }
  let body = null;
  try { body = await res.json(); } catch { /* handled below */ }
  if (res.status === 401) throw new CfError('token_rejected');
  if (res.status === 403) {
    const notEnabled = body && Array.isArray(body.errors) && body.errors.some(e => e.code === 10042);
    throw new CfError(notEnabled ? 'not_enabled' : 'permission_denied');
  }
  if (res.status === 404) throw new CfError('not_found');
  if (res.status === 429) {
    const err = new CfError('rate_limited');
    err.retryAfter = Number(res.headers.get('retry-after'));
    throw err;
  }
  if (res.status >= 500) throw new CfError('upstream_error');
  if (!body || typeof body !== 'object') throw new CfError('malformed_response');
  if (!res.ok || body.success !== true) throw new CfError('upstream_error');
  return body;
}

// One retry for a short rate limit or a transient server error.
export async function get(env, path) {
  try {
    return await once(env, path);
  } catch (e) {
    const shortLimit = e.code === 'rate_limited' && e.retryAfter >= 0 && e.retryAfter <= 2;
    if (!shortLimit && e.code !== 'upstream_error') throw e;
    await sleep(shortLimit ? e.retryAfter * 1000 : 250);
    return once(env, path);
  }
}

// Collects a list across pages. key names the array inside result when it is not the result itself.
export async function list(env, path, key) {
  const items = [];
  let page = 1;
  let cursor = '';
  for (let n = 0; n < MAX_PAGES; n++) {
    const sep = path.includes('?') ? '&' : '?';
    const extra = cursor ? sep + 'cursor=' + encodeURIComponent(cursor) : page > 1 ? sep + 'page=' + page : '';
    const body = await get(env, path + extra);
    const rows = key ? body.result && body.result[key] : body.result;
    if (!Array.isArray(rows)) throw new CfError('malformed_response');
    items.push(...rows);
    const info = body.result_info || {};
    if (info.cursor && key) { cursor = info.cursor; continue; }
    const total = info.total_pages || (info.total_count && info.per_page ? Math.ceil(info.total_count / info.per_page) : 1);
    if (page >= total || rows.length === 0) return { items, truncated: false };
    page++;
  }
  return { items, truncated: true };
}
