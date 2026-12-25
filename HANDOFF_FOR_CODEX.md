# CF9 Panel: handoff from Grok Bot to Codex/ChatGPT

Written 25 Dec 2026, ~04:35 GMT, by Grok Bot. Read this first, then `STAGING_REPORT.md` (full detail and test matrix).

## Role boundary (from Godwin, 25 Dec 04:29 GMT)
Codex/ChatGPT owns all coding, app config changes and deployments from here on. Grok Bot does review, planning, security assessment and QA only, plus tasks Godwin explicitly authorizes. Grok Bot will not deploy code.

## Where things stand

| Thing | State |
|---|---|
| Production Worker `cf9panel-dashboard` | Version `f1aaa4b2-14d1-40b3-b22b-31f9b6b813c7` (XSS hotfix only, owner-approved, verified). Rollback target `67231501-4fe8-43f5-a4c0-ed72a5bc8a57` re-introduces the XSS. Git tag `prod-f1aaa4b2`. |
| Production D1 `cf9panel-analytics` (`fb37d24a-658d-427b-9c2f-64b0ace9b6a0`, binding `ANALYTICS`) | Tables: page_events, tracked_sites. Unchanged schema. One test row: site nenifix.com, path `/__verify/<b>cf9-markup</b>`. |
| Staging Worker `cf9panel-dashboard-staging` | https://cf9panel-staging.nenifix.com, own Access app (AUD `34bd9e5a721de870a9b41f0ba0729f551dc41c42d14e9fb63719e0714b9d22f9`, id `398f0bb2-abf1-4ebc-a522-967c602d3096`) + `/api/track` bypass app `b7025ef6-4c7e-420a-84d8-36cedc306928`. workers.dev/previews off. Live version `5a82c9e7-ea42-4d9f-8942-7acbdaadd7f1` (Phase 1 + the UNREVIEWED rate-limit change + CF_API_TOKEN secret). Last fully live-tested version: `7410a906-ce0c-42bb-91fd-7d72910325c2`. |
| Staging D1 `cf9panel-analytics-staging` (`fb965bd6-1d74-4ef7-93bb-f043025c6ff8`) | Production schema + `collect_rate`, `collect_rate_salt` (added by the rate-limit change). A few test rows. |
| Secret `CF_API_TOKEN` on staging | Installed (secret_text). Value never displayed. Not on production. |
| Production release of Phase 1 | NOT done. Needs Godwin's explicit approval. |

Cloudflare account `1eb076f590a90e21d0f199bec567dab6`; nenifix.com zone `43e97c28908c0fb7134662bd82436fa6`. Access team domain `fragrant-frog-b1bd.cloudflareaccess.com`.

## Read-only token
`NENIFIX-CF9-PANEL-READONLY`, account-owned, id `06f86a2001eb64f33e7c8a7269427c38`, active.
- Account (this account only): Account Settings Read, Workers Metadata Read-Only, Pages Metadata Read, D1 Metadata Read, Workers KV Storage Metadata Read, Workers R2 Storage Metadata Read.
- Zones (nenifix.com, joecarlgroup.com, nicksonfix.com, pejojay.com, themayorshipping.com only): Zone Read, DNS Read, Workers Routes Read.
- No Edit/purge/deploy/admin permissions.
- To confirm against real responses: that the "Metadata" groups cover Pages deployments and Worker versions/deployments. If one 403s, the fallback is the matching non-metadata Read group, with Godwin's OK. R2 is not enabled on the account, so expect "not enabled".

## Code (this repo, local git, no remote)
Branches: `master` (baseline = prod 67231501), `hotfix/xss-2026-12-25` (= prod f1aaa4b2), `phase1` (current).
- `src/index.js` router; `auth.js` Access JWT (RS256 via team certs, kid/iss/aud/exp/nbf/email, fail-closed); `cf-client.js` + `cf-api.js` GET-only allowlisted Cloudflare client (`/api/cf/overview|zones|dns|workers|routes|pages|storage|deployments`, timeout, pagination, one retry, 60s cache with stale fallback, request IDs, minimal output); `collector.js` `/api/track` hardening; `ratelimit.js` D1 fixed-window limiter; `analytics.js` (24h/7d date fix); `tracker.js` served at `GET /api/track/cf9-analytics.js`; `ui.js` dashboard; `sites.js` allowlist; `http.js` headers/CSP.
- Public surface by design: `POST`/`OPTIONS /api/track` and `GET /api/track/cf9-analytics.js` only. Everything else needs Access + Worker JWT check.
- Tests: `npm test` (= `node test/phase1.test.mjs`, ~40s): 51 passed, 0 failed (includes 7 rate-limit tests). `test/hotfix.test.mjs`, `test/smoke.sh <host>` (anonymous), `test/staging-live.sh`.
- `ops/` contains the Python deploy/inspection scripts Grok Bot used (`cfapi.py` reads `CLOUDFLARE_API_TOKEN` from env; no secrets in repo). `deploy_staging.py` asserts staging-only.

## Last commit: unreviewed rate-limit change
The original Phase 1 rate limit (Workers rate-limit binding) produced no 429 in 500 live requests. Grok Bot replaced it with a D1-backed fixed-window limiter (60 requests per salted-hash(IP)+site per 60s, 429 + Retry-After, fails open on D1 errors, no raw IPs stored). It passes locally and was deployed to staging, but the live 429 check was NOT re-run before the role change. Review it, re-test live, or replace it (a Cloudflare WAF rate-limiting rule on `/api/track` is the alternative).

## Open items
1. Verify the rate limit live on staging (or replace it).
2. Signed-in QA (needs Godwin's Access session): staging modules show real data with CF_API_TOKEN; compare counts with the Cloudflare dashboard; real Access JWT passes the Worker check; production dashboard shows `<b>cf9-markup</b>` as literal text.
3. Zero Trust: add One-time PIN login so neni2fix@gmail.com, nenifix@mail.grokbot.com and neni2fix@protonmail.com can sign in (only godwintext@gmail.com works today).
4. Production still lacks, until Phase 1 ships: external tracker loading, Worker-side JWT check, GET /api/track fall-through fix, date fix.
5. Phase 1 production release only with Godwin's explicit approval; back up and verify like the hotfix (`ops/deploy_prod_hotfix.py` is the pattern).

## Backups
`/workspace/cf9panel-backup/2026-12-24/` (pre-change, SHA256SUMS, `INSPECTION_REPORT.md`) and `/workspace/cf9panel-backup/2026-12-25/pre-hotfix/` on Grok Bot's computer. Included in the handoff zip.
