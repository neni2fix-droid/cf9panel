// /api/cf/* handlers: normalised, minimal output. Nothing from upstream is forwarded as-is.
import { CfError, PATHS, config, get, list } from './cf-client.js';

const FRESH_MS = 60 * 1000;
const STALE_MS = 10 * 60 * 1000;
const cache = new Map();
export function resetCache() { cache.clear(); }

const str = v => (typeof v === 'string' ? v : null);
const STALE_OK = new Set(['rate_limited', 'upstream_error', 'timeout', 'malformed_response']);

// A section is one card or table. It fails on its own so one missing permission does not blank the page.
async function section(env, key, load, now) {
  if (!env.CF_API_TOKEN) return { state: 'secret_missing' };
  const hit = cache.get(key);
  if (hit && now - hit.at < FRESH_MS) return { state: 'ok', ...hit.data };
  try {
    const data = await load();
    cache.set(key, { at: now, data });
    return { state: 'ok', ...data };
  } catch (e) {
    const code = e instanceof CfError ? e.code : 'malformed_response';
    if (hit && STALE_OK.has(code) && now - hit.at < STALE_MS) return { state: 'ok', stale: true, ...hit.data };
    return { state: code };
  }
}

const zonesOf = async (env, cfg) => {
  const { items, truncated } = await list(env, PATHS.zones(cfg.account));
  return { items: items.filter(z => cfg.zones.includes(z.id)), truncated };
};
const scriptsOf = (env, cfg) => list(env, PATHS.scripts(cfg.account));
const pagesOf = (env, cfg) => list(env, PATHS.pages(cfg.account));
const count = async p => { const r = await p; return { count: r.items.length, truncated: r.truncated }; };

async function perZone(env, cfg, key, load, now) {
  const zones = await section(env, 'zones', async () => {
    const r = await zonesOf(env, cfg);
    return { items: r.items.map(z => ({ id: z.id, name: str(z.name), status: str(z.status), plan: str(z.plan && z.plan.name), paused: Boolean(z.paused) })), truncated: r.truncated };
  }, now);
  if (zones.state !== 'ok') return zones;
  const items = await Promise.all(zones.items.map(async z => ({ zone: z.name, ...(await section(env, key + ':' + z.id, () => load(z.id), now)) })));
  return { state: 'ok', items };
}

const ROUTES = {
  overview: async (env, cfg, now) => {
    const [account, zones, workers, pages] = await Promise.all([
      section(env, 'account', async () => {
        const r = (await get(env, PATHS.account(cfg.account))).result;
        return { name: str(r.name), type: str(r.type) };
      }, now),
      section(env, 'count:zones', () => count(zonesOf(env, cfg)), now),
      section(env, 'count:workers', () => count(scriptsOf(env, cfg)), now),
      section(env, 'count:pages', () => count(pagesOf(env, cfg)), now),
    ]);
    return { account, zones, workers, pages };
  },
  zones: async (env, cfg, now) => ({
    zones: await section(env, 'zones', async () => {
      const r = await zonesOf(env, cfg);
      return { items: r.items.map(z => ({ id: z.id, name: str(z.name), status: str(z.status), plan: str(z.plan && z.plan.name), paused: Boolean(z.paused) })), truncated: r.truncated };
    }, now),
  }),
  dns: async (env, cfg, now) => ({
    dns: await perZone(env, cfg, 'dns', async zone => {
      const r = await list(env, PATHS.dns(zone));
      const byType = {};
      for (const d of r.items) if (/^[A-Z0-9]{1,10}$/.test(d.type)) byType[d.type] = (byType[d.type] || 0) + 1;
      return { total: r.items.length, proxied: r.items.filter(d => d.proxied).length, byType, truncated: r.truncated };
    }, now),
  }),
  workers: async (env, cfg, now) => ({
    workers: await section(env, 'workers', async () => {
      const r = await scriptsOf(env, cfg);
      return { items: r.items.map(s => ({ name: str(s.id), modifiedOn: str(s.modified_on), hasAssets: Boolean(s.has_assets) })), truncated: r.truncated };
    }, now),
  }),
  routes: async (env, cfg, now) => ({
    routes: await perZone(env, cfg, 'routes', async zone => ({ routes: (await list(env, PATHS.routes(zone))).items.map(x => ({ pattern: str(x.pattern), script: str(x.script) })) }), now),
    domains: await section(env, 'domains', async () => ({ items: (await list(env, PATHS.domains(cfg.account))).items.filter(d => cfg.zones.includes(d.zone_id)).map(d => ({ hostname: str(d.hostname), service: str(d.service) })) }), now),
  }),
  pages: async (env, cfg, now) => ({
    pages: await section(env, 'pages', async () => {
      const r = await pagesOf(env, cfg);
      return { truncated: r.truncated, items: r.items.map(p => {
        const d = p.latest_deployment;
        return { name: str(p.name), subdomain: str(p.subdomain), productionBranch: str(p.production_branch), domains: (p.domains || []).filter(x => typeof x === 'string'),
          latestDeployment: d ? { environment: str(d.environment), status: str(d.latest_stage && d.latest_stage.status), createdOn: str(d.created_on) } : null };
      }) };
    }, now),
  }),
  storage: async (env, cfg, now) => {
    const [d1, r2, kv] = await Promise.all([
      section(env, 'd1', async () => ({ items: (await list(env, PATHS.d1(cfg.account))).items.map(d => ({ name: str(d.name), createdOn: str(d.created_at) })) }), now),
      section(env, 'r2', async () => ({ items: (await list(env, PATHS.r2(cfg.account), 'buckets')).items.map(b => ({ name: str(b.name), createdOn: str(b.creation_date) })) }), now),
      section(env, 'kv', async () => ({ items: (await list(env, PATHS.kv(cfg.account))).items.map(k => ({ name: str(k.title) })) }), now),
    ]);
    return { d1, r2, kv };
  },
  deployments: async (env, cfg, now) => ({
    deployments: await section(env, 'deployments', async () => {
      const scripts = (await scriptsOf(env, cfg)).items;
      const shown = scripts.slice(0, 20);
      const items = await Promise.all(shown.map(async s => {
        const r = (await get(env, PATHS.deployments(cfg.account, s.id))).result;
        const d = r && r.deployments && r.deployments[0];
        return { worker: str(s.id), createdOn: d ? str(d.created_on) : null, source: d ? str(d.source) : null,
          versions: d ? (d.versions || []).map(v => ({ id: str(v.version_id), percentage: v.percentage })) : [] };
      }));
      return { items, truncated: scripts.length > shown.length };
    }, now),
  }),
};

export function handler(path) {
  const key = path.startsWith('/api/cf/') ? path.slice(8) : '';
  return Object.hasOwn(ROUTES, key) ? async (env, now = Date.now()) => ROUTES[key](env, config(env), now) : null;
}
