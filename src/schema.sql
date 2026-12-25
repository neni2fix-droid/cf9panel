CREATE INDEX idx_events_site_time ON page_events(site, created_at);
CREATE INDEX idx_events_visitor ON page_events(site, visitor_hash, created_at);
CREATE TABLE page_events (id INTEGER PRIMARY KEY AUTOINCREMENT, site TEXT NOT NULL, page_path TEXT NOT NULL, referrer_host TEXT, country TEXT, device TEXT, visitor_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
CREATE TABLE tracked_sites (site TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), enabled INTEGER NOT NULL DEFAULT 1);
CREATE TABLE collect_rate (key_hash TEXT NOT NULL, window_start INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (key_hash, window_start)) WITHOUT ROWID;
CREATE TABLE collect_rate_salt (id INTEGER PRIMARY KEY CHECK (id = 1), salt TEXT NOT NULL);
