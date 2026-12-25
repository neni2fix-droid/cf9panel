import { verifyAccess } from './auth.js';
import { handler } from './cf-api.js';
import { collect } from './collector.js';
import { summary } from './analytics.js';
import { trackerScript } from './tracker.js';
import { page } from './ui.js';
import { BASE_HEADERS, json, text } from './http.js';

const TRACKER = '/api/track/cf9-analytics.js';

function tracker(request, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return text('method not allowed', 405, { allow: 'GET, HEAD' });
  return new Response(trackerScript(url.origin), { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    // Public: exactly these two paths. Everything else needs a valid Access assertion.
    if (path === '/api/track') return collect(request, env);
    if (path === TRACKER) return tracker(request, url);
    if (path.startsWith('/api/track/')) return text('not found', 404);

    const requestId = crypto.randomUUID();
    const auth = await verifyAccess(request, env);
    if (!auth.ok) {
      console.log(JSON.stringify({ requestId, event: 'auth_denied', reason: auth.reason }));
      return json({ error: 'unauthorized', requestId }, 401);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method not allowed', requestId }, 405, { allow: 'GET, HEAD' });

    try {
      if (path === '/') return await page(env);
      if (path === '/health') return text('ok');
      if (path === '/cf9-analytics.js') return tracker(request, url);
      if (path === '/api/status') {
        let database = 'connected';
        try { await env.ANALYTICS.prepare('SELECT 1 AS n').first(); } catch { database = 'unavailable'; }
        return json({ service: 'CF9 Panel', version: '2.1', environment: env.ENVIRONMENT || 'production', database, cloudflareApi: env.CF_API_TOKEN ? 'secret installed' : 'secret missing', aiGateway: 'not-configured' });
      }
      if (path === '/api/analytics/summary') return await summary(url, env);
      const api = handler(path);
      if (api) {
        if (url.search) return json({ error: 'query parameters not supported', requestId }, 400);
        const sections = await api(env);
        console.log(JSON.stringify({ requestId, event: 'cf_read', route: path, states: Object.values(sections).map(s => s.state) }));
        return json({ requestId, generatedAt: new Date().toISOString(), ...sections });
      }
      return json({ error: 'not found', requestId }, 404);
    } catch (e) {
      console.log(JSON.stringify({ requestId, event: 'error', route: path, code: e?.code || 'internal' }));
      return json({ error: 'internal error', requestId }, 500, BASE_HEADERS);
    }
  },
};
