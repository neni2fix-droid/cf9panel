import { allowed } from './sites.js';
import { json } from './http.js';

// created_at is stored as ISO text, so the cutoff must use the same format.
const SINCE = days => "created_at>=strftime('%Y-%m-%dT%H:%M:%fZ','now','-" + days + " day')";

export async function summary(url, env) {
  const site = url.searchParams.get('site') || '';
  if (!allowed(site)) return json({ error: 'site not allowed' }, 403);
  const q = sql => env.ANALYTICS.prepare(sql).bind(site);
  try {
    const [day, unique, week, all, top] = await Promise.all([
      q('SELECT COUNT(*) AS n FROM page_events WHERE site=? AND ' + SINCE(1)).first(),
      q('SELECT COUNT(DISTINCT visitor_hash) AS n FROM page_events WHERE site=? AND ' + SINCE(1)).first(),
      q('SELECT COUNT(*) AS n FROM page_events WHERE site=? AND ' + SINCE(7)).first(),
      q('SELECT COUNT(*) AS n FROM page_events WHERE site=?').first(),
      q('SELECT page_path AS path,COUNT(*) AS views FROM page_events WHERE site=? AND ' + SINCE(7) + ' GROUP BY page_path ORDER BY views DESC LIMIT 6').all(),
    ]);
    const rows = top.results || [];
    const max = Math.max(1, ...rows.map(x => x.views));
    return json({ site, views24h: day?.n || 0, unique24h: unique?.n || 0, views7d: week?.n || 0, events: all?.n || 0,
      topPages: rows.map(x => ({ ...x, percent: Math.round(x.views / max * 100) })) });
  } catch {
    return json({ error: 'database unavailable' }, 503);
  }
}
