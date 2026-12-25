# CF9 Panel: staging, XSS hotfix and Phase 1 report

25 Dec 2026, about 04:17-04:35 GMT.

## 1. Staging resources
URL: https://cf9panel-staging.nenifix.com (sign-in required)

| Resource | Name | ID |
|---|---|---|
| Worker | cf9panel-dashboard-staging | live version `7410a906-ce0c-42bb-91fd-7d72910325c2`, deployment `b6632627-d8d1-405f-8865-d64fa1111b28` |
| Custom domain | cf9panel-staging.nenifix.com | `1aaf503c8b070a501310838b44cc9b3241ad8d86` |
| D1 (schema only at creation; holds 2 test rows now) | cf9panel-analytics-staging | `fb965bd6-1d74-4ef7-93bb-f043025c6ff8` |
| Access app (4 approved emails), created before the hostname | NENIFIX CF9 PANEL (staging) | `398f0bb2-abf1-4ebc-a522-967c602d3096`, AUD `34bd9e5a721de870a9b41f0ba0729f551dc41c42d14e9fb63719e0714b9d22f9` |
| Access bypass app on `/api/track`, mirrors production | …(staging) Public Analytics Collector | `b7025ef6-4c7e-420a-84d8-36cedc306928` |

workers.dev and preview URLs are off. No secrets installed.

## 2. Production XSS hotfix
Version **before** `67231501-4fe8-43f5-a4c0-ed72a5bc8a57`, **after** `f1aaa4b2-14d1-40b3-b22b-31f9b6b813c7` (deployment `471ce621-e59d-44cb-ab78-b64e47c07c47`). Not rolled back.

Changes only: top pages built with DOM/textContent; `path` on ingest is query/fragment-stripped, control characters removed, clamped to 240, must start with `/`; CSP and `X-Frame-Options: DENY` on the dashboard HTML.

Staging first: 11 local browser/unit checks (the old code executed the injected script, the new code showed it as text), then the same code on staging: collector accept/reject, served HTML identical to the tested file.

Production checks, all passed: anonymous status/redirect/CORS responses unchanged; /health still 302 to Access; deployed source identical to tested file; bindings, domains, workers.dev and Access apps unchanged; approved-origin event accepted; other origin 403; markup stored literally; live HTML identical to the staging-tested HTML. Rendering was checked in a local browser with that code, **not** in a signed-in production session.

Left in production: one test row, site nenifix.com, path `/__verify/<b>cf9-markup</b>`. It drops out of the 7-day list on 1 Jan. It was not deleted.
Backup taken just before: `/workspace/cf9panel-backup/2026-12-25/pre-hotfix/`; results in `../hotfix_verification.json`.
Rollback: deploy version `67231501…` at 100% (this brings the XSS back).

Production still has, until Phase 1 is released: external sites cannot load the tracker; GET /api/track shows the dashboard page publicly; no Access JWT check inside the Worker; the date-window bug.

## 3. Phase 1 on staging
Source: `/workspace/cf9panel` (git, branch `phase1`, commit ed388b4; production tag `prod-f1aaa4b2`). Local only, no remote.

- Access JWT checked in the Worker (RS256, key id, issuer, audience, expiry, not-before, email), fail-closed. Public: `/api/track` (POST, OPTIONS) and `GET /api/track/cf9-analytics.js` only.
- GET-only `/api/cf/overview|zones|dns|workers|routes|pages|storage|deployments`: fixed upstream paths, 5 configured zones, timeout, pagination, one retry, 60s cache with stale fallback, request IDs, minimal output (no DNS contents, env vars or author emails).
- Collector: https origins only, 4 KB limit, object-only JSON, 503 on database error, rate-limit binding.
- 24h/7d date fix; "Tracked events" is now all-time.
- UI: same design; sidebar and mobile nav work; loading, empty, stale, permission-denied, error, session-ended and "Not connected" states; unbuilt modules say so. Snippet and dashboard use `/api/track/cf9-analytics.js`. No bypass added for `/cf9-analytics.js`.

Files: `src/{index,auth,cf-client,cf-api,collector,analytics,tracker,sites,http,ui}.js` replace the single `worker.js`.

Sample response while the secret is missing:
```json
{"requestId":"<uuid>","generatedAt":"<time>","zones":{"state":"secret_missing"}}
```
Sample shape once connected (from mocked tests, not real account data):
```json
{"requestId":"<uuid>","generatedAt":"<time>","zones":{"state":"ok","items":[{"id":"<zone id>","name":"nenifix.com","status":"active","plan":"Free Website","paused":false}],"truncated":false}}
```

## 4. Test matrix
Local, with test-signed JWTs and a mocked Cloudflare API (`npm test`): **44 passed, 0 failed**.

| Group | Passed | Covers |
|---|---|---|
| auth | 16 | no/expired/wrong audience/issuer/signature/key/alg/tampered/forged; valid; 404/405/400 |
| public | 1 | only the two public paths |
| collector | 4 | origins, sizes, bad bodies, DB failure, rate limit |
| analytics | 1 | date windows |
| cf | 17 | secret missing, 401/403/404/429/5xx/timeout/malformed, pagination, empty, stale, minimal output |
| secrets | 1 | no token or JWT in responses or logs |
| ui | 4 | secret missing, live (mocked), errors, mobile, injected markup |

Live on staging (`test/staging-live.sh`): 24 passed, including anonymous requests redirected by Access, the Worker itself returning 401 on `/API/track` variants that slip past the edge, tracker public, collector accept/reject/oversize.

**Not working live: the rate limit.** The binding is attached, but 500 rapid requests produced no 429. It only passed with a mock. Do not rely on it; a Cloudflare WAF rate-limiting rule on `/api/track` should be considered before release.

## 5. Needs a real owner sign-in (not tested)
1. Production: dashboard loads; nenifix.com top pages shows the literal `<b>cf9-markup</b>` text; tracking snippet and Refresh work; no console errors.
2. Staging, before the token: dashboard loads; modules say "Not connected"; System status shows "secret missing".
3. Staging, after the token: real data in every module; compare counts with the Cloudflare dashboard; R2 should say "Not enabled"; confirm the three Metadata permissions are enough.
4. A real Access JWT passing the Worker's check (only test-signed tokens have been used).

## 6. Owner actions
1. Sign in to https://cf9panel-staging.nenifix.com (godwintext@gmail.com).
2. Create the account token **NENIFIX-CF9-PANEL-READONLY** (Manage Account > Account API Tokens > Create Custom Token): Account Settings Read, Zone Read, DNS Read, Workers Routes Read (zone ones limited to the 5 zones), Workers Metadata Read-Only, Pages Metadata Read, D1 Metadata Read, Workers KV Storage Metadata Read. No Edit permissions.
3. Add it: Workers & Pages > cf9panel-dashboard-staging > Settings > Variables and Secrets > Add > type Secret, name `CF_API_TOKEN`. Don't paste it in chat.
4. For the other three team emails to sign in, add the One-time PIN login method in Zero Trust (still outstanding).
5. Later: approve the Phase 1 production release (not done, will not be without your approval).
